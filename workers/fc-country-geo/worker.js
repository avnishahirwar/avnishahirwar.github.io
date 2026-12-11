const ISO_COUNTRIES = new Set("AD AE AF AG AI AL AM AO AQ AR AS AT AU AW AX AZ BA BB BD BE BF BG BH BI BJ BL BM BN BO BQ BR BS BT BV BW BY BZ CA CC CD CF CG CH CI CK CL CM CN CO CR CU CV CW CX CY CZ DE DJ DK DM DO DZ EC EE EG EH ER ES ET FI FJ FK FM FO FR GA GB GD GE GF GG GH GI GL GM GN GP GQ GR GS GT GU GW GY HK HM HN HR HT HU ID IE IL IM IN IO IQ IR IS IT JE JM JO JP KE KG KH KI KM KN KP KR KW KY KZ LA LB LC LI LK LR LS LT LU LV LY MA MC MD ME MF MG MH MK ML MM MN MO MP MQ MR MS MT MU MV MW MX MY MZ NA NC NE NF NG NI NL NO NP NR NU NZ OM PA PE PF PG PH PK PL PM PN PR PS PT PW PY QA RE RO RS RU RW SA SB SC SD SE SG SH SI SJ SK SL SM SN SO SR SS ST SV SX SY SZ TC TD TF TG TH TJ TK TL TM TN TO TR TT TV TW TZ UA UG UM US UY UZ VA VC VE VG VI VN VU WF WS YE YT ZA ZM ZW XK".split(" "));

const allowedOrigins = new Set(["https://friendlycalculator.in", "https://www.friendlycalculator.in"]);

function headersFor(origin) {
  const headers = {
    "Vary": "Origin",
    "Cache-Control": "private, no-store",
    "Content-Type": "application/json; charset=utf-8",
    "X-Content-Type-Options": "nosniff",
    "Referrer-Policy": "no-referrer"
  };
  if (allowedOrigins.has(origin)) {
    headers["Access-Control-Allow-Origin"] = origin;
    headers["Access-Control-Allow-Methods"] = "GET, OPTIONS";
    headers["Access-Control-Allow-Headers"] = "Content-Type";
    headers["Access-Control-Max-Age"] = "86400";
  }
  return headers;
}

export default {
  async fetch(request) {
    const url = new URL(request.url);
    const origin = request.headers.get("Origin") || "";
    if (origin && !allowedOrigins.has(origin)) {
      return new Response(JSON.stringify({ error: "Origin not allowed" }), { status: 403, headers: headersFor("") });
    }
    if (request.method === "OPTIONS") {
      return new Response(null, { status: allowedOrigins.has(origin) ? 204 : 403, headers: headersFor(origin) });
    }
    if (request.method !== "GET") {
      return new Response(JSON.stringify({ error: "Method not allowed" }), { status: 405, headers: headersFor(origin) });
    }
    if (url.pathname !== "/country") {
      return new Response(JSON.stringify({ error: "Not found" }), { status: 404, headers: headersFor(origin) });
    }
    const cf = request.cf || {};
    const candidate = typeof cf.country === "string" ? cf.country.toUpperCase() : "";
    const countryCode = ISO_COUNTRIES.has(candidate) ? candidate : null;
    const safeLabel = (value, maxLength = 100) => {
      if (typeof value !== "string") return null;
      const trimmed = value.trim();
      if (!trimmed || trimmed.length > maxLength) return null;
      for (let index = 0; index < trimmed.length; index++) {
        const charCode = trimmed.charCodeAt(index);
        if (charCode < 32 || charCode === 127) return null;
      }
      return trimmed;
    };
    const continentCandidate = typeof cf.continent === "string" ? cf.continent.toUpperCase() : "";
    const continentCode = /^[A-Z]{2}$/.test(continentCandidate) ? continentCandidate : null;
    const asn = Number.isSafeInteger(cf.asn) && cf.asn > 0 ? cf.asn : null;
    return new Response(JSON.stringify({
      countryCode,
      continentCode,
      region: safeLabel(cf.region),
      regionCode: safeLabel(cf.regionCode, 16),
      city: safeLabel(cf.city),
      timezone: safeLabel(cf.timezone, 64),
      asn,
      asOrganization: safeLabel(cf.asOrganization, 120),
      source: "cloudflare-edge",
      detected: Boolean(countryCode)
    }), { status: 200, headers: headersFor(origin) });
  }
};