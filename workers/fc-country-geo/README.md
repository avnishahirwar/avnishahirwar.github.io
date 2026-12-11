# Friendly Calculator country detection Worker

This Worker serves a minimal country-code endpoint at `https://geo.friendlycalculator.in/country`.

- Uses Cloudflare's `request.cf.country` metadata. It does not call IPinfo or expose an API token.
- Returns only an ISO 3166-1 alpha-2 country code and continent code.
- Does not log, persist, or return the visitor's IP address, city, coordinates, or postal code.
- Allows browser CORS only from `https://friendlycalculator.in` and `https://www.friendlycalculator.in`.
- The endpoint is a GET/OPTIONS-only read endpoint with no user input or database.

The script is deployed as `fc-country-geo` on Cloudflare Free Workers. Cloudflare's current Workers Free request allowance is 100,000 requests/day across the account; if usage reaches the plan limit, requests can fail. The website therefore caches a detected country code locally for seven days and falls back to its existing manual/global settings when detection is unavailable.

The Worker route and its DNS record are additive on the dedicated `geo.friendlycalculator.in` hostname. The main `friendlycalculator.in` GitHub Pages destination is not changed.
