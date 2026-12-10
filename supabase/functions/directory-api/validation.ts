export type OwnerEditValidation =
  | { ok: true; patch: Record<string, string | null> }
  | { ok: false; error: string };

const allowedFields = new Set([
  "title", "description", "website_url", "city", "region",
  "country_code", "public_phone", "public_email"
]);

function normalized(value: string) {
  return value.trim().replace(/\s+/g, " ");
}

function validWebsite(value: string): string | null {
  if (!value) return "";
  try {
    const url = new URL(value);
    if (url.protocol !== "https:" || url.username || url.password || !url.hostname ||
        url.hostname === "localhost" || url.hostname.endsWith(".localhost") ||
        url.hostname.endsWith(".local") || /^\d{1,3}(\.\d{1,3}){3}$/.test(url.hostname)) return null;
    return url.toString();
  } catch {
    return null;
  }
}

export function validateOwnerEditChanges(value: unknown): OwnerEditValidation {
  if (!value || typeof value !== "object" || Array.isArray(value)) {
    return { ok: false, error: "Proposed changes must be an object." };
  }

  const entries = Object.entries(value as Record<string, unknown>);
  if (!entries.length || entries.some(([key]) => !allowedFields.has(key))) {
    return { ok: false, error: "Proposed changes contain no fields or unsupported fields." };
  }

  const patch: Record<string, string | null> = {};
  for (const [key, raw] of entries) {
    if (typeof raw !== "string") return { ok: false, error: "Every proposed field must be text." };
    const field = normalized(raw);
    const max = key === "description" ? 2000 : key === "website_url" ? 500 :
      key === "public_email" ? 254 : key === "public_phone" ? 40 :
      key === "region" || key === "city" ? 80 : 120;
    if (field.length > max) return { ok: false, error: "A proposed field is too long." };

    if (key === "title" && (field.length < 3 || field.length > 120)) {
      return { ok: false, error: "Title must be 3–120 characters." };
    }
    if (key === "description" && (field.length < 20 || field.length > 2000)) {
      return { ok: false, error: "Description must be 20–2000 characters." };
    }
    if (key === "city" && (field.length < 2 || field.length > 80)) {
      return { ok: false, error: "City must be 2–80 characters." };
    }
    if (key === "country_code") {
      const country = field.toUpperCase();
      if (!/^[A-Z]{2}$/.test(country)) return { ok: false, error: "Country code must contain two letters." };
      patch[key] = country;
      continue;
    }
    if (key === "website_url") {
      const website = validWebsite(field);
      if (website === null) return { ok: false, error: "Website must be a valid public HTTPS URL." };
      patch[key] = website || null;
      continue;
    }
    if (key === "public_email") {
      if (field && !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(field)) {
        return { ok: false, error: "Public email address is invalid." };
      }
      patch[key] = field ? field.toLowerCase() : null;
      continue;
    }
    if (key === "public_phone") {
      const digits = field.replace(/\D/g, "");
      if (field && (!/^[+()\d.\-\s]+$/.test(field) || digits.length < 7 || digits.length > 20)) {
        return { ok: false, error: "Public phone number is invalid." };
      }
      patch[key] = field || null;
      continue;
    }
    if (key === "region" && !field) {
      patch[key] = null;
      continue;
    }
    patch[key] = field;
  }
  return { ok: true, patch };
}
