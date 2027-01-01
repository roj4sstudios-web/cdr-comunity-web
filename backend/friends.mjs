import { createClient } from "@supabase/supabase-js";

const supabase = createClient(
  process.env.SUPABASE_URL,
  process.env.SUPABASE_SERVICE_ROLE_KEY
);

function limpiarQuery(q) {
  return String(q || "")
    .trim()
    .toLowerCase()
    .replace(/^@+/, "")
    .replace(/[^a-z0-9_]/g, "")
    .slice(0, 32);
}

// 1. Obtener resumen: amigos aceptados, solicitudes recibidas y enviadas
export async function obtenerResumenAmigos(userId) {
  const { data: rows, error } = await supabase
    .from("user_friends")
    .select("id, requester_id, addressee_id, status, created_at")
    .or(`requester_id.eq.${userId},addressee_id.eq.${userId}`)
    .order("updated_at", { ascending: false });

  if (error) throw new Error(error.message);

  const otherIds = new Set();
  for (const r of rows || []) {
    otherIds.add(r.requester_id === userId ? r.addressee_id : r.requester_id);
  }

  const usersMap = new Map();
  if (otherIds.size > 0) {
    const { data: users, error: uErr } = await supabase
      .from("bot_users")
      .select("id, username, avatar_url, bio, role")
      .in("id", Array.from(otherIds));

    if (uErr) throw new Error(uErr.message);
    for (const u of users || []) {
      usersMap.set(u.id, u);
    }
  }

  const friends = [];
  const incoming = [];
  const outgoing = [];

  for (const r of rows || []) {
    const isRequester = r.requester_id === userId;
    const otherId = isRequester ? r.addressee_id : r.requester_id;
    const other = usersMap.get(otherId);
    if (!other) continue;

    const item = {
      friendship_id: r.id,
      user: other,
      created_at: r.created_at
    };

    if (r.status === "accepted") {
      friends.push(item);
    } else if (r.status === "pending") {
      if (isRequester) outgoing.push(item);
      else incoming.push(item);
    }
  }

  return {
    friends,
    incoming,
    outgoing,
    pending_count: incoming.length
  };
}

// 2. Buscar usuarios por @usuario para agregar
export async function buscarUsuariosParaAgregar(userId, queryRaw) {
  const q = limpiarQuery(queryRaw);
  if (q.length < 2) return [];

  const { data: users, error } = await supabase
    .from("bot_users")
    .select("id, username, avatar_url, bio, role")
    .ilike("username", `%${q}%`)
    .neq("id", userId)
    .limit(15);

  if (error) throw new Error(error.message);
  if (!users?.length) return [];

  const targetIds = users.map((u) => u.id);
  const { data: rels } = await supabase
    .from("user_friends")
    .select("id, requester_id, addressee_id, status")
    .or(
      `and(requester_id.eq.${userId},addressee_id.in.(${targetIds.join(",")})),and(addressee_id.eq.${userId},requester_id.in.(${targetIds.join(",")}))`
    );

  const relMap = new Map();
  for (const r of rels || []) {
    const otherId = r.requester_id === userId ? r.addressee_id : r.requester_id;
    relMap.set(otherId, r);
  }

  return users.map((u) => {
    const rel = relMap.get(u.id);
    let relation = "none";
    if (rel) {
      if (rel.status === "accepted") relation = "friends";
      else if (rel.status === "pending") {
        relation = rel.requester_id === userId ? "outgoing" : "incoming";
      } else if (rel.status === "blocked") {
        relation = "blocked";
      }
    }
    return {
      ...u,
      relation,
      friendship_id: rel?.id || null
    };
  });
}

// 3. Enviar solicitud de amistad (por @username)
export async function enviarSolicitudAmistad(userId, targetUsernameRaw) {
  const username = limpiarQuery(targetUsernameRaw);
  if (!username) throw new Error("Escribe un @usuario válido.");

  const { data: target, error: tErr } = await supabase
    .from("bot_users")
    .select("id, username")
    .eq("username", username)
    .maybeSingle();

  if (tErr || !target) throw new Error(`No se encontró al usuario @${username}.`);
  if (target.id === userId) throw new Error("No puedes agregarte a ti mismo.");

  const { data: existing } = await supabase
    .from("user_friends")
    .select("id, requester_id, status")
    .or(
      `and(requester_id.eq.${userId},addressee_id.eq.${target.id}),and(requester_id.eq.${target.id},addressee_id.eq.${userId})`
    )
    .maybeSingle();

  if (existing) {
    if (existing.status === "accepted") {
      throw new Error(`Ya eres amigo de @${target.username}.`);
    }
    if (existing.status === "pending") {
      if (existing.requester_id === userId) {
        throw new Error(`Ya enviaste una solicitud a @${target.username}.`);
      }
      const { data: accepted, error: accErr } = await supabase
        .from("user_friends")
        .update({ status: "accepted", updated_at: new Date().toISOString() })
        .eq("id", existing.id)
        .select("id, status")
        .single();
      if (accErr) throw new Error(accErr.message);
      return { ok: true, auto_accepted: true, friendship: accepted, target };
    }
    throw new Error("No se puede enviar solicitud a este usuario.");
  }

  const { data: created, error: insErr } = await supabase
    .from("user_friends")
    .insert({
      requester_id: userId,
      addressee_id: target.id,
      status: "pending"
    })
    .select("id, status, created_at")
    .single();

  if (insErr) throw new Error(insErr.message);
  return { ok: true, auto_accepted: false, friendship: created, target };
}

// 4. Aceptar solicitud recibida
export async function aceptarSolicitudAmistad(userId, friendshipId) {
  const { data: row, error: fErr } = await supabase
    .from("user_friends")
    .select("id, addressee_id, status")
    .eq("id", friendshipId)
    .maybeSingle();

  if (fErr || !row) throw new Error("Solicitud no encontrada.");
  if (row.addressee_id !== userId) throw new Error("No puedes aceptar esta solicitud.");
  if (row.status !== "pending") throw new Error("La solicitud ya fue procesada.");

  const { data, error } = await supabase
    .from("user_friends")
    .update({ status: "accepted", updated_at: new Date().toISOString() })
    .eq("id", friendshipId)
    .select("id, status")
    .single();

  if (error) throw new Error(error.message);
  return { ok: true, friendship: data };
}

// 5. Eliminar amigo, rechazar solicitud recibida o cancelar solicitud enviada
export async function eliminarRelacionAmistad(userId, friendshipId) {
  const { data: row, error: fErr } = await supabase
    .from("user_friends")
    .select("id, requester_id, addressee_id")
    .eq("id", friendshipId)
    .maybeSingle();

  if (fErr || !row) throw new Error("Relación no encontrada.");
  if (row.requester_id !== userId && row.addressee_id !== userId) {
    throw new Error("No tienes permiso para modificar esta relación.");
  }

  const { error } = await supabase
    .from("user_friends")
    .delete()
    .eq("id", friendshipId);

  if (error) throw new Error(error.message);
  return { ok: true };
}