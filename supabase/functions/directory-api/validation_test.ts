import { assertEquals } from "jsr:@std/assert";
import { validateOwnerEditChanges } from "./validation.ts";

Deno.test("accepts and normalizes valid owner edits", () => {
  assertEquals(validateOwnerEditChanges({
    title: "  Acme   Services ",
    description: "A sufficiently detailed service description.",
    website_url: "https://example.com",
    city: "  Lucknow ",
    country_code: "in",
    public_email: "HELLO@example.com",
    public_phone: "+91 98765 43210"
  }), {
    ok: true,
    patch: {
      title: "Acme Services",
      description: "A sufficiently detailed service description.",
      website_url: "https://example.com/",
      city: "Lucknow",
      country_code: "IN",
      public_email: "hello@example.com",
      public_phone: "+91 98765 43210"
    }
  });
});

Deno.test("rejects unsupported fields and non-string values", () => {
  assertEquals(validateOwnerEditChanges({ status: "approved" }).ok, false);
  assertEquals(validateOwnerEditChanges({ title: 42 }).ok, false);
});

Deno.test("rejects too-short and overlong required fields instead of truncating", () => {
  assertEquals(validateOwnerEditChanges({ title: "X" }).ok, false);
  assertEquals(validateOwnerEditChanges({ description: "Too short" }).ok, false);
  assertEquals(validateOwnerEditChanges({ city: "A" }).ok, false);
  assertEquals(validateOwnerEditChanges({ title: "A".repeat(121) }).ok, false);
});

Deno.test("rejects unsafe websites and malformed contact details", () => {
  assertEquals(validateOwnerEditChanges({ website_url: "http://example.com" }).ok, false);
  assertEquals(validateOwnerEditChanges({ website_url: "https://localhost" }).ok, false);
  assertEquals(validateOwnerEditChanges({ public_email: "not-an-email" }).ok, false);
  assertEquals(validateOwnerEditChanges({ public_phone: "123" }).ok, false);
  assertEquals(validateOwnerEditChanges({ country_code: "USA" }).ok, false);
});

Deno.test("allows clearing optional contact fields and region", () => {
  assertEquals(validateOwnerEditChanges({
    website_url: "", public_email: "", public_phone: "", region: ""
  }), { ok: true, patch: { website_url: null, public_email: null, public_phone: null, region: null } });
});
