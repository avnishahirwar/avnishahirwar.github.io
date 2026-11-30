import {
  createAnonymousIdentity,
  verifyAnonymousIdentity
} from "./anonymous-mcp-auth.ts";

function assert(condition: unknown, message: string): asserts condition {
  if (!condition) throw new Error(message);
}

Deno.test("valid signed anonymous identity verifies", async () => {
  const now = Date.parse("2026-11-30T02:00:00.000Z");
  const secret = "test-only-secret-with-at-least-32-bytes";
  const identity = await createAnonymousIdentity("203.0.113.7", secret, now);
  const verified = await verifyAnonymousIdentity(identity, secret, now);
  assert(verified === identity.ipHash, "valid signature should verify to its pseudonymous IP hash");
  assert(!JSON.stringify(identity).includes("203.0.113.7"), "identity must not contain the raw IP address");
});

Deno.test("signature tampering is rejected", async () => {
  const now = Date.parse("2026-11-30T02:00:00.000Z");
  const secret = "test-only-secret-with-at-least-32-bytes";
  const identity = await createAnonymousIdentity("203.0.113.7", secret, now);
  const verified = await verifyAnonymousIdentity({ ...identity, signature: "0".repeat(64) }, secret, now);
  assert(verified === null, "tampered signature must be rejected");
});

Deno.test("wrong secret is rejected", async () => {
  const now = Date.parse("2026-11-30T02:00:00.000Z");
  const identity = await createAnonymousIdentity("203.0.113.7", "test-only-secret-with-at-least-32-bytes", now);
  const verified = await verifyAnonymousIdentity(identity, "another-secret-with-at-least-32-bytes", now);
  assert(verified === null, "identity signed with another secret must be rejected");
});

Deno.test("expired identity is rejected", async () => {
  const now = Date.parse("2026-11-30T02:00:00.000Z");
  const secret = "test-only-secret-with-at-least-32-bytes";
  const identity = await createAnonymousIdentity("203.0.113.7", secret, now);
  const verified = await verifyAnonymousIdentity(identity, secret, now + 60_001);
  assert(verified === null, "identity older than one minute must be rejected");
});

Deno.test("identity cannot cross UTC quota-day boundary", async () => {
  const beforeMidnight = Date.parse("2026-11-30T23:59:30.000Z");
  const afterMidnight = Date.parse("2026-12-01T00:00:10.000Z");
  const secret = "test-only-secret-with-at-least-32-bytes";
  const identity = await createAnonymousIdentity("203.0.113.7", secret, beforeMidnight);
  const verified = await verifyAnonymousIdentity(identity, secret, afterMidnight);
  assert(verified === null, "previous UTC day identity must not be valid after reset");
});

Deno.test("daily pseudonym changes across UTC days", async () => {
  const firstDay = Date.parse("2026-11-30T02:00:00.000Z");
  const secondDay = Date.parse("2026-12-01T02:00:00.000Z");
  const secret = "test-only-secret-with-at-least-32-bytes";
  const first = await createAnonymousIdentity("203.0.113.7", secret, firstDay);
  const second = await createAnonymousIdentity("203.0.113.7", secret, secondDay);
  assert(first.ipHash !== second.ipHash, "daily HMAC pseudonym must rotate at UTC midnight");
});

Deno.test("short server secret is rejected", async () => {
  let failed = false;
  try {
    await createAnonymousIdentity("203.0.113.7", "too-short", Date.parse("2026-11-30T02:00:00.000Z"));
  } catch {
    failed = true;
  }
  assert(failed, "secret shorter than 32 bytes must be rejected");
});
