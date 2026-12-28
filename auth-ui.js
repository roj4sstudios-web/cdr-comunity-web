export function initAuthUI({ apiBase, onAuthChange }) {
  const TOKEN_KEY = "cdr_auth_token";
  const DEFAULT_AVATAR = "media/silueta_mejorada.png";

  const btnAbrirPerfil = document.getElementById("btn-abrir-perfil");
  const textoPerfil = document.getElementById("texto-perfil");
  const avatarPerfilBtn = document.getElementById("avatar-perfil-btn");
  const perfilAvatar = document.getElementById("perfil-avatar");

  const modalAuth = document.getElementById("modal-auth");
  const btnCerrar = document.getElementById("cerrar-modal-auth");
  const btnLogoCerrar = document.getElementById("btn-logo-cerrar");

  const vistaAuth = document.getElementById("vista-auth");
  const vistaPerfil = document.getElementById("vista-perfil");
  const perfilNombre = document.getElementById("perfil-nombre");
  const perfilBadge = document.getElementById("perfil-badge");

  const vipProgressBox = document.getElementById("vip-progress-box");
  const vipProgressText = document.getElementById("vip-progress-text");
  const vipProgressFill = document.getElementById("vip-progress-fill");

  const btnAbrirAdmin = document.getElementById("btn-abrir-admin");
  const perfilContenidoNormal = document.getElementById("perfil-contenido-normal");
  const vistaAdmin = document.getElementById("vista-admin");
  const btnVolverPerfil = document.getElementById("btn-volver-perfil");
  const adminSearch = document.getElementById("admin-search");
  const adminUsersList = document.getElementById("admin-users-list");

  const tabAdminUsers = document.getElementById("tab-admin-users");
  const tabAdminVisits = document.getElementById("tab-admin-visits");
  const adminPanelUsers = document.getElementById("admin-panel-users");
  const adminPanelVisits = document.getElementById("admin-panel-visits");

  const adminAddForm = document.getElementById("admin-add-user-form");
  const adminNewUser = document.getElementById("admin-new-user");
  const adminNewPass = document.getElementById("admin-new-pass");
  const adminNewRole = document.getElementById("admin-new-role");
  const adminMsg = document.getElementById("admin-msg");

  const visitsTotal = document.getElementById("visits-total");
  const visitsChart = document.getElementById("visits-chart");
  const visitsRecentList = document.getElementById("visits-recent-list");

  const historialLista = document.getElementById("historial-lista");
  const btnLogout = document.getElementById("btn-logout");

  const tabLogin = document.getElementById("tab-login");
  const tabRegister = document.getElementById("tab-register");
  const formAuth = document.getElementById("form-auth");
  const authUser = document.getElementById("auth-user");
  const authPass = document.getElementById("auth-pass");
  const togglePass = document.getElementById("toggle-pass");
  const btnSubmitAuth = document.getElementById("btn-submit-auth");
  const modalAuthTitulo = document.getElementById("modal-auth-titulo");
  const avisoAuth = document.getElementById("aviso-auth");

  const passMeterBox = document.getElementById("pass-meter-box");
  const passMeterFill = document.getElementById("pass-meter-fill");
  const passReqList = document.getElementById("pass-req-list");

  const ADMIN_USERS_API = `${apiBase}/api/admin/users`;
  const ADMIN_VISITS_API = `${apiBase}/api/admin/visits`;
  const VISITS_TRACK_API = `${apiBase}/api/visits/track`;

  let mode = "login";
  let currentToken = localStorage.getItem(TOKEN_KEY) || "";
  let currentUser = null;
  let cacheUsuariosAdmin = [];

  function getHeaders() {
    return currentToken ? { Authorization: `Bearer ${currentToken}` } : {};
  }

  function actualizarAvatares() {
    const url = currentUser?.avatar_url || DEFAULT_AVATAR;
    if (avatarPerfilBtn) avatarPerfilBtn.src = url;
    if (perfilAvatar) perfilAvatar.src = url;
  }

  function aplicarBadgeYProgreso(user) {
    if (!user || !perfilBadge) return;
    const role = user.effective_role || user.role || "common";
    const purchases = Number(user.purchases || 0);

    perfilBadge.className = "user-badge";
    if (role === "admin") {
      perfilBadge.textContent = "ADMIN";
      perfilBadge.classList.add("badge-admin");
    } else if (role === "vip") {
      perfilBadge.textContent = "VIP";
      perfilBadge.classList.add("badge-vip");
    } else {
      perfilBadge.textContent = "CLIENTE COMÚN";
      perfilBadge.classList.add("badge-common");
    }

    if (vipProgressBox) {
      const mostrarBarra = role === "common";
      vipProgressBox.hidden = !mostrarBarra;
      if (mostrarBarra) {
        const clamped = Math.min(3, purchases);
        const pct = Math.round((clamped / 3) * 100);
        if (vipProgressText) vipProgressText.textContent = `${clamped} / 3 compras`;
        if (vipProgressFill) vipProgressFill.style.width = `${pct}%`;
      }
    }

    if (btnAbrirAdmin) {
      btnAbrirAdmin.hidden = user.role !== "admin";
    }
  }

  function notify() {
    if (textoPerfil) {
      textoPerfil.textContent = currentUser ? `@${currentUser.username}` : "Iniciar sesión";
    }
    actualizarAvatares();
    if (currentUser) {
      aplicarBadgeYProgreso(currentUser);
    }
    if (typeof onAuthChange === "function") {
      onAuthChange(currentUser, getHeaders());
    }
  }

  function cerrarModal() {
    if (modalAuth) modalAuth.hidden = true;
  }

  function mostrarVistaPerfil() {
    if (vistaAuth) vistaAuth.hidden = true;
    if (vistaPerfil) vistaPerfil.hidden = false;
    if (vistaAdmin) vistaAdmin.hidden = true;
    if (perfilContenidoNormal) perfilContenidoNormal.hidden = false;
    if (perfilNombre && currentUser) perfilNombre.textContent = `@${currentUser.username}`;
    actualizarAvatares();
    aplicarBadgeYProgreso(currentUser);
    cargarHistorial();
  }

  function abrirModal() {
    if (!modalAuth) return;
    modalAuth.hidden = false;
    if (currentUser) {
      mostrarVistaPerfil();
    } else {
      if (vistaAuth) vistaAuth.hidden = false;
      if (vistaPerfil) vistaPerfil.hidden = true;
      if (avisoAuth) avisoAuth.textContent = "";
    }
  }

  function setMode(nextMode) {
    mode = nextMode;
    const isReg = mode === "register";
    tabLogin?.classList.toggle("activa", !isReg);
    tabRegister?.classList.toggle("activa", isReg);
    if (modalAuthTitulo) modalAuthTitulo.textContent = isReg ? "Crear cuenta" : "Iniciar sesión";
    if (btnSubmitAuth) btnSubmitAuth.textContent = isReg ? "Registrarse" : "Entrar";
    if (passMeterBox) passMeterBox.hidden = !isReg;
    if (avisoAuth) avisoAuth.textContent = "";
    actualizarMedidorPass();
  }

  function actualizarMedidorPass() {
    if (!passMeterBox || mode !== "register") return;
    const val = authPass?.value || "";
    const reqs = [
      { ok: val.length >= 6, txt: "Mínimo 6 caracteres" },
      { ok: /[A-Z]/.test(val), txt: "Al menos 1 mayúscula" },
      { ok: /\d/.test(val), txt: "Al menos 1 número" }
    ];
    const score = reqs.filter((r) => r.ok).length;
    if (passMeterFill) {
      passMeterFill.style.width = `${(score / 3) * 100}%`;
    }
    if (passReqList) {
      passReqList.innerHTML = reqs
        .map((r) => `<li class="${r.ok ? "ok" : ""}">${r.ok ? "✓" : "•"} ${r.txt}</li>`)
        .join("");
    }
  }

  function mostrarMsgAdmin(texto, esError = false) {
    if (!adminMsg) return;
    adminMsg.hidden = false;
    adminMsg.textContent = texto;
    adminMsg.style.color = esError ? "#ff6b6b" : "#4ade80";
    setTimeout(() => { adminMsg.hidden = true; }, 3500);
  }

  async function cargarHistorial() {
    if (!historialLista || !currentToken) return;
    historialLista.innerHTML = `<p class="admin-empty">Cargando historial...</p>`;
    try {
      const res = await fetch(`${apiBase}/api/my-subscriptions`, { headers: getHeaders() });
      const data = await res.json().catch(() => ({}));
      const items = data.items || [];
      if (!items.length) {
        historialLista.innerHTML = `<p class="admin-empty">Aún no tienes compras registradas.</p>`;
        return;
      }
      historialLista.innerHTML = items
        .map(
          (item) => `
          <div class="historial-item">
            <div>
              <strong>${item.plan_code}</strong> · $${item.amount_usd} ${item.currency || "USD"}
              <div class="historial-meta">Estado: ${item.status} · Key: ${item.key_prefix || "Pendiente"}</div>
            </div>
          </div>`
        )
        .join("");
    } catch {
      historialLista.innerHTML = `<p class="admin-empty">No se pudo cargar el historial.</p>`;
    }
  }

  function renderListaAdmin(filtro = "") {
    if (!adminUsersList) return;
    const q = filtro.trim().toLowerCase();
    const filtrados = cacheUsuariosAdmin.filter((u) =>
      (u.username || "").toLowerCase().includes(q)
    );

    if (!filtrados.length) {
      adminUsersList.innerHTML = `<span class="admin-empty">No se encontraron usuarios.</span>`;
      return;
    }

    adminUsersList.innerHTML = filtrados
      .map(
        (u) => `
      <div class="admin-user-row">
        <div class="admin-user-info">
          <strong>@${u.username}</strong>
          <span>${u.purchases} compra(s)</span>
        </div>
        <div class="admin-user-actions">
          <select class="admin-role-select" data-user-id="${u.id}">
            <option value="common" ${u.role === "common" ? "selected" : ""}>CLIENTE COMÚN</option>
            <option value="vip" ${u.role === "vip" ? "selected" : ""}>VIP</option>
            <option value="admin" ${u.role === "admin" ? "selected" : ""}>ADMIN</option>
          </select>
          <button type="button" class="btn-admin-del" data-user-id="${u.id}" data-username="${u.username}" title="Eliminar usuario">🗑</button>
        </div>
      </div>`
      )
      .join("");

    adminUsersList.querySelectorAll(".admin-role-select").forEach((sel) => {
      sel.addEventListener("change", async () => {
        const targetId = sel.dataset.userId;
        const newRole = sel.value;
        sel.disabled = true;
        try {
          const res = await fetch(`${ADMIN_USERS_API}/${targetId}/role`, {
            method: "PATCH",
            headers: { "Content-Type": "application/json", ...getHeaders() },
            body: JSON.stringify({ role: newRole })
          });
          if (!res.ok) throw new Error("error");
          const item = cacheUsuariosAdmin.find((x) => x.id === targetId);
          if (item) item.role = newRole;
          if (currentUser && currentUser.id === targetId) {
            currentUser.role = newRole;
            currentUser.effective_role =
              newRole === "common" && Number(currentUser.purchases || 0) >= 3
                ? "vip"
                : newRole;
            aplicarBadgeYProgreso(currentUser);
          }
          mostrarMsgAdmin("Rol actualizado.");
        } catch {
          mostrarMsgAdmin("No se pudo actualizar el rol.", true);
        } finally {
          sel.disabled = false;
        }
      });
    });

    adminUsersList.querySelectorAll(".btn-admin-del").forEach((btn) => {
      btn.addEventListener("click", async () => {
        const targetId = btn.dataset.userId;
        const uname = btn.dataset.username;
        if (!confirm(`¿Seguro que deseas eliminar a @${uname}? Esta acción no se puede deshacer.`)) return;
        btn.disabled = true;
        try {
          const res = await fetch(`${ADMIN_USERS_API}/${targetId}`, {
            method: "DELETE",
            headers: getHeaders()
          });
          const data = await res.json().catch(() => ({}));
          if (!res.ok) throw new Error(data.error || "Error al eliminar.");
          cacheUsuariosAdmin = cacheUsuariosAdmin.filter((x) => x.id !== targetId);
          renderListaAdmin(adminSearch?.value || "");
          mostrarMsgAdmin(`Usuario @${uname} eliminado.`);
        } catch (err) {
          mostrarMsgAdmin(err.message || "No se pudo eliminar.", true);
          btn.disabled = false;
        }
      });
    });
  }

  adminAddForm?.addEventListener("submit", async (e) => {
    e.preventDefault();
    try {
      const res = await fetch(ADMIN_USERS_API, {
        method: "POST",
        headers: { "Content-Type": "application/json", ...getHeaders() },
        body: JSON.stringify({
          username: adminNewUser?.value.trim(),
          password: adminNewPass?.value,
          role: adminNewRole?.value || "common"
        })
      });
      const data = await res.json().catch(() => ({}));
      if (!res.ok) throw new Error(data.error || "No se pudo crear el usuario.");
      cacheUsuariosAdmin.unshift(data.user);
      adminAddForm.reset();
      renderListaAdmin(adminSearch?.value || "");
      mostrarMsgAdmin(`Usuario @${data.user.username} agregado.`);
    } catch (err) {
      mostrarMsgAdmin(err.message || "Error al agregar usuario.", true);
    }
  });

  async function cargarVisitasAdmin() {
    if (!visitsChart || !visitsRecentList) return;
    visitsChart.innerHTML = `<span class="admin-empty">Cargando gráfico...</span>`;
    try {
      const res = await fetch(ADMIN_VISITS_API, { headers: getHeaders() });
      const data = await res.json().catch(() => ({}));
      if (visitsTotal) visitsTotal.textContent = String(data.total || 0);

      const days = data.days || [];
      const maxVal = Math.max(1, ...days.map((d) => d.count));

      visitsChart.innerHTML = days
        .map((d) => {
          const pct = Math.max(4, Math.round((d.count / maxVal) * 100));
          return `
            <div class="visit-col" title="${d.label}: ${d.count} visitas">
              <span class="visit-num">${d.count}</span>
              <div class="visit-bar-track">
                <div class="visit-bar-fill" style="height:${pct}%"></div>
              </div>
              <span class="visit-lbl">${d.label.split(" ")[0]}</span>
            </div>`;
        })
        .join("");

      const recent = data.recent || [];
      if (!recent.length) {
        visitsRecentList.innerHTML = `<span class="admin-empty">Aún no hay visitas registradas.</span>`;
        return;
      }
      visitsRecentList.innerHTML = recent
        .map((v) => {
          const hora = new Date(v.created_at).toLocaleString("es-DO", {
            month: "short",
            day: "numeric",
            hour: "2-digit",
            minute: "2-digit"
          });
          const quien = v.username ? `<strong>@${v.username}</strong>` : `<span class="visit-guest">Invitado</span>`;
          return `
            <div class="visit-row">
              ${quien}
              <span class="visit-time">${hora}</span>
            </div>`;
        })
        .join("");
    } catch {
      visitsChart.innerHTML = `<span class="admin-empty">Error al cargar visitas.</span>`;
    }
  }

  tabAdminUsers?.addEventListener("click", () => {
    tabAdminUsers.classList.add("activa");
    tabAdminVisits?.classList.remove("activa");
    if (adminPanelUsers) adminPanelUsers.hidden = false;
    if (adminPanelVisits) adminPanelVisits.hidden = true;
  });

  tabAdminVisits?.addEventListener("click", () => {
    tabAdminVisits.classList.add("activa");
    tabAdminUsers?.classList.remove("activa");
    if (adminPanelUsers) adminPanelUsers.hidden = true;
    if (adminPanelVisits) adminPanelVisits.hidden = false;
    cargarVisitasAdmin();
  });

  btnAbrirAdmin?.addEventListener("click", async () => {
    if (!vistaAdmin || !perfilContenidoNormal || !adminUsersList) return;
    perfilContenidoNormal.hidden = true;
    btnAbrirAdmin.hidden = true;
    vistaAdmin.hidden = false;
    adminUsersList.innerHTML = `<span class="admin-empty">Cargando usuarios...</span>`;

    try {
      const res = await fetch(ADMIN_USERS_API, { headers: getHeaders() });
      const data = await res.json().catch(() => ({}));
      cacheUsuariosAdmin = data.users || [];
      renderListaAdmin(adminSearch?.value || "");
    } catch {
      adminUsersList.innerHTML = `<span class="admin-empty">Error al cargar usuarios.</span>`;
    }
  });

  btnVolverPerfil?.addEventListener("click", () => {
    if (vistaAdmin) vistaAdmin.hidden = true;
    if (perfilContenidoNormal) perfilContenidoNormal.hidden = false;
    if (btnAbrirAdmin && currentUser?.role === "admin") btnAbrirAdmin.hidden = false;
  });

  adminSearch?.addEventListener("input", () => renderListaAdmin(adminSearch.value));

  btnAbrirPerfil?.addEventListener("click", abrirModal);
  btnCerrar?.addEventListener("click", cerrarModal);
  btnLogoCerrar?.addEventListener("click", cerrarModal);
  modalAuth?.addEventListener("click", (e) => {
    if (e.target === modalAuth) cerrarModal();
  });

  tabLogin?.addEventListener("click", () => setMode("login"));
  tabRegister?.addEventListener("click", () => setMode("register"));
  authPass?.addEventListener("input", actualizarMedidorPass);

  togglePass?.addEventListener("click", () => {
    if (!authPass) return;
    const isPass = authPass.type === "password";
    authPass.type = isPass ? "text" : "password";
    togglePass.setAttribute("aria-pressed", String(isPass));
  });

  formAuth?.addEventListener("submit", async (e) => {
    e.preventDefault();
    if (!avisoAuth) return;
    avisoAuth.textContent = "Procesando...";
    const endpoint = mode === "register" ? "/api/auth/register" : "/api/auth/login";
    try {
      const res = await fetch(`${apiBase}${endpoint}`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          username: authUser?.value.trim(),
          password: authPass?.value
        })
      });
      const data = await res.json().catch(() => ({}));
      if (!res.ok) throw new Error(data.error || "Error de autenticación.");
      currentToken = data.token;
      currentUser = data.user;
      localStorage.setItem(TOKEN_KEY, currentToken);
      notify();
      mostrarVistaPerfil();
    } catch (err) {
      avisoAuth.textContent = err.message || "No se pudo conectar.";
    }
  });

  btnLogout?.addEventListener("click", async () => {
    try {
      await fetch(`${apiBase}/api/auth/logout`, { method: "POST", headers: getHeaders() });
    } catch {}
    currentToken = "";
    currentUser = null;
    localStorage.removeItem(TOKEN_KEY);
    notify();
    cerrarModal();
  });

  function trackearVisitaUnaVez() {
    try {
      if (sessionStorage.getItem("cdr_visit_tracked")) return;
      sessionStorage.setItem("cdr_visit_tracked", "1");
      fetch(VISITS_TRACK_API, {
        method: "POST",
        headers: { "Content-Type": "application/json", ...getHeaders() },
        body: JSON.stringify({ page: window.location.pathname })
      }).catch(() => {});
    } catch {}
  }

  async function restaurarSesion() {
    if (!currentToken) {
      notify();
      trackearVisitaUnaVez();
      return;
    }
    try {
      const res = await fetch(`${apiBase}/api/auth/me`, { headers: getHeaders() });
      const data = await res.json().catch(() => ({}));
      if (!res.ok || !data.user) {
        currentToken = "";
        currentUser = null;
        localStorage.removeItem(TOKEN_KEY);
      } else {
        currentUser = data.user;
      }
    } catch {
      currentUser = null;
    }
    notify();
    trackearVisitaUnaVez();
  }

  // Inicio de sesión con Discord
  document.getElementById("btn-discord-auth")?.addEventListener("click", () => {
    window.location.href = `${apiBase}/api/auth/discord`;
  });
  const params = new URLSearchParams(window.location.search);
  const tokenDiscord = params.get("auth_token");
  if (tokenDiscord) {
    currentToken = tokenDiscord;
    localStorage.setItem(TOKEN_KEY, currentToken);
    params.delete("auth_token");
    const q = params.toString();
    history.replaceState(null, "", window.location.pathname + (q ? `?${q}` : ""));
  }

  restaurarSesion();
  return { getHeaders, getUser: () => currentUser, openLogin: abrirModal };
}
