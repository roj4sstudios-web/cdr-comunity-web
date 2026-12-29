import { initAuthUI } from "./auth-ui.js";

const DISCORD = "https://discord.gg/ux8vZk8SnV";
const API_BASE =
  window.location.hostname === "localhost" || window.location.hostname === "127.0.0.1"
    ? "http://localhost:3000"
    : "https://cdr-comunity-api.onrender.com";

const ZELLE_REQUEST_ENDPOINT = `${API_BASE}/api/payments/zelle/request`;
const PAYPAL_CREATE_ENDPOINT = `${API_BASE}/api/payments/paypal/create-order`;
const PAYPAL_CAPTURE_ENDPOINT = `${API_BASE}/api/payments/paypal/capture-order`;
const PRICES_ENDPOINT = `${API_BASE}/api/prices`;
const WHATSAPP_BOT = "13858379851";

for (const id of ["c1", "c2"]) {
  const el = document.getElementById(id);
  if (el) el.innerHTML = "<span>CDR COMUNITY</span><span>✦</span>".repeat(16);
}

// Tema (Oscuro / Claro)
const KEY_TEMA = "cdr_theme";
const btnTema = document.getElementById("toggle-tema");

function aplicarTema(tema) {
  const esClaro = tema === "light";
  document.documentElement.setAttribute("data-theme", esClaro ? "light" : "dark");
  if (btnTema) {
    btnTema.setAttribute("aria-checked", String(esClaro));
    btnTema.setAttribute("aria-label", esClaro ? "Cambiar a tema oscuro" : "Cambiar a tema claro");
  }
}

const temaGuardado = localStorage.getItem(KEY_TEMA);
const prefiereClaro = window.matchMedia && window.matchMedia("(prefers-color-scheme: light)").matches;
aplicarTema(temaGuardado || (prefiereClaro ? "light" : "dark"));

btnTema?.addEventListener("click", () => {
  const actual = document.documentElement.getAttribute("data-theme") === "light" ? "light" : "dark";
  const siguiente = actual === "light" ? "dark" : "light";
  localStorage.setItem(KEY_TEMA, siguiente);
  aplicarTema(siguiente);
});

// Animación repetible al hacer scroll en las cartas .productos
const cartasProd = document.querySelectorAll(".productos");
const timersCartas = new WeakMap();

if ("IntersectionObserver" in window && cartasProd.length) {
  const obs = new IntersectionObserver(
    entries => {
      entries.forEach(entry => {
        const el = entry.target;
        const timerPrevio = timersCartas.get(el);
        if (timerPrevio) clearTimeout(timerPrevio);

        if (entry.isIntersecting) {
          requestAnimationFrame(() => el.classList.add("visible"));
        } else {
          const t = setTimeout(() => el.classList.remove("visible"), 140);
          timersCartas.set(el, t);
        }
      });
    },
    { threshold: 0.12 }
  );
  cartasProd.forEach(c => obs.observe(c));
} else {
  cartasProd.forEach(c => c.classList.add("visible"));
}

// Discord
const b = document.getElementById("discord");
const btnCopiar = document.getElementById("copiar");
const aviso = document.getElementById("aviso");
let avisoTimer;

function mostrarAviso(texto) {
  if (!aviso) return;
  aviso.textContent = texto;
  clearTimeout(avisoTimer);
  avisoTimer = setTimeout(() => { aviso.textContent = ""; }, 3000);
}

if (DISCORD && b) {
  b.href = DISCORD;
  b.setAttribute("aria-disabled", "false");
  btnCopiar?.addEventListener("click", async () => {
    try {
      await navigator.clipboard.writeText(DISCORD);
      mostrarAviso("¡Enlace de Discord copiado!");
    } catch {
      mostrarAviso(`Copia este enlace: ${DISCORD}`);
    }
  });
}

// Pestañas Bot R
const tabs = document.querySelectorAll(".tab");
const paneles = {
  generales: document.getElementById("panel-generales"),
  admins: document.getElementById("panel-admins"),
  auto: document.getElementById("panel-auto")
};

tabs.forEach(tab => {
  tab.addEventListener("click", () => {
    const target = tab.dataset.tab;
    if (!target || !paneles[target]) return;
    tabs.forEach(t => {
      const esActiva = t === tab;
      t.classList.toggle("activa", esActiva);
      t.setAttribute("aria-selected", String(esActiva));
    });
    Object.entries(paneles).forEach(([key, panel]) => {
      if (panel) panel.hidden = key !== target;
    });
  });
});

// WhatsApp Bot R
const WA_MSG = "Hola, quiero info sobre Bot R de CDR Comunity.";
const waBtn = document.getElementById("whatsapp");
const btnCopiarCmds = document.getElementById("copiar-cmds");
const avisoProd = document.getElementById("aviso-prod");
let prodTimer;

function mostrarAvisoProd(msg) {
  if (!avisoProd) return;
  avisoProd.textContent = msg;
  clearTimeout(prodTimer);
  prodTimer = setTimeout(() => { avisoProd.textContent = ""; }, 3200);
}

if (waBtn) {
  const digits = WHATSAPP_BOT.replace(/\D/g, "");
  if (digits) {
    waBtn.href = `https://wa.me/${digits}?text=${encodeURIComponent(WA_MSG)}`;
  } else {
    waBtn.href = "#";
    waBtn.removeAttribute("target");
    waBtn.addEventListener("click", e => {
      e.preventDefault();
      mostrarAvisoProd("Agrega el número de Bot R en WHATSAPP_BOT dentro de script.js.");
    });
  }
}

btnCopiarCmds?.addEventListener("click", async () => {
  const resumen = "BOT R (prefijo .) — Generales: .menu, .bot, .afk, .salirafk, .reglas, .tiktok/.tt, .sticker/.s, .ver | Admins: .tagall, .hidetag/.tag, .mute, .unmute, .ban, .grupo, .setreglas";
  try {
    await navigator.clipboard.writeText(resumen);
    mostrarAvisoProd("Resumen de comandos copiado.");
  } catch {
    mostrarAvisoProd(resumen);
  }
});

// Cuentas Discord
const discordCuentas = document.getElementById("discord-cuentas");
const btnCopiarCuentas = document.getElementById("copiar-cuentas");
const avisoCuentas = document.getElementById("aviso-cuentas");
let cuentasTimer;

if (discordCuentas && DISCORD) discordCuentas.href = DISCORD;
btnCopiarCuentas?.addEventListener("click", async () => {
  const guia = "CDR COMUNITY — Cuentas: abre ticket en #TICKETS o menciona a un admin. Formato: Región, Precio, Plataforma.";
  try {
    await navigator.clipboard.writeText(guia);
    if (avisoCuentas) {
      avisoCuentas.textContent = "Guía de cuentas copiada.";
      clearTimeout(cuentasTimer);
      cuentasTimer = setTimeout(() => { avisoCuentas.textContent = ""; }, 3200);
    }
  } catch {
    if (avisoCuentas) avisoCuentas.textContent = guia;
  }
});

// Scrims WhatsApp
const SCRIM_WINGS_1 = "https://chat.whatsapp.com/DQR4CQE2YPmGpkWKTIY4j5";
const SCRIM_WINGS_2 = "https://chat.whatsapp.com/DtXmLxFR1hpIXqOO8ZQQKS";
const btnUnirseScrims = document.getElementById("unirse-scrims");
const scrimsElegir = document.getElementById("scrims-elegir");
const btnCopiarScrims = document.getElementById("copiar-scrims");
const avisoScrims = document.getElementById("aviso-scrims");
let scrimsTimer;

function mostrarAvisoScrims(msg) {
  if (!avisoScrims) return;
  avisoScrims.textContent = msg;
  clearTimeout(scrimsTimer);
  scrimsTimer = setTimeout(() => { avisoScrims.textContent = ""; }, 3200);
}

btnUnirseScrims?.addEventListener("click", () => {
  if (!scrimsElegir) return;
  const abrir = scrimsElegir.hidden;
  scrimsElegir.hidden = !abrir;
  if (abrir) {
    window.open(SCRIM_WINGS_1, "_blank", "noopener,noreferrer");
    mostrarAvisoScrims("Abriendo Scrim Wings 1. También puedes elegir Scrim Wings 2 aquí abajo.");
  }
});

btnCopiarScrims?.addEventListener("click", async () => {
  const texto = `1. SCRIM WINGS: ${SCRIM_WINGS_1}\n2. SCRIM WINGS 2: ${SCRIM_WINGS_2}`;
  try {
    await navigator.clipboard.writeText(texto);
    mostrarAvisoScrims("Enlaces de Scrims copiados.");
  } catch {
    mostrarAvisoScrims(texto);
  }
});

// Auth modular
let currentAuthHeaders = {};
const authUI = initAuthUI({
  apiBase: API_BASE,
  onAuthChange: ({ headers }) => {
    currentAuthHeaders = headers || {};
  }
});

// Venta modular de Bot R + Precios dinámicos desde el backend
let planSeleccionado = "monthly";
let mesesBot = 1;
let metodoSeleccionado = "zelle";
let preciosDinamicos = { weekly: 3, monthly: 5, quarterly: 10 };

const planCards = document.querySelectorAll(".plan-card");
const precioMensual = document.getElementById("precio-mensual");
const cantMeses = document.getElementById("cant-meses");
const btnMenosMes = document.getElementById("menos-mes");
const btnMasMes = document.getElementById("mas-mes");
const btnComprarBot = document.getElementById("btn-comprar-bot");
const textoComprarBot = document.getElementById("texto-comprar-bot");
const checkLegal = document.getElementById("acepto-legal");
const avisoVenta = document.getElementById("aviso-venta");

const metodoRadios = document.querySelectorAll('input[name="metodo_pago"]');
const boxZelle = document.getElementById("box-zelle");
const inputZelleSender = document.getElementById("zelle-sender");
const inputZelleRef = document.getElementById("zelle-ref");

function obtenerTotalVenta() {
  if (planSeleccionado === "weekly") return preciosDinamicos.weekly;
  if (planSeleccionado === "quarterly") return preciosDinamicos.quarterly;
  return mesesBot * preciosDinamicos.monthly;
}

function actualizarUIPlanes() {
  const elWeekly = document.querySelector('[data-plan="weekly"] .precio-num');
  const elQuarterly = document.querySelector('[data-plan="quarterly"] .precio-num');

  if (elWeekly) elWeekly.textContent = `$${preciosDinamicos.weekly}`;
  if (elQuarterly) elQuarterly.textContent = `$${preciosDinamicos.quarterly}`;
  if (precioMensual) precioMensual.textContent = `$${mesesBot * preciosDinamicos.monthly}`;
  if (cantMeses) cantMeses.textContent = mesesBot === 1 ? "1 mes" : `${mesesBot} meses`;

  planCards.forEach(card => {
    card.classList.toggle("plan-activo", card.dataset.plan === planSeleccionado);
  });

  if (textoComprarBot) {
    const total = obtenerTotalVenta();
    textoComprarBot.textContent =
      metodoSeleccionado === "zelle"
        ? `ENVIAR COMPROBANTE ZELLE — $${total} USD`
        : metodoSeleccionado === "paypal"
          ? `PAGAR CON PAYPAL — $${total} USD`
          : `AZUL PRÓXIMAMENTE — $${total} USD`;
  }
}

async function cargarPreciosPublicos() {
  try {
    const res = await fetch(PRICES_ENDPOINT);
    const data = await res.json().catch(() => ({}));
    if (data.prices) {
      if (data.prices.weekly) preciosDinamicos.weekly = Number(data.prices.weekly.amount_usd);
      if (data.prices.monthly) preciosDinamicos.monthly = Number(data.prices.monthly.amount_usd);
      if (data.prices.quarterly) preciosDinamicos.quarterly = Number(data.prices.quarterly.amount_usd);
      actualizarUIPlanes();
    }
  } catch {}
}

window.addEventListener("cdr:prices-updated", cargarPreciosPublicos);
cargarPreciosPublicos();

planCards.forEach(card => {
  card.addEventListener("click", e => {
    if (e.target.closest(".meses-ctrl")) return;
    planSeleccionado = card.dataset.plan || "monthly";
    actualizarUIPlanes();
  });
});

btnMenosMes?.addEventListener("click", () => {
  mesesBot = Math.max(1, mesesBot - 1);
  planSeleccionado = "monthly";
  actualizarUIPlanes();
});

btnMasMes?.addEventListener("click", () => {
  mesesBot = Math.min(24, mesesBot + 1);
  planSeleccionado = "monthly";
  actualizarUIPlanes();
});

metodoRadios.forEach(radio => {
  radio.addEventListener("change", () => {
    metodoSeleccionado = radio.value;
    document.querySelectorAll(".metodo-opcion").forEach(label => {
      label.classList.toggle("metodo-activo", label.contains(radio) && radio.checked);
    });
    if (boxZelle) boxZelle.hidden = metodoSeleccionado !== "zelle";
    actualizarUIPlanes();
  });
});

actualizarUIPlanes();

btnComprarBot?.addEventListener("click", async () => {
  if (metodoSeleccionado === "azul") {
    if (avisoVenta) {
      avisoVenta.textContent =
        "Azul — RD está pendiente de afiliación (próximamente). Usa Zelle o PayPal.";
    }
    return;
  }

  if (!currentAuthHeaders?.Authorization) {
    if (avisoVenta) {
      avisoVenta.textContent =
        "Debes iniciar sesión o crear una cuenta (con usuario o Discord) antes de comprar.";
    }
    document.getElementById("btn-abrir-perfil")?.click();
    return;
  }

  if (!checkLegal?.checked) {
    if (avisoVenta) avisoVenta.textContent = "Debes aceptar los documentos legales antes de continuar.";
    return;
  }

  const payloadBase = {
    plan_code: planSeleccionado,
    months_qty: planSeleccionado === "monthly" ? mesesBot : planSeleccionado === "quarterly" ? 3 : 0,
    legal_accepted: true
  };

  if (metodoSeleccionado === "paypal") {
    if (avisoVenta) avisoVenta.textContent = "Creando orden de PayPal...";
    try {
      const res = await fetch(PAYPAL_CREATE_ENDPOINT, {
        method: "POST",
        headers: { "Content-Type": "application/json", ...currentAuthHeaders },
        body: JSON.stringify(payloadBase)
      });
      const data = await res.json().catch(() => ({}));
      if (res.ok && data.approve_url) {
        window.location.href = data.approve_url;
      } else if (avisoVenta) {
        avisoVenta.textContent = data.error || "No se pudo iniciar el pago con PayPal.";
      }
    } catch {
      if (avisoVenta) avisoVenta.textContent = "Error de red al conectar con PayPal.";
    }
    return;
  }

  if (metodoSeleccionado === "zelle") {
    if (avisoVenta) avisoVenta.textContent = "Enviando comprobante de Zelle...";
    try {
      const res = await fetch(ZELLE_REQUEST_ENDPOINT, {
        method: "POST",
        headers: { "Content-Type": "application/json", ...currentAuthHeaders },
        body: JSON.stringify({
          ...payloadBase,
          sender_name: inputZelleSender?.value || "",
          reference: inputZelleRef?.value || ""
        })
      });
      const data = await res.json().catch(() => ({}));
      if (avisoVenta) {
        avisoVenta.textContent = res.ok
          ? data.message
          : (data.error || "No se pudo registrar el pago Zelle.");
      }
      if (res.ok && inputZelleRef) inputZelleRef.value = "";
    } catch {
      if (avisoVenta) avisoVenta.textContent = "Error de red al enviar Zelle.";
    }
  }
});

// Captura automática al volver de PayPal
(async function revisarRetornoPayPal() {
  const params = new URLSearchParams(window.location.search);
  const pago = params.get("pago");
  const token = params.get("token");

  if (pago === "cancel" && avisoVenta) {
    avisoVenta.textContent = "El pago fue cancelado.";
    window.history.replaceState({}, "", window.location.pathname);
    return;
  }

  if (pago !== "paypal_ok" || !token) return;

  if (avisoVenta) avisoVenta.textContent = "Confirmando tu pago en PayPal...";
  try {
    const res = await fetch(PAYPAL_CAPTURE_ENDPOINT, {
      method: "POST",
      headers: { "Content-Type": "application/json", ...authUI.getHeaders() },
      body: JSON.stringify({ order_id: token })
    });
    const data = await res.json().catch(() => ({}));
    if (data.ready && data.key && avisoVenta) {
      avisoVenta.innerHTML = `Pago confirmado. Tu key (guárdala ahora, solo se muestra una vez): <code>${data.key}</code>`;
    } else if (data.alreadyClaimed && avisoVenta) {
      avisoVenta.textContent = "Este pago ya fue procesado. Revisa tu historial en Mi Perfil.";
    } else if (avisoVenta) {
      avisoVenta.textContent = data.error || "No se pudo confirmar el pago de PayPal.";
    }
  } catch {
    if (avisoVenta) avisoVenta.textContent = "Error al confirmar el pago con el servidor.";
  } finally {
    window.history.replaceState({}, "", window.location.pathname);
  }
})();