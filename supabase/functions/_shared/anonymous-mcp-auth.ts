export interface AnonymousIdentity {
  ipHash: string;
  date: string;
  timestamp: string;
  signature: string;
}

const IDENTITY_TTL_MS = 60_000;

function toHex(bytes: Uint8Array) {
  return [...bytes].map((byte) => byte.toString(16).padStart(2, "0")).join("");
}

async function hmacHex(secret: string, message: string) {
  const key = await crypto.subtle.importKey(
    "raw",
    new TextEncoder().encode(secret),
    { name: "HMAC", hash: "SHA-256" },
    false,
    ["sign"]
  );
  const signature = await crypto.subtle.sign("HMAC", key, new TextEncoder().encode(message));
  return toHex(new Uint8Array(signature));
}

function constantTimeEqual(a: string, b: string) {
  if (a.length !== b.length) return false;
  let difference = 0;
  for (let i = 0; i < a.length; i++) difference |= a.charCodeAt(i) ^ b.charCodeAt(i);
  return difference === 0;
}

function validSecret(secret: string) {
  return typeof secret === "string" && new TextEncoder().encode(secret).length >= 32;
}

export async function createAnonymousIdentity(
  trustedClientIp: string,
  secret: string,
  now = Date.now()
): Promise<AnonymousIdentity> {
  const ip = trustedClientIp.trim();
  if (!ip || ip.length > 64) throw new Error("A valid trusted client IP is required.");
  if (!validSecret(secret)) throw new Error("MCP_ANON_IP_HASH_SECRET must contain at least 32 bytes.");
  if (!Number.isSafeInteger(now) || now < 0) throw new Error("Invalid identity timestamp.");

  const date = new Date(now).toISOString().slice(0, 10);
  const ipHash = await hmacHex(secret, "ip:" + ip + ":" + date);
  const timestamp = String(now);
  const signature = await hmacHex(secret, "api-anon:" + ipHash + ":" + date + ":" + timestamp);
  return { ipHash, date, timestamp, signature };
}

export async function verifyAnonymousIdentity(
  identity: AnonymousIdentity,
  secret: string,
  now = Date.now()
): Promise<string | null> {
  if (!validSecret(secret)) return null;
  if (!/^[a-f0-9]{64}$/.test(identity.ipHash)) return null;
  if (!/^\d{4}-\d{2}-\d{2}$/.test(identity.date)) return null;
  if (!/^\d{13}$/.test(identity.timestamp)) return null;
  if (!/^[a-f0-9]{64}$/.test(identity.signature)) return null;

  const timestamp = Number(identity.timestamp);
  if (!Number.isSafeInteger(timestamp) || timestamp > now + 5_000 || now - timestamp > IDENTITY_TTL_MS) return null;
  const expectedDate = new Date(timestamp).toISOString().slice(0, 10);
  if (identity.date !== expectedDate || identity.date !== new Date(now).toISOString().slice(0, 10)) return null;

  const expected = await hmacHex(
    secret,
    "api-anon:" + identity.ipHash + ":" + identity.date + ":" + identity.timestamp
  );
  return constantTimeEqual(identity.signature, expected) ? identity.ipHash : null;
}
