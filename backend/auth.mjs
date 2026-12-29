import crypto from "node:crypto";
import { createClient } from "@supabase/supabase-js";
import { descifrarKey } from "./crypto-key.mjs";

const supabase = createClient(
  process.env.SUPABASE_URL,
  process.env.SUPABASE_SERVICE_ROLE_KEY
);

const OWNER_USERNAME = "xrojas4878";

function esCuentaOwner(user) {
  if (!user) return false;
  return (
    user.role === "owner" ||
    String(user.username || "").trim().toLowerCase() === OWNER_USERNAME
  );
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

export async function calcularProgresoVIP(userId) {
  const { count, error } = await supabase
    .from("bot_subscriptions")
    .select("id", { count: "exact", head: true })
    .eq("user_id", userId)
    .in("status", ["active", "expired"]);

  if (error) return 0;
  return count || 0;
}

function enriquecerUsuario(user, purchases = 0) {
  const isOwner = esCuentaOwner(user);
  const role = isOwner ? "owner" : (user.role || "common");
  const effective_role = role === "common" && purchases >= 3 ? "vip" : role;
  return {
    id: user.id,
    username: user.username,
    discord_id: user.discord_id || null,
    avatar_url: user.avatar_url || null,
    banner_url: user.banner_url || null,
    bio: user.bio || "",
    role,
    is_owner: isOwner,
    purchases,
    effective_role
  };
}

export async function registrarUsuario(username, password) {
  if (/\s/.test(String(username || "").trim())) {
    throw new Error("El usuario no puede contener espacios.");
  }
  const userClean = normalizeUsername(username);
  if (userClean.length < 3 || userClean.length > 24) {
    throw new Error("El usuario debe tener entre 3 y 24 caracteres.");
  }
  const pass = String(password || "");
  if (pass.length < 6 || !/[A-Z]/.test(pass) || !/\d/.test(pass)) {
    throw new Error("La contraseña requiere mínimo 6 caracteres, 1 mayúscula y 1 número.");
  }

  const { data: existente } = await supabase
    .from("bot_users")
    .select("id")
    .ilike("username", userClean)
    .maybeSingle();

  if (existente) {
    throw new Error("Ese usuario ya está registrado. Elige otro nombre.");
  }

  const passwordHash = hashPassword(pass);
  const { data: user, error } = await supabase
    .from("bot_users")
    .insert({ username: userClean, password_hash: passwordHash, role: "common" })
    .select("id, username, discord_id, avatar_url, banner_url, bio, role, created_at")
    .single();

  if (error) {
    if (error.code === "23505") {
      throw new Error("Ese usuario ya está registrado. Elige otro nombre.");
    }
    throw error;
  }

  const token = await crearSesion(user.id);
  return { token, user: enriquecerUsuario(user, 0) };
}

export async function loginUsuario(username, password) {
  const userClean = normalizeUsername(username);
  const { data: user, error } = await supabase
    .from("bot_users")
    .select("id, username, password_hash, discord_id, avatar_url, banner_url, bio, role")
    .ilike("username", userClean)
    .maybeSingle();

  if (error || !user || !verifyPassword(String(password || ""), user.password_hash)) {
    throw new Error("Usuario o contraseña incorrectos.");
  }

  const purchases = await calcularProgresoVIP(user.id);
  const token = await crearSesion(user.id);
  return {
    token,
    user: enriquecerUsuario(user, purchases)
  };
}

export async function loginORegistrarConDiscord({ discordId, discordUsername, avatarUrl }) {
  const { data: existing, error: findErr } = await supabase
    .from("bot_users")
    .select("id, username, discord_id, avatar_url, banner_url, bio, role")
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
      .select("id, username, discord_id, avatar_url, banner_url, bio, role")
      .single();

    if (updErr) throw updErr;
    const purchases = await calcularProgresoVIP(updated.id);
    const token = await crearSesion(updated.id);
    return { token, user: enriquecerUsuario(updated, purchases) };
  }

  const base = normalizeUsername(discordUsername) || `user_${discordId.slice(-6)}`;
  let candidate = base.length >= 3 ? base : `cdr_${base}`;

  let intento = 0;
  while (intento < 20) {
    const { data: taken } = await supabase
      .from("bot_users")
      .select("id")
      .ilike("username", candidate)
      .maybeSingle();

    if (!taken) break;
    intento += 1;
    candidate = `${base.slice(0, 18)}_${discordId.slice(-4)}${intento > 1 ? intento : ""}`;
  }

  const { data: created, error: insErr } = await supabase
    .from("bot_users")
    .insert({
      username: candidate,
      password_hash: null,
      discord_id: discordId,
      discord_username: discordUsername,
      avatar_url: avatarUrl,
      role: "common"
    })
    .select("id, username, discord_id, avatar_url, banner_url, bio, role")
    .single();

  if (insErr) throw insErr;

  const token = await crearSesion(created.id);
  return { token, user: enriquecerUsuario(created, 0) };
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
    .select("id, username, discord_id, avatar_url, banner_url, bio, role")
    .eq("id", session.user_id)
    .maybeSingle();

  if (!user) return null;
  const purchases = await calcularProgresoVIP(user.id);
  return enriquecerUsuario(user, purchases);
}

export async function cerrarSesion(token) {
  if (!token) return;
  await supabase.from("bot_sessions").delete().eq("token_hash", hashToken(token));
}

export async function actualizarBannerUsuario(userId, bannerUrl) {
  const { data, error } = await supabase
    .from("bot_users")
    .update({ banner_url: bannerUrl || null })
    .eq("id", userId)
    .select("id, username, discord_id, avatar_url, banner_url, bio, role")
    .single();

  if (error) throw new Error(error.message);
  const purchases = await calcularProgresoVIP(userId);
  return enriquecerUsuario(data, purchases);
}

export async function actualizarBioUsuario(userId, bioRaw) {
  const bio = String(bioRaw ?? "")
    .replace(/\r\n/g, "\n")
    .trim()
    .slice(0, 200);

  const { data, error } = await supabase
    .from("bot_users")
    .update({ bio })
    .eq("id", userId)
    .select("id, username, discord_id, avatar_url, banner_url, bio, role")
    .single();

  if (error) throw new Error(error.message);
  const purchases = await calcularProgresoVIP(userId);
  return enriquecerUsuario(data, purchases);
}

export async function subirBannerASupabase({ userId, buffer, mimeType, ext }) {
  const filePath = `${userId}/${Date.now()}.${ext}`;
  const { error: uploadErr } = await supabase.storage
    .from("profile-banners")
    .upload(filePath, buffer, {
      contentType: mimeType,
      upsert: true
    });

  if (uploadErr) throw new Error(uploadErr.message);

  const { data } = supabase.storage
    .from("profile-banners")
    .getPublicUrl(filePath);

  return data.publicUrl;
}

export async function actualizarUsernameLocal(userId, nuevoUsernameRaw) {
  const { data: user, error: findErr } = await supabase
    .from("bot_users")
    .select("id, username, discord_id, role")
    .eq("id", userId)
    .maybeSingle();

  if (findErr || !user) throw new Error("Usuario no encontrado.");
  if (user.discord_id) {
    throw new Error("Las cuentas vinculadas con Discord no pueden cambiar su usuario aquí.");
  }

  if (/\s/.test(String(nuevoUsernameRaw || "").trim())) {
    throw new Error("El usuario no puede contener espacios.");
  }

  const userClean = normalizeUsername(nuevoUsernameRaw);
  if (userClean.length < 3 || userClean.length > 24) {
    throw new Error("El usuario debe tener entre 3 y 24 caracteres.");
  }
  if (userClean === user.username.toLowerCase()) {
    throw new Error("El nuevo usuario es igual al actual.");
  }

  const { data: existente } = await supabase
    .from("bot_users")
    .select("id")
    .ilike("username", userClean)
    .neq("id", userId)
    .maybeSingle();

  if (existente) {
    throw new Error("Ese nombre de usuario ya está en uso.");
  }

  const { data: updated, error } = await supabase
    .from("bot_users")
    .update({ username: userClean })
    .eq("id", userId)
    .select("id, username, discord_id, avatar_url, banner_url, bio, role")
    .single();

  if (error) {
    if (error.code === "23505") throw new Error("Ese nombre de usuario ya está en uso.");
    throw new Error(error.message);
  }

  const purchases = await calcularProgresoVIP(userId);
  return enriquecerUsuario(updated, purchases);
}

export async function actualizarPasswordLocal(userId, currentPassword, newPassword) {
  const { data: user, error: findErr } = await supabase
    .from("bot_users")
    .select("id, discord_id, password_hash")
    .eq("id", userId)
    .maybeSingle();

  if (findErr || !user) throw new Error("Usuario no encontrado.");
  if (user.discord_id) {
    throw new Error("Las cuentas vinculadas con Discord no usan contraseña local.");
  }

  if (!verifyPassword(String(currentPassword || ""), user.password_hash)) {
    throw new Error("La contraseña actual es incorrecta.");
  }

  const pass = String(newPassword || "");
  if (pass.length < 6 || !/[A-Z]/.test(pass) || !/\d/.test(pass)) {
    throw new Error("La nueva contraseña requiere mínimo 6 caracteres, 1 mayúscula y 1 número.");
  }

  const passwordHash = hashPassword(pass);
  const { error } = await supabase
    .from("bot_users")
    .update({ password_hash: passwordHash })
    .eq("id", userId);

  if (error) throw new Error(error.message);
  return { ok: true };
}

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

export async function listarUsuariosAdmin() {
  const { data: users, error } = await supabase
    .from("bot_users")
    .select("id, username, discord_username, role, avatar_url, banner_url, bio, created_at")
    .order("created_at", { ascending: false });

  if (error) throw new Error(error.message);

  const { data: subs } = await supabase
    .from("bot_subscriptions")
    .select("user_id, status")
    .in("status", ["active", "expired"]);

  const conteo = {};
  for (const s of subs || []) {
    if (s.user_id) conteo[s.user_id] = (conteo[s.user_id] || 0) + 1;
  }

  return (users || []).map((u) => {
    const isOwner = esCuentaOwner(u);
    const purchases = conteo[u.id] || 0;
    const role = isOwner ? "owner" : (u.role || "common");
    const isAutoVip = role === "common" && purchases >= 3;
    return {
      ...u,
      role,
      is_owner: isOwner,
      purchases,
      effective_role: isAutoVip ? "vip" : role
    };
  });
}

export async function actualizarRolUsuario(targetUserId, newRole, actorUser = null) {
  if (!["common", "vip", "admin"].includes(newRole)) {
    throw new Error("Rol inválido.");
  }

  const { data: target, error: findErr } = await supabase
    .from("bot_users")
    .select("id, username, role")
    .eq("id", targetUserId)
    .maybeSingle();

  if (findErr || !target) {
    throw new Error("Usuario no encontrado.");
  }

  // Blindaje absoluto del Dueño/Owner (@xrojas4878)
  if (esCuentaOwner(target)) {
    throw new Error("No se puede cambiar el rol del Dueño (Owner).");
  }

  // Solo el Owner puede otorgar o quitar el rol ADMIN
  const actorEsOwner = esCuentaOwner(actorUser);
  if (!actorEsOwner && (newRole === "admin" || target.role === "admin")) {
    throw new Error("Solo el Dueño (Owner) puede asignar o modificar administradores.");
  }

  const { data, error } = await supabase
    .from("bot_users")
    .update({ role: newRole })
    .eq("id", targetUserId)
    .select("id, username, role")
    .single();

  if (error) throw new Error(error.message);
  return data;
}

export async function crearUsuarioAdmin({ username, password, role = "common" }, actorUser = null) {
  if (/\s/.test(String(username || "").trim())) {
    throw new Error("El usuario no puede contener espacios.");
  }
  const userClean = normalizeUsername(username);
  if (userClean.length < 3 || userClean.length > 24) {
    throw new Error("El usuario debe tener entre 3 y 24 caracteres.");
  }
  const pass = String(password || "");
  if (pass.length < 6) {
    throw new Error("La contraseña debe tener mínimo 6 caracteres.");
  }
  if (!["common", "vip", "admin"].includes(role)) {
    throw new Error("Rol inválido.");
  }
  if (role === "admin" && !esCuentaOwner(actorUser)) {
    throw new Error("Solo el Dueño (Owner) puede crear cuentas de administrador.");
  }

  const { data: existente } = await supabase
    .from("bot_users")
    .select("id")
    .ilike("username", userClean)
    .maybeSingle();

  if (existente) {
    throw new Error("Ese usuario ya está registrado. Elige otro nombre.");
  }

  const passwordHash = hashPassword(pass);
  const { data: user, error } = await supabase
    .from("bot_users")
    .insert({ username: userClean, password_hash: passwordHash, role })
    .select("id, username, role, created_at")
    .single();

  if (error) {
    if (error.code === "23505") {
      throw new Error("Ese usuario ya está registrado. Elige otro nombre.");
    }
    throw new Error(error.message);
  }
  return { ...user, purchases: 0, is_owner: false, effective_role: role };
}

export async function eliminarUsuarioAdmin(targetUserId, actorUser = null) {
  const { data: target, error: findErr } = await supabase
    .from("bot_users")
    .select("id, username, role")
    .eq("id", targetUserId)
    .maybeSingle();

  if (findErr || !target) {
    throw new Error("Usuario no encontrado.");
  }

  if (esCuentaOwner(target)) {
    throw new Error("No se puede eliminar la cuenta del Dueño (Owner).");
  }

  if (target.role === "admin" && !esCuentaOwner(actorUser)) {
    throw new Error("Solo el Dueño (Owner) puede eliminar administradores.");
  }

  const { error } = await supabase
    .from("bot_users")
    .delete()
    .eq("id", targetUserId);

  if (error) throw new Error(error.message);
  return { ok: true };
}

export async function registrarVisita({ userId = null, username = null, page = "/" }) {
  await supabase.from("web_visits").insert({
    user_id: userId,
    username: username || null,
    page: String(page || "/").slice(0, 120)
  });
}

export async function obtenerStatsVisitas() {
  const desde = new Date(Date.now() - 29 * 86400000);
  desde.setHours(0, 0, 0, 0);

  const { data: recientes, error } = await supabase
    .from("web_visits")
    .select("id, username, page, created_at")
    .gte("created_at", desde.toISOString())
    .order("created_at", { ascending: false })
    .limit(1000);

  if (error) throw new Error(error.message);

  const diasMap = new Map();
  for (let i = 29; i >= 0; i--) {
    const d = new Date(Date.now() - i * 86400000);
    const key = d.toISOString().slice(0, 10);
    const label = d.toLocaleDateString("es-DO", { weekday: "short", day: "numeric" });
    diasMap.set(key, { date: key, label, count: 0 });
  }

  for (const v of recientes || []) {
    const key = String(v.created_at || "").slice(0, 10);
    if (diasMap.has(key)) {
      diasMap.get(key).count += 1;
    }
  }

  const { count: totalVisitas } = await supabase
    .from("web_visits")
    .select("id", { count: "exact", head: true });

  return {
    total: totalVisitas || 0,
    days: Array.from(diasMap.values()),
    recent: (recientes || []).slice(0, 20)
  };
}