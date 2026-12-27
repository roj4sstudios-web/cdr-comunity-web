import crypto from "node:crypto";
import { createClient } from "@supabase/supabase-js";
import { cifrarKey } from "./crypto-key.mjs";

const supabase = createClient(
  process.env.SUPABASE_URL,
  process.env.SUPABASE_SERVICE_ROLE_KEY
);

export function calcularPrecioPlan(planCode, monthsQty = 1) {
  if (planCode === "weekly") return { months: 0, days: 7, amountUsd: 5 };
  if (planCode === "quarterly") return { months: 3, days: 90, amountUsd: 20 };
  const meses = Math.max(1, Math.min(24, Number(monthsQty) || 1));
  return { months: meses, days: meses * 30, amountUsd: meses * 10 };
}

export function generarKeySegura() {
  const raw = crypto.randomBytes(24).toString("base64url");
  const plainKey = `CDRR_${raw}`;
  const keyHash = crypto.createHash("sha256").update(plainKey).digest("hex");
  const keyPrefix = plainKey.slice(0, 10);
  return { plainKey, keyHash, keyPrefix };
}

export async function activarSuscripcionPorPago({
  eventId,
  provider = "stripe",
  paymentRef,
  planCode,
  monthsQty,
  legalAcceptedAt,
  userId = null
}) {
  // 1) Idempotencia contra reintentos o repetición de eventos
  const { error: evErr } = await supabase
    .from("bot_webhook_events")
    .insert({ event_id: eventId, provider });

  if (evErr) {
    if (evErr.code === "23505") return { ok: true, duplicate: true };
    throw evErr;
  }

  const plan = calcularPrecioPlan(planCode, monthsQty);
  const { plainKey, keyHash, keyPrefix } = generarKeySegura();
  const startsAt = new Date();
  const expiresAt = new Date(startsAt.getTime() + plan.days * 86400000);

  const { data, error } = await supabase
    .from("bot_subscriptions")
    .insert({
      plan_code: planCode,
      months_qty: plan.months || 1,
      amount_usd: plan.amountUsd,
      currency: "USD",
      key_prefix: keyPrefix,
      key_hash: keyHash,
      key_encrypted: cifrarKey(plainKey),
      status: "active",
      payment_provider: provider,
      payment_ref: paymentRef,
      legal_accepted_at: legalAcceptedAt || startsAt.toISOString(),
      starts_at: startsAt.toISOString(),
      expires_at: expiresAt.toISOString(),
      user_id: userId
    })
    .select("id, expires_at")
    .single();

  if (error) throw error;

  await supabase.from("bot_key_audit").insert({
    subscription_id: data.id,
    action: "KEY_ISSUED",
    detail: { provider, paymentRef, planCode, amountUsd: plan.amountUsd, userId }
  });

  return {
    ok: true,
    subscriptionId: data.id,
    plainKey,
    expiresAt: data.expires_at
  };
}

export async function revocarSuscripcionPorReembolso({ eventId, paymentRef }) {
  const { error: evErr } = await supabase
    .from("bot_webhook_events")
    .insert({ event_id: eventId, provider: "stripe" });

  if (evErr && evErr.code === "23505") return { ok: true, duplicate: true };
  if (evErr) throw evErr;

  const { data, error } = await supabase
    .from("bot_subscriptions")
    .update({ status: "revoked" })
    .eq("payment_ref", paymentRef)
    .select("id")
    .maybeSingle();

  if (error) throw error;

  if (data) {
    await supabase.from("bot_key_audit").insert({
      subscription_id: data.id,
      action: "KEY_REVOKED_REFUND",
      detail: { paymentRef }
    });
  }

  return { ok: true };
}

export async function obtenerKeyUnaVezPorSession(sessionId, stripeClient) {
  const session = await stripeClient.checkout.sessions.retrieve(sessionId);
  if (session.payment_status !== "paid") {
    return { ready: false, status: session.payment_status };
  }

  const { data: sub, error } = await supabase
    .from("bot_subscriptions")
    .select("id, status, expires_at, key_prefix")
    .eq("payment_ref", session.id)
    .maybeSingle();

  if (error) throw error;
  if (!sub) return { ready: false, status: "processing" };

  const { data: claimed } = await supabase
    .from("bot_key_audit")
    .select("id")
    .eq("subscription_id", sub.id)
    .eq("action", "KEY_CLAIMED_UI")
    .limit(1);

  if (claimed && claimed.length > 0) {
    return { ready: false, alreadyClaimed: true, keyPrefix: sub.key_prefix };
  }

  await supabase.from("bot_key_audit").insert({
    subscription_id: sub.id,
    action: "KEY_CLAIMED_UI",
    detail: { sessionId: session.id }
  });

  return {
    ready: true,
    subscriptionId: sub.id,
    keyPrefix: sub.key_prefix,
    expiresAt: sub.expires_at
  };
}