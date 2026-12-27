import {
  exportarComprobantePNG,
  exportarComprobantePDF
} from "./receipt-export.js";

const TOKEN_KEY = "cdr_auth_token";
const DEFAULT_AVATAR = "media/silueta_mejorada.png";

const SVG_OJO_ABIERTO = `
  <svg viewBox="0 0 24 24" width="18" height="18" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">
    <path d="M1 12s4-8 11-8 11 8 11 8-4 8-11 8-11-8-11-8z"/>
    <circle cx="12" cy="12" r="3"/>
  </svg>
`;

const SVG_OJO_CERRADO = `
  <svg viewBox="0 0 24 24" width="18" height="18" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">
    <path d="M17.94 17.94A10.07 10.07 0 0 1 12 20c-7 0-11-8-11-8a18.45 18.45 0 0 1 5.06-5.94"/>
    <path d="M9.9 4.24A9.12 9.12 0 0 1 12 4c7 0 11 8 11 8a18.5 18.5 0 0 1-2.16 3.19"/>
    <path d="M14.12 14.12a3 3 0 1 1-4.24-4.24"/>
    <line x1="1" y1="1" x2="23" y2="23"/>
  </svg>
`;

function escapeHtml(str) {
  return String(str || "")
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;");
}

function getStoredToken() {
  try {
    return localStorage.getItem(TOKEN_KEY) || "";
  } catch {
    return "";
  }
}

function setStoredToken(token) {
  try {
    if (token) localStorage.setItem(TOKEN_KEY, token);
    else localStorage.removeItem(TOKEN_KEY);
  } catch {}
}

export function initAuthUI({ apiBase, onAuthChange } = {}) {
  const modal = document.getElementById("modal-auth");
  const btnAbrir = document.getElementById("btn-abrir-perfil");
  const avatarPerfilBtn = document.getElementById("avatar-perfil-btn");
  const textoPerfil = document.getElementById("texto-perfil");
  const btnCerrar = document.getElementById("cerrar-modal-auth");
  const btnLogoCerrar = document.getElementById("btn-logo-cerrar");

  const vistaAuth = document.getElementById("vista-auth");
  const vistaPerfil = document.getElementById("vista-perfil");
  const tituloAuth = document.getElementById("modal-auth-titulo");
  const tabLogin = document.getElementById("tab-login");
  const tabRegister = document.getElementById("tab-register");
  const formAuth = document.getElementById("form-auth");
  const inputUser = document.getElementById("auth-user");
  const userEspacioAviso = document.getElementById("user-espacio-aviso");
  const inputPass = document.getElementById("auth-pass");
  const btnSubmit = document.getElementById("btn-submit-auth");
  const btnDiscordAuth = document.getElementById("btn-discord-auth");
  const avisoAuth = document.getElementById("aviso-auth");

  const togglePass = document.getElementById("toggle-pass");
  const iconoOjo = document.getElementById("icono-ojo");
  const meterBox = document.getElementById("pass-meter-box");
  const meterFill = document.getElementById("pass-meter-fill");
  const reqList = document.getElementById("pass-req-list");

  const perfilAvatar = document.getElementById("perfil-avatar");
  const perfilNombre = document.getElementById("perfil-nombre");
  const historialLista = document.getElementById("historial-lista");
  const btnLogout = document.getElementById("btn-logout");

  let mode = "login";
  let currentUser = null;
  let historialActual = [];
  let espacioTimer = null;

  avatarPerfilBtn?.addEventListener("error", () => {
    if (!avatarPerfilBtn.src.endsWith(DEFAULT_AVATAR)) {
      avatarPerfilBtn.src = DEFAULT_AVATAR;
    }
  });
  perfilAvatar?.addEventListener("error", () => {
    if (!perfilAvatar.src.endsWith(DEFAULT_AVATAR)) {
      perfilAvatar.src = DEFAULT_AVATAR;
    }
  });

  // Capturar retorno de Discord OAuth2 (?auth_token=... o ?auth_error=...)
  const params = new URLSearchParams(window.location.search);
  const urlToken = params.get("auth_token");
  const urlError = params.get("auth_error");
  if (urlToken) {
    setStoredToken(urlToken);
    params.delete("auth_token");
    const newQuery = params.toString();
    window.history.replaceState({}, "", `${window.location.pathname}${newQuery ? `?${newQuery}` : ""}`);
  } else if (urlError) {
    if (avisoAuth) avisoAuth.textContent = "No se pudo iniciar sesión con Discord. Intenta de nuevo.";
    params.delete("auth_error");
    const newQuery = params.toString();
    window.history.replaceState({}, "", `${window.location.pathname}${newQuery ? `?${newQuery}` : ""}`);
  }

  function mostrarAvisoEspacio() {
    if (!userEspacioAviso) return;
    userEspacioAviso.hidden = false;
    clearTimeout(espacioTimer);
    espacioTimer = setTimeout(() => {
      userEspacioAviso.hidden = true;
    }, 2500);
  }

  function getHeaders() {
    const token = getStoredToken();
    return token ? { Authorization: `Bearer ${token}` } : {};
  }

  function actualizarAvatares() {
    const url = currentUser?.avatar_url || DEFAULT_AVATAR;
    if (avatarPerfilBtn) {
      avatarPerfilBtn.src = url;
      avatarPerfilBtn.hidden = false;
    }
    if (perfilAvatar) {
      perfilAvatar.src = url;
      perfilAvatar.hidden = false;
    }
  }

  function notify() {
    actualizarAvatares();
    if (typeof onAuthChange === "function") {
      onAuthChange({ user: currentUser, headers: getHeaders() });
    }
  }

  function abrirModal() {
    if (!modal) return;
    modal.hidden = false;
    if (currentUser) {
      if (vistaAuth) vistaAuth.hidden = true;
      if (vistaPerfil) vistaPerfil.hidden = false;
      if (perfilNombre) perfilNombre.textContent = `@${currentUser.username}`;
      actualizarAvatares();
      cargarHistorial();
    } else {
      if (vistaAuth) vistaAuth.hidden = false;
      if (vistaPerfil) vistaPerfil.hidden = true;
    }
  }

  function cerrarModal() {
    if (modal) modal.hidden = true;
  }

  function cambiarModo(nuevoModo) {
    mode = nuevoModo;
    const isReg = mode === "register";
    tabLogin?.classList.toggle("activa", !isReg);
    tabRegister?.classList.toggle("activa", isReg);
    if (tituloAuth) tituloAuth.textContent = isReg ? "Crear cuenta" : "Iniciar sesión";
    if (btnSubmit) btnSubmit.textContent = isReg ? "Registrarse" : "Entrar";
    if (meterBox) meterBox.hidden = !isReg;
    if (avisoAuth) avisoAuth.textContent = "";
    if (userEspacioAviso) userEspacioAviso.hidden = true;
    actualizarMedidor();
  }

  function actualizarMedidor() {
    if (!meterFill || !reqList || !inputPass) return;
    const v = inputPass.value || "";
    const reqs = [
      { ok: v.length >= 6, label: "Mínimo 6 caracteres" },
      { ok: /[A-Z]/.test(v), label: "Al menos 1 mayúscula" },
      { ok: /\d/.test(v), label: "Al menos 1 número" }
    ];
    const score = reqs.filter(r => r.ok).length;
    meterFill.style.width = `${(score / reqs.length) * 100}%`;
    meterFill.classList.toggle("completa", score === reqs.length);
    reqList.innerHTML = reqs
      .map(r => `<li class="${r.ok ? "ok" : ""}">${r.ok ? "✓" : "○"} ${r.label}</li>`)
      .join("");
  }

  inputUser?.addEventListener("keydown", (e) => {
    if (e.key === " ") {
      e.preventDefault();
      mostrarAvisoEspacio();
    }
  });

  inputUser?.addEventListener("input", () => {
    const sinEspacios = inputUser.value.replace(/\s+/g, "");
    if (inputUser.value !== sinEspacios) {
      inputUser.value = sinEspacios;
      mostrarAvisoEspacio();
    }
  });

  btnDiscordAuth?.addEventListener("click", () => {
    window.location.href = `${apiBase}/api/auth/discord`;
  });

  async function cargarHistorial() {
    if (!historialLista) return;
    historialLista.innerHTML = "<p>Cargando compras...</p>";
    try {
      const res = await fetch(`${apiBase}/api/my-subscriptions`, {
        headers: getHeaders()
      });
      const data = await res.json().catch(() => ({}));
      const items = Array.isArray(data.items) ? data.items : [];
      historialActual = items;

      if (!res.ok) {
        historialLista.innerHTML = `<p>${escapeHtml(data.error || "No se pudo cargar el historial.")}</p>`;
        return;
      }
      if (!items.length) {
        historialLista.innerHTML = "<p>Aún no tienes compras registradas.</p>";
        return;
      }

      historialLista.innerHTML = items.map((item, idx) => {
        const plan = String(item.plan_code || "").toUpperCase();
        const monto = `$${item.amount_usd} ${item.currency || "USD"}`;
        const estado = escapeHtml(item.status || "—");
        const metodo = escapeHtml(item.payment_provider || "—");
        const vence = item.expires_at ? new Date(item.expires_at).toLocaleDateString("es-DO") : "Pendiente";
        const maskedKey = item.key_prefix ? `${escapeHtml(item.key_prefix)}...` : "Pendiente";
        const hasFullKey = Boolean(item.full_key);

        return `
          <div class="historial-item">
            <strong>${escapeHtml(plan)} — ${escapeHtml(monto)}</strong>
            <span>Estado: ${estado}</span>
            <span>Método: ${metodo}</span>
            <div class="historial-key-row">
              <span>Key: <code class="key-valor" data-masked="${maskedKey}" data-full="${hasFullKey ? escapeHtml(item.full_key) : ""}">${maskedKey}</code></span>
              ${hasFullKey ? `
                <button type="button" class="btn-ojo-key" data-visible="false" aria-label="Mostrar key completa" title="Mostrar key completa">
                  ${SVG_OJO_ABIERTO}
                </button>
              ` : ""}
            </div>
            <span>Vence: ${escapeHtml(vence)}</span>
            <div class="historial-export-row">
              <button type="button" class="btn-export-comprobante" data-format="png" data-idx="${idx}">Descargar PNG</button>
              <button type="button" class="btn-export-comprobante" data-format="pdf" data-idx="${idx}">Exportar PDF</button>
            </div>
          </div>
        `;
      }).join("");
    } catch {
      historialLista.innerHTML = "<p>Error de conexión al cargar el historial.</p>";
    }
  }

  historialLista?.addEventListener("click", (e) => {
    const btnExport = e.target.closest(".btn-export-comprobante");
    if (btnExport) {
      const idx = Number(btnExport.dataset.idx);
      const item = historialActual[idx];
      if (!item) return;
      const username = currentUser?.username || "usuario";
      if (btnExport.dataset.format === "png") {
        exportarComprobantePNG({ item, username });
      } else {
        exportarComprobantePDF({ item, username });
      }
      return;
    }

    const btn = e.target.closest(".btn-ojo-key");
    if (!btn) return;
    const row = btn.closest(".historial-key-row");
    const code = row?.querySelector(".key-valor");
    if (!code) return;

    const fullKey = code.dataset.full || "";
    const maskedKey = code.dataset.masked || "";
    if (!fullKey) return;

    const isVisible = btn.dataset.visible === "true";
    const nextVisible = !isVisible;
    btn.dataset.visible = String(nextVisible);
    code.textContent = nextVisible ? fullKey : maskedKey;
    btn.innerHTML = nextVisible ? SVG_OJO_CERRADO : SVG_OJO_ABIERTO;
    btn.setAttribute("aria-label", nextVisible ? "Ocultar key" : "Mostrar key completa");
    btn.title = nextVisible ? "Ocultar key" : "Mostrar key completa";
  });

  async function verificarSesion() {
    const token = getStoredToken();
    if (!token) {
      currentUser = null;
      if (textoPerfil) textoPerfil.textContent = "Iniciar sesión";
      notify();
      return;
    }
    try {
      const res = await fetch(`${apiBase}/api/auth/me`, { headers: getHeaders() });
      const data = await res.json().catch(() => ({}));
      if (res.ok && data.user) {
        currentUser = data.user;
        if (textoPerfil) textoPerfil.textContent = `@${currentUser.username}`;
      } else if (res.status === 401 || res.status === 403) {
        setStoredToken("");
        currentUser = null;
        if (textoPerfil) textoPerfil.textContent = "Iniciar sesión";
      }
    } catch {
      currentUser = null;
    }
    notify();
  }

  btnAbrir?.addEventListener("click", abrirModal);
  btnCerrar?.addEventListener("click", cerrarModal);
  btnLogoCerrar?.addEventListener("click", cerrarModal);
  modal?.addEventListener("click", (e) => {
    if (e.target === modal) cerrarModal();
  });

  tabLogin?.addEventListener("click", () => cambiarModo("login"));
  tabRegister?.addEventListener("click", () => cambiarModo("register"));
  inputPass?.addEventListener("input", actualizarMedidor);

  togglePass?.addEventListener("click", () => {
    if (!inputPass || !iconoOjo) return;
    const mostrar = inputPass.type === "password";
    inputPass.type = mostrar ? "text" : "password";
    togglePass.setAttribute("aria-pressed", String(mostrar));
    togglePass.setAttribute("aria-label", mostrar ? "Ocultar contraseña" : "Mostrar contraseña");
    togglePass.title = mostrar ? "Ocultar contraseña" : "Mostrar contraseña";
    iconoOjo.innerHTML = mostrar
      ? `<path d="M17.94 17.94A10.07 10.07 0 0 1 12 20c-7 0-11-8-11-8a18.45 18.45 0 0 1 5.06-5.94"/><path d="M9.9 4.24A9.12 9.12 0 0 1 12 4c7 0 11 8 11 8a18.5 18.5 0 0 1-2.16 3.19"/><path d="M14.12 14.12a3 3 0 1 1-4.24-4.24"/><line x1="1" y1="1" x2="23" y2="23"/>`
      : `<path d="M1 12s4-8 11-8 11 8 11 8-4 8-11 8-11-8-11-8z"/><circle cx="12" cy="12" r="3"/>`;
  });

  formAuth?.addEventListener("submit", async (e) => {
    e.preventDefault();
    const username = inputUser?.value.trim() || "";
    const password = inputPass?.value || "";

    if (/\s/.test(username)) {
      mostrarAvisoEspacio();
      return;
    }

    const endpoint = mode === "register" ? "/api/auth/register" : "/api/auth/login";

    if (avisoAuth) avisoAuth.textContent = "Procesando...";
    try {
      const res = await fetch(`${apiBase}${endpoint}`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ username, password })
      });
      const data = await res.json().catch(() => ({}));
      if (!res.ok) {
        if (avisoAuth) avisoAuth.textContent = data.error || "No se pudo autenticar.";
        return;
      }
      setStoredToken(data.token || "");
      currentUser = data.user || null;
      if (textoPerfil && currentUser) textoPerfil.textContent = `@${currentUser.username}`;
      if (avisoAuth) avisoAuth.textContent = "";
      notify();
      abrirModal();
    } catch {
      if (avisoAuth) avisoAuth.textContent = "Error de conexión con el servidor.";
    }
  });

  btnLogout?.addEventListener("click", async () => {
    try {
      await fetch(`${apiBase}/api/auth/logout`, {
        method: "POST",
        headers: getHeaders()
      });
    } catch {}
    setStoredToken("");
    currentUser = null;
    historialActual = [];
    if (textoPerfil) textoPerfil.textContent = "Iniciar sesión";
    actualizarAvatares();
    notify();
    cambiarModo("login");
    if (vistaPerfil) vistaPerfil.hidden = true;
    if (vistaAuth) vistaAuth.hidden = false;
  });

  actualizarAvatares();
  verificarSesion();
  return { getHeaders, verificarSesion };
}