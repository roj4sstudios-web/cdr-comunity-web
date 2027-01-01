import crypto from "node:crypto";
import express from "express";
import cors from "cors";
import {
  registrarUsuario,
  loginUsuario,
  loginORegistrarConDiscord,
  loginORegistrarConGoogle,
  obtenerUsuarioPorToken,
  actualizarBannerUsuario,
  actualizarAvatarUsuario,
  actualizarBioUsuario,
  subirBannerASupabase,
  subirAvatarASupabase,
  actualizarUsernameLocal,
  actualizarPasswordLocal,
  cerrarSesion,
  obtenerHistorialUsuario,
  obtenerSuscripcionDeUsuario,
  listarUsuariosAdmin,
  actualizarRolUsuario,
  crearUsuarioAdmin,
  eliminarUsuarioAdmin,
  registrarVisita,
  obtenerStatsVisitas,
  registrarCompraCuentaAdmin,
  listarComprasCuentasAdmin,
  listarComprasCuentasUsuario,
  eliminarCompraCuentaAdmin
} from "./auth.mjs";
import {
  crearSolicitudZelle,
  aprobarSolicitudZelle
} from "./providers/zelle.mjs";
import {
  crearOrdenPayPal,
  capturarOrdenPayPal
} from "./providers/paypal.mjs";
import {
  obtenerPrecios,
  actualizarPrecioAdmin,
  obtenerRegistroCambios,
  registrarCambioAdmin
} from "./admin-config.mjs";
import {
  obtenerResumenAmigos,
  buscarUsuariosParaAgregar,
  enviarSolicitudAmistad,
  aceptarSolicitudAmistad,
  eliminarRelacionAmistad
} from "./friends.mjs";

const app = express();
const oauthStates = new Map();

async function calcularPrecioServidor(planCode, monthsQtyRaw) {
  const precios = await obtenerPrecios();
  if (planCode === "weekly") {
    return { plan_code: "weekly", months_qty: 0, amount_usd: precios.weekly.amount_usd };
  }
  if (planCode === "quarterly") {
    return { plan_code: "quarterly", months_qty: 3, amount_usd: precios.quarterly.amount_usd };
  }
  if (planCode === "monthly") {
    const meses = Math.floor(Number(monthsQtyRaw));
    if (!Number.isFinite(meses) || meses < 1 || meses > 24) {
      throw new Error("Cantidad de meses inválida (1 a 24).");
    }
    return {
      plan_code: "monthly",
      months_qty: meses,
      amount_usd: meses * precios.monthly.amount_usd
    };
  }
  throw new Error("Plan inválido.");
}

function esAdminValido(req) {
  const expected = String(process.env.ADMIN_API_KEY || "");
  const received = String(req.headers["x-admin-key"] || "");
  if (!expected || !received) return false;
  const a = Buffer.from(expected, "utf8");
  const b = Buffer.from(received, "utf8");
  if (a.length !== b.length) return false;
  return crypto.timingSafeEqual(a, b);
}

function crearOAuthState() {
  const state = crypto.randomBytes(16).toString("hex");
  oauthStates.set(state, Date.now() + 10 * 60 * 1000);
  return state;
}

function validarOAuthState(state) {
  const exp = oauthStates.get(state);
  if (!exp) return false;
  oauthStates.delete(state);
  return Date.now() <= exp;
}

function leerBearer(req) {
  const auth = String(req.headers.authorization || "");
  return auth.startsWith("Bearer ") ? auth.slice(7).trim() : "";
}

const allowedOrigins = (
  process.env.CORS_ORIGINS ||
  "http://localhost:5500,http://127.0.0.1:5500,http://localhost:3000,http://127.0.0.1:3000"
)
  .split(",")
  .map((s) => s.trim())
  .filter(Boolean);

app.use(
  cors({
    origin(origin, cb) {
      if (!origin || allowedOrigins.includes(origin)) return cb(null, true);
      return cb(new Error("Origen no permitido por CORS"));
    }
  })
);

app.use(express.json({ limit: "15mb" }));

app.get("/api/health", (_req, res) => {
  res.json({ ok: true });
});

// ---- PRECIOS PÚBLICOS ----
app.get("/api/prices", async (_req, res) => {
  try {
    const prices = await obtenerPrecios();
    return res.json({ prices });
  } catch (err) {
    return res.status(500).json({ error: err.message });
  }
});

// ---- AUTH DISCORD OAUTH2 ----
app.get("/api/auth/discord", (_req, res) => {
  const clientId = process.env.DISCORD_CLIENT_ID;
  const redirectUri = process.env.DISCORD_REDIRECT_URI;
  if (!clientId || !redirectUri) {
    return res.status(500).send("Falta configurar DISCORD_CLIENT_ID o DISCORD_REDIRECT_URI.");
  }

  const state = crearOAuthState();
  const params = new URLSearchParams({
    client_id: clientId,
    redirect_uri: redirectUri,
    response_type: "code",
    scope: "identify",
    state
  });

  return res.redirect(`https://discord.com/oauth2/authorize?${params.toString()}`);
});

app.get("/api/auth/discord/callback", async (req, res) => {
  const frontendUrl = process.env.FRONTEND_URL || "http://localhost:5500";
  const { code, state, error } = req.query;

  if (error || !code || !state || !validarOAuthState(String(state))) {
    return res.redirect(`${frontendUrl}/?auth_error=discord_cancelado`);
  }

  try {
    const tokenRes = await fetch("https://discord.com/api/oauth2/token", {
      method: "POST",
      headers: { "Content-Type": "application/x-www-form-urlencoded" },
      body: new URLSearchParams({
        client_id: process.env.DISCORD_CLIENT_ID,
        client_secret: process.env.DISCORD_CLIENT_SECRET,
        grant_type: "authorization_code",
        code: String(code),
        redirect_uri: process.env.DISCORD_REDIRECT_URI
      })
    });

    const tokenData = await tokenRes.json();
    if (!tokenRes.ok || !tokenData.access_token) {
      return res.redirect(`${frontendUrl}/?auth_error=discord_token`);
    }

    const userRes = await fetch("https://discord.com/api/users/@me", {
      headers: { Authorization: `Bearer ${tokenData.access_token}` }
    });
    const discordUser = await userRes.json();
    if (!userRes.ok || !discordUser.id) {
      return res.redirect(`${frontendUrl}/?auth_error=discord_perfil`);
    }

    const avatarUrl = discordUser.avatar
      ? `https://cdn.discordapp.com/avatars/${discordUser.id}/${discordUser.avatar}.png`
      : null;

    const { token } = await loginORegistrarConDiscord({
      discordId: String(discordUser.id),
      discordUsername: String(discordUser.username || discordUser.global_name || "usuario"),
      avatarUrl
    });

    return res.redirect(`${frontendUrl}/?auth_token=${encodeURIComponent(token)}`);
  } catch (err) {
    console.error("Error en OAuth2 Discord:", err);
    return res.redirect(`${frontendUrl}/?auth_error=discord_servidor`);
  }
});

// ---- AUTH GOOGLE OAUTH2 ----
app.get("/api/auth/google", (_req, res) => {
  const clientId = process.env.GOOGLE_CLIENT_ID;
  const redirectUri = process.env.GOOGLE_REDIRECT_URI;
  if (!clientId || !redirectUri) {
    return res.status(500).send("Falta configurar GOOGLE_CLIENT_ID o GOOGLE_REDIRECT_URI.");
  }

  const state = crearOAuthState();
  const params = new URLSearchParams({
    client_id: clientId,
    redirect_uri: redirectUri,
    response_type: "code",
    scope: "openid email profile",
    access_type: "offline",
    prompt: "select_account",
    state
  });

  return res.redirect(`https://accounts.google.com/o/oauth2/v2/auth?${params.toString()}`);
});

app.get("/api/auth/google/callback", async (req, res) => {
  const frontendUrl = process.env.FRONTEND_URL || "http://localhost:5500";
  const { code, state, error } = req.query;

  if (error || !code || !state || !validarOAuthState(String(state))) {
    return res.redirect(`${frontendUrl}/?auth_error=google_cancelado`);
  }

  try {
    const tokenRes = await fetch("https://oauth2.googleapis.com/token", {
      method: "POST",
      headers: { "Content-Type": "application/x-www-form-urlencoded" },
      body: new URLSearchParams({
        code: String(code),
        client_id: process.env.GOOGLE_CLIENT_ID,
        client_secret: process.env.GOOGLE_CLIENT_SECRET,
        redirect_uri: process.env.GOOGLE_REDIRECT_URI,
        grant_type: "authorization_code"
      })
    });

    const tokenData = await tokenRes.json();
    if (!tokenRes.ok || !tokenData.access_token) {
      return res.redirect(`${frontendUrl}/?auth_error=google_token`);
    }

    const userRes = await fetch("https://openidconnect.googleapis.com/v1/userinfo", {
      headers: { Authorization: `Bearer ${tokenData.access_token}` }
    });
    const googleUser = await userRes.json();
    if (!userRes.ok || !googleUser.sub) {
      return res.redirect(`${frontendUrl}/?auth_error=google_perfil`);
    }

    const { token } = await loginORegistrarConGoogle({
      googleId: String(googleUser.sub),
      email: googleUser.email ? String(googleUser.email) : null,
      name: String(googleUser.name || googleUser.given_name || "usuario"),
      avatarUrl: googleUser.picture ? String(googleUser.picture) : null
    });

    return res.redirect(`${frontendUrl}/?auth_token=${encodeURIComponent(token)}`);
  } catch (err) {
    console.error("Error en OAuth2 Google:", err);
    return res.redirect(`${frontendUrl}/?auth_error=google_servidor`);
  }
});

// ---- AUTH CLÁSICO ----
app.post("/api/auth/register", async (req, res) => {
  try {
    const { username, password } = req.body || {};
    const result = await registrarUsuario(username, password);
    return res.status(201).json(result);
  } catch (err) {
    return res.status(400).json({ error: err.message || "No se pudo registrar." });
  }
});

app.post("/api/auth/login", async (req, res) => {
  try {
    const { username, password } = req.body || {};
    const result = await loginUsuario(username, password);
    return res.json(result);
  } catch (err) {
    return res.status(401).json({ error: err.message || "Credenciales inválidas." });
  }
});

app.post("/api/auth/logout", async (req, res) => {
  await cerrarSesion(leerBearer(req));
  return res.json({ ok: true });
});

app.get("/api/auth/me", async (req, res) => {
  const user = await obtenerUsuarioPorToken(leerBearer(req));
  if (!user) return res.status(401).json({ error: "No autenticado." });
  return res.json({ user });
});

// ---- FONDOS DE PERFIL ----
app.post("/api/profile/banner", async (req, res) => {
  try {
    const user = await obtenerUsuarioPorToken(leerBearer(req));
    if (!user) return res.status(401).json({ error: "Sesión no válida." });

    const { dataUrl } = req.body || {};
    if (!dataUrl || typeof dataUrl !== "string") {
      return res.status(400).json({ error: "No se recibió ninguna imagen." });
    }

    const match = dataUrl.match(/^data:(image\/(?:png|jpeg|webp|gif));base64,(.+)$/i);
    if (!match) {
      return res.status(400).json({ error: "Formato no permitido. Usa PNG, JPG, WEBP o GIF." });
    }

    const mimeType = match[1].toLowerCase();
    const isGif = mimeType === "image/gif";
    const isVipOrStaff =
      user.effective_role === "vip" ||
      user.role === "admin" ||
      user.role === "owner";

    if (isGif && !isVipOrStaff) {
      return res.status(403).json({
        error: "Solo los usuarios VIP pueden subir fondos animados (.gif)."
      });
    }

    const buffer = Buffer.from(match[2], "base64");
    const maxBytes = isGif ? 5 * 1024 * 1024 : 3 * 1024 * 1024;
    if (buffer.length > maxBytes) {
      return res.status(400).json({
        error: isGif ? "El GIF no puede superar los 5 MB." : "La imagen no puede superar los 3 MB."
      });
    }

    const extMap = { "image/png": "png", "image/jpeg": "jpg", "image/webp": "webp", "image/gif": "gif" };
    const publicUrl = await subirBannerASupabase({
      userId: user.id,
      buffer,
      mimeType,
      ext: extMap[mimeType]
    });

    const updatedUser = await actualizarBannerUsuario(user.id, publicUrl);
    return res.json({ ok: true, banner_url: publicUrl, user: updatedUser });
  } catch (err) {
    console.error("Error subiendo banner:", err);
    return res.status(500).json({ error: err?.message || "No se pudo subir el fondo." });
  }
});

app.delete("/api/profile/banner", async (req, res) => {
  try {
    const user = await obtenerUsuarioPorToken(leerBearer(req));
    if (!user) return res.status(401).json({ error: "Sesión no válida." });

    const updatedUser = await actualizarBannerUsuario(user.id, null);
    return res.json({ ok: true, banner_url: null, user: updatedUser });
  } catch (err) {
    return res.status(500).json({ error: err?.message || "No se pudo quitar el fondo." });
  }
});

// ---- FOTO DE PERFIL / AVATAR (solo usuarios SIN Discord) ----
app.post("/api/profile/avatar", async (req, res) => {
  try {
    const user = await obtenerUsuarioPorToken(leerBearer(req));
    if (!user) return res.status(401).json({ error: "Sesión no válida." });

    if (user.discord_id) {
      return res.status(403).json({
        error: "Las cuentas vinculadas con Discord usan su foto de perfil de Discord."
      });
    }

    const { dataUrl } = req.body || {};
    if (!dataUrl || typeof dataUrl !== "string") {
      return res.status(400).json({ error: "No se recibió ninguna imagen." });
    }

    const match = dataUrl.match(/^data:(image\/(?:png|jpeg|webp|gif));base64,(.+)$/i);
    if (!match) {
      return res.status(400).json({ error: "Formato no permitido. Usa PNG, JPG, WEBP o GIF." });
    }

    const mimeType = match[1].toLowerCase();
    const isGif = mimeType === "image/gif";
    const buffer = Buffer.from(match[2], "base64");
    const maxBytes = isGif ? 5 * 1024 * 1024 : 3 * 1024 * 1024;

    if (buffer.length > maxBytes) {
      return res.status(400).json({
        error: isGif ? "El GIF no puede superar los 5 MB." : "La imagen no puede superar los 3 MB."
      });
    }

    const extMap = { "image/png": "png", "image/jpeg": "jpg", "image/webp": "webp", "image/gif": "gif" };
    const publicUrl = await subirAvatarASupabase({
      userId: user.id,
      buffer,
      mimeType,
      ext: extMap[mimeType]
    });

    const updatedUser = await actualizarAvatarUsuario(user.id, publicUrl);
    return res.json({ ok: true, avatar_url: publicUrl, user: updatedUser });
  } catch (err) {
    console.error("Error subiendo avatar:", err);
    return res.status(500).json({ error: err?.message || "No se pudo subir la foto de perfil." });
  }
});

app.delete("/api/profile/avatar", async (req, res) => {
  try {
    const user = await obtenerUsuarioPorToken(leerBearer(req));
    if (!user) return res.status(401).json({ error: "Sesión no válida." });

    if (user.discord_id) {
      return res.status(403).json({
        error: "Las cuentas vinculadas con Discord no pueden quitar su avatar aquí."
      });
    }

    const updatedUser = await actualizarAvatarUsuario(user.id, null);
    return res.json({ ok: true, avatar_url: null, user: updatedUser });
  } catch (err) {
    return res.status(500).json({ error: err?.message || "No se pudo quitar la foto de perfil." });
  }
});

// ---- DESCRIPCIÓN / BIO DE PERFIL ----
app.patch("/api/profile/bio", async (req, res) => {
  try {
    const user = await obtenerUsuarioPorToken(leerBearer(req));
    if (!user) return res.status(401).json({ error: "Sesión no válida." });

    const { bio } = req.body || {};
    if (bio !== undefined && typeof bio !== "string") {
      return res.status(400).json({ error: "La descripción debe ser texto." });
    }
    if ((bio || "").trim().length > 200) {
      return res.status(400).json({ error: "La descripción no puede superar los 200 caracteres." });
    }

    const updatedUser = await actualizarBioUsuario(user.id, bio || "");
    return res.json({ ok: true, bio: updatedUser.bio, user: updatedUser });
  } catch (err) {
    return res.status(500).json({ error: err?.message || "No se pudo guardar la descripción." });
  }
});

// ---- AJUSTES DE CUENTA LOCAL ----
app.patch("/api/profile/username", async (req, res) => {
  try {
    const user = await obtenerUsuarioPorToken(leerBearer(req));
    if (!user) return res.status(401).json({ error: "Sesión no válida." });
    if (user.discord_id || user.google_id) {
      return res.status(403).json({
        error: "Las cuentas vinculadas a Discord o Google no pueden cambiar su usuario aquí."
      });
    }
    const { username } = req.body || {};
    const updatedUser = await actualizarUsernameLocal(user.id, username);
    return res.json({ ok: true, user: updatedUser });
  } catch (err) {
    return res.status(400).json({ error: err.message || "No se pudo cambiar el usuario." });
  }
});

app.patch("/api/profile/password", async (req, res) => {
  try {
    const user = await obtenerUsuarioPorToken(leerBearer(req));
    if (!user) return res.status(401).json({ error: "Sesión no válida." });
    if (user.discord_id || user.google_id) {
      return res.status(403).json({
        error: "Las cuentas vinculadas a Discord o Google no usan contraseña local."
      });
    }
    const { current_password, new_password } = req.body || {};
    await actualizarPasswordLocal(user.id, current_password, new_password);
    return res.json({ ok: true, message: "Contraseña actualizada." });
  } catch (err) {
    return res.status(400).json({ error: err.message || "No se pudo cambiar la contraseña." });
  }
});

// ---- AMIGOS (MODULAR) ----
app.get("/api/friends", async (req, res) => {
  try {
    const user = await obtenerUsuarioPorToken(leerBearer(req));
    if (!user) return res.status(401).json({ error: "Sesión no válida." });
    const data = await obtenerResumenAmigos(user.id);
    return res.json(data);
  } catch (err) {
    return res.status(500).json({ error: err?.message || "Error cargando amigos." });
  }
});

app.get("/api/friends/search", async (req, res) => {
  try {
    const user = await obtenerUsuarioPorToken(leerBearer(req));
    if (!user) return res.status(401).json({ error: "Sesión no válida." });
    const results = await buscarUsuariosParaAgregar(user.id, req.query.q || "");
    return res.json({ results });
  } catch (err) {
    return res.status(500).json({ error: err?.message || "Error buscando usuarios." });
  }
});

app.post("/api/friends/request", async (req, res) => {
  try {
    const user = await obtenerUsuarioPorToken(leerBearer(req));
    if (!user) return res.status(401).json({ error: "Sesión no válida." });
    const out = await enviarSolicitudAmistad(user.id, req.body?.username || "");
    return res.json(out);
  } catch (err) {
    return res.status(400).json({ error: err?.message || "No se pudo enviar la solicitud." });
  }
});

app.post("/api/friends/:id/accept", async (req, res) => {
  try {
    const user = await obtenerUsuarioPorToken(leerBearer(req));
    if (!user) return res.status(401).json({ error: "Sesión no válida." });
    const out = await aceptarSolicitudAmistad(user.id, req.params.id);
    return res.json(out);
  } catch (err) {
    return res.status(400).json({ error: err?.message || "No se pudo aceptar la solicitud." });
  }
});

app.delete("/api/friends/:id", async (req, res) => {
  try {
    const user = await obtenerUsuarioPorToken(leerBearer(req));
    if (!user) return res.status(401).json({ error: "Sesión no válida." });
    const out = await eliminarRelacionAmistad(user.id, req.params.id);
    return res.json(out);
  } catch (err) {
    return res.status(400).json({ error: err?.message || "No se pudo eliminar la relación." });
  }
});

// ---- HISTORIAL PRIVADO POR USUARIO (Bot R + Cuentas) ----
app.get("/api/my-subscriptions", async (req, res) => {
  const user = await obtenerUsuarioPorToken(leerBearer(req));
  if (!user) return res.status(401).json({ error: "Inicia sesión para ver tu historial." });
  try {
    const [items, accounts] = await Promise.all([
      obtenerHistorialUsuario(user.id),
      listarComprasCuentasUsuario(user.id)
    ]);
    return res.json({ items, accounts });
  } catch (err) {
    console.error("Error cargando historial:", err);
    return res.status(500).json({ error: "No se pudo cargar el historial." });
  }
});

app.get("/api/my-subscriptions/:id", async (req, res) => {
  const user = await obtenerUsuarioPorToken(leerBearer(req));
  if (!user) return res.status(401).json({ error: "No autenticado." });
  try {
    const item = await obtenerSuscripcionDeUsuario(req.params.id, user.id);
    if (!item) return res.status(404).json({ error: "Suscripción no encontrada." });
    return res.json({ item });
  } catch {
    return res.status(400).json({ error: "ID inválido." });
  }
});

// ---- PAYPAL ----
app.post("/api/payments/paypal/create-order", async (req, res) => {
  try {
    const { plan_code, months_qty, legal_accepted } = req.body || {};
    if (!legal_accepted) {
      return res.status(400).json({ error: "Debes aceptar los documentos legales." });
    }

    const precio = await calcularPrecioServidor(plan_code, months_qty);
    const user = await obtenerUsuarioPorToken(leerBearer(req));

    const result = await crearOrdenPayPal({
      planCode: precio.plan_code,
      monthsQty: precio.months_qty,
      legalAcceptedAt: new Date().toISOString(),
      userId: user?.id || null
    });
    return res.json(result);
  } catch (err) {
    return res.status(400).json({ error: err.message || "No se pudo crear la orden de PayPal." });
  }
});

app.post("/api/payments/paypal/capture-order", async (req, res) => {
  try {
    const { order_id } = req.body || {};
    if (!order_id) {
      return res.status(400).json({ error: "Falta order_id." });
    }
    const user = await obtenerUsuarioPorToken(leerBearer(req));
    const result = await capturarOrdenPayPal({
      orderId: String(order_id),
      userIdFallback: user?.id || null
    });
    return res.json(result);
  } catch (err) {
    return res.status(400).json({ error: err.message || "No se pudo confirmar el pago de PayPal." });
  }
});

// ---- ZELLE ----
app.post("/api/payments/zelle/request", async (req, res) => {
  try {
    const { plan_code, months_qty, legal_accepted, sender_name, reference } = req.body || {};
    if (!legal_accepted) {
      return res.status(400).json({ error: "Debes aceptar los documentos legales." });
    }

    const precio = await calcularPrecioServidor(plan_code, months_qty);
    const user = await obtenerUsuarioPorToken(leerBearer(req));
    if (!user) {
      return res.status(401).json({ error: "Inicia sesión antes de enviar tu pago por Zelle." });
    }

    const result = await crearSolicitudZelle({
      planCode: precio.plan_code,
      monthsQty: precio.months_qty,
      legalAcceptedAt: new Date().toISOString(),
      senderName: sender_name,
      reference,
      userId: user.id
    });

    return res.status(201).json({
      ok: true,
      message:
        "Comprobante recibido. Tu pago quedó en revisión (pending_review). No se emitirá ninguna key hasta verificar el depósito.",
      subscription: result.subscription
    });
  } catch (err) {
    return res.status(400).json({ error: err.message || "No se pudo registrar la solicitud Zelle." });
  }
});

// ---- ADMIN / OWNER ----
app.post("/api/admin/payments/zelle/:id/approve", async (req, res) => {
  if (!esAdminValido(req)) {
    return res.status(403).json({ error: "No autorizado." });
  }
  try {
    const result = await aprobarSolicitudZelle({
      subscriptionId: req.params.id,
      adminNote: String(req.body?.note || "")
    });
    return res.json(result);
  } catch (err) {
    return res.status(400).json({ error: err.message || "No se pudo aprobar la solicitud." });
  }
});

async function requerirAdmin(req, res) {
  const user = await obtenerUsuarioPorToken(leerBearer(req));
  if (!user || !["admin", "owner"].includes(user.role)) {
    res.status(403).json({ error: "Acceso denegado: solo administradores." });
    return null;
  }
  return user;
}

async function requerirOwner(req, res) {
  const user = await obtenerUsuarioPorToken(leerBearer(req));
  const esOwner =
    user &&
    (user.role === "owner" ||
      String(user.username || "").trim().toLowerCase() === "xrojas4878");
  if (!esOwner) {
    res.status(403).json({ error: "Acceso denegado: solo el Dueño (Owner) puede modificar los precios." });
    return null;
  }
  return user;
}

app.get("/api/admin/users", async (req, res) => {
  const admin = await requerirAdmin(req, res);
  if (!admin) return;
  try {
    const users = await listarUsuariosAdmin();
    return res.json({ users });
  } catch (err) {
    return res.status(500).json({ error: err.message });
  }
});

app.patch("/api/admin/users/:id/role", async (req, res) => {
  const admin = await requerirAdmin(req, res);
  if (!admin) return;
  try {
    const { role } = req.body || {};
    const updated = await actualizarRolUsuario(req.params.id, role, admin);
    await registrarCambioAdmin({
      admin,
      action: "ROL_ACTUALIZADO",
      detail: `Cambió el rol de @${updated.username} a ${String(role).toUpperCase()}`
    });
    return res.json({ ok: true, user: updated });
  } catch (err) {
    return res.status(400).json({ error: err.message });
  }
});

app.post("/api/visits/track", async (req, res) => {
  try {
    const user = await obtenerUsuarioPorToken(leerBearer(req));
    await registrarVisita({
      userId: user?.id || null,
      username: user?.username || null,
      page: req.body?.page || "/"
    });
    return res.json({ ok: true });
  } catch {
    return res.json({ ok: false });
  }
});

app.post("/api/admin/users", async (req, res) => {
  const admin = await requerirAdmin(req, res);
  if (!admin) return;
  try {
    const { username, password, role } = req.body || {};
    const user = await crearUsuarioAdmin({ username, password, role }, admin);
    await registrarCambioAdmin({
      admin,
      action: "USUARIO_CREADO",
      detail: `Creó el usuario @${user.username} con rol ${String(role || "common").toUpperCase()}`
    });
    return res.status(201).json({ ok: true, user });
  } catch (err) {
    return res.status(400).json({ error: err.message });
  }
});

app.delete("/api/admin/users/:id", async (req, res) => {
  const admin = await requerirAdmin(req, res);
  if (!admin) return;
  try {
    if (req.params.id === String(admin.id)) {
      return res.status(400).json({ error: "No puedes eliminar tu propia cuenta." });
    }
    await eliminarUsuarioAdmin(req.params.id, admin);
    await registrarCambioAdmin({
      admin,
      action: "USUARIO_ELIMINADO",
      detail: `Eliminó el usuario con ID ${req.params.id}`
    });
    return res.json({ ok: true });
  } catch (err) {
    return res.status(400).json({ error: err.message });
  }
});

app.get("/api/admin/visits", async (req, res) => {
  const admin = await requerirAdmin(req, res);
  if (!admin) return;
  try {
    const stats = await obtenerStatsVisitas();
    return res.json(stats);
  } catch (err) {
    return res.status(500).json({ error: err.message });
  }
});

// ---- SOLO OWNER: PRECIOS DINÁMICOS ----
app.patch("/api/admin/prices/:planCode", async (req, res) => {
  const owner = await requerirOwner(req, res);
  if (!owner) return;
  try {
    const { amount_usd } = req.body || {};
    const updated = await actualizarPrecioAdmin({
      planCode: req.params.planCode,
      amountUsd: amount_usd,
      admin: owner
    });
    return res.json({ ok: true, price: updated });
  } catch (err) {
    return res.status(400).json({ error: err.message });
  }
});

// ---- ADMIN / OWNER: REGISTRO DE CAMBIOS ----
app.get("/api/admin/audit-log", async (req, res) => {
  const admin = await requerirAdmin(req, res);
  if (!admin) return;
  try {
    const logs = await obtenerRegistroCambios(50);
    return res.json({ logs });
  } catch (err) {
    return res.status(500).json({ error: err.message });
  }
});

// ---- ADMIN / OWNER: COMPRAS DE CUENTAS ----
app.get("/api/admin/account-purchases", async (req, res) => {
  const admin = await requerirAdmin(req, res);
  if (!admin) return;
  try {
    const purchases = await listarComprasCuentasAdmin(50);
    return res.json({ purchases });
  } catch (err) {
    return res.status(500).json({ error: err.message });
  }
});

app.post("/api/admin/account-purchases", async (req, res) => {
  const admin = await requerirAdmin(req, res);
  if (!admin) return;
  try {
    const { user_id, account_name, region, account_value, price_usd } = req.body || {};
    const result = await registrarCompraCuentaAdmin({
      userId: user_id,
      accountName: account_name,
      region,
      accountValue: account_value,
      priceUsd: price_usd,
      admin
    });
    await registrarCambioAdmin({
      admin,
      action: "CUENTA_VENDIDA",
      detail: `Registró la cuenta "${result.purchase.account_name}" (Región: ${result.purchase.region}, Valor: ${result.purchase.account_value}, Precio: $${result.purchase.price_usd} USD) para @${result.purchase.username}`
    });
    return res.status(201).json({ ok: true, ...result });
  } catch (err) {
    return res.status(400).json({ error: err.message || "No se pudo registrar la compra." });
  }
});

app.delete("/api/admin/account-purchases/:id", async (req, res) => {
  const admin = await requerirAdmin(req, res);
  if (!admin) return;
  try {
    const deleted = await eliminarCompraCuentaAdmin(req.params.id);
    await registrarCambioAdmin({
      admin,
      action: "CUENTA_ELIMINADA",
      detail: `Eliminó la compra de cuenta "${deleted.account_name}" de @${deleted.username}`
    });
    return res.json({ ok: true });
  } catch (err) {
    return res.status(400).json({ error: err.message || "No se pudo eliminar el registro." });
  }
});

const port = Number(process.env.PORT || 3000);
app.listen(port, () => {
  console.log(`Backend seguro activo en http://localhost:${port}`);
});