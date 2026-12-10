import "jsr:@supabase/functions-js/edge-runtime.d.ts";
import { createClient, type User } from "npm:@supabase/supabase-js@2";

const SUPABASE_URL = Deno.env.get("SUPABASE_URL") || "";
const secretBag = JSON.parse(Deno.env.get("SUPABASE_SECRET_KEYS") || "{}");
const publishableBag = JSON.parse(Deno.env.get("SUPABASE_PUBLISHABLE_KEYS") || "{}");
const SERVICE_KEY = secretBag.default || Deno.env.get("SUPABASE_SERVICE_ROLE_KEY") || "";
const PUBLIC_KEY = publishableBag.default || Deno.env.get("SUPABASE_ANON_KEY") || "";
const ALLOWED_ORIGINS = new Set(["https://friendlycalculator.in", "https://www.friendlycalculator.in"]);

function headers(req: Request) {
  const origin = req.headers.get("origin") || "";
  const preview = /^https:\/\/deploy-preview-\d+--avnishahirwar\.netlify\.app$/.test(origin);
  const allowed = ALLOWED_ORIGINS.has(origin) || preview;
  return {
    "Access-Control-Allow-Origin": allowed ? origin : "https://friendlycalculator.in",
    "Access-Control-Allow-Headers": "authorization, apikey, content-type",
    "Access-Control-Allow-Methods": "POST, OPTIONS",
    "Vary": "Origin",
    "Content-Type": "application/json; charset=utf-8",
    "Cache-Control": "no-store",
    "X-Content-Type-Options": "nosniff"
  };
}
function reply(req: Request, body: Record<string, unknown>, status = 200) {
  return new Response(JSON.stringify(body), { status, headers: headers(req) });
}
const clean = (v: unknown, max: number) => typeof v === "string" ? v.trim().replace(/\s+/g, " ").slice(0, max) : "";
const fail = (message = "Request could not be completed.") => ({ error: message });
function db() {
  if (!SUPABASE_URL || !SERVICE_KEY) throw new Error("Backend unavailable");
  return createClient(SUPABASE_URL, SERVICE_KEY, { auth: { persistSession: false, autoRefreshToken: false } });
}
async function authenticate(req: Request, admin: ReturnType<typeof db>): Promise<User | null> {
  const token = req.headers.get("authorization")?.match(/^Bearer\s+(.+)$/i)?.[1] || "";
  if (!token || !PUBLIC_KEY) return null;
  const client = createClient(SUPABASE_URL, PUBLIC_KEY, {
    global: { headers: { Authorization: "Bearer " + token } },
    auth: { persistSession: false, autoRefreshToken: false }
  });
  const { data, error } = await client.auth.getUser(token);
  if (error || !data.user || !data.user.email_confirmed_at) return null;
  return data.user;
}
async function sha(value: string) {
  const bytes = await crypto.subtle.digest("SHA-256", new TextEncoder().encode(value));
  return [...new Uint8Array(bytes)].map(x => x.toString(16).padStart(2, "0")).join("");
}
function validWebsite(raw: string) {
  if (!raw) return "";
  try {
    const u = new URL(raw);
    if (u.protocol !== "https:" || u.username || u.password || !u.hostname ||
        u.hostname === "localhost" || u.hostname.endsWith(".localhost") ||
        u.hostname.endsWith(".local") || /^\d{1,3}(\.\d{1,3}){3}$/.test(u.hostname)) return null;
    return u.toString().slice(0, 500);
  } catch { return null; }
}
function slug(title: string) {
  const base = title.toLowerCase().normalize("NFKD").replace(/[\u0300-\u036f]/g, "")
    .replace(/[^a-z0-9]+/g, "-").replace(/^-|-$/g, "").slice(0, 54) || "listing";
  return base + "-" + crypto.randomUUID().slice(0, 8);
}
async function rateLimit(admin: ReturnType<typeof db>, user: User, req: Request) {
  const now = Date.now();
  const windowStart = new Date(Math.floor(now / 3600000) * 3600000).toISOString();
  const salt = Deno.env.get("DIRECTORY_RATE_LIMIT_SALT") || SERVICE_KEY;
  const keys = [await sha(salt + "|user|" + user.id)];
  const forwarded = req.headers.get("cf-connecting-ip") || req.headers.get("x-real-ip") || "";
  if (forwarded && forwarded.length <= 100) keys.push(await sha(salt + "|ip|" + forwarded));
  for (const key of keys) {
    const { data, error } = await admin.rpc("reserve_directory_rate_limit", {
      p_key_hash: key, p_window_start: windowStart, p_max_attempts: key === keys[0] ? 5 : 12
    });
    if (error || data !== true) return false;
  }
  return true;
}
function isAdmin(user: User) {
  return user.app_metadata?.role === "admin";
}
const publicFields = "id,slug,category,title,description,website_url,public_phone,public_email,country_code,region,city,published_at,updated_at";
Deno.serve(async (req: Request) => {
  if (req.method === "OPTIONS") return new Response("ok", { headers: headers(req) });
  if (req.method !== "POST") return reply(req, fail("Method not allowed."), 405);
  if (req.headers.get("apikey") !== PUBLIC_KEY || !PUBLIC_KEY) return reply(req, fail("Unauthorized."), 401);
  try {
    const raw = await req.text();
    if (raw.length > 12_000) return reply(req, fail("Request too large."), 413);
    let body: Record<string, unknown>;
    try { body = JSON.parse(raw); } catch { return reply(req, fail("Invalid request."), 400); }
    if (!body || typeof body !== "object" || Array.isArray(body)) return reply(req, fail("Invalid request."), 400);
    const action = clean(body.action, 32);
    const admin = db();

    if (action === "list_public") {
      const category = clean(body.category, 12);
      const query = clean(body.query, 80);
      const country = clean(body.country_code, 2).toUpperCase();
      const city = clean(body.city, 80).replace(/[^\p{L}\p{N} -]/gu, "");
      const safeQuery = query.replace(/[^\p{L}\p{N} -]/gu, "");
      const page = Math.max(0, Math.min(1000, Number.isInteger(body.page) ? Number(body.page) : 0));
      const expiry = new Date().toISOString();
      let q = admin.from("directory_listings").select(publicFields, { count: "exact" })
        .eq("status", "approved")
        .order("published_at", { ascending: false, nullsFirst: false }).range(page * 20, page * 20 + 19);
      if (category === "business" || category === "service") q = q.eq("category", category);
      if (country && /^[A-Z]{2}$/.test(country)) q = q.eq("country_code", country);
      if (city) q = q.ilike("city", "%" + city + "%");
      const expiryFilter = "or(expires_at.is.null,expires_at.gt." + expiry + ")";
      if (safeQuery) q = q.or("and(" + expiryFilter + ",or(title.ilike.%" + safeQuery + "%,description.ilike.%" + safeQuery + "%))");
      else q = q.or("expires_at.is.null,expires_at.gt." + expiry);
      const { data, count, error } = await q;
      if (error) throw error;
      return reply(req, { listings: data || [], total: count || 0, page, page_size: 20 });
    }

    if (action === "get_public") {
      const listingSlug = clean(body.slug, 80);
      if (!listingSlug) return reply(req, fail("Listing not found."), 404);
      const { data, error } = await admin.from("directory_listings").select(publicFields)
        .eq("slug", listingSlug).eq("status", "approved")
        .or("expires_at.is.null,expires_at.gt." + new Date().toISOString()).maybeSingle();
      if (error || !data) return reply(req, fail("Listing not found."), 404);
      return reply(req, { listing: data });
    }

    if (action === "report") {
      const listingId = clean(body.listing_id, 36);
      const reason = clean(body.reason_code, 20);
      if (!/^[0-9a-f-]{36}$/i.test(listingId) || !["spam","incorrect","duplicate","fraud","unsafe","other"].includes(reason))
        return reply(req, fail("Please check the report details."), 400);
      const forwarded = req.headers.get("cf-connecting-ip") || req.headers.get("x-real-ip") || "";
      if (!forwarded || forwarded.length > 100) return reply(req, fail("Report could not be accepted from this connection."), 429);
      const salt = Deno.env.get("DIRECTORY_RATE_LIMIT_SALT") || SERVICE_KEY;
      const ipKey = await sha(salt + "|report|" + forwarded);
      const windowStart = new Date(Math.floor(Date.now() / 3600000) * 3600000).toISOString();
      const { data: allowed, error: limitError } = await admin.rpc("reserve_directory_rate_limit", {
        p_key_hash: ipKey, p_window_start: windowStart, p_max_attempts: 8
      });
      if (limitError || allowed !== true) return reply(req, fail("Report limit reached. Try again later."), 429);
      const { data: listing } = await admin.from("directory_listings").select("id")
        .eq("id", listingId).eq("status", "approved").maybeSingle();
      if (!listing) return reply(req, { ok: true, message: "Thank you. Your report has been received." });
      const { error } = await admin.from("directory_listing_reports").insert({ listing_id: listingId, reason_code: reason, details: clean(body.details, 1000) || null });
      if (error) throw error;
      await admin.from("directory_listing_events").insert({ listing_id: listingId, event_type: "report_received", metadata: { reason_code: reason } });
      return reply(req, { ok: true, message: "Thank you. Your report has been received." });
    }

    const user = await authenticate(req, admin);
    if (!user) return reply(req, fail("Sign in with a verified email address to continue."), 401);

    if (action === "submit") {
      if (clean(body.website, 200)) return reply(req, { ok: true, message: "Submission received for review." });
      if (!(await rateLimit(admin, user, req))) return reply(req, fail("Submission limit reached. Try again later."), 429);
      const category = clean(body.category, 12);
      const title = clean(body.title, 120);
      const description = clean(body.description, 2000);
      const city = clean(body.city, 80);
      const country = clean(body.country_code, 2).toUpperCase();
      const region = clean(body.region, 80);
      const website = validWebsite(clean(body.website_url, 500));
      const publishContact = body.publish_contact === true;
      const phone = publishContact ? clean(body.public_phone, 40) : "";
      const email = publishContact ? clean(body.public_email, 254).toLowerCase() : "";
      if (body.consent !== true || !["business","service"].includes(category) || title.length < 3 || description.length < 20 ||
          city.length < 2 || !/^[A-Z]{2}$/.test(country) || website === null ||
          (email && !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email))) {
        return reply(req, fail("Please check the required fields and website URL."), 400);
      }
      const normalizedHost = website ? new URL(website).hostname.replace(/^www\./, "") : null;
      const { data: possibleDuplicates } = await admin.from("directory_listings").select("id,title,website_url")
        .eq("status", "approved").limit(500);
      const duplicate = normalizedHost && (possibleDuplicates || []).some((item: any) =>
        item.website_url && (() => { try { return new URL(item.website_url).hostname.replace(/^www\./, "") === normalizedHost; } catch { return false; } })());
      const listingSlug = slug(title);
      const { data: inserted, error } = await admin.from("directory_listings").insert({
        slug: listingSlug, category, title, description, website_url: website || null,
        public_phone: phone || null, public_email: email || null, country_code: country,
        region: region || null, city, submitted_by_user_id: user.id, status: "pending_review"
      }).select("id,slug,status").single();
      if (error) throw error;
      await admin.from("directory_listing_events").insert({
        listing_id: inserted.id, actor_user_id: user.id, event_type: "submitted",
        metadata: { duplicate_domain_signal: Boolean(duplicate), submission_consent: true, consent_policy_version: "2026-12-10" }
      });
      return reply(req, { ok: true, reference: inserted.id, slug: inserted.slug, status: "pending_review",
        message: "Your listing has been submitted and is awaiting review." }, 201);
    }

    if (action === "claim" || action === "request_edit" || action === "request_remove") {
      const listingId = clean(body.listing_id, 36);
      if (!/^[0-9a-f-]{36}$/i.test(listingId)) return reply(req, fail("Listing not found."), 404);
      const { data: listing } = await admin.from("directory_listings").select("id,owner_user_id,status")
        .eq("id", listingId).eq("status", "approved").maybeSingle();
      if (!listing) return reply(req, fail("Listing not found."), 404);
      if (action !== "claim" && listing.owner_user_id !== user.id) return reply(req, fail("Listing not found."), 404);
      if (action === "claim" && listing.owner_user_id) return reply(req, fail("Listing is not available to claim."), 409);
      if (!(await rateLimit(admin, user, req))) return reply(req, fail("Request limit reached. Try again later."), 429);
      const requestType = action === "claim" ? "claim" : action === "request_edit" ? "edit" : "remove";
      const changes = action === "request_edit" && body.proposed_changes && typeof body.proposed_changes === "object" ? body.proposed_changes : {};
      const { error } = await admin.from("directory_listing_requests").insert({
        listing_id: listingId, requester_user_id: user.id, request_type: requestType, proposed_changes: changes
      });
      if (error) throw error;
      await admin.from("directory_listing_events").insert({
        listing_id: listingId, actor_user_id: user.id,
        event_type: requestType === "claim" ? "claim_requested" : requestType === "edit" ? "edit_requested" : "remove_requested"
      });
      return reply(req, { ok: true, message: "Your request has been sent for review." }, 201);
    }

    if (action === "admin_queue" || action === "admin_review" || action === "admin_review_request" || action === "admin_review_report") {
      if (!isAdmin(user)) return reply(req, fail("Not authorized."), 403);
      if (action === "admin_queue") {
        const { data, error } = await admin.from("directory_listings").select("*")
          .eq("status", "pending_review").order("created_at", { ascending: true }).limit(100);
        if (error) throw error;
        const { data: requests, error: requestError } = await admin.from("directory_listing_requests")
          .select("*").eq("status", "pending_review").order("created_at", { ascending: true }).limit(100);
        if (requestError) throw requestError;
        const { data: reports, error: reportError } = await admin.from("directory_listing_reports")
          .select("*").eq("status", "open").order("created_at", { ascending: true }).limit(100);
        if (reportError) throw reportError;
        return reply(req, { listings: data || [], requests: requests || [], reports: reports || [] });
      }
      if (action === "admin_review_report") {
        const reportId = clean(body.report_id, 36);
        const decision = clean(body.decision, 12);
        if (!/^[0-9a-f-]{36}$/i.test(reportId) || !["reviewed","dismissed","actioned"].includes(decision))
          return reply(req, fail("Invalid report review."), 400);
        const { data: report, error: reportFetchError } = await admin.from("directory_listing_reports")
          .select("id,listing_id").eq("id", reportId).eq("status", "open").maybeSingle();
        if (reportFetchError) throw reportFetchError;
        if (!report) return reply(req, fail("Report is no longer open."), 409);
        const { error: reportUpdateError } = await admin.from("directory_listing_reports").update({
          status: decision, reviewed_at: new Date().toISOString(), reviewed_by: user.id
        }).eq("id", reportId).eq("status", "open");
        if (reportUpdateError) throw reportUpdateError;
        if (decision === "actioned" && body.suspend_listing === true) {
          const { error: listingUpdateError } = await admin.from("directory_listings").update({
            status: "suspended", published_at: null, updated_at: new Date().toISOString()
          }).eq("id", report.listing_id);
          if (listingUpdateError) throw listingUpdateError;
          await admin.from("directory_listing_events").insert({
            listing_id: report.listing_id, actor_user_id: user.id, event_type: "suspended",
            metadata: { source: "moderated_report", report_id: reportId, reason: clean(body.reason, 500) }
          });
        }
        return reply(req, { ok: true, status: decision });
      }
      if (action === "admin_review_request") {
        const requestId = clean(body.request_id, 36);
        const decision = clean(body.decision, 12);
        if (!/^[0-9a-f-]{36}$/i.test(requestId) || !["approve","reject"].includes(decision))
          return reply(req, fail("Invalid request review."), 400);
        const { data: request, error: requestError } = await admin.from("directory_listing_requests")
          .select("id,listing_id,requester_user_id,request_type,proposed_changes")
          .eq("id", requestId).eq("status", "pending_review").maybeSingle();
        if (requestError) throw requestError;
        if (!request) return reply(req, fail("Request is no longer pending."), 409);
        const nextStatus = decision === "approve" ? "approved" : "rejected";
        if (decision === "approve" && request.request_type === "claim") {
          const { data: claimed, error } = await admin.from("directory_listings").update({
            owner_user_id: request.requester_user_id, updated_at: new Date().toISOString()
          }).eq("id", request.listing_id).is("owner_user_id", null).select("id").maybeSingle();
          if (error) throw error;
          if (!claimed) return reply(req, fail("This listing has already been claimed. Refresh the queue."), 409);
        } else if (decision === "approve" && request.request_type === "remove") {
          const { error } = await admin.from("directory_listings").update({
            status: "suspended", updated_at: new Date().toISOString()
          }).eq("id", request.listing_id);
          if (error) throw error;
        } else if (decision === "approve" && request.request_type === "edit") {
          const allowedFields = ["title","description","website_url","city","region","country_code","public_phone","public_email"];
          const patch: Record<string, string | null> = {};
          for (const key of allowedFields) {
            const value = request.proposed_changes?.[key];
            if (typeof value === "string") patch[key] = clean(value, key === "description" ? 2000 : key === "website_url" ? 500 : 120);
          }
          if (patch.website_url) {
            const safeUrl = validWebsite(patch.website_url);
            if (safeUrl === null) return reply(req, fail("Proposed website URL is invalid."), 400);
            patch.website_url = safeUrl;
          }
          if (Object.keys(patch).length) {
            const { error } = await admin.from("directory_listings").update({ ...patch, updated_at: new Date().toISOString() }).eq("id", request.listing_id);
            if (error) throw error;
          }
        }
        const { error: updateError } = await admin.from("directory_listing_requests").update({
          status: nextStatus, reviewed_at: new Date().toISOString(), reviewed_by: user.id
        }).eq("id", requestId).eq("status", "pending_review");
        if (updateError) throw updateError;
        await admin.from("directory_listing_events").insert({
          listing_id: request.listing_id, actor_user_id: user.id,
          event_type: request.request_type === "claim" && decision === "approve" ? "owner_assigned" :
            request.request_type === "remove" && decision === "approve" ? "suspended" :
            request.request_type === "edit" ? "edit_requested" :
            request.request_type === "claim" ? "claim_requested" : "remove_requested",
          metadata: { request_type: request.request_type, decision, reason: clean(body.reason, 500) }
        });
        return reply(req, { ok: true, status: nextStatus });
      }
      const listingId = clean(body.listing_id, 36);
      const status = clean(body.status, 20);
      if (!/^[0-9a-f-]{36}$/i.test(listingId) || !["approved","rejected","suspended"].includes(status))
        return reply(req, fail("Invalid moderation action."), 400);
      const { data: listing, error } = await admin.from("directory_listings").update({
        status, published_at: status === "approved" ? new Date().toISOString() : null, updated_at: new Date().toISOString()
      }).eq("id", listingId).eq("status", "pending_review").select("id").maybeSingle();
      if (error) throw error;
      if (!listing) return reply(req, fail("Listing is no longer pending review."), 409);
      await admin.from("directory_listing_events").insert({
        listing_id: listingId, actor_user_id: user.id, event_type: status,
        metadata: { reason: clean(body.reason, 500) }
      });
      return reply(req, { ok: true, status });
    }
    return reply(req, fail("Unsupported action."), 400);
  } catch (error) {
    console.error("directory-api error", error instanceof Error ? error.message : "unknown");
    return reply(req, fail(), 500);
  }
});
