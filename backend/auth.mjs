import crypto from "node:crypto";
import { createClient } from "@supabase/supabase-js";
import { descifrarKey } from "./crypto-key.mjs";

const supabase = createClient(
  process.env.SUPABASE_URL,
  process.env.SUPABASE_SERVICE_ROLE_KEY
);

// Solo expone a la UI lo mínimo necesario (nunca password_hash, discord_id ni correos)
function sanitizarUsuario(user) {
  if (!user) return null;
  return {
    id: user.id,
    username: user.username,
    avatar_url: user.avatar_url || null
  };
}

function hashPassword(password) {
  const salt = crypto.randomBytes(16).toString("hex");
  const hash = crypto.scryptSync(password, salt, 64).toString("hex");
  return `${salt}:${hash}`;
}

function verifyPassword(password, stored) {
  if (!stored) return false;
  const [salt, key] = String(stored || "").split(":");
  if (!salt || !key) return false;
  const derived = crypto.scryptSync(password, salt, 64);
  const keyBuf = Buffer.from(key, "hex");
  if (derived.length !== keyBuf.length) return false;
  return crypto.timingSafeEqual(derived, keyBuf);
}

function hashToken(token) {
  return crypto.createHash("sha256").update(token).digest("hex");
}

function normalizeUsername(username) {
  return String(username || "")
    .trim()
    .toLowerCase()
    .replace(/[^a-z0-9_]/g, "_")
    .replace(/_+/g, "_")
    .replace(/^_|_$/g, "")
    .slice(0, 24);
}

async function crearSesion(userId) {
  const token = crypto.randomBytes(32).toString("base64url");
  const expiresAt = new Date(Date.now() + 7 * 86400000).toISOString();

  const { error } = await supabase.from("bot_sessions").insert({
    token_hash: hashToken(token),
    user_id: userId,
    expires_at: expiresAt
  });

  if (error) throw error;
  return token;
}

export async function registrarUsuario(username, password) {
  const raw = String(username || "").trim();
  if (/\s/.test(raw)) {
    throw new Error("El usuario no puede contener espacios.");
  }

  const userClean = normalizeUsername(raw);
  if (userClean.length < 3 || userClean.length > 32) {
    throw new Error("El usuario debe tener entre 3 y 32 caracteres.");
  }

  const pass = String(password || "");
  if (pass.length < 6 || !/[A-Z]/.test(pass) || !/\d/.test(pass)) {
    throw new Error("La contraseña requiere mínimo 6 caracteres, 1 mayúscula y 1 número.");
  }

  const passwordHash = hashPassword(pass);
  const { data: user, error } = await supabase
    .from("bot_users")
    .insert({ username: userClean, password_hash: passwordHash })
    .select("id, username, avatar_url")
    .single();

  if (error) {
    if (error.code === "23505") throw new Error("Ese usuario ya está registrado.");
    throw error;
  }

  const token = await crearSesion(user.id);
  return { token, user: sanitizarUsuario(user) };
}

export async function loginUsuario(username, password) {
  const userClean = normalizeUsername(username);
  const { data: user, error } = await supabase
    .from("bot_users")
    .select("id, username, password_hash, avatar_url")
    .eq("username", userClean)
    .maybeSingle();

  if (error || !user || !verifyPassword(String(password || ""), user.password_hash)) {
    throw new Error("Usuario o contraseña incorrectos.");
  }

  const token = await crearSesion(user.id);
  return { token, user: sanitizarUsuario(user) };
}

export async function loginORegistrarConDiscord({ discordId, discordUsername, avatarUrl }) {
  const { data: existing, error: findErr } = await supabase
    .from("bot_users")
    .select("id, username, avatar_url")
    .eq("discord_id", discordId)
    .maybeSingle();

  if (findErr) throw findErr;

  if (existing) {
    const { data: updated, error: updErr } = await supabase
      .from("bot_users")
      .update({
        discord_username: discordUsername,
        avatar_url: avatarUrl
      })
      .eq("id", existing.id)
      .select("id, username, avatar_url")
      .single();

    if (updErr) throw updErr;
    const token = await crearSesion(updated.id);
    return { token, user: sanitizarUsuario(updated) };
  }

  const base = normalizeUsername(discordUsername) || `user_${discordId.slice(-6)}`;
  let candidate = base.length >= 3 ? base : `cdr_${base}`;

  const { data: taken } = await supabase
    .from("bot_users")
    .select("id")
    .eq("username", candidate)
    .maybeSingle();

  if (taken) {
    candidate = `${candidate.slice(0, 18)}_${discordId.slice(-4)}`;
  }

  const { data: created, error: insErr } = await supabase
    .from("bot_users")
    .insert({
      username: candidate,
      password_hash: null,
      discord_id: discordId,
      discord_username: discordUsername,
      avatar_url: avatarUrl
    })
    .select("id, username, avatar_url")
    .single();

  if (insErr) throw insErr;

  const token = await crearSesion(created.id);
  return { token, user: sanitizarUsuario(created) };
}

export async function obtenerUsuarioPorToken(token) {
  if (!token) return null;
  const tHash = hashToken(token);
  const { data: session, error } = await supabase
    .from("bot_sessions")
    .select("user_id, expires_at")
    .eq("token_hash", tHash)
    .maybeSingle();

  if (error || !session) return null;
  if (new Date(session.expires_at).getTime() <= Date.now()) {
    await supabase.from("bot_sessions").delete().eq("token_hash", tHash);
    return null;
  }

  const { data: user } = await supabase
    .from("bot_users")
    .select("id, username, avatar_url")
    .eq("id", session.user_id)
    .maybeSingle();

  return sanitizarUsuario(user);
}

export async function cerrarSesion(token) {
  if (!token) return;
  await supabase.from("bot_sessions").delete().eq("token_hash", hashToken(token));
}

// Solo devuelve suscripciones pertenecientes al userId autenticado
export async function obtenerHistorialUsuario(userId) {
  const { data, error } = await supabase
    .from("bot_subscriptions")
    .select("id, plan_code, months_qty, amount_usd, currency, key_prefix, key_encrypted, status, payment_provider, expires_at, created_at")
    .eq("user_id", userId)
    .order("created_at", { ascending: false });

  if (error) throw new Error(error.message);

  return (data || []).map((row) => ({
    id: row.id,
    plan_code: row.plan_code,
    months_qty: row.months_qty,
    amount_usd: row.amount_usd,
    currency: row.currency,
    key_prefix: row.key_prefix,
    full_key: descifrarKey(row.key_encrypted),
    status: row.status,
    payment_provider: row.payment_provider,
    expires_at: row.expires_at,
    created_at: row.created_at
  }));
}

// Protección contra IDOR: verifica id Y user_id al mismo tiempo
export async function obtenerSuscripcionDeUsuario(subscriptionId, userId) {
  const { data: row, error } = await supabase
    .from("bot_subscriptions")
    .select("id, plan_code, months_qty, amount_usd, currency, key_prefix, key_encrypted, status, payment_provider, expires_at, created_at")
    .eq("id", subscriptionId)
    .eq("user_id", userId)
    .maybeSingle();

  if (error || !row) return null;

  return {
    id: row.id,
    plan_code: row.plan_code,
    months_qty: row.months_qty,
    amount_usd: row.amount_usd,
    currency: row.currency,
    key_prefix: row.key_prefix,
    full_key: descifrarKey(row.key_encrypted),
    status: row.status,
    payment_provider: row.payment_provider,
    expires_at: row.expires_at,
    created_at: row.created_at
  };
}
