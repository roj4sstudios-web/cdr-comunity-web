import crypto from "node:crypto";
import { createClient } from "@supabase/supabase-js";
import { obtenerPrecios } from "../admin-config.mjs";

const supabase = createClient(
  process.env.SUPABASE_URL,
  process.env.SUPABASE_SERVICE_ROLE_KEY
);

async function calcularPlan(planCode, monthsQty) {
  const precios = await obtenerPrecios();
  if (planCode === "weekly") {
    return {
      months: 0,
      amountUsd: precios.weekly.amount_usd,
      days: precios.weekly.days || 7
    };
  }
  if (planCode === "quarterly") {
    return {
      months: 3,
      amountUsd: precios.quarterly.amount_usd,
      days: precios.quarterly.days || 90
    };
  }
  if (planCode === "monthly") {
    const months = Math.max(1, Math.min(24, Number(monthsQty) || 1));
    return {
      months,
      amountUsd: months * precios.monthly.amount_usd,
      days: months * (precios.monthly.days || 30)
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

export async function crearSolicitudZelle({
  planCode,
  monthsQty,
  legalAcceptedAt,
  senderName,
  reference,
  userId
}) {
  const refClean = String(reference || "").trim();
  const senderClean = String(senderName || "").trim();
  if (!refClean || refClean.length < 4) {
    throw new Error("Ingresa un código o referencia de Zelle válido.");
  }
  if (!senderClean || senderClean.length < 3) {
    throw new Error("Ingresa el nombre del titular que envía por Zelle.");
  }

  const plan = await calcularPlan(planCode, monthsQty);
  const refHash = crypto
    .createHash("sha256")
    .update(`zelle:${refClean.toLowerCase()}`)
    .digest("hex");
  const eventId = `zelle_${refHash.slice(0, 24)}`;

  const { error: evErr } = await supabase
    .from("bot_webhook_events")
    .insert({ event_id: eventId, provider: "zelle" });

  if (evErr) {
    if (evErr.code === "23505") {
      throw new Error("Esa referencia de Zelle ya fue registrada.");
    }
    throw evErr;
  }

  const tempHash = crypto
    .createHash("sha256")
    .update(`pending:${eventId}`)
    .digest("hex");

  const { data, error } = await supabase
    .from("bot_subscriptions")
    .insert({
      plan_code: planCode,
      months_qty: plan.months || 1,
      amount_usd: plan.amountUsd,
      currency: "USD",
      key_prefix: "PENDING",
      key_hash: tempHash,
      status: "pending_review",
      payment_provider: "zelle",
      payment_ref: eventId,
      legal_accepted_at: legalAcceptedAt,
      user_id: userId || null
    })
    .select("id, status, amount_usd, created_at")
    .single();

  if (error) throw error;

  await supabase.from("bot_key_audit").insert({
    subscription_id: data.id,
    action: "ZELLE_PENDING_REVIEW",
    detail: { sender_name: senderClean, ref_last4: refClean.slice(-4) }
  });

  return { ok: true, subscription: data, payment_ref: eventId };
}

export async function aprobarSolicitudZelle({ subscriptionId, adminNote = "" }) {
  const { data: sub, error: findErr } = await supabase
    .from("bot_subscriptions")
    .select("id, plan_code, months_qty, status, payment_provider")
    .eq("id", subscriptionId)
    .single();

  if (findErr || !sub) throw new Error("Suscripción no encontrada.");
  if (sub.payment_provider !== "zelle") {
    throw new Error("Solo aplica a solicitudes Zelle.");
  }
  if (sub.status !== "pending_review") {
    throw new Error(`La solicitud ya está en estado: ${sub.status}.`);
  }

  const plan = await calcularPlan(sub.plan_code, sub.months_qty);
  const { plainKey, keyHash, keyPrefix } = generarKeySegura();
  const startsAt = new Date();
  const expiresAt = new Date(startsAt.getTime() + plan.days * 86400000);

  const { error: updErr } = await supabase
    .from("bot_subscriptions")
    .update({
      key_prefix: keyPrefix,
      key_hash: keyHash,
      status: "active",
      starts_at: startsAt.toISOString(),
      expires_at: expiresAt.toISOString()
    })
    .eq("id", subscriptionId);

  if (updErr) throw updErr;

  await supabase.from("bot_key_audit").insert({
    subscription_id: subscriptionId,
    action: "KEY_ISSUED",
    detail: { provider: "zelle", admin_note: adminNote }
  });

  return {
    ok: true,
    subscriptionId,
    key: plainKey,
    keyPrefix,
    expiresAt: expiresAt.toISOString()
  };
}