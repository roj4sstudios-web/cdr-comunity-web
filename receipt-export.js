const DEFAULT_LOGO = "media/logo_redondo.png";

function formatPlan(planCode, monthsQty) {
  const code = String(planCode || "").toLowerCase();
  if (code === "weekly") return "1 Semana (7 días)";
  if (code === "quarterly") return "3 Meses (90 días)";
  if (code === "monthly") {
    const m = Number(monthsQty) || 1;
    return m === 1 ? "Mensual (1 mes)" : `Mensual (${m} meses)`;
  }
  return String(planCode || "Plan Bot R").toUpperCase();
}

function formatEstado(status) {
  const s = String(status || "").toLowerCase();
  if (s === "active") return "ACTIVA / PAGADA";
  if (s === "pending_review") return "EN REVISIÓN (ZELLE)";
  if (s === "revoked") return "REVOCADA";
  if (s === "expired") return "EXPIRADA";
  return s.toUpperCase() || "PENDIENTE";
}

function formatFecha(iso) {
  if (!iso) return "Pendiente";
  try {
    return new Date(iso).toLocaleDateString("es-DO", {
      year: "numeric",
      month: "long",
      day: "numeric"
    });
  } catch {
    return "Pendiente";
  }
}

function obtenerKeyVisible(item) {
  if (item.full_key) return String(item.full_key);
  if (item.key_prefix) return `${item.key_prefix}...`;
  return "Pendiente";
}

function escapeHtml(str) {
  return String(str || "")
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;");
}

function roundRect(ctx, x, y, w, h, r) {
  ctx.beginPath();
  ctx.moveTo(x + r, y);
  ctx.arcTo(x + w, y, x + w, y + h, r);
  ctx.arcTo(x + w, y + h, x, y + h, r);
  ctx.arcTo(x, y + h, x, y, r);
  ctx.arcTo(x, y, x + w, y, r);
  ctx.closePath();
}

function loadImage(src) {
  return new Promise((resolve) => {
    const img = new Image();
    img.crossOrigin = "anonymous";
    img.onload = () => resolve(img);
    img.onerror = () => resolve(null);
    img.src = src;
  });
}

export async function exportarComprobantePNG({ item, username }) {
  const width = 760;
  const height = 560;
  const canvas = document.createElement("canvas");
  canvas.width = width;
  canvas.height = height;
  const ctx = canvas.getContext("2d");

  // Fondo principal
  ctx.fillStyle = "#08080c";
  ctx.fillRect(0, 0, width, height);

  // Tarjeta interna
  roundRect(ctx, 28, 28, width - 56, height - 56, 20);
  ctx.fillStyle = "#121218";
  ctx.fill();
  ctx.lineWidth = 2;
  ctx.strokeStyle = "#2b2b34";
  ctx.stroke();

  // Franja superior con degradado de marca
  const grad = ctx.createLinearGradient(28, 28, width - 28, 28);
  grad.addColorStop(0, "#ff9955");
  grad.addColorStop(1, "#ff4f7a");
  roundRect(ctx, 28, 28, width - 56, 10, 5);
  ctx.fillStyle = grad;
  ctx.fill();

  // Logo circular
  const logo = await loadImage(DEFAULT_LOGO);
  if (logo) {
    ctx.save();
    ctx.beginPath();
    ctx.arc(88, 96, 30, 0, Math.PI * 2);
    ctx.closePath();
    ctx.clip();
    ctx.drawImage(logo, 58, 66, 60, 60);
    ctx.restore();
  }

  // Encabezado
  const textX = logo ? 134 : 62;
  ctx.fillStyle = "#ffffff";
  ctx.font = "bold 28px system-ui, -apple-system, sans-serif";
  ctx.fillText("CDR COMUNITY", textX, 92);

  ctx.fillStyle = "#9a9a9f";
  ctx.font = "500 15px system-ui, -apple-system, sans-serif";
  ctx.fillText("COMPROBANTE OFICIAL DE SUSCRIPCIÓN — BOT R", textX, 118);

  // Línea separadora
  ctx.strokeStyle = "#26262f";
  ctx.lineWidth = 1;
  ctx.beginPath();
  ctx.moveTo(60, 148);
  ctx.lineTo(width - 60, 148);
  ctx.stroke();

  const keyTexto = obtenerKeyVisible(item);

  const filas = [
    ["Usuario", `@${username || "usuario"}`],
    ["ID de Orden", String(item.id || "—")],
    ["Plan", formatPlan(item.plan_code, item.months_qty)],
    ["Monto", `$${item.amount_usd} ${item.currency || "USD"}`],
    ["Método de pago", String(item.payment_provider || "—").toUpperCase()],
    ["Estado", formatEstado(item.status)],
    ["Licencia (Key)", keyTexto],
    ["Fecha de compra", formatFecha(item.created_at)],
    ["Vencimiento", formatFecha(item.expires_at)]
  ];

  let y = 190;
  for (const [label, value] of filas) {
    ctx.fillStyle = "#8e8e95";
    ctx.font = "500 15px system-ui, -apple-system, sans-serif";
    ctx.fillText(label, 62, y);

    ctx.fillStyle =
      label === "Estado" && String(item.status).toLowerCase() === "active"
        ? "#4ade80"
        : "#f4f4f6";
    ctx.font =
      label === "Licencia (Key)"
        ? "600 14px ui-monospace, SFMono-Regular, Menlo, Consolas, monospace"
        : "600 16px system-ui, -apple-system, sans-serif";
    ctx.textAlign = "right";
    ctx.fillText(String(value), width - 62, y);
    ctx.textAlign = "left";

    y += 33;
  }

  // Pie de página
  ctx.strokeStyle = "#26262f";
  ctx.beginPath();
  ctx.moveTo(60, height - 86);
  ctx.lineTo(width - 60, height - 86);
  ctx.stroke();

  ctx.fillStyle = "#7a7a82";
  ctx.font = "400 13px system-ui, -apple-system, sans-serif";
  ctx.fillText(
    "Conserva este comprobante en un lugar seguro. No compartas tu licencia con terceros.",
    62,
    height - 56
  );

  // Descargar PNG
  const shortId = String(item.id || "orden").slice(0, 8);
  const link = document.createElement("a");
  link.download = `comprobante-cdr-${shortId}.png`;
  link.href = canvas.toDataURL("image/png");
  document.body.appendChild(link);
  link.click();
  link.remove();
}

export function exportarComprobantePDF({ item, username }) {
  const win = window.open("", "_blank", "width=760,height=680");
  if (!win) {
    alert("Permite las ventanas emergentes para descargar el comprobante en PDF.");
    return;
  }

  const estado = formatEstado(item.status);
  const esActiva = String(item.status || "").toLowerCase() === "active";
  const keyTexto = obtenerKeyVisible(item);

  const html = `<!doctype html>
<html lang="es">
<head>
  <meta charset="utf-8">
  <title>Comprobante CDR — ${escapeHtml(String(item.id || "").slice(0, 8))}</title>
  <style>
    * { box-sizing: border-box; }
    body {
      margin: 0;
      padding: 32px;
      font-family: system-ui, -apple-system, "Segoe UI", Roboto, sans-serif;
      background: #f4f4f6;
      color: #111;
    }
    .recibo {
      max-width: 640px;
      margin: 0 auto;
      background: #fff;
      border: 1px solid #e2e2e7;
      border-radius: 14px;
      overflow: hidden;
    }
    .top-bar {
      height: 8px;
      background: linear-gradient(90deg, #ff9955, #ff4f7a);
    }
    .inner { padding: 28px 32px; }
    .header {
      display: flex;
      align-items: center;
      gap: 14px;
      padding-bottom: 18px;
      border-bottom: 1px solid #e8e8ed;
    }
    .header img {
      width: 52px;
      height: 52px;
      border-radius: 50%;
      object-fit: cover;
    }
    .header h1 { margin: 0; font-size: 22px; }
    .header p { margin: 2px 0 0; font-size: 13px; color: #666; }
    .tabla { width: 100%; border-collapse: collapse; margin-top: 18px; }
    .tabla td {
      padding: 10px 0;
      border-bottom: 1px solid #f0f0f4;
      font-size: 14px;
    }
    .tabla td:first-child { color: #666; }
    .tabla td:last-child { text-align: right; font-weight: 600; word-break: break-all; }
    .key-cell {
      font-family: ui-monospace, SFMono-Regular, Menlo, Consolas, monospace;
      font-size: 13px;
    }
    .estado-ok { color: #16a34a; }
    .footer {
      margin-top: 22px;
      font-size: 12px;
      color: #777;
      text-align: center;
    }
    @media print {
      body { background: #fff; padding: 0; }
      .recibo { border: none; border-radius: 0; }
    }
  </style>
</head>
<body>
  <div class="recibo">
    <div class="top-bar"></div>
    <div class="inner">
      <div class="header">
        <img src="${window.location.origin}/${DEFAULT_LOGO}" alt="CDR Comunity" onerror="this.style.display='none'">
        <div>
          <h1>CDR COMUNITY</h1>
          <p>Comprobante oficial de suscripción — Bot R</p>
        </div>
      </div>

      <table class="tabla">
        <tr><td>Usuario</td><td>@${escapeHtml(username || "usuario")}</td></tr>
        <tr><td>ID de Orden</td><td>${escapeHtml(item.id || "—")}</td></tr>
        <tr><td>Plan</td><td>${escapeHtml(formatPlan(item.plan_code, item.months_qty))}</td></tr>
        <tr><td>Monto</td><td>$${escapeHtml(item.amount_usd)} ${escapeHtml(item.currency || "USD")}</td></tr>
        <tr><td>Método de pago</td><td>${escapeHtml(String(item.payment_provider || "—").toUpperCase())}</td></tr>
        <tr><td>Estado</td><td class="${esActiva ? "estado-ok" : ""}">${escapeHtml(estado)}</td></tr>
        <tr><td>Licencia (Key)</td><td class="key-cell">${escapeHtml(keyTexto)}</td></tr>
        <tr><td>Fecha de compra</td><td>${escapeHtml(formatFecha(item.created_at))}</td></tr>
        <tr><td>Vencimiento</td><td>${escapeHtml(formatFecha(item.expires_at))}</td></tr>
      </table>

      <div class="footer">
        Conserva este comprobante en un lugar seguro. No compartas tu licencia con terceros.
      </div>
    </div>
  </div>
  <script>
    window.addEventListener("load", () => {
      setTimeout(() => { window.print(); }, 250);
    });
  </script>
</body>
</html>`;

  win.document.open();
  win.document.write(html);
  win.document.close();
}