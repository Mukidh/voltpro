# Review log

Phase 0 independent review of the winter-apartment demo plan. No application code was changed. The four planning documents were not edited.

## What was reviewed

| Item | Value |
| --- | --- |
| Pull request | https://github.com/Mukidh/voltpro/pull/1 (draft) |
| Branch | `cursor/phase-0-rental-design-5c4f` |
| Commit | `4d1a86ac7f908df7e2745816bd54e996c6ca3597` |
| Files | `ARCHITECTURE.md` (430 lines), `DESIGN_SYSTEM.md` (271), `IMPLEMENTATION_PLAN.md` (131), `DECISIONS.md` (188) |
| Repo baseline | `main` at `342bb02` |
| Live checks | `https://voltpro-ivory.vercel.app/` and `https://iamtheguy.xyz`, 2 Dec 2026, 17:24 Europe/Budapest |

The documents were read against the tree, the Vercel deploy, and the target domain. They were also checked against each other.

## Claim check

The architect’s claim is two parts. They are not the same fact.

**This repository is the live VoltPro electrician site.** That part is true.

- `index.html` is 581 lines, `lang="hu"`, title `VoltPro | Villanyszerelés Debrecenben`, canonical `https://voltpro-ivory.vercel.app/`.
- `package.json` has no dependencies. Scripts are `node server.mjs` and `node --test`.
- `vercel.json` copies a fixed static file list, rewrites `/` to `/index.html`, and allows Google Fonts and Unsplash in the CSP.
- `styles.css` sets `--radius: 14px`, `--shadow: 0 20px 50px rgba(0, 0, 0, 0.4)`, Syne, and DM Sans. The hero is a hotlinked Unsplash image.
- `.env.example` names Resend, `CONTACT_TOKEN_SECRET`, and optional Upstash Redis. `SECURITY_AUDIT.md` is a Category 1 review of that contact API.
- The live Vercel URL returned HTTP 200 with the same Hungarian title and `lang="hu"`.
- There is no apartment, booking, host, or renter code in the tree.

**The rental app must not be built in this repository.** That recommendation is accepted. A Next app at the root would replace a site that sends real mail. A subfolder would still share `vercel.json`, the CSP, and the deploy. D1 stands. Phase 1 does not start in `Mukidh/voltpro`.

**`https://iamtheguy.xyz` is not this site, and it is not a working origin today.** The plan treats that host as the canonical `metadataBase`. DNS does not support “point the existing Vercel project at the domain and ship.”

| Host | Addresses | What answered |
| --- | --- | --- |
| `voltpro-ivory.vercel.app` | `216.198.79.195`, `64.29.17.195` | HTTP 200, Hungarian VoltPro page |
| `iamtheguy.xyz` and `www` | `3.33.130.190`, `15.197.148.33` (CloudFront anycast) | Port 443 closed the handshake after the ClientHello: 0 bytes, no certificate. Port 80 returned `403 Forbidden`. |

So the domain is a different edge, currently unhealthy. Canonical tags in a new repo may name it. Nothing should be deployed there until the owner attaches DNS and a certificate to the new host. That is an owner task. It is not a reason to build inside VoltPro.

## What holds

These parts should survive the rewrite of the findings below.

- Route table covers a public catalog, a separate host area, a separate admin area, account register / verify-email / bookings, and a checkout with no card fields.
- `Catalog` reads fixtures only. Tab edits do not become public URLs. That is the right mock boundary.
- Noindex is a meta robots tag plus `X-Robots-Tag`, and `robots.ts` does not `Disallow` those paths. That is the correct way to keep the tag crawlable.
- No `Offer`, rating, review, phone, or street address in JSON-LD.
- No password field and no file input.
- Dates are collected and do not pretend to be an availability calendar.
- Public hero type sits on a solid panel. The exact headline and the exact CTA are specified, including the narrow-header exception.
- OKLCH text pairs, as specified, meet the stated ratios. Measured by converting each token to linear sRGB (none of these samples were out of gamut) and applying the WCAG luminance formula: snow-900 on frost is about 14.8:1, snow-700 on frost about 9.0:1, snow-900 on amber-500 about 10.4:1, danger and ok text on frost about 8.8:1. The amber button does not need a contrast rescue. The “lighten the fill” repair sentence is still the wrong direction for dark text on a light fill, and it should be deleted so Phase 1 does not “fix” a pair that already passes.
- `--sn-snow-200` borders are about 1.3:1 on frost. The design system already says that border is decorative. Leave that acceptance in place.
- Seven stays, with Tromsø duplicated so the place filter is visible, is enough mock data. English UI with `lang="nb"` on the six place names is a coherent choice. Sølvnatt did not collide with a rental brand in a quick search; Sølvgarden is a different name. D8 can stay a Phase 2 question.

## Findings

### 1. Strict script CSP, static pages, and no request boundary cannot all be true

Severity: **high**. Must change before Phase 1.

Phase 1 adds `headers()` in `next.config`, including `script-src 'self'` with no `unsafe-inline` and no third-party host. D3 also bans `middleware.ts` and keeps public pages statically generated. Those three constraints fight.

Next.js App Router puts the RSC payload in inline scripts. `script-src 'self'` does not allow them. The current Next CSP guide issues a per-request nonce from a proxy (the role middleware used to have). A nonce is applied only on dynamically rendered documents, so it gives up the static public pages this plan is built on. Banning the filename `middleware.ts` does not close the hole: a `proxy.ts` nonce is the same trade.

`style-src` already has an escape (“record the reason if App Router needs `unsafe-inline`”). Scripts do not. An implementer who copies the script sentence will ship a production header that blocks hydration. Workspace screens, which need the client store, go blank. The alternative failure is sneaking in a nonce boundary and quietly dropping static generation.

Before Phase 1, pick one and write it into `ARCHITECTURE.md` and D3:

- Build-time hashes for the inline scripts Next emits, kept in the static `headers()` policy, with no nonce and no middleware or proxy file. This is the option that preserves static public pages.
- Or record a script exception the same way styles already do, and say what it allows.

Do not leave “as strict as the production build allows” as the only guidance. That sentence is how the contradiction gets implemented by accident.

### 2. The contact confirmation has no implementation that obeys the public-page rules

Severity: **high**. Must change before Phase 1.

`ContactForm` is listed as a server component. Public routes must not import client components. There are no Route Handlers and no Server Actions. The design system also says submit moves focus to a status element whose text is `Nothing was sent. This demo has no inbox.`

A native submit with no action navigates. `preventDefault` plus a focus move is a client component. A server action is forbidden. Phase 2’s exit (“confirmation appears with JavaScript disabled, and submit does not navigate away to an error”) cannot be met by the component tree as drawn.

Phase 1 creates the route and locks the “no client import under `(public)`” rule. Phase 2 will then have to break that rule, or the confirmation will be a full navigation. Write the mechanism now. A server-rendered form whose `action` is the status element’s hash, with the status revealed by `:target` and focused by the hash, fits the rules. A client `ContactForm` does not. Drop the separate “move focus with script” requirement if the hash target covers it.

### 3. The focus ring disappears on the footer

Severity: **high**. Must change before Phase 1.

`--sn-focus` is `--sn-snow-900`. The footer background is also `--sn-snow-900`. A `2px` ring with `2px` offset is painted on the same color, so footer links have no visible focus. Contrast of that pair is 1:1. WCAG 2.4.7 fails for every footer link, including Legal, Contact, and the demo gates. D10 says the ring is snow-900 on every control. Tokens are copied in Phase 1 and are on the expensive-to-undo list.

Add a second focus token for snow-900 surfaces (frost ring on the footer). Say which surfaces use which token. The amber-button case is already fine: snow-900 on amber-500 is about 10.4:1.

### 4. `/apartments` and `/checkout` are described as static, and they read the query

Severity: **medium**. Must change before Phase 1.

The route table calls `/apartments` a static shell filtered by `searchParams`. Checkout prefills `stay`, dates, and guests from the query. In the App Router, reading `searchParams` opts that page into dynamic rendering. `generateStaticParams` does not freeze query variants. `output: 'export'` is already rejected, which is good, but a later `force-static` “fix” would bake an empty query and break search.

Phase 1 creates these route files. The doc should say:

- Home, about, contact, legal, and stay slugs are static.
- `/apartments` and `/checkout` are dynamic server renders because of the query.
- Neither page sets `force-static`.
- On the current stable Next release, `searchParams` is a Promise and must be awaited.

Unknown stay slugs still call `notFound()`. Set `dynamicParams = false` on the stay route so an unknown slug is not rendered on demand as a second code path.

### 5. The three documents disagree about refresh

Severity: **medium**. Must change before Phase 1.

- `ARCHITECTURE.md`: “Refresh or a new tab restores fixtures. Overlay stays and bookings disappear with the tab.”
- `IMPLEMENTATION_PLAN.md`: a refresh restores fixtures and clears bookings. The exit check refreshes and expects the booking to be gone.
- D14: “Refresh clears the overlay and the bookings.”

`sessionStorage` survives a refresh in the same tab and is empty in a new tab. It does not, by itself, clear bookings on refresh while keeping the host overlay. A wipe-on-load makes `sessionStorage` behave like a module variable, which already dies on refresh and already survives client navigations.

Pick one behavior and use it in all three files:

- Survive refresh, both overlay and bookings, until the tab closes. Then `sessionStorage` is the right tool, and the Phase 3 sentence “refresh and see it gone” has to go.
- Or die on refresh. Then say so everywhere, and prefer a module store unless something else requires `sessionStorage`.

Also say what happens to `overlayApartments` and `unpublishedIds` when a second gate replaces `role`. That is unspecified, and a checkout after a host session will otherwise depend on whoever writes the store.

The server snapshot `{ status: "unknown" }` is not a `DemoState`. Write the union type next to the store so Phase 3 does not invent a second shape.

### 6. Phase 1 scaffolds layouts the tree does not specify

Severity: **medium**. Must change before Phase 1.

`checkout/page.tsx` sits outside `(public)` and has no `layout.tsx`. The hierarchy then draws `CheckoutConfirm` inside `WorkspaceLayout`. Phase 1 will guess the chrome. Add `checkout/layout.tsx`: noindex, the demo banner, no public header, no card fields, one way back to `/`.

`notFound()` from a stay page is wrapped by `(public)/layout`. An unknown top-level URL uses root `app/not-found.tsx`, which is not wrapped by that layout. If `NotFoundScreen` also renders the header, slug 404s get two headers. If it does not, unknown URLs have no public chrome. The plan requires both cases to show one public header, one footer, and `Page not found.` Name the owner: shared screen content, chrome from `(public)/layout` for in-group 404s, and the same chrome composed only by root `not-found.tsx` for unmatched URLs. Phase 1’s exit already requires that chrome, so this cannot wait for the Phase 2 “check how bubbling works” note.

### 7. Guest-filter tests and booking totals have no numbers

Severity: **medium**. Must change before Phase 1.

`sleeps`, `pricePerNightNok`, and `bedrooms` are required fields, and Phase 1 tests guest filtering. The fixture table does not give a single number. `Booking.totalNok` has no formula. Date inputs are calendar days; converting them through UTC will drop or add a night for readers east or west of Oslo.

Write the seven `sleeps` and `pricePerNightNok` values into the fixture table. Define `totalNok` as the positive difference in calendar days times `pricePerNightNok`, with no timezone conversion. Keep the guests `12` case as “only stays that sleep at least 12, otherwise the empty state,” and make the chosen `sleeps` values agree with that sentence.

`Renter` is declared and then unused. `Booking` stores a name and an email, not a `renterId`. That is an acceptable demo cut only if the docs stop calling `Catalog` the extension point for auth and payments. It is the extension point for listing reads. Bookings, accounts, and uploads are a later design, which D20 already implies and D2 overstates.

## Before Phase 1

Phase 1 stays blocked. D1 remains in force: not in this repository, and not until a new repository is named. These document edits are also required. They are edits to the four planning files, not application work.

1. Choose the CSP approach in finding 1 and write it into the architecture and D3.
2. Specify the no-JavaScript contact confirmation in finding 2.
3. Add a focus token for snow-900 surfaces.
4. Mark `/apartments` and `/checkout` as dynamic server renders and forbid `force-static` there.
5. Make refresh, overlay, and bookings one rule across the three documents, and type the unknown snapshot.
6. Add the checkout layout and the 404 chrome ownership.
7. Publish fixture `sleeps` and prices, and the calendar-day total formula.
8. Record the domain probe: `iamtheguy.xyz` is not the VoltPro Vercel project, and on this date it did not complete TLS. `metadataBase` may still name it. Deploy stays an owner task.

Notes that can wait until the phase that builds them: ship the OFL license with the self-hosted font files (Phase 1 font wiring); the narrow header must not show a second primary beside the hero (Phase 2); admin “unpublish” copy must say the public page stays up (Phase 3).

## Verdict

Verdict: FAIL
