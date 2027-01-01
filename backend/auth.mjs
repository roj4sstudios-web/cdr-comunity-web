import crypto from "node:crypto";
import { createClient } from "@supabase/supabase-js";
import { descifrarKey } from "./crypto-key.mjs";

const supabase = createClient(
  process.env.SUPABASE_URL,
  process.env.SUPABASE_SERVICE_ROLE_KEY
);

const OWNER_USERNAMES = new Set(["xrojas4878"]);
const SESSION_TTL_MS = 30 * 24 * 60 * 60 * 1000;

function normalizeUsername(raw) {
  return String(raw || "")
    .trim()
    .replace(/^@+/, "")
    .replace(/\s+/g, "")
    .replace(/[^a-zA-Z0-9._-]/g, "");
}

function hashPassword(password) {
  const salt = crypto.randomBytes(16).toString("hex");
  const hash = crypto.scryptSync(password, salt, 64).toString("hex");
  return `${salt}:${hash}`;
}

function verifyPassword(password, stored) {
  if (!stored || !stored.includes(":")) return false;
  const [salt, originalHex] = stored.split(":");
  const hashBuf = crypto.scryptSync(password, salt, 64);
  const origBuf = Buffer.from(originalHex, "hex");
  if (hashBuf.length !== origBuf.length) return false;
  return crypto.timingSafeEqual(hashBuf, origBuf);
}

function esOwnerUser(user) {
  if (!user) return false;
  return (
    user.role === "owner" ||
    OWNER_USERNAMES.has(String(user.username || "").trim().toLowerCase())
  );
}

function enriquecerUsuario(user, purchases = 0) {
  if (!user) return null;
  const isOwner = esOwnerUser(user);
  const role = isOwner ? "owner" : user.role || "common";
  const totalPurchases = Number(purchases || 0);
  const effective_role =
    role === "common" && totalPurchases >= 3 ? "vip" : role;

  return {
    id: user.id,
    username: user.username,
    discord_id: user.discord_id || null,
    google_id: user.google_id || null,
    avatar_url: user.avatar_url || null,
    banner_url: user.banner_url || null,
    bio: user.bio || "",
    role,
    effective_role,
    is_owner: isOwner,
    purchases: totalPurchases
  };
}

export async function calcularProgresoVIP(userId) {
  const [{ count: botCount }, { count: accCount }] = await Promise.all([
    supabase
      .from("bot_subscriptions")
      .select("id", { count: "exact", head: true })
      .eq("user_id", userId)
      .in("status", ["active", "expired"]),
    supabase
      .from("account_purchases")
      .select("id", { count: "exact", head: true })
      .eq("user_id", userId)
  ]);

  return Number(botCount || 0) + Number(accCount || 0);
}

export async function crearSesion(userId) {
  const token = crypto.randomBytes(32).toString("hex");
  const tokenHash = crypto.createHash("sha256").update(token).digest("hex");
  const expiresAt = new Date(Date.now() + SESSION_TTL_MS).toISOString();

  const { error } = await supabase.from("bot_sessions").insert({
    user_id: userId,
    token_hash: tokenHash,
    expires_at: expiresAt
  });
  if (error) throw error;
  return token;
}

export async function cerrarSesion(token) {
  if (!token) return;
  const tokenHash = crypto.createHash("sha256").update(token).digest("hex");
  await supabase.from("bot_sessions").delete().eq("token_hash", tokenHash);
}

export async function obtenerUsuarioPorToken(token) {
  if (!token) return null;
  const tokenHash = crypto.createHash("sha256").update(token).digest("hex");

  const { data: session } = await supabase
    .from("bot_sessions")
    .select("user_id, expires_at")
    .eq("token_hash", tokenHash)
    .maybeSingle();

  if (!session) return null;
  if (new Date(session.expires_at).getTime() < Date.now()) {
    await supabase.from("bot_sessions").delete().eq("token_hash", tokenHash);
    return null;
  }

  const { data: user } = await supabase
    .from("bot_users")
    .select("id, username, discord_id, google_id, avatar_url, banner_url, bio, role")
    .eq("id", session.user_id)
    .maybeSingle();

  if (!user) return null;
  const purchases = await calcularProgresoVIP(user.id);
  return enriquecerUsuario(user, purchases);
}

export async function registrarUsuario(rawUsername, password) {
  const username = normalizeUsername(rawUsername);
  if (username.length < 3 || username.length > 24) {
    throw new Error("El usuario debe tener entre 3 y 24 caracteres.");
  }
  if (!password || String(password).length < 6) {
    throw new Error("La contraseña debe tener al menos 6 caracteres.");
  }

  const { data: existing } = await supabase
    .from("bot_users")
    .select("id")
    .ilike("username", username)
    .maybeSingle();

  if (existing) throw new Error("Ese nombre de usuario ya está en uso.");

  const { data: created, error } = await supabase
    .from("bot_users")
    .insert({
      username,
      password_hash: hashPassword(String(password)),
      role: "common"
    })
    .select("id, username, discord_id, google_id, avatar_url, banner_url, bio, role")
    .single();

  if (error) throw error;
  const token = await crearSesion(created.id);
  return { token, user: enriquecerUsuario(created, 0) };
}

export async function loginUsuario(rawUsername, password) {
  const username = normalizeUsername(rawUsername);
  if (!username || !password) {
    throw new Error("Debes ingresar usuario y contraseña.");
  }

  const { data: user } = await supabase
    .from("bot_users")
    .select("id, username, password_hash, discord_id, google_id, avatar_url, banner_url, bio, role")
    .ilike("username", username)
    .maybeSingle();

  if (!user || !verifyPassword(String(password), user.password_hash)) {
    throw new Error("Usuario o contraseña incorrectos.");
  }

  const purchases = await calcularProgresoVIP(user.id);
  const token = await crearSesion(user.id);
  return { token, user: enriquecerUsuario(user, purchases) };
}

export async function loginORegistrarConDiscord({ discordId, discordUsername, avatarUrl }) {
  const { data: existing, error: findErr } = await supabase
    .from("bot_users")
    .select("id, username, discord_id, google_id, avatar_url, banner_url, bio, role")
    .eq("discord_id", discordId)
    .maybeSingle();

  if (findErr) throw findErr;

  if (existing) {
    const { data: updated, error: updErr } = await supabase
      .from("bot_users")
      .update({
        discord_username: discordUsername,
        avatar_url: avatarUrl || existing.avatar_url || null
      })
      .eq("id", existing.id)
      .select("id, username, discord_id, google_id, avatar_url, banner_url, bio, role")
      .single();

    if (updErr) throw updErr;
    const purchases = await calcularProgresoVIP(updated.id);
    const token = await crearSesion(updated.id);
    return { token, user: enriquecerUsuario(updated, purchases) };
  }

  const base = normalizeUsername(discordUsername) || `d_${discordId.slice(-6)}`;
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
      avatar_url: avatarUrl || null,
      role: "common"
    })
    .select("id, username, discord_id, google_id, avatar_url, banner_url, bio, role")
    .single();

  if (insErr) throw insErr;
  const token = await crearSesion(created.id);
  return { token, user: enriquecerUsuario(created, 0) };
}

export async function loginORegistrarConGoogle({ googleId, email, name, avatarUrl }) {
  const { data: existing, error: findErr } = await supabase
    .from("bot_users")
    .select("id, username, discord_id, google_id, avatar_url, banner_url, bio, role")
    .eq("google_id", googleId)
    .maybeSingle();

  if (findErr) throw findErr;

  if (existing) {
    const { data: updated, error: updErr } = await supabase
      .from("bot_users")
      .update({
        google_email: email || null,
        avatar_url: existing.avatar_url || avatarUrl || null
      })
      .eq("id", existing.id)
      .select("id, username, discord_id, google_id, avatar_url, banner_url, bio, role")
      .single();

    if (updErr) throw updErr;
    const purchases = await calcularProgresoVIP(updated.id);
    const token = await crearSesion(updated.id);
    return { token, user: enriquecerUsuario(updated, purchases) };
  }

  const base = normalizeUsername(name || (email ? email.split("@")[0] : "")) || `g_${googleId.slice(-6)}`;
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
    candidate = `${base.slice(0, 18)}_${googleId.slice(-4)}${intento > 1 ? intento : ""}`;
  }

  const { data: created, error: insErr } = await supabase
    .from("bot_users")
    .insert({
      username: candidate,
      password_hash: null,
      google_id: googleId,
      google_email: email || null,
      avatar_url: avatarUrl || null,
      role: "common"
    })
    .select("id, username, discord_id, google_id, avatar_url, banner_url, bio, role")
    .single();

  if (insErr) throw insErr;
  const token = await crearSesion(created.id);
  return { token, user: enriquecerUsuario(created, 0) };
}

export async function subirBannerASupabase({ userId, buffer, mimeType, ext }) {
  const path = `banners/${userId}-${Date.now()}.${ext}`;
  const { error } = await supabase.storage
    .from("profile-banners")
    .upload(path, buffer, { contentType: mimeType, upsert: true });
  if (error) throw error;
  const { data } = supabase.storage.from("profile-banners").getPublicUrl(path);
  return data.publicUrl;
}

export async function actualizarBannerUsuario(userId, bannerUrl) {
  const { data, error } = await supabase
    .from("bot_users")
    .update({ banner_url: bannerUrl || null })
    .eq("id", userId)
    .select("id, username, discord_id, google_id, avatar_url, banner_url, bio, role")
    .single();
  if (error) throw error;
  const purchases = await calcularProgresoVIP(userId);
  return enriquecerUsuario(data, purchases);
}

export async function subirAvatarASupabase({ userId, buffer, mimeType, ext }) {
  const path = `avatars/${userId}-${Date.now()}.${ext}`;
  const { error } = await supabase.storage
    .from("profile-banners")
    .upload(path, buffer, { contentType: mimeType, upsert: true });
  if (error) throw error;
  const { data } = supabase.storage.from("profile-banners").getPublicUrl(path);
  return data.publicUrl;
}

export async function actualizarAvatarUsuario(userId, avatarUrl) {
  const { data, error } = await supabase
    .from("bot_users")
    .update({ avatar_url: avatarUrl || null })
    .eq("id", userId)
    .select("id, username, discord_id, google_id, avatar_url, banner_url, bio, role")
    .single();
  if (error) throw error;
  const purchases = await calcularProgresoVIP(userId);
  return enriquecerUsuario(data, purchases);
}

export async function actualizarBioUsuario(userId, bio) {
  const { data, error } = await supabase
    .from("bot_users")
    .update({ bio: String(bio || "").trim().slice(0, 200) })
    .eq("id", userId)
    .select("id, username, discord_id, google_id, avatar_url, banner_url, bio, role")
    .single();
  if (error) throw error;
  const purchases = await calcularProgresoVIP(userId);
  return enriquecerUsuario(data, purchases);
}

export async function actualizarUsernameLocal(userId, rawUsername) {
  const username = normalizeUsername(rawUsername);
  if (username.length < 3 || username.length > 24) {
    throw new Error("El usuario debe tener entre 3 y 24 caracteres.");
  }

  const { data: taken } = await supabase
    .from("bot_users")
    .select("id")
    .ilike("username", username)
    .neq("id", userId)
    .maybeSingle();

  if (taken) throw new Error("Ese nombre de usuario ya está en uso.");

  const { data, error } = await supabase
    .from("bot_users")
    .update({ username })
    .eq("id", userId)
    .select("id, username, discord_id, google_id, avatar_url, banner_url, bio, role")
    .single();
  if (error) throw error;
  const purchases = await calcularProgresoVIP(userId);
  return enriquecerUsuario(data, purchases);
}

export async function actualizarPasswordLocal(userId, currentPassword, newPassword) {
  if (!newPassword || String(newPassword).length < 6) {
    throw new Error("La nueva contraseña debe tener al menos 6 caracteres.");
  }

  const { data: user } = await supabase
    .from("bot_users")
    .select("id, password_hash")
    .eq("id", userId)
    .maybeSingle();

  if (!user || !verifyPassword(String(currentPassword || ""), user.password_hash)) {
    throw new Error("La contraseña actual es incorrecta.");
  }

  const { error } = await supabase
    .from("bot_users")
    .update({ password_hash: hashPassword(String(newPassword)) })
    .eq("id", userId);
  if (error) throw error;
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
    full_key: row.key_encrypted ? descifrarKey(row.key_encrypted) : null,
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
    full_key: row.key_encrypted ? descifrarKey(row.key_encrypted) : null,
    status: row.status,
    payment_provider: row.payment_provider,
    expires_at: row.expires_at,
    created_at: row.created_at
  };
}

export async function listarUsuariosAdmin() {
  const { data: users, error } = await supabase
    .from("bot_users")
    .select("id, username, discord_id, google_id, avatar_url, banner_url, bio, role, created_at")
    .order("created_at", { ascending: false });

  if (error) throw new Error(error.message);

  const enriquecidos = await Promise.all(
    (users || []).map(async (u) => {
      const purchases = await calcularProgresoVIP(u.id);
      return enriquecerUsuario(u, purchases);
    })
  );
  return enriquecidos;
}

export async function actualizarRolUsuario(targetId, role, actorUser = null) {
  const allowed = ["common", "vip", "admin"];
  if (!allowed.includes(role)) {
    throw new Error("Rol inválido.");
  }

  const { data: target } = await supabase
    .from("bot_users")
    .select("id, username, role")
    .eq("id", targetId)
    .maybeSingle();

  if (!target) throw new Error("Usuario no encontrado.");
  if (esOwnerUser(target)) {
    throw new Error("No se puede cambiar el rol de la cuenta del Dueño.");
  }

  const actorEsOwner = esOwnerUser(actorUser);
  if (!actorEsOwner && (role === "admin" || target.role === "admin")) {
    throw new Error("Solo el Dueño (Owner) puede asignar o modificar administradores.");
  }

  const { data: updated, error } = await supabase
    .from("bot_users")
    .update({ role })
    .eq("id", targetId)
    .select("id, username, discord_id, google_id, avatar_url, banner_url, bio, role")
    .single();

  if (error) throw new Error(error.message);
  const purchases = await calcularProgresoVIP(updated.id);
  return enriquecerUsuario(updated, purchases);
}

export async function crearUsuarioAdmin({ username, password, role = "common" }, actorUser = null) {
  const allowed = ["common", "vip", "admin"];
  const safeRole = allowed.includes(role) ? role : "common";
  if (safeRole === "admin" && !esOwnerUser(actorUser)) {
    throw new Error("Solo el Dueño (Owner) puede crear cuentas de administrador.");
  }

  const result = await registrarUsuario(username, password);
  if (safeRole !== "common") {
    const { data: updated } = await supabase
      .from("bot_users")
      .update({ role: safeRole })
      .eq("id", result.user.id)
      .select("id, username, discord_id, google_id, avatar_url, banner_url, bio, role")
      .single();
    if (updated) return enriquecerUsuario(updated, 0);
  }
  return result.user;
}

export async function eliminarUsuarioAdmin(targetId, actorUser = null) {
  const { data: target } = await supabase
    .from("bot_users")
    .select("id, username, role")
    .eq("id", targetId)
    .maybeSingle();

  if (!target) throw new Error("Usuario no encontrado.");
  if (esOwnerUser(target)) {
    throw new Error("No se puede eliminar la cuenta del Dueño.");
  }
  if (target.role === "admin" && !esOwnerUser(actorUser)) {
    throw new Error("Solo el Dueño (Owner) puede eliminar administradores.");
  }

  const { error } = await supabase.from("bot_users").delete().eq("id", targetId);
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
  for (let i = 29; i >= 0; i -= 1) {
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
    total: Number(totalVisitas || 0),
    days: Array.from(diasMap.values()),
    recent: (recientes || []).slice(0, 40)
  };
}

// === COMPRAS DE CUENTAS (ADMIN) ===
export async function registrarCompraCuentaAdmin({
  userId,
  accountName,
  region,
  accountValue,
  priceUsd,
  admin
}) {
  const nombre = String(accountName || "").trim();
  const reg = String(region || "").trim();
  const val = String(accountValue || "").trim();
  const precio = Number(priceUsd);

  if (!userId) throw new Error("Debes seleccionar un usuario comprador.");
  if (!nombre) throw new Error("Escribe el nombre o descripción de la cuenta.");
  if (!reg) throw new Error("Escribe la región de la cuenta.");
  if (!val) throw new Error("Escribe el valor de la cuenta.");
  if (!Number.isFinite(precio) || precio <= 0) {
    throw new Error("El precio debe ser un número mayor a 0.");
  }

  const { data: user, error: uErr } = await supabase
    .from("bot_users")
    .select("id, username, role")
    .eq("id", userId)
    .maybeSingle();

  if (uErr || !user) throw new Error("Usuario comprador no encontrado.");

  const { data: created, error: insErr } = await supabase
    .from("account_purchases")
    .insert({
      user_id: user.id,
      account_name: nombre,
      region: reg,
      account_value: val,
      price_usd: precio,
      created_by: admin?.username || "admin"
    })
    .select("id, user_id, account_name, region, account_value, price_usd, created_by, created_at")
    .single();

  if (insErr) throw insErr;

  const purchases = await calcularProgresoVIP(user.id);
  return {
    purchase: { ...created, username: user.username },
    purchases,
    became_vip: user.role === "common" && purchases >= 3
  };
}

export async function listarComprasCuentasAdmin(limit = 50) {
  const { data, error } = await supabase
    .from("account_purchases")
    .select("id, user_id, account_name, region, account_value, price_usd, created_by, created_at, bot_users(username)")
    .order("created_at", { ascending: false })
    .limit(limit);

  if (error) throw error;
  return (data || []).map((row) => ({
    ...row,
    username: row.bot_users?.username || "usuario"
  }));
}

export async function listarComprasCuentasUsuario(userId) {
  const { data, error } = await supabase
    .from("account_purchases")
    .select("id, account_name, region, account_value, price_usd, created_at")
    .eq("user_id", userId)
    .order("created_at", { ascending: false });

  if (error) throw error;
  return data || [];
}

export async function eliminarCompraCuentaAdmin(purchaseId) {
  const { data: row, error: findErr } = await supabase
    .from("account_purchases")
    .select("id, account_name, user_id, bot_users(username)")
    .eq("id", purchaseId)
    .maybeSingle();

  if (findErr || !row) throw new Error("Registro de cuenta no encontrado.");

  const { error: delErr } = await supabase
    .from("account_purchases")
    .delete()
    .eq("id", purchaseId);

  if (delErr) throw delErr;
  return {
    id: row.id,
    account_name: row.account_name,
    username: row.bot_users?.username || "usuario"
  };
}