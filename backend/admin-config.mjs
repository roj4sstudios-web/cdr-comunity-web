import { createClient } from "@supabase/supabase-js";

const supabase = createClient(
  process.env.SUPABASE_URL,
  process.env.SUPABASE_SERVICE_ROLE_KEY
);

const OWNER_USERNAME = "xrojas4878";

function esOwner(user) {
  if (!user) return false;
  return (
    user.role === "owner" ||
    String(user.username || "").trim().toLowerCase() === OWNER_USERNAME
  );
}

// Respaldo de seguridad si Supabase falla temporalmente
const PRECIOS_FALLBACK = {
  weekly: { plan_code: "weekly", label: "1 Semana", amount_usd: 3, days: 7 },
  monthly: { plan_code: "monthly", label: "Mensual (por mes)", amount_usd: 5, days: 30 },
  quarterly: { plan_code: "quarterly", label: "3 Meses", amount_usd: 10, days: 90 }
};

let cachePrecios = null;
let cacheExpira = 0;

export async function obtenerPrecios() {
  if (cachePrecios && Date.now() < cacheExpira) {
    return cachePrecios;
  }

  const { data, error } = await supabase
    .from("product_prices")
    .select("plan_code, label, amount_usd, days, updated_at, updated_by");

  if (error || !data || !data.length) {
    return { ...PRECIOS_FALLBACK };
  }

  const mapa = {};
  for (const row of data) {
    mapa[row.plan_code] = {
      ...row,
      amount_usd: Number(row.amount_usd)
    };
  }

  cachePrecios = mapa;
  cacheExpira = Date.now() + 30 * 1000; // caché de 30 segundos
  return mapa;
}

export async function registrarCambioAdmin({ admin, action, detail }) {
  try {
    await supabase.from("admin_audit_log").insert({
      admin_user_id: admin?.id || null,
      admin_username: admin?.username || "sistema",
      action: String(action || "CAMBIO").slice(0, 60),
      detail: String(detail || "").slice(0, 400)
    });
  } catch (err) {
    console.error("No se pudo guardar en admin_audit_log:", err?.message || err);
  }
}

export async function actualizarPrecioAdmin({ planCode, amountUsd, admin }) {
  // Bloqueo adicional: solo el Dueño (Owner) puede cambiar precios
  if (!esOwner(admin)) {
    throw new Error("Solo el Dueño (Owner) puede modificar los precios.");
  }

  if (!["weekly", "monthly", "quarterly"].includes(planCode)) {
    throw new Error("Plan inválido.");
  }
  const monto = Number(amountUsd);
  if (!Number.isFinite(monto) || monto <= 0 || monto > 10000) {
    throw new Error("El precio debe ser un número mayor a 0.");
  }

  const preciosActuales = await obtenerPrecios();
  const anterior = preciosActuales[planCode]?.amount_usd;

  const { data, error } = await supabase
    .from("product_prices")
    .update({
      amount_usd: monto,
      updated_at: new Date().toISOString(),
      updated_by: admin?.username || "owner"
    })
    .eq("plan_code", planCode)
    .select("plan_code, label, amount_usd, days, updated_at, updated_by")
    .single();

  if (error) throw new Error(error.message);

  // Invalidar caché para que el nuevo precio aplique de inmediato
  cachePrecios = null;
  cacheExpira = 0;

  await registrarCambioAdmin({
    admin,
    action: "PRECIO_ACTUALIZADO",
    detail: `Plan "${data.label}" (${planCode}): $${anterior ?? "?"} USD → $${monto} USD`
  });

  return { ...data, amount_usd: Number(data.amount_usd) };
}

export async function obtenerRegistroCambios(limit = 40) {
  const { data, error } = await supabase
    .from("admin_audit_log")
    .select("id, admin_username, action, detail, created_at")
    .order("created_at", { ascending: false })
    .limit(limit);

  if (error) throw new Error(error.message);
  return data || [];
}
