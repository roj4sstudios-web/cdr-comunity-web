import crypto from "node:crypto";

function getCipherKey() {
  const raw = String(process.env.KEY_ENCRYPTION_SECRET || "").trim();
  if (!raw) return null;
  return crypto.createHash("sha256").update(raw).digest();
}

export function cifrarKey(plainKey) {
  const key = getCipherKey();
  if (!key || !plainKey) return null;
  const iv = crypto.randomBytes(12);
  const cipher = crypto.createCipheriv("aes-256-gcm", key, iv);
  const encrypted = Buffer.concat([cipher.update(String(plainKey), "utf8"), cipher.final()]);
  const tag = cipher.getAuthTag();
  return `${iv.toString("base64")}:${tag.toString("base64")}:${encrypted.toString("base64")}`;
}

export function descifrarKey(payload) {
  const key = getCipherKey();
  if (!key || !payload || typeof payload !== "string") return null;
  const parts = payload.split(":");
  if (parts.length !== 3) return null;
  try {
    const iv = Buffer.from(parts[0], "base64");
    const tag = Buffer.from(parts[1], "base64");
    const encrypted = Buffer.from(parts[2], "base64");
    const decipher = crypto.createDecipheriv("aes-256-gcm", key, iv);
    decipher.setAuthTag(tag);
    return Buffer.concat([decipher.update(encrypted), decipher.final()]).toString("utf8");
  } catch {
    return null;
  }
}