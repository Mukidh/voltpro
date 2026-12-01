# VoltPro Category 1 security audit

Static Hungarian electrician site plus a Vercel contact API (Resend). No npm runtime packages, no database, no React.

| Role | Result |
| --- | --- |
| Auditor | Category 1 findings C1-01 … C1-13 |
| Developer | Fixes landed in this revision |
| Reviewer | **PASS WITH NOTES** |

## Status

| ID | Topic | Status |
| --- | --- | --- |
| C1-01 | Origin / CSRF on the contact API | Partial |
| C1-02 | Unguessable contact tokens | Fixed |
| C1-03 | Shared rate limiting | Partial |
| C1-04 | Production origin allowlist (no localhost on Vercel) | Fixed |
| C1-05 | Content-Security-Policy | Fixed |
| C1-06 | Clickjacking controls | Fixed |
| C1-07 | Server-side GDPR consent | Fixed |
| C1-08 | GitHub Pages source exposure | Partial |
| C1-09 | Public phone numbers and emails on the marketing site | Accepted |
| C1-10 | Delivery-error oracle and recipient logging | Fixed |
| C1-11 | HTML in form fields / notification markup | Fixed |
| C1-12 | Token replay until expiry | Accepted |
| C1-13 | Security headers and `/` rewrite | Fixed |
| R-01 | GET `/api/contact` rejected missing Origin | Fixed |

## Reviewer notes

- Set `CONTACT_TOKEN_SECRET` on Vercel. If it is unset, the API falls back to `RESEND_API_KEY`, then to a process-local random that does not survive serverless cold starts.
- Upstash Redis (`UPSTASH_REDIS_REST_URL` + `UPSTASH_REDIS_REST_TOKEN`) is optional for a shared rate-limit store. Missing or failing Redis **fail-opens** to in-memory Maps so the form stays available.
- HMAC tokens are reusable until `exp`. That is accepted (C1-12); they are still bound to a 30-minute TTL and a 1.5s minimum age.
- GitHub Pages still cannot set HTTP `X-Frame-Options`. Vercel sends `X-Frame-Options: DENY` and `frame-ancestors 'none'`. The page also frame-busts in `script.js` and ships a matching CSP meta tag.

---

## Auditor findings

### C1-01 — Origin header not required on contact requests (partial)

**Auditor.** POST `/api/contact` treated a missing `Origin` as allowed. Cross-site form posts from a hostile page could therefore hit the Resend path without a CORS preflight succeeding. GET was not a token endpoint yet, but any later browser GET that omitted `Origin` (same-origin) had to keep working.

**Developer.** POST now requires a non-empty allowlisted `Origin` (403 if missing or unknown). GET still allows a missing `Origin` because browsers omit it on same-origin GET; a present but unknown Origin is 403. Access-Control-Allow-Origin is emitted only for allowlisted origins; `Vary: Origin`.

**Reviewer.** Partial. Residual: unauthenticated GET without Origin can mint a token (non-browser clients). POST still needs a valid Origin, token, and GDPR flag. **PASS WITH NOTES.**

### C1-02 — Client `formStarted` timestamp was not a token (fixed)

**Auditor.** The only anti-automation timer was `formStarted` in the JSON body. Anyone could send `Date.now() - 2000` and skip the 1.5s delay.

**Developer.** `issueContactToken` / `verifyContactToken` issue HMAC-SHA256 tokens via Node `crypto`. Format `base64url(payload).base64url(sig)` with payload `{ iat, exp, n }`, 30-minute TTL. Secret is `CONTACT_TOKEN_SECRET`, else `RESEND_API_KEY`, else a process-local random. Verify uses `timingSafeEqual`. Missing, tampered, too-fresh (<1.5s), and expired tokens return 400. The browser GETs a token with `credentials: "omit"` and waits if it is too fresh before POST.

**Reviewer.** Fixed.

### C1-03 — In-memory rate limits do not span Vercel isolates (partial)

**Auditor.** Maps keyed only by IP live in the Node process. Each serverless instance had its own counters.

**Developer.** Default remains in-memory Maps, now keyed by IP and SHA-256(email). If both `UPSTASH_REDIS_REST_URL` (https) and `UPSTASH_REDIS_REST_TOKEN` are set, limits go through Upstash REST `fetch` (no npm). Redis errors fail-open to memory so the form does not 500.

**Reviewer.** Partial until Upstash is configured in production. Fail-open is the correct availability trade. **PASS WITH NOTES.**

### C1-04 — Localhost origins allowed in production (fixed)

**Auditor.** Default allowlist always included `http://localhost:4173` and `http://127.0.0.1:4173`, so a page served from localhost could call the production API.

**Developer.** Production defaults are `https://mukidh.github.io` and `https://voltpro-ivory.vercel.app`. Localhost ports 4173 and 4179 are added only when `process.env.VERCEL !== "1"`. Extra origins come from `CONTACT_ALLOWED_ORIGINS`; `*` is dropped.

**Reviewer.** Fixed. Tests cover `VERCEL=1` rejecting localhost.

### C1-05 — CSP incomplete (fixed)

**Auditor.** `connect-src` did not allow the Vercel API. `script-src` allowed `'unsafe-inline'`. GitHub Pages could not send CSP at all.

**Developer.** HTTP CSP (Vercel + local `server.mjs`) and a matching `<meta http-equiv="Content-Security-Policy">` now use `script-src 'self'` and `connect-src 'self' https://voltpro-ivory.vercel.app`, plus `base-uri`, `form-action`, and `frame-ancestors 'none'`.

**Reviewer.** Fixed. `frame-ancestors` in a meta tag is ignored by browsers; the HTTP header on Vercel is the real control (see C1-06 note).

### C1-06 — Clickjacking (fixed)

**Auditor.** Framing was not consistently denied, and the script did not try to break out of a frame.

**Developer.** `X-Frame-Options: DENY`, CSP `frame-ancestors 'none'`, and a `window.top !== window.self` frame-bust with a catch around cross-origin frames.

**Reviewer.** Fixed on Vercel. GitHub Pages still cannot set HTTP XFO; meta CSP / JS are the Pages fallback.

### C1-07 — GDPR only enforced in the browser (fixed)

**Auditor.** The checkbox was client-side `required`. The API did not read `gdpr`.

**Developer.** POST requires `payload.gdpr === true` (400 otherwise). The client sends `gdpr: true` only after the checkbox validates.

**Reviewer.** Fixed.

### C1-08 — GitHub Pages could publish backend files (partial)

**Auditor.** `.nojekyll` told Pages to publish the repo as-is, including `lib/`, `api/`, `server.mjs`, and `.env.example`.

**Developer.** `.nojekyll` removed. `_config.yml` excludes `lib`, `api`, `server.mjs`, `package.json`, `vercel.json`, `.env.example`, `test`, `SECURITY_AUDIT.md`, and `node_modules`. `index.html` contains no Liquid `{{`. `server.mjs` still refuses to serve `lib/`, `api/`, `.env`, and `server.mjs`.

**Reviewer.** Partial. Jekyll exclude hides those paths on Pages; they remain in the git repository (no secrets there). **PASS WITH NOTES.**

### C1-09 — Business contact details are public (accepted)

**Auditor.** Phone numbers and mailbox addresses are in the HTML, JSON-LD, and error copy.

**Developer.** Left as-is. This is a local electrician site; the phones are the product.

**Reviewer.** Accepted.

### C1-10 — Distinct errors leaked mail configuration; logs printed recipients (fixed)

**Auditor.** Missing `RESEND_API_KEY` returned a different Hungarian string than a Resend failure, so an attacker could tell whether mail was configured. `console.error` included the raw recipient address.

**Developer.** Missing key, empty recipient list, and provider failure now share one generic delivery-failure string (public phones included). Logs record status/name only, not the recipient email.

**Reviewer.** Fixed.

### C1-11 — HTML in `name` could break notification markup (fixed)

**Auditor.** Unescaped `<` / `&` in name, email, phone, subject, or message could alter the HTML body sent to Resend, or throw if a naive concatenator assumed safe text.

**Developer.** Existing `escapeHtml`, `headerSafe`, `clean`, subject allowlist, and email/phone checks kept. HTML in `name` is escaped and does not throw.

**Reviewer.** Fixed.

### C1-12 — Tokens are reusable until expiry (accepted)

**Auditor.** A stolen valid token can be POSTed again until `exp`. There is no server-side nonce store.

**Developer.** No one-time store (would need Redis or similar as a hard dependency). TTL + min-age + Origin + GDPR + rate limits remain.

**Reviewer.** Accepted for this Category 1 scope.

### C1-13 — Security headers and index rewrite (fixed)

**Auditor.** Permissions-Policy / Referrer-Policy / nosniff were incomplete or missing on some hosts. There was no `/` → `/index.html` rewrite.

**Developer.** `vercel.json` sets `X-Content-Type-Options: nosniff`, `Referrer-Policy: strict-origin-when-cross-origin`, `X-Frame-Options: DENY`, `Permissions-Policy: camera=(), microphone=(), geolocation=()`, and the CSP above. Rewrite `/` → `/index.html`. Canonical, `og:url`, JSON-LD `url`, `robots.txt`, and `sitemap.xml` point at `https://voltpro-ivory.vercel.app/`.

**Reviewer.** Fixed.

### R-01 — GET Origin regression (fixed)

**Auditor / retest.** An earlier draft returned 403 when GET `/api/contact` had no `Origin`. Same-origin browsers omit Origin on GET, so the live form could not obtain a token.

**Developer.** GET: if Origin is present and not allowlisted → 403; if Origin is missing → 200 `{ token }`. Evil Origin on GET → 403. POST still requires a non-empty allowlisted Origin.

**Reviewer.** Fixed. Covered by tests.

---

## Test surface

`npm test` runs `node --test test/*.test.mjs` and asserts:

- GET allowlisted Origin → token
- GET without Origin → 200 token (not 403)
- GET evil Origin → 403
- POST missing Origin → 403
- POST evil Origin → 403
- Vercel origin + aged token + `gdpr: true` → not 403/400 (503 is OK without a Resend key)
- missing `gdpr` → 400
- honeypot → 200
- invalid / missing / too-fresh / expired token → 400
- HTML in name does not throw
- `VERCEL=1` rejects localhost Origin

---

## Production deploy (2026-12-01, 17:43 Europe/Budapest)

Verified live after `24126f7` (static output directory so Vercel `/` is not 404).

| Host | Check | Result |
| --- | --- | --- |
| https://voltpro-ivory.vercel.app/ | HTML 200, `X-Frame-Options: DENY`, tightened CSP | Pass |
| https://voltpro-ivory.vercel.app/api/contact | GET 200 `{token}` | Pass |
| https://voltpro-ivory.vercel.app/api/contact | POST without Origin → 403 | Pass |
| https://voltpro-ivory.vercel.app/lib/contact.mjs | 404 | Pass |
| https://mukidh.github.io/voltpro/ | HTML 200, CSP meta, canonical → Vercel | Pass |
| https://mukidh.github.io/voltpro/lib/contact.mjs | 404 (Jekyll exclude) | Pass |

Operational remaining: set `CONTACT_TOKEN_SECRET` on Vercel; optional Upstash for a shared rate limit. GitHub Pages still cannot send HTTP `X-Frame-Options` (Vercel can).
