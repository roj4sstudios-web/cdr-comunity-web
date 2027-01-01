import crypto from "node:crypto";
import { createClient } from "@supabase/supabase-js";
import { cifrarKey } from "../crypto-key.mjs";
import { obtenerPrecios } from "../admin-config.mjs";

const supabase = createClient(
  process.env.SUPABASE_URL,
  process.env.SUPABASE_SERVICE_ROLE_KEY
);

const PAYPAL_BASE =
  process.env.PAYPAL_MODE === "live"
    ? "https://api-m.paypal.com"
    : "https://api-m.sandbox.paypal.com";

export async function calcularPlan(planCode, monthsQty = 1) {
  const precios = await obtenerPrecios();
  if (planCode === "weekly") {
    return {
      months: 0,
      days: precios.weekly.days || 7,
      amountUsd: precios.weekly.amount_usd
    };
  }
  if (planCode === "quarterly") {
    return {
      months: 3,
      days: precios.quarterly.days || 90,
      amountUsd: precios.quarterly.amount_usd
    };
  }
  if (planCode === "monthly") {
    const months = Math.max(1, Math.min(24, Number(monthsQty) || 1));
    return {
      months,
      days: months * (precios.monthly.days || 30),
      amountUsd: months * precios.monthly.amount_usd
    };
  }
  throw new Error("Plan inválido.");
}

function generarKeySegura() {
  const raw = crypto.randomBytes(18).toString("base64url");
  const plainKey = `CDRR_${raw}`;
  const keyHash = crypto.createHash("sha256").update(plainKey).digest("hex");
  const keyPrefix = plainKey.slice(0, 10);
  return { plainKey, keyHash, keyPrefix };
}

async function obtenerAccessToken() {
  const clientId = process.env.PAYPAL_CLIENT_ID;
  const secret = process.env.PAYPAL_CLIENT_SECRET;
  if (!clientId || !secret) {
    throw new Error("Faltan PAYPAL_CLIENT_ID o PAYPAL_CLIENT_SECRET en .env.");
  }

  const auth = Buffer.from(`${clientId}:${secret}`).toString("base64");
  const res = await fetch(`${PAYPAL_BASE}/v1/oauth2/token`, {
    method: "POST",
    headers: {
      Authorization: `Basic ${auth}`,
      "Content-Type": "application/x-www-form-urlencoded"
    },
    body: "grant_type=client_credentials"
  });

  if (!res.ok) {
    throw new Error("No se pudo autenticar con PayPal.");
  }
  const data = await res.json();
  return data.access_token;
}

export async function crearOrdenPayPal({
  planCode,
  monthsQty,
  legalAcceptedAt,
  userId = null
}) {
  const plan = await calcularPlan(planCode, monthsQty);
  const token = await obtenerAccessToken();

  const returnUrl =
    process.env.PAYPAL_RETURN_URL || "http://localhost:5500/?pago=paypal_ok";
  const cancelUrl =
    process.env.PAYPAL_CANCEL_URL || "http://localhost:5500/?pago=cancel";

  const customPayload = JSON.stringify({
    p: planCode,
    m: plan.months || 1,
    u: userId || "",
    l: legalAcceptedAt
  });

  const res = await fetch(`${PAYPAL_BASE}/v2/checkout/orders`, {
    method: "POST",
    headers: {
      Authorization: `Bearer ${token}`,
      "Content-Type": "application/json"
    },
    body: JSON.stringify({
      intent: "CAPTURE",
      purchase_units: [
        {
          description: `CDR Comunity — Bot R (${planCode})`,
          custom_id: customPayload,
          amount: {
            currency_code: "USD",
            value: plan.amountUsd.toFixed(2)
          }
        }
      ],
      application_context: {
        brand_name: "CDR Comunity",
        landing_page: "NO_PREFERENCE",
        user_action: "PAY_NOW",
        return_url: returnUrl,
        cancel_url: cancelUrl
      }
    })
  });

  const data = await res.json().catch(() => ({}));
  if (!res.ok || !data.id) {
    throw new Error(data.message || "No se pudo crear la orden en PayPal.");
  }

  const approveLink = (data.links || []).find(l => l.rel === "approve")?.href;
  if (!approveLink) {
    throw new Error("PayPal no devolvió el enlace de aprobación.");
  }

  return { ok: true, order_id: data.id, approve_url: approveLink };
}

export async function capturarOrdenPayPal({ orderId, userIdFallback = null }) {
  const cleanId = String(orderId || "").trim();
  if (!cleanId) throw new Error("Falta order_id de PayPal.");

  const token = await obtenerAccessToken();
  const res = await fetch(
    `${PAYPAL_BASE}/v2/checkout/orders/${encodeURIComponent(cleanId)}/capture`,
    {
      method: "POST",
      headers: {
        Authorization: `Bearer ${token}`,
        "Content-Type": "application/json"
      }
    }
  );

  const data = await res.json().catch(() => ({}));
  if (!res.ok || data.status !== "COMPLETED") {
    throw new Error("El pago de PayPal aún no está completado.");
  }

  const unit = data.purchase_units?.[0];
  let meta = { p: "monthly", m: 1, u: "", l: new Date().toISOString() };
  try {
    if (unit?.custom_id) meta = JSON.parse(unit.custom_id);
  } catch {
    // Usa valores por defecto si no vino JSON
  }

  const eventId = `paypal_${cleanId}`;
  const { error: evErr } = await supabase
    .from("bot_webhook_events")
    .insert({ event_id: eventId, provider: "paypal" });

  if (evErr) {
    if (evErr.code === "23505") {
      return { ok: true, duplicate: true, alreadyClaimed: true };
    }
    throw evErr;
  }

  const plan = await calcularPlan(meta.p, meta.m);
  const { plainKey, keyHash, keyPrefix } = generarKeySegura();
  const startsAt = new Date();
  const expiresAt = new Date(startsAt.getTime() + plan.days * 86400000);
  const userId = meta.u || userIdFallback || null;

  const { data: sub, error } = await supabase
    .from("bot_subscriptions")
    .insert({
      plan_code: meta.p,
      months_qty: plan.months || 1,
      amount_usd: plan.amountUsd,
      currency: "USD",
      key_prefix: keyPrefix,
      key_hash: keyHash,
      key_encrypted: cifrarKey(plainKey),
      status: "active",
      payment_provider: "paypal",
      payment_ref: eventId,
      legal_accepted_at: meta.l || startsAt.toISOString(),
      starts_at: startsAt.toISOString(),
      expires_at: expiresAt.toISOString(),
      user_id: userId
    })
    .select("id, expires_at")
    .single();

  if (error) throw error;

  await supabase.from("bot_key_audit").insert({
    subscription_id: sub.id,
    action: "KEY_ISSUED",
    detail: { provider: "paypal", orderId: cleanId, planCode: meta.p, amountUsd: plan.amountUsd, userId }
  });

  return {
    ok: true,
    ready: true,
    subscriptionId: sub.id,
    key: plainKey,
    keyPrefix,
    expiresAt: sub.expires_at
  };
}