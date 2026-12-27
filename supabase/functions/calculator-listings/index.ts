import "jsr:@supabase/functions-js/edge-runtime.d.ts";
import { createClient } from "npm:@supabase/supabase-js@2";

const SITE_ORIGINS = new Set([
  "https://friendlycalculator.in",
  "https://www.friendlycalculator.in"
]);
const PREVIEW_ORIGIN = /^https:\/\/deploy-preview-\d+--avnishahirwar\.netlify\.app$/;
const CATEGORIES = new Set([
  "Finance", "Tax", "Business", "Education", "Health & Fitness",
  "Science & Engineering", "Construction & Property", "Everyday", "Other"
]);
const FORMULA_FUNCTIONS = new Set([
  "abs", "sqrt", "cbrt", "hypot", "round", "floor", "ceil", "trunc", "sign",
  "min", "max", "pow", "log", "log2", "log10", "exp", "sin", "cos", "tan",
  "asin", "acos", "atan", "atan2", "sinh", "cosh", "tanh"
]);
const UUID_RE = /^[0-9a-f]{8}-[0-9a-f]{4}-[1-8][0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i;
const MAX_BODY_BYTES = 90000;

function corsHeaders(req: Request) {
  const origin = req.headers.get("origin") || "";
  const allowed = SITE_ORIGINS.has(origin) || PREVIEW_ORIGIN.test(origin);
  return {
    "Access-Control-Allow-Origin": allowed ? origin : "https://friendlycalculator.in",
    "Access-Control-Allow-Headers": "authorization, apikey, content-type",
    "Access-Control-Allow-Methods": "GET, POST, OPTIONS",
    "Vary": "Origin",
    "Content-Type": "application/json; charset=utf-8",
    "Cache-Control": "no-store"
  };
}

function reply(req: Request, body: Record<string, unknown>, status = 200) {
  return new Response(JSON.stringify(body), { status, headers: corsHeaders(req) });
}

function clean(value: unknown, max: number) {
  return typeof value === "string" ? value.trim().slice(0, max) : "";
}

function slugFor(title: string) {
  const base = title.normalize("NFKD").toLowerCase()
    .replace(/[\u0300-\u036f]/g, "")
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-+|-+$/g, "")
    .slice(0, 48)
    .replace(/-+$/g, "") || "calculator";
  const suffix = crypto.randomUUID().replace(/-/g, "").slice(0, 8);
  return base + "-" + suffix;
}

function readConfig() {
  const url = Deno.env.get("SUPABASE_URL") || "";
  const secrets = JSON.parse(Deno.env.get("SUPABASE_SECRET_KEYS") || "{}");
  const secret = secrets.default || Deno.env.get("SUPABASE_SERVICE_ROLE_KEY") || "";
  const publishableKeys = JSON.parse(Deno.env.get("SUPABASE_PUBLISHABLE_KEYS") || "{}");
  // The publishable key is intentionally public and is already present in the
  // Friendly Calculator browser client. Fall back to Supabase's legacy anon
  // env for projects that expose it; no new secret is required.
  const publishable = publishableKeys.default || Deno.env.get("SUPABASE_ANON_KEY") ||
    "sb_publishable_zFqzEsppitLusrbVtSakQQ_plPLsg-C";
  if (!url || !secret || !publishable) throw new Error("Calculator listing service is not configured.");
  return { url, secret, publishable };
}

function adminClient(url: string, secret: string) {
  return createClient(url, secret, {
    auth: { persistSession: false, autoRefreshToken: false }
  });
}

async function authenticate(req: Request, url: string, publishable: string) {
  const header = req.headers.get("authorization") || "";
  const token = header.match(/^Bearer\s+(.+)$/i)?.[1] || "";
  if (!token) return { user: null, error: "Sign in to continue." };
  const client = createClient(url, publishable, {
    global: { headers: { Authorization: "Bearer " + token } },
    auth: { persistSession: false, autoRefreshToken: false }
  });
  const { data, error } = await client.auth.getUser(token);
  if (error || !data?.user) return { user: null, error: "Your session has expired. Please sign in again." };
  return { user: data.user, error: null };
}

function requireVerifiedEmail(user: any) {
  if (!user.email_confirmed_at && !user.confirmed_at) {
    return "Verify your email address before submitting a calculator.";
  }
  return "";
}

function formulaIsValid(source: string, fieldKeys: Set<string>) {
  if (!source || source.length > 500) return false;
  const tokens: string[] = [];
  let i = 0;
  while (i < source.length) {
    if (/\s/.test(source[i])) { i++; continue; }
    const match = source.slice(i).match(/^(?:(?:\d+(?:\.\d*)?|\.\d+)(?:e[+-]?\d+)?|[A-Za-z_][A-Za-z0-9_]*|[()+\-*/%^,])/i);
    if (!match) return false;
    tokens.push(match[0]);
    i += match[0].length;
    if (tokens.length > 220) return false;
  }
  let cursor = 0;
  const peek = () => tokens[cursor];
  const take = (value: string) => {
    if (peek() === value) { cursor++; return true; }
    return false;
  };
  function add(): boolean {
    if (!term()) return false;
    while (peek() === "+" || peek() === "-") { cursor++; if (!term()) return false; }
    return true;
  }
  function term(): boolean {
    if (!power()) return false;
    while (peek() === "*" || peek() === "/" || peek() === "%") { cursor++; if (!power()) return false; }
    return true;
  }
  function power(): boolean {
    if (!unary()) return false;
    if (take("^")) return power();
    return true;
  }
  function unary(): boolean {
    if (take("+") || take("-")) return unary();
    return primary();
  }
  function primary(): boolean {
    const token = peek();
    if (!token) return false;
    if (take("(")) return add() && take(")");
    if (/^(?:\d|\.)/.test(token)) { cursor++; return Number.isFinite(Number(token)); }
    if (/^[A-Za-z_]/.test(token)) {
      cursor++;
      if (take("(")) {
        if (!FORMULA_FUNCTIONS.has(token.toLowerCase())) return false;
        if (take(")")) return false;
        if (!add()) return false;
        while (take(",")) if (!add()) return false;
        return take(")");
      }
      return fieldKeys.has(token) || ["pi", "e", "tau"].includes(token.toLowerCase());
    }
    return false;
  }
  return add() && cursor === tokens.length;
}

function validLogic(logic: any[], fieldKeys: Set<string>) {
  if (!logic.length || logic.length > 20) return false;
  const steps = new Set<string>();
  const operators = new Set(["+", "-", "*", "/", "%", "^", "min", "max", "IF_GT", "IF_GTE", "IF_LT", "IF_LTE", "IF_EQ", "IF_NE"]);
  const validOperand = (value: unknown) => {
    const token = typeof value === "string" ? value : "";
    if (token.startsWith("field:")) return fieldKeys.has(token.slice(6));
    if (token.startsWith("step:")) return steps.has(token.slice(5));
    if (token.startsWith("number:")) return token.length <= 40 && token.slice(7).trim() !== "" && Number.isFinite(Number(token.slice(7)));
    return false;
  };
  for (const step of logic) {
    const key = clean(step?.key, 30);
    if (!/^[A-Za-z_][A-Za-z0-9_]{0,29}$/.test(key) || fieldKeys.has(key) || steps.has(key)) return false;
    if (!clean(step?.label, 60) || !operators.has(step?.operator)) return false;
    if (!validOperand(step.left) || !validOperand(step.right)) return false;
    if (String(step.operator).startsWith("IF_") &&
        (!validOperand(step.thenValue) || !validOperand(step.elseValue))) return false;
    steps.add(key);
  }
  return true;
}

function validateConfig(input: any) {
  if (!input || typeof input !== "object" || Array.isArray(input)) throw new Error("Choose a saved custom calculator.");
  if (input.mode !== "custom") throw new Error("Only calculators built in Friendly Calculator Studio can be listed.");
  const serialized = JSON.stringify(input);
  if (serialized.length > 90000) throw new Error("This calculator is too large to publish. Reduce the logo size and try again.");
  const fields = Array.isArray(input.fields) ? input.fields : [];
  if (fields.length < 1 || fields.length > 20) throw new Error("A listed calculator needs between 1 and 20 input fields.");
  const keys = new Set<string>();
  for (const field of fields) {
    const key = clean(field?.key, 30);
    const label = clean(field?.label, 60);
    const type = clean(field?.type, 20);
    if (!/^[A-Za-z_][A-Za-z0-9_]{0,29}$/.test(key) || /^(pi|e)$/i.test(key) || keys.has(key)) {
      throw new Error("A calculator has an invalid or duplicate input key.");
    }
    if (!label || !["number", "currency", "percentage", "select", "checkbox", "text", "date"].includes(type)) {
      throw new Error("A calculator contains an unsupported input field.");
    }
    if (type === "select" && (!Array.isArray(field.options) || field.options.length < 1 ||
        field.options.length > 20 || field.options.some((v: unknown) => !clean(v, 40)))) {
      throw new Error("A dropdown input must contain valid options.");
    }
    keys.add(key);
  }
  const logic = Array.isArray(input.logic) ? input.logic : [];
  if (logic.length) {
    if (!validLogic(logic, keys)) throw new Error("The calculation steps contain an unsupported operation or reference.");
  } else if (!formulaIsValid(clean(input.formula, 500), keys)) {
    throw new Error("The formula is invalid or uses an unsupported function.");
  }
  const logo = clean(input.logoUrl, 100000);
  if (logo && !/^data:image\/(?:png|jpeg|webp);base64,[a-z0-9+/=]+$/i.test(logo) &&
      !/^https:\/\/friendlycalculator\.in\/assets\/[a-z0-9._/-]+$/i.test(logo)) {
    throw new Error("For public listings, use a small PNG, JPG or WEBP logo, or a Friendly Calculator asset.");
  }
  if (logo.length > 100000) throw new Error("The calculator logo is too large.");
  return { ...input, version: 1 };
}

async function readBody(req: Request) {
  const raw = await req.text();
  if (raw.length > MAX_BODY_BYTES) throw new Error("The request is too large.");
  try { return raw ? JSON.parse(raw) : {}; }
  catch { throw new Error("Send a valid JSON request."); }
}

async function getUserOrReply(req: Request, url: string, publishable: string) {
  const auth = await authenticate(req, url, publishable);
  if (!auth.user) return { user: null, response: reply(req, { error: auth.error || "Unauthorized" }, 401) };
  const verificationError = requireVerifiedEmail(auth.user);
  if (verificationError) return { user: null, response: reply(req, { error: verificationError, code: "EMAIL_NOT_VERIFIED" }, 403) };
  return { user: auth.user, response: null };
}

function makeListingUrl(slug: string) {
  return "https://friendlycalculator.in/community-calculators/?slug=" + encodeURIComponent(slug);
}

async function publicDirectory(req: Request, admin: any) {
  const { data, error } = await admin.from("calculator_listings")
    .select("slug,title,description,category,creator_name,published_at,updated_at")
    .eq("status", "approved")
    .order("published_at", { ascending: false })
    .limit(100);
  if (error) throw error;
  return reply(req, { ok: true, listings: data || [] });
}

async function publicDetail(req: Request, admin: any, slug: string) {
  if (!/^[a-z0-9]+(?:-[a-z0-9]+)*-[a-f0-9]{8}$/.test(slug)) {
    return reply(req, { error: "This calculator listing URL is invalid." }, 400);
  }
  const { data, error } = await admin.from("calculator_listings")
    .select("slug,title,description,category,creator_name,methodology,sample_inputs,sample_output,config,published_at,updated_at")
    .eq("slug", slug).eq("status", "approved").maybeSingle();
  if (error) throw error;
  if (!data) return reply(req, { error: "This calculator listing was not found or is not public." }, 404);
  return reply(req, { ok: true, listing: data });
}

async function submitListing(req: Request, admin: any, user: any, body: any) {
  const sourceSaveId = clean(body.sourceSaveId, 80);
  if (!UUID_RE.test(sourceSaveId)) return reply(req, { error: "Choose a saved calculator first." }, 400);
  const title = clean(body.title, 80);
  const description = clean(body.description, 300);
  const category = clean(body.category, 60);
  const creatorName = clean(body.creatorName, 80);
  const methodology = clean(body.methodology, 4000);
  const sampleInputs = clean(body.sampleInputs, 1200);
  const sampleOutput = clean(body.sampleOutput, 600);
  if (title.length < 5 || description.length < 80 || category.length < 2 ||
      creatorName.length < 2 || methodology.length < 40 ||
      sampleInputs.length < 10 || sampleOutput.length < 1) {
    return reply(req, { error: "Complete every field. The description needs 80 characters and the method needs 40 characters." }, 400);
  }
  if (!CATEGORIES.has(category)) return reply(req, { error: "Choose a supported calculator category." }, 400);
  if (body.ownershipConfirmed !== true || body.privacyConfirmed !== true) {
    return reply(req, { error: "Confirm your publishing rights and that the calculator contains no private user data." }, 400);
  }

  const { data: save, error: saveError } = await admin.from("custom_calculator_saves")
    .select("id,config")
    .eq("id", sourceSaveId)
    .eq("user_id", user.id)
    .maybeSingle();
  if (saveError) throw saveError;
  if (!save) return reply(req, { error: "That saved calculator does not belong to your account." }, 403);

  let publicConfig: any;
  try { publicConfig = validateConfig(save.config); }
  catch (error) { return reply(req, { error: error instanceof Error ? error.message : "Calculator validation failed." }, 400); }

  const { data: existing, error: existingError } = await admin.from("calculator_listings")
    .select("id,slug,status")
    .eq("source_save_id", sourceSaveId)
    .eq("owner_id", user.id)
    .maybeSingle();
  if (existingError) throw existingError;
  if (existing?.status === "approved") {
    return reply(req, {
      error: "This calculator already has an approved listing. Contact the review team to request a public listing update.",
      code: "ALREADY_APPROVED",
      listingUrl: makeListingUrl(existing.slug)
    }, 409);
  }
  if (existing?.status === "suspended") {
    return reply(req, { error: "This listing is suspended. Contact the review team before resubmitting." }, 403);
  }

  if (!existing) {
    const since = new Date(Date.now() - 24 * 60 * 60 * 1000).toISOString();
    const { count, error: countError } = await admin.from("calculator_listings")
      .select("id", { count: "exact", head: true })
      .eq("owner_id", user.id)
      .gte("created_at", since);
    if (countError) throw countError;
    if ((count || 0) >= 5) return reply(req, { error: "You can submit up to five calculators in 24 hours. Try again tomorrow." }, 429);
  }

  const common = {
    title, description, category, creator_name: creatorName, methodology,
    sample_inputs: sampleInputs, sample_output: sampleOutput,
    config: publicConfig, status: "pending", review_note: null,
    reviewed_by: null, reviewed_at: null, published_at: null,
    submitted_at: new Date().toISOString(), updated_at: new Date().toISOString()
  };
  let result: any;
  if (existing) {
    const { data, error } = await admin.from("calculator_listings")
      .update(common)
      .eq("id", existing.id)
      .eq("owner_id", user.id)
      .select("id,slug,status,submitted_at,updated_at")
      .single();
    if (error) throw error;
    result = data;
  } else {
    const { data, error } = await admin.from("calculator_listings")
      .insert({ ...common, owner_id: user.id, source_save_id: sourceSaveId, slug: slugFor(title) })
      .select("id,slug,status,submitted_at,updated_at")
      .single();
    if (error) throw error;
    result = data;
  }
  return reply(req, {
    ok: true,
    message: "Your calculator has been submitted for review. It will become public only after approval.",
    listing: result
  }, 201);
}

async function myListings(req: Request, admin: any, user: any) {
  const { data, error } = await admin.from("calculator_listings")
    .select("id,slug,title,category,status,review_note,submitted_at,reviewed_at,published_at,updated_at")
    .eq("owner_id", user.id)
    .order("updated_at", { ascending: false })
    .limit(50);
  if (error) throw error;
  const listings = (data || []).map((item: any) => ({
    ...item,
    listingUrl: item.status === "approved" ? makeListingUrl(item.slug) : null
  }));
  return reply(req, { ok: true, listings });
}

async function withdrawListing(req: Request, admin: any, user: any, body: any) {
  const id = clean(body.id, 80);
  if (!UUID_RE.test(id)) return reply(req, { error: "Choose a valid listing." }, 400);
  const { data, error } = await admin.from("calculator_listings")
    .update({ status: "withdrawn", updated_at: new Date().toISOString() })
    .eq("id", id)
    .eq("owner_id", user.id)
    .in("status", ["pending", "changes_requested", "approved", "suspended"])
    .select("id,status,slug")
    .maybeSingle();
  if (error) throw error;
  if (!data) return reply(req, { error: "This listing cannot be withdrawn. Refresh your dashboard and try again." }, 409);
  return reply(req, { ok: true, message: "Your listing is no longer public.", listing: data });
}

async function adminList(req: Request, admin: any) {
  const { data, error } = await admin.from("calculator_listings")
    .select("id,owner_id,slug,title,description,category,creator_name,methodology,sample_inputs,sample_output,config,status,review_note,submitted_at,reviewed_at,published_at")
    .order("submitted_at", { ascending: true })
    .limit(100);
  if (error) throw error;
  return reply(req, { ok: true, listings: data || [] });
}

async function adminReview(req: Request, admin: any, user: any, body: any) {
  const id = clean(body.id, 80);
  const status = clean(body.status, 40);
  const reviewNote = clean(body.reviewNote, 1200);
  if (!UUID_RE.test(id)) return reply(req, { error: "Choose a valid submission." }, 400);
  if (!["approved", "rejected", "changes_requested", "suspended"].includes(status)) {
    return reply(req, { error: "Choose a valid review decision." }, 400);
  }
  if (status !== "approved" && reviewNote.length < 10) {
    return reply(req, { error: "Add a short explanation for the creator." }, 400);
  }
  const { data: current, error: currentError } = await admin.from("calculator_listings")
    .select("id,slug,status,config")
    .eq("id", id)
    .maybeSingle();
  if (currentError) throw currentError;
  if (!current) return reply(req, { error: "Submission not found." }, 404);
  if (status === "approved") {
    try { validateConfig(current.config); }
    catch { return reply(req, { error: "The saved calculator is no longer valid. Request changes instead." }, 409); }
  }
  const now = new Date().toISOString();
  const update = {
    status,
    review_note: reviewNote || null,
    reviewed_by: user.id,
    reviewed_at: now,
    published_at: status === "approved" ? (current.status === "approved" ? now : now) : null,
    updated_at: now
  };
  const { data, error } = await admin.from("calculator_listings")
    .update(update)
    .eq("id", id)
    .select("id,slug,title,status,review_note,published_at")
    .single();
  if (error) throw error;
  return reply(req, {
    ok: true,
    listing: { ...data, listingUrl: status === "approved" ? makeListingUrl(data.slug) : null }
  });
}

Deno.serve(async (req: Request) => {
  if (req.method === "OPTIONS") return new Response("ok", { headers: corsHeaders(req) });
  if (req.method !== "GET" && req.method !== "POST") return reply(req, { error: "Use GET or POST." }, 405);
  const origin = req.headers.get("origin") || "";
  if (origin && !SITE_ORIGINS.has(origin) && !PREVIEW_ORIGIN.test(origin)) {
    return reply(req, { error: "This origin is not allowed." }, 403);
  }
  try {
    const { url, secret, publishable } = readConfig();
    if (req.headers.get("apikey") !== publishable) return reply(req, { error: "Invalid public API key." }, 401);
    const admin = adminClient(url, secret);
    const endpoint = new URL(req.url);

    if (req.method === "GET") {
      const action = endpoint.searchParams.get("action") || "directory";
      if (action === "directory") return await publicDirectory(req, admin);
      if (action === "detail") return await publicDetail(req, admin, clean(endpoint.searchParams.get("slug"), 100));
      return reply(req, { error: "Unknown public listing action." }, 404);
    }

    const body = await readBody(req);
    const action = clean(body.action, 40);
    const auth = await authenticate(req, url, publishable);
    if (!auth.user) return reply(req, { error: auth.error || "Unauthorized" }, 401);
    const user = auth.user;
    const isAdmin = user.app_metadata?.role === "admin";

    if (action === "admin-list") {
      if (!isAdmin) return reply(req, { error: "Admin access is required." }, 403);
      return await adminList(req, admin);
    }
    if (action === "admin-review") {
      if (!isAdmin) return reply(req, { error: "Admin access is required." }, 403);
      return await adminReview(req, admin, user, body);
    }

    const verificationError = requireVerifiedEmail(user);
    if (verificationError) return reply(req, { error: verificationError, code: "EMAIL_NOT_VERIFIED" }, 403);
    if (action === "submit") return await submitListing(req, admin, user, body);
    if (action === "mine") return await myListings(req, admin, user);
    if (action === "withdraw") return await withdrawListing(req, admin, user, body);
    return reply(req, { error: "Unknown action." }, 400);
  } catch (error) {
    const message = error instanceof Error ? error.message : "The listing request could not be completed.";
    return reply(req, { error: message }, 500);
  }
});
