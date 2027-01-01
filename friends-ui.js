(function () {
  const API_BASE =
    window.CDR_API_BASE ||
    (location.hostname === "localhost" || location.hostname === "127.0.0.1"
      ? "http://localhost:3000"
      : "https://cdr-comunity-api.onrender.com");

  const TOKEN_KEY = "cdr_auth_token";
  const state = {
    open: false,
    tab: "friends", // "friends" | "requests" | "add"
    friends: [],
    incoming: [],
    outgoing: [],
    pendingCount: 0,
    filterText: "",
    searchResults: [],
    searchTimer: null
  };

  function getToken() {
    return localStorage.getItem(TOKEN_KEY) || "";
  }

  async function apiFetch(path, options = {}) {
    const token = getToken();
    const res = await fetch(`${API_BASE}${path}`, {
      ...options,
      headers: {
        "Content-Type": "application/json",
        Authorization: token ? `Bearer ${token}` : "",
        ...(options.headers || {})
      }
    });
    const data = await res.json().catch(() => ({}));
    if (!res.ok) throw new Error(data.error || "Error en la solicitud.");
    return data;
  }

  function escapeHtml(str) {
    return String(str || "")
      .replace(/&/g, "&amp;")
      .replace(/</g, "&lt;")
      .replace(/>/g, "&gt;")
      .replace(/"/g, "&quot;");
  }

  function avatarMarkup(user) {
    if (user?.avatar_url) {
      return `<img src="${escapeHtml(user.avatar_url)}" alt="" class="cdr-f-avatar-img">`;
    }
    return `<span class="cdr-f-avatar-ico" aria-hidden="true">
      <svg viewBox="0 0 24 24" width="16" height="16" fill="none" stroke="currentColor" stroke-width="2">
        <circle cx="12" cy="8" r="4"></circle>
        <path d="M4 20c0-4 3.6-7 8-7s8 3 8 7"></path>
      </svg>
    </span>`;
  }

  function ensureMount() {
    let wrap = document.getElementById("cdr-friends-wrap");
    if (wrap) return wrap;

    const barra = document.querySelector(".barra-tema") || document.body;
    wrap = document.createElement("div");
    wrap.id = "cdr-friends-wrap";
    wrap.className = "cdr-friends-wrap";
    wrap.hidden = !getToken();

    wrap.innerHTML = `
      <button type="button" id="cdr-friends-btn" class="cdr-friends-btn" aria-expanded="false">
        <svg viewBox="0 0 24 24" width="16" height="16" fill="none" stroke="currentColor" stroke-width="2" aria-hidden="true">
          <path d="M16 21v-2a4 4 0 0 0-4-4H6a4 4 0 0 0-4 4v2"></path>
          <circle cx="9" cy="7" r="4"></circle>
          <path d="M22 21v-2a4 4 0 0 0-3-3.87"></path>
          <path d="M16 3.13a4 4 0 0 1 0 7.75"></path>
        </svg>
        <span>Amigos</span>
        <span id="cdr-friends-badge" class="cdr-friends-badge" hidden>0</span>
      </button>

      <div id="cdr-friends-panel" class="cdr-friends-panel" hidden>
        <div class="cdr-f-header">
          <h3>Amigos</h3>
          <button type="button" id="cdr-f-close" class="cdr-f-close" aria-label="Cerrar">&times;</button>
        </div>

        <div class="cdr-f-tabs" role="tablist">
          <button type="button" class="cdr-f-tab activa" data-tab="friends">Amigos</button>
          <button type="button" class="cdr-f-tab" data-tab="requests">Solicitudes (<span id="cdr-f-req-count">0</span>)</button>
          <button type="button" class="cdr-f-tab" data-tab="add">Agregar</button>
        </div>

        <div class="cdr-f-search-wrap">
          <svg viewBox="0 0 24 24" width="15" height="15" fill="none" stroke="currentColor" stroke-width="2" aria-hidden="true">
            <circle cx="11" cy="11" r="7"></circle>
            <path d="m20 20-3.5-3.5"></path>
          </svg>
          <input type="text" id="cdr-f-search" placeholder="Buscar @usuario" autocomplete="off">
        </div>

        <div id="cdr-f-status" class="cdr-f-status" aria-live="polite"></div>
        <div id="cdr-f-list" class="cdr-f-list"></div>
      </div>
    `;

    barra.insertBefore(wrap, barra.firstChild);

    wrap.querySelector("#cdr-friends-btn").addEventListener("click", togglePanel);
    wrap.querySelector("#cdr-f-close").addEventListener("click", () => setOpen(false));

    wrap.querySelectorAll(".cdr-f-tab").forEach((btn) => {
      btn.addEventListener("click", () => {
        state.tab = btn.dataset.tab;
        wrap.querySelectorAll(".cdr-f-tab").forEach((t) => t.classList.toggle("activa", t === btn));
        const input = wrap.querySelector("#cdr-f-search");
        input.value = "";
        state.filterText = "";
        state.searchResults = [];
        setStatus("");
        if (state.tab === "add") {
          input.placeholder = "Buscar o escribir @usuario";
          input.focus();
        } else {
          input.placeholder = "Buscar @usuario";
        }
        renderList();
      });
    });

    wrap.querySelector("#cdr-f-search").addEventListener("input", (e) => {
      const val = e.target.value;
      state.filterText = val.trim().toLowerCase().replace(/^@+/, "");
      if (state.tab === "add") {
        clearTimeout(state.searchTimer);
        if (state.filterText.length < 2) {
          state.searchResults = [];
          renderList();
          return;
        }
        state.searchTimer = setTimeout(() => buscarEnServidor(state.filterText), 250);
      } else {
        renderList();
      }
    });

    document.addEventListener("click", (e) => {
      if (state.open && !wrap.contains(e.target)) setOpen(false);
    });

    return wrap;
  }

  function setStatus(msg, isError = false) {
    const el = document.getElementById("cdr-f-status");
    if (!el) return;
    el.textContent = msg;
    el.classList.toggle("error", Boolean(isError));
  }

  function setOpen(open) {
    state.open = open;
    const panel = document.getElementById("cdr-friends-panel");
    const btn = document.getElementById("cdr-friends-btn");
    if (!panel || !btn) return;
    panel.hidden = !open;
    btn.classList.toggle("activo", open);
    btn.setAttribute("aria-expanded", String(open));
    if (open) cargarResumen();
  }

  function togglePanel() {
    setOpen(!state.open);
  }

  function updateCounters() {
    const badge = document.getElementById("cdr-friends-badge");
    const reqCount = document.getElementById("cdr-f-req-count");
    if (reqCount) reqCount.textContent = String(state.pendingCount);
    if (badge) {
      badge.textContent = String(state.pendingCount);
      badge.hidden = state.pendingCount <= 0;
    }
  }

  async function cargarResumen() {
    const wrap = ensureMount();
    if (!getToken()) {
      wrap.hidden = true;
      return;
    }
    wrap.hidden = false;
    try {
      const data = await apiFetch("/api/friends");
      state.friends = data.friends || [];
      state.incoming = data.incoming || [];
      state.outgoing = data.outgoing || [];
      state.pendingCount = data.pending_count || 0;
      updateCounters();
      renderList();
    } catch (err) {
      setStatus(err.message, true);
    }
  }

  async function buscarEnServidor(q) {
    try {
      const data = await apiFetch(`/api/friends/search?q=${encodeURIComponent(q)}`);
      state.searchResults = data.results || [];
      renderList();
    } catch (err) {
      setStatus(err.message, true);
    }
  }

  function renderList() {
    const list = document.getElementById("cdr-f-list");
    if (!list) return;

    if (state.tab === "friends") {
      const items = state.friends.filter((item) =>
        !state.filterText || item.user.username.toLowerCase().includes(state.filterText)
      );
      if (!items.length) {
        list.innerHTML = `<p class="cdr-f-empty">${state.filterText ? "Sin resultados." : "Aún no tienes amigos agregados."}</p>`;
        return;
      }
      list.innerHTML = items
        .map(
          (item) => `
        <div class="cdr-f-row">
          <div class="cdr-f-user">
            ${avatarMarkup(item.user)}
            <span class="cdr-f-name">@${escapeHtml(item.user.username)}</span>
          </div>
          <button type="button" class="cdr-f-icon-btn" data-action="remove" data-id="${escapeHtml(item.friendship_id)}" title="Eliminar amigo">
            <svg viewBox="0 0 24 24" width="16" height="16" fill="none" stroke="currentColor" stroke-width="2">
              <path d="M16 21v-2a4 4 0 0 0-4-4H5a4 4 0 0 0-4 4v2"></path>
              <circle cx="8.5" cy="7" r="4"></circle>
              <line x1="23" y1="11" x2="17" y2="11"></line>
            </svg>
          </button>
        </div>`
        )
        .join("");
    } else if (state.tab === "requests") {
      const incoming = state.incoming.filter((i) =>
        !state.filterText || i.user.username.toLowerCase().includes(state.filterText)
      );
      const outgoing = state.outgoing.filter((i) =>
        !state.filterText || i.user.username.toLowerCase().includes(state.filterText)
      );

      if (!incoming.length && !outgoing.length) {
        list.innerHTML = `<p class="cdr-f-empty">No tienes solicitudes pendientes.</p>`;
        return;
      }

      const inHtml = incoming
        .map(
          (item) => `
        <div class="cdr-f-row">
          <div class="cdr-f-user">
            ${avatarMarkup(item.user)}
            <span class="cdr-f-name">@${escapeHtml(item.user.username)}</span>
          </div>
          <div class="cdr-f-actions">
            <button type="button" class="cdr-f-pill aceptar" data-action="accept" data-id="${escapeHtml(item.friendship_id)}">Aceptar</button>
            <button type="button" class="cdr-f-pill rechazar" data-action="remove" data-id="${escapeHtml(item.friendship_id)}">Rechazar</button>
          </div>
        </div>`
        )
        .join("");

      const outHtml = outgoing.length
        ? `<div class="cdr-f-sublabel">Enviadas</div>` +
          outgoing
            .map(
              (item) => `
          <div class="cdr-f-row">
            <div class="cdr-f-user">
              ${avatarMarkup(item.user)}
              <span class="cdr-f-name">@${escapeHtml(item.user.username)}</span>
            </div>
            <button type="button" class="cdr-f-pill rechazar" data-action="remove" data-id="${escapeHtml(item.friendship_id)}">Cancelar</button>
          </div>`
            )
            .join("")
        : "";

      list.innerHTML = inHtml + outHtml;
    } else {
      if (state.filterText.length < 2) {
        list.innerHTML = `<p class="cdr-f-empty">Escribe al menos 2 letras para buscar usuarios.</p>`;
        return;
      }
      if (!state.searchResults.length) {
        list.innerHTML = `<p class="cdr-f-empty">No se encontraron usuarios con "@${escapeHtml(state.filterText)}".</p>`;
        return;
      }
      list.innerHTML = state.searchResults
        .map((u) => {
          let actionHtml = `<button type="button" class="cdr-f-pill aceptar" data-action="add" data-username="${escapeHtml(u.username)}">Agregar</button>`;
          if (u.relation === "friends") {
            actionHtml = `<span class="cdr-f-tag">Amigos</span>`;
          } else if (u.relation === "outgoing") {
            actionHtml = `<span class="cdr-f-tag">Enviada</span>`;
          } else if (u.relation === "incoming") {
            actionHtml = `<button type="button" class="cdr-f-pill aceptar" data-action="accept" data-id="${escapeHtml(u.friendship_id)}">Aceptar</button>`;
          }
          return `
        <div class="cdr-f-row">
          <div class="cdr-f-user">
            ${avatarMarkup(u)}
            <span class="cdr-f-name">@${escapeHtml(u.username)}</span>
          </div>
          ${actionHtml}
        </div>`;
        })
        .join("");
    }

    list.querySelectorAll("button[data-action]").forEach((btn) => {
      btn.addEventListener("click", async () => {
        const action = btn.dataset.action;
        const id = btn.dataset.id;
        const username = btn.dataset.username;
        btn.disabled = true;
        try {
          if (action === "add") {
            const res = await apiFetch("/api/friends/request", {
              method: "POST",
              body: JSON.stringify({ username })
            });
            setStatus(res.auto_accepted ? `¡Ahora eres amigo de @${username}!` : `Solicitud enviada a @${username}.`);
            await buscarEnServidor(state.filterText);
            await cargarResumen();
          } else if (action === "accept") {
            await apiFetch(`/api/friends/${encodeURIComponent(id)}/accept`, { method: "POST" });
            setStatus("Solicitud aceptada.");
            await cargarResumen();
          } else if (action === "remove") {
            await apiFetch(`/api/friends/${encodeURIComponent(id)}`, { method: "DELETE" });
            setStatus("Actualizado.");
            await cargarResumen();
          }
        } catch (err) {
          setStatus(err.message, true);
          btn.disabled = false;
        }
      });
    });
  }

  window.CDRFriends = {
    refresh: cargarResumen,
    hide: () => {
      const wrap = document.getElementById("cdr-friends-wrap");
      if (wrap) wrap.hidden = true;
      setOpen(false);
    }
  };

  document.addEventListener("DOMContentLoaded", () => {
    ensureMount();
    if (getToken()) cargarResumen();
  });
})();