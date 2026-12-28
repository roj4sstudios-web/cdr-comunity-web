export function initAuthUI({ apiBase, onAuthChange }) {
  const TOKEN_KEY = "cdr_auth_token";
  const DEFAULT_AVATAR = "media/silueta_mejorada.png";

  const btnAbrirPerfil = document.getElementById("btn-abrir-perfil");
  const textoPerfil = document.getElementById("texto-perfil");
  const avatarPerfilBtn = document.getElementById("avatar-perfil-btn");
  const perfilAvatar = document.getElementById("perfil-avatar");

  const perfilBanner = document.getElementById("perfil-banner");
  const lblCambiarBanner = document.getElementById("lbl-cambiar-banner");
  const inputBannerFile = document.getElementById("input-banner-file");
  const btnGuardarBanner = document.getElementById("btn-guardar-banner");
  const btnCancelarBanner = document.getElementById("btn-cancelar-banner");
  const btnQuitarBanner = document.getElementById("btn-quitar-banner");
  const bannerMsg = document.getElementById("banner-msg");

  const accountSettingsBox = document.getElementById("account-settings-box");
  const btnToggleSettings = document.getElementById("btn-toggle-settings");
  const accountSettingsPanel = document.getElementById("account-settings-panel");
  const formChangeUsername = document.getElementById("form-change-username");
  const newUsernameInput = document.getElementById("new-username-input");
  const formChangePassword = document.getElementById("form-change-password");
  const currentPassInput = document.getElementById("current-pass-input");
  const newPassInput = document.getElementById("new-pass-input");
  const settingsMsg = document.getElementById("settings-msg");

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
  let pendingBannerDataUrl = "";
  let cacheUsuariosAdmin = [];

  function getHeaders() {
    return currentToken ? { Authorization: `Bearer ${currentToken}` } : {};
  }

  function actualizarAvatares() {
    const url = currentUser?.avatar_url || DEFAULT_AVATAR;
    if (avatarPerfilBtn) avatarPerfilBtn.src = url;
    if (perfilAvatar) perfilAvatar.src = url;

    if (perfilBanner) {
      const bannerUrl = currentUser?.banner_url || "";
      if (bannerUrl) {
        perfilBanner.style.backgroundImage = `url("${bannerUrl}")`;
        perfilBanner.classList.add("has-banner");
      } else {
        perfilBanner.style.backgroundImage = "";
        perfilBanner.classList.remove("has-banner");
      }
    }
    if (btnQuitarBanner && !pendingBannerDataUrl) {
      btnQuitarBanner.hidden = !currentUser?.banner_url;
    }
  }

  function mostrarMsgBanner(texto, esError = false) {
    if (!bannerMsg) return;
    bannerMsg.textContent = texto;
    bannerMsg.classList.toggle("is-error", esError);
    bannerMsg.hidden = !texto;
  }

  function mostrarBotonesPreview(activo) {
    if (lblCambiarBanner) lblCambiarBanner.hidden = activo;
    if (btnGuardarBanner) btnGuardarBanner.hidden = !activo;
    if (btnCancelarBanner) btnCancelarBanner.hidden = !activo;
    if (btnQuitarBanner) {
      btnQuitarBanner.hidden = activo || !currentUser?.banner_url;
    }
  }

  function mostrarMsgSettings(texto, esError = false) {
    if (!settingsMsg) return;
    settingsMsg.textContent = texto;
    settingsMsg.classList.toggle("is-error", esError);
    settingsMsg.hidden = !texto;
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
      onAuthChange({ user: currentUser, headers: getHeaders() });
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

    if (accountSettingsBox) {
      accountSettingsBox.hidden = Boolean(currentUser?.discord_id);
    }
    if (accountSettingsPanel) accountSettingsPanel.hidden = true;
    if (settingsMsg) settingsMsg.hidden = true;
    if (newUsernameInput && currentUser && !currentUser.discord_id) {
      newUsernameInput.value = currentUser.username || "";
    }

    pendingBannerDataUrl = "";
    mostrarBotonesPreview(false);
    mostrarMsgBanner("");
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
    pendingBannerDataUrl = "";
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

  inputBannerFile?.addEventListener("change", () => {
    const file = inputBannerFile.files?.[0];
    inputBannerFile.value = "";
    if (!file || !currentUser) return;

    const isGif = file.type === "image/gif" || /\.gif$/i.test(file.name);
    const isVipOrAdmin =
      currentUser.effective_role === "vip" || currentUser.role === "admin";

    if (isGif && !isVipOrAdmin) {
      mostrarMsgBanner("Solo los usuarios VIP pueden subir fondos animados (.gif).", true);
      return;
    }

    const maxBytes = isGif ? 5 * 1024 * 1024 : 3 * 1024 * 1024;
    if (file.size > maxBytes) {
      mostrarMsgBanner(
        isGif ? "El GIF no puede superar los 5 MB." : "La imagen no puede superar los 3 MB.",
        true
      );
      return;
    }

    const reader = new FileReader();
    reader.onload = () => {
      pendingBannerDataUrl = String(reader.result || "");
      if (perfilBanner) {
        perfilBanner.style.backgroundImage = `url("${pendingBannerDataUrl}")`;
        perfilBanner.classList.add("has-banner");
      }
      mostrarBotonesPreview(true);
      mostrarMsgBanner("Vista previa lista. Pulsa «Guardar fondo» para confirmar.");
    };
    reader.readAsDataURL(file);
  });

  btnGuardarBanner?.addEventListener("click", async () => {
    if (!pendingBannerDataUrl || !currentUser) return;
    btnGuardarBanner.disabled = true;
    mostrarMsgBanner("Guardando fondo...");

    try {
      const res = await fetch(`${apiBase}/api/profile/banner`, {
        method: "POST",
        headers: { "Content-Type": "application/json", ...getHeaders() },
        body: JSON.stringify({ dataUrl: pendingBannerDataUrl })
      });
      const data = await res.json().catch(() => ({}));
      if (!res.ok) {
        mostrarMsgBanner(data.error || "No se pudo guardar el fondo.", true);
        btnGuardarBanner.disabled = false;
        return;
      }
      currentUser = data.user || { ...currentUser, banner_url: data.banner_url };
      pendingBannerDataUrl = "";
      actualizarAvatares();
      mostrarBotonesPreview(false);
      mostrarMsgBanner("Fondo guardado.");
      setTimeout(() => mostrarMsgBanner(""), 2500);
    } catch {
      mostrarMsgBanner("Error de conexión al guardar el fondo.", true);
    } finally {
      btnGuardarBanner.disabled = false;
    }
  });

  btnCancelarBanner?.addEventListener("click", () => {
    pendingBannerDataUrl = "";
    actualizarAvatares();
    mostrarBotonesPreview(false);
    mostrarMsgBanner("");
  });

  btnQuitarBanner?.addEventListener("click", async () => {
    if (!currentUser) return;
    mostrarMsgBanner("Quitando fondo...");
    try {
      const res = await fetch(`${apiBase}/api/profile/banner`, {
        method: "DELETE",
        headers: getHeaders()
      });
      const data = await res.json().catch(() => ({}));
      if (!res.ok) {
        mostrarMsgBanner(data.error || "No se pudo quitar el fondo.", true);
        return;
      }
      currentUser = data.user || { ...currentUser, banner_url: null };
      pendingBannerDataUrl = "";
      actualizarAvatares();
      mostrarBotonesPreview(false);
      mostrarMsgBanner("");
    } catch {
      mostrarMsgBanner("Error de conexión.", true);
    }
  });

  btnToggleSettings?.addEventListener("click", () => {
    if (!accountSettingsPanel) return;
    accountSettingsPanel.hidden = !accountSettingsPanel.hidden;
    if (settingsMsg) settingsMsg.hidden = true;
  });

  newUsernameInput?.addEventListener("input", () => {
    const limpio = newUsernameInput.value.replace(/\s+/g, "");
    if (newUsernameInput.value !== limpio) newUsernameInput.value = limpio;
  });

  formChangeUsername?.addEventListener("submit", async (e) => {
    e.preventDefault();
    const username = newUsernameInput?.value.trim() || "";
    if (/\s/.test(username)) {
      mostrarMsgSettings("El usuario no puede contener espacios.", true);
      return;
    }
    mostrarMsgSettings("Guardando usuario...");
    try {
      const res = await fetch(`${apiBase}/api/profile/username`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json", ...getHeaders() },
        body: JSON.stringify({ username })
      });
      const data = await res.json().catch(() => ({}));
      if (!res.ok) {
        mostrarMsgSettings(data.error || "No se pudo cambiar el usuario.", true);
        return;
      }
      currentUser = data.user;
      if (perfilNombre) perfilNombre.textContent = `@${currentUser.username}`;
      notify();
      mostrarMsgSettings("Usuario actualizado.");
    } catch {
      mostrarMsgSettings("Error de conexión.", true);
    }
  });

  formChangePassword?.addEventListener("submit", async (e) => {
    e.preventDefault();
    mostrarMsgSettings("Actualizando contraseña...");
    try {
      const res = await fetch(`${apiBase}/api/profile/password`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json", ...getHeaders() },
        body: JSON.stringify({
          current_password: currentPassInput?.value || "",
          new_password: newPassInput?.value || ""
        })
      });
      const data = await res.json().catch(() => ({}));
      if (!res.ok) {
        mostrarMsgSettings(data.error || "No se pudo actualizar la contraseña.", true);
        return;
      }
      formChangePassword.reset();
      mostrarMsgSettings("Contraseña actualizada correctamente.");
    } catch {
      mostrarMsgSettings("Error de conexión.", true);
    }
  });

  restaurarSesion();
  return { getHeaders, getUser: () => currentUser, openLogin: abrirModal };
}