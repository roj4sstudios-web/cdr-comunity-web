export function initAuthUI({ apiBase, onAuthChange }) {
  const TOKEN_KEY = "cdr_auth_token";
  const DEFAULT_AVATAR = "media/silueta_mejorada.png";

  const btnAbrirPerfil = document.getElementById("btn-abrir-perfil");
  const textoPerfil = document.getElementById("texto-perfil");
  const avatarPerfilBtn = document.getElementById("avatar-perfil-btn");
  const perfilAvatar = document.getElementById("perfil-avatar");

  const lblCambiarAvatar = document.getElementById("lbl-cambiar-avatar");
  const inputAvatarFile = document.getElementById("input-avatar-file");
  const avatarPreviewActions = document.getElementById("avatar-preview-actions");
  const btnGuardarAvatar = document.getElementById("btn-guardar-avatar");
  const btnCancelarAvatar = document.getElementById("btn-cancelar-avatar");
  const btnQuitarAvatar = document.getElementById("btn-quitar-avatar");
  const avatarMsg = document.getElementById("avatar-msg");

  const perfilBanner = document.getElementById("perfil-banner");
  const inputBannerFile = document.getElementById("input-banner-file");
  const btnQuitarBanner = document.getElementById("btn-quitar-banner");
  const bannerMsg = document.getElementById("banner-msg");

  const perfilBioView = document.getElementById("perfil-bio-view");
  const perfilBioText = document.getElementById("perfil-bio-text");
  const btnEditBio = document.getElementById("btn-edit-bio");
  const perfilBioEditor = document.getElementById("perfil-bio-editor");
  const perfilBioInput = document.getElementById("perfil-bio-input");
  const perfilBioCount = document.getElementById("perfil-bio-count");
  const btnCancelBio = document.getElementById("btn-cancel-bio");
  const btnSaveBio = document.getElementById("btn-save-bio");
  const bioMsg = document.getElementById("bio-msg");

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
  const modalAdmin = document.getElementById("modal-admin");
  const cerrarModalAdmin = document.getElementById("cerrar-modal-admin");
  const adminSearch = document.getElementById("admin-search");
  const adminUsersList = document.getElementById("admin-users-list");

  const tabAdminUsers = document.getElementById("tab-admin-users");
  const tabAdminAccounts = document.getElementById("tab-admin-accounts");
  const tabAdminVisits = document.getElementById("tab-admin-visits");
  const tabAdminPrices = document.getElementById("tab-admin-prices");
  const tabAdminLogs = document.getElementById("tab-admin-logs");

  const adminPanelUsers = document.getElementById("admin-panel-users");
  const adminPanelAccounts = document.getElementById("admin-panel-accounts");
  const adminPanelVisits = document.getElementById("admin-panel-visits");
  const adminPanelPrices = document.getElementById("admin-panel-prices");
  const adminPanelLogs = document.getElementById("admin-panel-logs");

  const adminAddForm = document.getElementById("admin-add-user-form");
  const adminNewUser = document.getElementById("admin-new-user");
  const adminNewPass = document.getElementById("admin-new-pass");
  const adminNewRole = document.getElementById("admin-new-role");
  const adminMsg = document.getElementById("admin-msg");

  const adminAddAccountForm = document.getElementById("admin-add-account-form");
  const adminAccUser = document.getElementById("admin-acc-user");
  const adminAccName = document.getElementById("admin-acc-name");
  const adminAccRegion = document.getElementById("admin-acc-region");
  const adminAccValue = document.getElementById("admin-acc-value");
  const adminAccPrice = document.getElementById("admin-acc-price");
  const adminAccountsMsg = document.getElementById("admin-accounts-msg");
  const adminAccountsList = document.getElementById("admin-accounts-list");

  const adminPricesList = document.getElementById("admin-prices-list");
  const adminPricesMsg = document.getElementById("admin-prices-msg");
  const adminLogsList = document.getElementById("admin-logs-list");

  const visitsRangeLabel = document.getElementById("visits-range-label");
  const btnVisits7 = document.getElementById("btn-visits-7");
  const btnVisits30 = document.getElementById("btn-visits-30");
  const btnVisitsCsv = document.getElementById("btn-visits-csv");

  const visitsToday = document.getElementById("visits-today");
  const visitsTodaySub = document.getElementById("visits-today-sub");
  const visitsPeriodLbl = document.getElementById("visits-period-lbl");
  const visitsWeek = document.getElementById("visits-week");
  const visitsWeekSub = document.getElementById("visits-week-sub");
  const visitsPeak = document.getElementById("visits-peak");
  const visitsPeakSub = document.getElementById("visits-peak-sub");
  const visitsTotal = document.getElementById("visits-total");
  const visitsTotalSub = document.getElementById("visits-total-sub");
  const visitsChart = document.getElementById("visits-chart");
  const visitsRecentTitle = document.getElementById("visits-recent-title");
  const visitsRecentSub = document.getElementById("visits-recent-sub");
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
  const ADMIN_ACCOUNTS_API = `${apiBase}/api/admin/account-purchases`;
  const ADMIN_VISITS_API = `${apiBase}/api/admin/visits`;
  const ADMIN_PRICES_API = `${apiBase}/api/admin/prices`;
  const ADMIN_LOGS_API = `${apiBase}/api/admin/audit-log`;
  const PUBLIC_PRICES_API = `${apiBase}/api/prices`;
  const VISITS_TRACK_API = `${apiBase}/api/visits/track`;

  let mode = "login";
  let currentToken = localStorage.getItem(TOKEN_KEY) || "";
  let currentUser = null;
  let pendingAvatarDataUrl = "";
  let cacheUsuariosAdmin = [];
  let cacheVisitasData = null;
  let rangoVisitasActual = 7;

  function esStaff(user) {
    return user && ["admin", "owner"].includes(user.role);
  }

  function esOwner(user) {
    return Boolean(user && (user.is_owner || user.role === "owner"));
  }

  function bindSafeBackdropClose(backdropEl, onClose) {
    if (!backdropEl) return;
    let startedOnBackdrop = false;
    backdropEl.addEventListener("mousedown", (e) => {
      startedOnBackdrop = e.target === backdropEl;
    });
    backdropEl.addEventListener("click", (e) => {
      if (startedOnBackdrop && e.target === backdropEl) {
        onClose();
      }
      startedOnBackdrop = false;
    });
  }

  function getHeaders() {
    return currentToken ? { Authorization: `Bearer ${currentToken}` } : {};
  }

  function mostrarMsgAvatar(texto, esError = false) {
    if (!avatarMsg) return;
    avatarMsg.textContent = texto || "";
    avatarMsg.classList.toggle("is-error", esError);
    avatarMsg.hidden = !texto;
  }

  function mostrarPreviewAvatar(mostrar) {
    if (avatarPreviewActions) avatarPreviewActions.hidden = !mostrar;
    if (btnQuitarAvatar) {
      btnQuitarAvatar.hidden =
        mostrar || !currentUser?.avatar_url || Boolean(currentUser?.discord_id);
    }
  }

  function actualizarAvatares() {
    const url = currentUser?.avatar_url || DEFAULT_AVATAR;
    if (avatarPerfilBtn) avatarPerfilBtn.src = url;
    if (perfilAvatar) perfilAvatar.src = pendingAvatarDataUrl || url;

    const esCuentaLocal = Boolean(currentUser && !currentUser.discord_id);
    if (lblCambiarAvatar) lblCambiarAvatar.hidden = !esCuentaLocal;
    if (btnQuitarAvatar) {
      btnQuitarAvatar.hidden =
        !(esCuentaLocal && currentUser?.avatar_url && !pendingAvatarDataUrl);
    }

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
    if (btnQuitarBanner) {
      btnQuitarBanner.hidden = !currentUser?.banner_url;
    }
  }

  function mostrarMsgBanner(texto, esError = false) {
    if (!bannerMsg) return;
    bannerMsg.textContent = texto;
    bannerMsg.classList.toggle("is-error", esError);
    bannerMsg.hidden = !texto;
  }

  function renderBioPerfil() {
    const bio = (currentUser?.bio || "").trim();
    if (perfilBioText) {
      perfilBioText.textContent = bio || "Sin descripción aún.";
      perfilBioText.classList.toggle("is-empty", !bio);
    }
    if (perfilBioInput) perfilBioInput.value = bio;
    if (perfilBioCount) perfilBioCount.textContent = `${bio.length} / 200`;
  }

  function mostrarMsgBio(texto, esError = false) {
    if (!bioMsg) return;
    bioMsg.textContent = texto;
    bioMsg.classList.toggle("is-error", esError);
    bioMsg.hidden = !texto;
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
    if (role === "owner") {
      perfilBadge.textContent = "👑 OWNER";
      perfilBadge.classList.add("badge-owner");
    } else if (role === "admin") {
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
      btnAbrirAdmin.hidden = !esStaff(user);
    }

    const owner = esOwner(user);
    if (tabAdminPrices) {
      tabAdminPrices.hidden = !owner;
    }
    if (!owner && adminPanelPrices) {
      adminPanelPrices.hidden = true;
    }
  }

  function notify() {
    if (textoPerfil) {
      textoPerfil.textContent = currentUser ? `@${currentUser.username}` : "Iniciar sesión";
    }
    actualizarAvatares();
    if (currentUser) {
      aplicarBadgeYProgreso(currentUser);
      renderBioPerfil();
      window.CDRFriends?.refresh();
    } else {
      window.CDRFriends?.hide();
    }
    if (typeof onAuthChange === "function") {
      onAuthChange({ token: currentToken, user: currentUser, headers: getHeaders() });
    }
  }

  function cerrarModal() {
    if (modalAuth) modalAuth.hidden = true;
  }

  function cerrarAdminModal() {
    if (modalAdmin) modalAdmin.hidden = true;
  }

  function mostrarVistaPerfil() {
    if (vistaAuth) vistaAuth.hidden = true;
    if (vistaPerfil) vistaPerfil.hidden = false;
    if (perfilNombre && currentUser) perfilNombre.textContent = `@${currentUser.username}`;

    if (perfilBioView) perfilBioView.hidden = false;
    if (perfilBioEditor) perfilBioEditor.hidden = true;
    mostrarMsgBio("");
    renderBioPerfil();

    if (accountSettingsBox) {
      accountSettingsBox.hidden = Boolean(currentUser?.discord_id || currentUser?.google_id);
    }
    if (accountSettingsPanel) accountSettingsPanel.hidden = true;
    if (settingsMsg) settingsMsg.hidden = true;
    if (newUsernameInput && currentUser && !currentUser.discord_id && !currentUser.google_id) {
      newUsernameInput.value = currentUser.username || "";
    }

    pendingAvatarDataUrl = "";
    mostrarPreviewAvatar(false);
    mostrarMsgAvatar("");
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

  function mostrarMsgAccounts(texto, esError = false) {
    if (!adminAccountsMsg) return;
    adminAccountsMsg.hidden = false;
    adminAccountsMsg.textContent = texto;
    adminAccountsMsg.style.color = esError ? "#ff6b6b" : "#4ade80";
    setTimeout(() => { adminAccountsMsg.hidden = true; }, 3500);
  }

  function mostrarMsgPrecios(texto, esError = false) {
    if (!adminPricesMsg) return;
    adminPricesMsg.hidden = false;
    adminPricesMsg.textContent = texto;
    adminPricesMsg.style.color = esError ? "#ff6b6b" : "#4ade80";
    setTimeout(() => { adminPricesMsg.hidden = true; }, 3500);
  }

  function activarTabAdmin(activa) {
    const tabs = [
      [tabAdminUsers, adminPanelUsers],
      [tabAdminAccounts, adminPanelAccounts],
      [tabAdminVisits, adminPanelVisits],
      [tabAdminPrices, adminPanelPrices],
      [tabAdminLogs, adminPanelLogs]
    ];
    for (const [btn, panel] of tabs) {
      const isAct = btn === activa;
      btn?.classList.toggle("activa", isAct);
      if (panel) panel.hidden = !isAct;
    }
  }

  async function cargarHistorial() {
    if (!historialLista || !currentToken) return;
    historialLista.innerHTML = `<p class="admin-empty">Cargando historial...</p>`;
    try {
      const res = await fetch(`${apiBase}/api/my-subscriptions`, { headers: getHeaders() });
      const data = await res.json().catch(() => ({}));
      const items = data.items || [];
      const accounts = data.accounts || [];
      if (!items.length && !accounts.length) {
        historialLista.innerHTML = `<p class="admin-empty">Aún no tienes compras registradas.</p>`;
        return;
      }

      const botHtml = items
        .map(
          (item) => `
          <div class="historial-item">
            <div>
              <strong>Bot R · ${item.plan_code}</strong> · $${item.amount_usd} ${item.currency || "USD"}
              <div class="historial-meta">Estado: ${item.status} · Key: ${item.key_prefix || "Pendiente"}</div>
            </div>
          </div>`
        )
        .join("");

      const accHtml = accounts
        .map((acc) => {
          const fecha = new Date(acc.created_at).toLocaleDateString("es-DO", {
            day: "2-digit", month: "short", year: "numeric"
          });
          return `
          <div class="historial-item historial-item-account">
            <div>
              <strong>Cuenta · ${acc.account_name}</strong> · $${acc.price_usd} USD
              <div class="historial-meta">Región: ${acc.region} · Valor: ${acc.account_value} · ${fecha}</div>
            </div>
          </div>`;
        })
        .join("");

      historialLista.innerHTML = accHtml + botHtml;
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
      .map((u) => {
        const avatar = u.avatar_url || DEFAULT_AVATAR;
        const role = u.role || "common";
        const isOwner = Boolean(u.is_owner || role === "owner");

        const controlsHtml = isOwner
          ? `<span class="owner-locked-pill" title="Cuenta protegida del Dueño">👑 OWNER · PROTEGIDO</span>`
          : `
          <div class="role-pills" role="group" aria-label="Rol de @${u.username}">
            <button type="button" class="role-pill ${role === "common" ? "is-active is-common" : ""}" data-user-id="${u.id}" data-role="common">COMÚN</button>
            <button type="button" class="role-pill ${role === "vip" ? "is-active is-vip" : ""}" data-user-id="${u.id}" data-role="vip">VIP</button>
            <button type="button" class="role-pill ${role === "admin" ? "is-active is-admin" : ""}" data-user-id="${u.id}" data-role="admin">ADMIN</button>
          </div>
          <button type="button" class="btn-admin-del" data-user-id="${u.id}" data-username="${u.username}" title="Eliminar usuario" aria-label="Eliminar a @${u.username}">
            <svg viewBox="0 0 24 24" width="15" height="15" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round">
              <polyline points="3 6 5 6 21 6"/>
              <path d="M19 6l-1 14a2 2 0 0 1-2 2H8a2 2 0 0 1-2-2L5 6"/>
              <path d="M10 11v6M14 11v6"/>
              <path d="M9 6V4a1 1 0 0 1 1-1h4a1 1 0 0 1 1 1v2"/>
            </svg>
          </button>`;

        return `
      <div class="admin-user-row">
        <div class="admin-user-left">
          <img src="${avatar}" alt="" class="admin-user-avatar">
          <div class="admin-user-info">
            <strong>@${u.username}</strong>
            <span>${u.purchases || 0} compra(s)</span>
          </div>
        </div>
        <div class="admin-user-actions">
          ${controlsHtml}
        </div>
      </div>`;
      })
      .join("");

    adminUsersList.querySelectorAll(".role-pill").forEach((btn) => {
      btn.addEventListener("click", async () => {
        const targetId = btn.dataset.userId;
        const newRole = btn.dataset.role;
        const item = cacheUsuariosAdmin.find((x) => String(x.id) === String(targetId));
        if (!item || item.role === newRole) return;

        btn.disabled = true;
        try {
          const res = await fetch(`${ADMIN_USERS_API}/${targetId}/role`, {
            method: "PATCH",
            headers: { "Content-Type": "application/json", ...getHeaders() },
            body: JSON.stringify({ role: newRole })
          });
          const data = await res.json().catch(() => ({}));
          if (!res.ok) throw new Error(data.error || "No se pudo actualizar el rol.");
          item.role = newRole;
          if (currentUser && String(currentUser.id) === String(targetId)) {
            currentUser.role = newRole;
            currentUser.effective_role =
              newRole === "common" && Number(currentUser.purchases || 0) >= 3
                ? "vip"
                : newRole;
            aplicarBadgeYProgreso(currentUser);
          }
          renderListaAdmin(adminSearch?.value || "");
          mostrarMsgAdmin(`Rol de @${item.username} actualizado a ${newRole.toUpperCase()}.`);
        } catch (err) {
          mostrarMsgAdmin(err.message || "No se pudo actualizar el rol.", true);
          btn.disabled = false;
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
          cacheUsuariosAdmin = cacheUsuariosAdmin.filter((x) => String(x.id) !== String(targetId));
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

  function llenarSelectCompradores() {
    if (!adminAccUser) return;
    const prev = adminAccUser.value;
    adminAccUser.innerHTML = `<option value="">Selecciona @usuario...</option>` +
      cacheUsuariosAdmin
        .map((u) => `<option value="${u.id}">@${u.username}</option>`)
        .join("");
    if (prev) adminAccUser.value = prev;
  }

  async function cargarComprasCuentasAdmin() {
    if (!adminAccountsList) return;
    llenarSelectCompradores();
    adminAccountsList.classList.add("audit-log-grid");
    adminAccountsList.innerHTML = `<span class="admin-empty">Cargando ventas de cuentas...</span>`;
    try {
      const res = await fetch(ADMIN_ACCOUNTS_API, { headers: getHeaders() });
      const data = await res.json().catch(() => ({}));
      const list = data.purchases || [];
      if (!list.length) {
        adminAccountsList.innerHTML = `<span class="admin-empty">Aún no hay ventas de cuentas registradas.</span>`;
        return;
      }
      adminAccountsList.innerHTML = list.map((p) => {
        const fecha = new Date(p.created_at).toLocaleString("es-DO", {
          day: "2-digit", month: "short", year: "numeric", hour: "2-digit", minute: "2-digit"
        });
        return `
          <article class="audit-log-card log-create">
            <div class="audit-log-top">
              <div class="audit-log-actor">
                <strong class="audit-log-user">@${p.username}</strong>
                <span class="audit-log-badge">$${p.price_usd} USD</span>
              </div>
              <div class="audit-log-actor">
                <time class="audit-log-time">${fecha}</time>
                <button type="button" class="btn-admin-del btn-del-account" data-id="${p.id}" title="Eliminar venta">×</button>
              </div>
            </div>
            <p class="audit-log-detail">
              <strong>${p.account_name}</strong> · Región: ${p.region} · Valor: ${p.account_value}
            </p>
          </article>`;
      }).join("");

      adminAccountsList.querySelectorAll(".btn-del-account").forEach((btn) => {
        btn.addEventListener("click", async () => {
          if (!confirm("¿Eliminar este registro de venta de cuenta?")) return;
          btn.disabled = true;
          try {
            const res = await fetch(`${ADMIN_ACCOUNTS_API}/${btn.dataset.id}`, {
              method: "DELETE",
              headers: getHeaders()
            });
            if (!res.ok) throw new Error("No se pudo eliminar.");
            mostrarMsgAccounts("Registro eliminado.");
            cargarComprasCuentasAdmin();
          } catch (err) {
            mostrarMsgAccounts(err.message, true);
            btn.disabled = false;
          }
        });
      });
    } catch {
      adminAccountsList.innerHTML = `<span class="admin-empty">Error al cargar ventas de cuentas.</span>`;
    }
  }

  adminAddAccountForm?.addEventListener("submit", async (e) => {
    e.preventDefault();
    try {
      const res = await fetch(ADMIN_ACCOUNTS_API, {
        method: "POST",
        headers: { "Content-Type": "application/json", ...getHeaders() },
        body: JSON.stringify({
          user_id: adminAccUser?.value,
          account_name: adminAccName?.value.trim(),
          region: adminAccRegion?.value.trim(),
          account_value: adminAccValue?.value.trim(),
          price_usd: Number(adminAccPrice?.value)
        })
      });
      const data = await res.json().catch(() => ({}));
      if (!res.ok) throw new Error(data.error || "No se pudo registrar la venta.");
      adminAddAccountForm.reset();
      const targetUser = cacheUsuariosAdmin.find((u) => String(u.id) === String(data.purchase.user_id));
      if (targetUser) targetUser.purchases = data.purchases;
      mostrarMsgAccounts(
        data.became_vip
          ? `Venta registrada. ¡@${data.purchase.username} subió a VIP!`
          : `Venta registrada para @${data.purchase.username} (${data.purchases}/3 compras).`
      );
      cargarComprasCuentasAdmin();
    } catch (err) {
      mostrarMsgAccounts(err.message || "Error al registrar.", true);
    }
  });

  function renderVisitasPanel(data, rangoDias = 7) {
    if (!visitsChart || !visitsRecentList) return;
    const daysRaw = data?.days || [];
    const days = rangoDias === 7 ? daysRaw.slice(-7) : daysRaw;

    if (visitsRangeLabel && days.length) {
      const parseLocal = (iso) => new Date(`${iso}T12:00:00`);
      const dIni = parseLocal(days[0].date);
      const dFin = parseLocal(days[days.length - 1].date);
      const mesFin = dFin.toLocaleDateString("es-DO", { month: "long" });
      const anioFin = dFin.getFullYear();
      visitsRangeLabel.textContent = `Del ${dIni.getDate()} al ${dFin.getDate()} de ${mesFin} de ${anioFin}`;
    }

    const totalPeriodo = days.reduce((acc, d) => acc + (Number(d.count) || 0), 0);
    const avg = days.length ? Math.round(totalPeriodo / days.length) : 0;
    const diasConVisitas = days.filter((d) => Number(d.count) > 0).length;

    const todayItem = days[days.length - 1] || { count: 0 };
    const yesterdayItem = days.length >= 2 ? days[days.length - 2] : { count: 0 };

    let peakItem = days[0] || { count: 0, date: "" };
    for (const d of days) {
      if ((Number(d.count) || 0) >= (Number(peakItem.count) || 0)) {
        peakItem = d;
      }
    }
    const peakDateFmt = peakItem.date
      ? new Date(`${peakItem.date}T12:00:00`).toLocaleDateString("es-DO", {
          weekday: "long",
          day: "numeric",
          month: "short"
        })
      : "—";

    if (visitsToday) visitsToday.textContent = String(Number(todayItem.count) || 0);
    if (visitsTodaySub) visitsTodaySub.textContent = `Ayer: ${Number(yesterdayItem.count) || 0} en todo el día`;
    if (visitsPeriodLbl) visitsPeriodLbl.textContent = `Últimos ${days.length || rangoDias} días`;
    if (visitsWeek) visitsWeek.textContent = String(totalPeriodo);
    if (visitsWeekSub) visitsWeekSub.textContent = `Promedio: ${avg} por día`;
    if (visitsPeak) visitsPeak.textContent = String(Number(peakItem.count) || 0);
    if (visitsPeakSub) visitsPeakSub.textContent = peakDateFmt.charAt(0).toUpperCase() + peakDateFmt.slice(1);
    if (visitsTotal) visitsTotal.textContent = String(data.total || totalPeriodo);
    if (visitsTotalSub) visitsTotalSub.textContent = `Días con visitas esta semana: ${diasConVisitas}`;

    const maxRaw = Math.max(1, ...days.map((d) => Number(d.count) || 0));
    const maxVal = Math.ceil(maxRaw / 4) * 4 || 4;
    const midVal = Math.round(maxVal / 2);

    const W = 620;
    const H = 250;
    const padL = 36;
    const padR = 26;
    const padT = 28;
    const padB = 34;
    const plotW = W - padL - padR;
    const plotH = H - padT - padB;

    const pts = days.map((d, i) => {
      const x = days.length > 1 ? padL + (i / (days.length - 1)) * plotW : W / 2;
      const count = Number(d.count) || 0;
      const y = padT + plotH - (count / maxVal) * plotH;
      const isToday = i === days.length - 1;
      const dObj = d.date ? new Date(`${d.date}T12:00:00`) : null;
      const shortLbl = isToday && dObj
        ? `hoy ${dObj.getDate()}`
        : String(d.label || "").replace(",", "");
      return { x, y, count, shortLbl, fullLbl: d.label || d.date, isToday };
    });

    const linePath = pts
      .map((p, i) => `${i === 0 ? "M" : "L"} ${p.x.toFixed(1)} ${p.y.toFixed(1)}`)
      .join(" ");

    const avgY = (padT + plotH - (avg / maxVal) * plotH).toFixed(1);

    const gridLines = [
      { v: 0, y: padT + plotH },
      { v: midVal, y: padT + plotH / 2 },
      { v: maxVal, y: padT }
    ]
      .map(
        (g) => `
        <line x1="${padL}" y1="${g.y.toFixed(1)}" x2="${W - padR}" y2="${g.y.toFixed(1)}" stroke="currentColor" stroke-opacity="0.09" stroke-width="1"/>
        <text x="${padL - 10}" y="${(g.y + 4).toFixed(1)}" text-anchor="end" fill="currentColor" fill-opacity="0.55" font-size="11">${g.v}</text>`
      )
      .join("");

    const avgLine = `
      <line x1="${padL}" y1="${avgY}" x2="${W - padR}" y2="${avgY}" stroke="currentColor" stroke-opacity="0.4" stroke-dasharray="5 5" stroke-width="1.2"/>
      <text x="${padL + 2}" y="${(Number(avgY) - 7).toFixed(1)}" fill="currentColor" fill-opacity="0.65" font-size="11">Promedio: ${avg}</text>`;

    const dots = pts
      .map((p) => {
        const fillColor = p.isToday ? "var(--card)" : "#e83e66";
        const strokeColor = "#141414";
        return `
          <g class="flow-dot" data-label="${p.fullLbl}" data-count="${p.count}" data-x="${p.x.toFixed(1)}" data-y="${p.y.toFixed(1)}">
            <circle cx="${p.x.toFixed(1)}" cy="${p.y.toFixed(1)}" r="14" fill="transparent"/>
            <circle class="flow-ring" cx="${p.x.toFixed(1)}" cy="${p.y.toFixed(1)}" r="12" fill="#e83e66"/>
            <circle class="flow-circle" cx="${p.x.toFixed(1)}" cy="${p.y.toFixed(1)}" r="5" fill="${fillColor}" stroke="${strokeColor}" stroke-width="2"/>
            <text class="flow-val" x="${p.x.toFixed(1)}" y="${(p.y - 12).toFixed(1)}" text-anchor="middle" fill="currentColor" font-size="11" font-weight="700">${p.count}</text>
            <text x="${p.x.toFixed(1)}" y="${H - 10}" text-anchor="middle" fill="currentColor" fill-opacity="0.6" font-size="11">${p.shortLbl}</text>
          </g>`;
      })
      .join("");

    visitsChart.innerHTML = `
      <div class="flow-tooltip" id="flow-tooltip"></div>
      <svg viewBox="0 0 ${W} ${H}" class="visits-flow-svg" role="img" aria-label="Visitas por día">
        ${gridLines}
        ${avgLine}
        ${linePath ? `<path d="${linePath}" fill="none" stroke="#e83e66" stroke-width="3" stroke-linecap="round" stroke-linejoin="round"/>` : ""}
        ${dots}
      </svg>
    `;

    const tooltip = visitsChart.querySelector("#flow-tooltip");
    const svg = visitsChart.querySelector("svg");
    visitsChart.querySelectorAll(".flow-dot").forEach((g) => {
      g.addEventListener("mouseenter", () => {
        if (!tooltip || !svg) return;
        const rect = svg.getBoundingClientRect();
        if (rect.width === 0) return;
        const xPct = (Number(g.dataset.x) / W) * 100;
        const yPct = (Number(g.dataset.y) / H) * 100;
        const cnt = Number(g.dataset.count) || 0;
        tooltip.textContent = `${g.dataset.label}: ${cnt} ${cnt === 1 ? "visita" : "visitas"}`;
        tooltip.style.left = `${xPct}%`;
        tooltip.style.top = `${yPct}%`;
        tooltip.classList.add("is-visible");
      });
      g.addEventListener("mouseleave", () => {
        tooltip?.classList.remove("is-visible");
      });
    });

    const recent = data.recent || [];
    const usersCount = recent.filter((v) => Boolean(v.username)).length;
    const guestsCount = recent.length - usersCount;

    if (visitsRecentTitle) visitsRecentTitle.textContent = `Últimas ${recent.length} visitas`;
    if (visitsRecentSub) {
      visitsRecentSub.textContent = `${usersCount} ${usersCount === 1 ? "usuario" : "usuarios"} · ${guestsCount} ${guestsCount === 1 ? "invitado" : "invitados"}`;
    }

    if (!recent.length) {
      visitsRecentList.innerHTML = `<span class="admin-empty">Aún no hay visitas registradas.</span>`;
      return;
    }

    visitsRecentList.innerHTML = recent
      .map((v) => {
        const hora = new Date(v.created_at).toLocaleString("es-DO", {
          day: "numeric",
          month: "short",
          hour: "2-digit",
          minute: "2-digit"
        });
        const quien = v.username
          ? `<strong>@${v.username}</strong>`
          : `<span class="visit-guest">Invitado</span>`;
        return `
          <div class="visit-row-clean">
            ${quien}
            <span class="visit-time">${hora}</span>
          </div>`;
      })
      .join("");
  }

  async function cargarVisitasAdmin() {
    if (!visitsChart || !visitsRecentList) return;
    visitsChart.innerHTML = `<span class="admin-empty">Cargando flujo de visitas...</span>`;
    try {
      const res = await fetch(ADMIN_VISITS_API, { headers: getHeaders() });
      const data = await res.json().catch(() => ({}));
      cacheVisitasData = data;
      renderVisitasPanel(data, rangoVisitasActual);
    } catch {
      visitsChart.innerHTML = `<span class="admin-empty">Error al cargar el flujo de visitas.</span>`;
    }
  }

  btnVisits7?.addEventListener("click", () => {
    rangoVisitasActual = 7;
    btnVisits7.classList.add("is-active");
    btnVisits30?.classList.remove("is-active");
    if (cacheVisitasData) renderVisitasPanel(cacheVisitasData, 7);
  });

  btnVisits30?.addEventListener("click", () => {
    rangoVisitasActual = 30;
    btnVisits30.classList.add("is-active");
    btnVisits7?.classList.remove("is-active");
    if (cacheVisitasData) renderVisitasPanel(cacheVisitasData, 30);
  });

  btnVisitsCsv?.addEventListener("click", () => {
    if (!cacheVisitasData?.days?.length) return;
    const rows = [["Fecha", "Etiqueta", "Visitas"]];
    for (const d of cacheVisitasData.days) {
      rows.push([d.date, `"${String(d.label || "").replace(/"/g, '""')}"`, d.count]);
    }
    const csv = rows.map((r) => r.join(",")).join("\n");
    const blob = new Blob([csv], { type: "text/csv;charset=utf-8;" });
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    a.download = `visitas-cdr-${new Date().toISOString().slice(0, 10)}.csv`;
    a.click();
    URL.revokeObjectURL(url);
  });

  async function cargarPreciosAdmin() {
    if (!adminPricesList) return;
    if (!esOwner(currentUser)) {
      adminPricesList.innerHTML = `<span class="admin-empty">Solo el Dueño (Owner) puede modificar los precios.</span>`;
      return;
    }
    adminPricesList.innerHTML = `<span class="admin-empty">Cargando precios...</span>`;
    try {
      const res = await fetch(PUBLIC_PRICES_API);
      const data = await res.json().catch(() => ({}));
      const items = Object.values(data.prices || {});
      adminPricesList.innerHTML = items.map((p) => `
        <div class="admin-user-row">
          <div class="admin-user-info">
            <strong>${p.label}</strong>
            <span>Último cambio: ${p.updated_by || "sistema"}</span>
          </div>
          <div class="admin-user-actions">
            <input type="number" step="0.5" min="1" class="admin-price-input" data-plan="${p.plan_code}" value="${p.amount_usd}" style="width:80px;padding:5px 8px;border-radius:6px;border:1px solid var(--border);background:var(--bg);color:var(--fg);">
            <button type="button" class="btn-admin-add btn-save-price" data-plan="${p.plan_code}">Guardar</button>
          </div>
        </div>
      `).join("");

      adminPricesList.querySelectorAll(".btn-save-price").forEach((btn) => {
        btn.addEventListener("click", async () => {
          const plan = btn.dataset.plan;
          const input = adminPricesList.querySelector(`.admin-price-input[data-plan="${plan}"]`);
          const val = Number(input?.value);
          btn.disabled = true;
          try {
            const res = await fetch(`${ADMIN_PRICES_API}/${plan}`, {
              method: "PATCH",
              headers: { "Content-Type": "application/json", ...getHeaders() },
              body: JSON.stringify({ amount_usd: val })
            });
            const out = await res.json().catch(() => ({}));
            if (!res.ok) throw new Error(out.error || "Error al guardar.");
            mostrarMsgPrecios(`Precio de "${out.price.label}" actualizado a $${out.price.amount_usd} USD.`);
            window.dispatchEvent(new CustomEvent("cdr:prices-updated"));
          } catch (err) {
            mostrarMsgPrecios(err.message || "No se pudo actualizar.", true);
          } finally {
            btn.disabled = false;
          }
        });
      });
    } catch {
      adminPricesList.innerHTML = `<span class="admin-empty">Error al cargar precios.</span>`;
    }
  }

  function obtenerMetaAccionLog(action) {
    const act = String(action || "").toUpperCase();
    if (act.includes("ROL")) return { cls: "log-role", label: "ROL ACTUALIZADO" };
    if (act.includes("PRECIO")) return { cls: "log-price", label: "PRECIO ACTUALIZADO" };
    if (act.includes("CUENTA_VENDIDA")) return { cls: "log-create", label: "CUENTA VENDIDA" };
    if (act.includes("CUENTA_ELIMINADA")) return { cls: "log-delete", label: "CUENTA ELIMINADA" };
    if (act.includes("CREADO")) return { cls: "log-create", label: "USUARIO CREADO" };
    if (act.includes("ELIMINADO")) return { cls: "log-delete", label: "USUARIO ELIMINADO" };
    return { cls: "log-default", label: act.replace(/_/g, " ") || "CAMBIO" };
  }

  async function cargarLogsAdmin() {
    if (!adminLogsList) return;
    adminLogsList.classList.add("audit-log-grid");
    adminLogsList.innerHTML = `<span class="admin-empty">Cargando registro...</span>`;
    try {
      const res = await fetch(ADMIN_LOGS_API, { headers: getHeaders() });
      const data = await res.json().catch(() => ({}));
      const logs = data.logs || [];
      if (!logs.length) {
        adminLogsList.innerHTML = `<span class="admin-empty">Aún no hay cambios registrados.</span>`;
        return;
      }
      adminLogsList.innerHTML = logs.map((l) => {
        const fecha = new Date(l.created_at).toLocaleString("es-DO", {
          day: "2-digit", month: "short", year: "numeric", hour: "2-digit", minute: "2-digit"
        });
        const meta = obtenerMetaAccionLog(l.action);
        return `
          <article class="audit-log-card ${meta.cls}">
            <div class="audit-log-top">
              <div class="audit-log-actor">
                <strong class="audit-log-user">@${l.admin_username}</strong>
                <span class="audit-log-badge">${meta.label}</span>
              </div>
              <time class="audit-log-time">${fecha}</time>
            </div>
            <p class="audit-log-detail">${l.detail}</p>
          </article>`;
      }).join("");
    } catch {
      adminLogsList.innerHTML = `<span class="admin-empty">Error al cargar el registro.</span>`;
    }
  }

  tabAdminUsers?.addEventListener("click", () => {
    activarTabAdmin(tabAdminUsers);
  });

  tabAdminAccounts?.addEventListener("click", () => {
    activarTabAdmin(tabAdminAccounts);
    cargarComprasCuentasAdmin();
  });

  tabAdminVisits?.addEventListener("click", () => {
    activarTabAdmin(tabAdminVisits);
    cargarVisitasAdmin();
  });

  tabAdminPrices?.addEventListener("click", () => {
    if (!esOwner(currentUser)) return;
    activarTabAdmin(tabAdminPrices);
    cargarPreciosAdmin();
  });

  tabAdminLogs?.addEventListener("click", () => {
    activarTabAdmin(tabAdminLogs);
    cargarLogsAdmin();
  });

  btnAbrirAdmin?.addEventListener("click", async () => {
    if (!modalAdmin || !adminUsersList) return;
    if (modalAuth) modalAuth.hidden = true;
    modalAdmin.hidden = false;
    aplicarBadgeYProgreso(currentUser);
    activarTabAdmin(tabAdminUsers);
    adminUsersList.innerHTML = `<span class="admin-empty">Cargando usuarios...</span>`;

    try {
      const res = await fetch(ADMIN_USERS_API, { headers: getHeaders() });
      const data = await res.json().catch(() => ({}));
      cacheUsuariosAdmin = data.users || [];
      renderListaAdmin(adminSearch?.value || "");
      llenarSelectCompradores();
    } catch {
      adminUsersList.innerHTML = `<span class="admin-empty">Error al cargar usuarios.</span>`;
    }
  });

  cerrarModalAdmin?.addEventListener("click", cerrarAdminModal);
  bindSafeBackdropClose(modalAdmin, cerrarAdminModal);

  adminSearch?.addEventListener("input", () => renderListaAdmin(adminSearch.value));

  btnEditBio?.addEventListener("click", () => {
    if (!currentUser) return;
    if (perfilBioInput) perfilBioInput.value = currentUser.bio || "";
    if (perfilBioCount) {
      perfilBioCount.textContent = `${(perfilBioInput?.value || "").length} / 200`;
    }
    if (perfilBioView) perfilBioView.hidden = true;
    if (perfilBioEditor) perfilBioEditor.hidden = false;
    mostrarMsgBio("");
    perfilBioInput?.focus();
  });

  btnCancelBio?.addEventListener("click", () => {
    if (perfilBioEditor) perfilBioEditor.hidden = true;
    if (perfilBioView) perfilBioView.hidden = false;
    mostrarMsgBio("");
  });

  perfilBioInput?.addEventListener("input", () => {
    if (perfilBioCount) perfilBioCount.textContent = `${perfilBioInput.value.length} / 200`;
  });

  btnSaveBio?.addEventListener("click", async () => {
    if (!currentUser || !perfilBioInput) return;
    const bio = perfilBioInput.value.trim();
    btnSaveBio.disabled = true;
    mostrarMsgBio("Guardando...");
    try {
      const res = await fetch(`${apiBase}/api/profile/bio`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json", ...getHeaders() },
        body: JSON.stringify({ bio })
      });
      const data = await res.json().catch(() => ({}));
      if (!res.ok) {
        mostrarMsgBio(data.error || "No se pudo guardar la descripción.", true);
        return;
      }
      currentUser = data.user || { ...currentUser, bio: data.bio };
      renderBioPerfil();
      if (perfilBioEditor) perfilBioEditor.hidden = true;
      if (perfilBioView) perfilBioView.hidden = false;
      mostrarMsgBio("");
    } catch {
      mostrarMsgBio("Error de conexión.", true);
    } finally {
      btnSaveBio.disabled = false;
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

  inputAvatarFile?.addEventListener("change", () => {
    const file = inputAvatarFile.files?.[0];
    if (!file || !currentUser || currentUser.discord_id) return;

    const validos = ["image/png", "image/jpeg", "image/webp", "image/gif"];
    if (!validos.includes(file.type)) {
      mostrarMsgAvatar("Formato no válido. Usa PNG, JPG, WEBP o GIF.", true);
      inputAvatarFile.value = "";
      return;
    }

    const isGif = file.type === "image/gif";
    const maxBytes = isGif ? 5 * 1024 * 1024 : 3 * 1024 * 1024;
    if (file.size > maxBytes) {
      mostrarMsgAvatar(
        isGif ? "El GIF no puede superar los 5 MB." : "La imagen no puede superar los 3 MB.",
        true
      );
      inputAvatarFile.value = "";
      return;
    }

    const reader = new FileReader();
    reader.onload = () => {
      pendingAvatarDataUrl = String(reader.result || "");
      if (perfilAvatar) perfilAvatar.src = pendingAvatarDataUrl;
      mostrarPreviewAvatar(true);
      mostrarMsgAvatar("Vista previa lista. Pulsa Guardar foto para confirmar.");
    };
    reader.readAsDataURL(file);
  });

  btnCancelarAvatar?.addEventListener("click", () => {
    pendingAvatarDataUrl = "";
    if (inputAvatarFile) inputAvatarFile.value = "";
    actualizarAvatares();
    mostrarPreviewAvatar(false);
    mostrarMsgAvatar("");
  });

  btnGuardarAvatar?.addEventListener("click", async () => {
    if (!pendingAvatarDataUrl || !currentUser || currentUser.discord_id) return;
    btnGuardarAvatar.disabled = true;
    mostrarMsgAvatar("Subiendo foto de perfil...");
    try {
      const res = await fetch(`${apiBase}/api/profile/avatar`, {
        method: "POST",
        headers: { "Content-Type": "application/json", ...getHeaders() },
        body: JSON.stringify({ dataUrl: pendingAvatarDataUrl })
      });
      const data = await res.json().catch(() => ({}));
      if (!res.ok) {
        mostrarMsgAvatar(data.error || "No se pudo guardar la foto.", true);
        return;
      }
      currentUser = data.user || { ...currentUser, avatar_url: data.avatar_url };
      pendingAvatarDataUrl = "";
      if (inputAvatarFile) inputAvatarFile.value = "";
      actualizarAvatares();
      mostrarPreviewAvatar(false);
      mostrarMsgAvatar("Foto de perfil actualizada.");
      setTimeout(() => mostrarMsgAvatar(""), 2500);
    } catch {
      mostrarMsgAvatar("Error de conexión al subir la foto.", true);
    } finally {
      btnGuardarAvatar.disabled = false;
    }
  });

  btnQuitarAvatar?.addEventListener("click", async () => {
    if (!currentUser || currentUser.discord_id) return;
    mostrarMsgAvatar("Quitando foto...");
    try {
      const res = await fetch(`${apiBase}/api/profile/avatar`, {
        method: "DELETE",
        headers: getHeaders()
      });
      const data = await res.json().catch(() => ({}));
      if (!res.ok) {
        mostrarMsgAvatar(data.error || "No se pudo quitar la foto.", true);
        return;
      }
      currentUser = data.user || { ...currentUser, avatar_url: null };
      pendingAvatarDataUrl = "";
      actualizarAvatares();
      mostrarPreviewAvatar(false);
      mostrarMsgAvatar("Foto restaurada a la silueta por defecto.");
      setTimeout(() => mostrarMsgAvatar(""), 2500);
    } catch {
      mostrarMsgAvatar("Error de conexión.", true);
    }
  });

  btnAbrirPerfil?.addEventListener("click", abrirModal);
  btnCerrar?.addEventListener("click", cerrarModal);
  btnLogoCerrar?.addEventListener("click", cerrarModal);
  bindSafeBackdropClose(modalAuth, cerrarModal);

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
    pendingAvatarDataUrl = "";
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

  document.getElementById("btn-google-auth")?.addEventListener("click", () => {
    window.location.href = `${apiBase}/api/auth/google`;
  });

  const params = new URLSearchParams(window.location.search);
  const tokenOAuth = params.get("auth_token");
  if (tokenOAuth) {
    currentToken = tokenOAuth;
    localStorage.setItem(TOKEN_KEY, currentToken);
    params.delete("auth_token");
    const q = params.toString();
    history.replaceState(null, "", window.location.pathname + (q ? `?${q}` : ""));
  }

  inputBannerFile?.addEventListener("change", async () => {
    const file = inputBannerFile.files?.[0];
    inputBannerFile.value = "";
    if (!file || !currentUser) return;

    const isGif = file.type === "image/gif" || /\.gif$/i.test(file.name);
    const isVipOrAdmin =
      currentUser.effective_role === "vip" ||
      currentUser.role === "admin" ||
      currentUser.role === "owner";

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

    mostrarMsgBanner("Subiendo fondo...");
    const reader = new FileReader();
    reader.onload = async () => {
      try {
        const res = await fetch(`${apiBase}/api/profile/banner`, {
          method: "POST",
          headers: { "Content-Type": "application/json", ...getHeaders() },
          body: JSON.stringify({ dataUrl: String(reader.result || "") })
        });
        const data = await res.json().catch(() => ({}));
        if (!res.ok) {
          mostrarMsgBanner(data.error || "No se pudo subir el fondo.", true);
          return;
        }
        currentUser = data.user || { ...currentUser, banner_url: data.banner_url };
        actualizarAvatares();
        mostrarMsgBanner("Fondo actualizado.");
        setTimeout(() => mostrarMsgBanner(""), 2500);
      } catch {
        mostrarMsgBanner("Error de conexión al subir el fondo.", true);
      }
    };
    reader.readAsDataURL(file);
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
      actualizarAvatares();
      mostrarMsgBanner("");
    } catch {
      mostrarMsgBanner("Error de conexión.", true);
    }
  });

  const modalAdminCard = document.querySelector("#modal-admin .modal-card-admin");
  const ADMIN_SIZE_KEY = "cdr_admin_modal_size";

  if (modalAdminCard && window.matchMedia("(min-width: 769px)").matches) {
    try {
      const saved = JSON.parse(localStorage.getItem(ADMIN_SIZE_KEY) || "null");
      if (saved?.w) modalAdminCard.style.width = `${saved.w}px`;
      if (saved?.h) modalAdminCard.style.height = `${saved.h}px`;
    } catch {}

    if ("ResizeObserver" in window) {
      let resizeTimer;
      const ro = new ResizeObserver((entries) => {
        if (modalAdminCard.closest("#modal-admin")?.hidden) return;
        const rect = entries[0]?.contentRect;
        if (!rect || rect.width < 300) return;
        clearTimeout(resizeTimer);
        resizeTimer = setTimeout(() => {
          localStorage.setItem(
            ADMIN_SIZE_KEY,
            JSON.stringify({
              w: Math.round(modalAdminCard.offsetWidth),
              h: Math.round(modalAdminCard.offsetHeight)
            })
          );
        }, 200);
      });
      ro.observe(modalAdminCard);
    }
  }

  restaurarSesion();
  return { getHeaders, getUser: () => currentUser, openLogin: abrirModal };
}