# Implementation plan

Status: **Phase 0 documents are ready for independent review. The developer must not start Phase 1 until that review approves these four files.**

Approval to start is not approval to build inside `Mukidh/voltpro`. Phase 1 is blocked until the owner names a new repository. [DECISIONS.md](DECISIONS.md) D1.

Documents under review:

- [ARCHITECTURE.md](ARCHITECTURE.md)
- [DESIGN_SYSTEM.md](DESIGN_SYSTEM.md)
- [IMPLEMENTATION_PLAN.md](IMPLEMENTATION_PLAN.md)
- [DECISIONS.md](DECISIONS.md)

No other phase starts early to “save time”. Motion does not land during the public-site phase. Supabase does not land during foundation.

## Phase 0 — Planning

**Current phase. Docs only.**

Done when:

- The four files are at the root of this repo and describe the rental demo, the VoltPro findings, and the decision not to build here.
- A reviewer who was not the author can read them without a meeting and can answer: where the app will live, what the routes are, what is mocked, what is forbidden, and what Phase 1’s exit looks like.
- No application file, package manifest, or dependency in this repo changed.

Exit: written approval, plus a target repository URL. Until both exist, later phases do not start.

## Phase 1 — Foundation

Starts only in the approved new repository, from an empty tree (aside from that repo’s own license or ignore file).

Build:

- Next.js App Router, TypeScript strict, the four CSS files, tokens copied from the design system, self-hosted font files wired with fallbacks.
- `site.ts`, `types.ts`, `fixtures.ts` for the seven stays and three hosts, `catalog.ts`, `format.ts`.
- Route files for every URL in the architecture table. Each page renders its specified `h1` and nothing decorative yet.
- Root layout: `metadataBase` `https://iamtheguy.xyz`, skip link, token import. Public header and footer in the public layout only.
- `not-found` screen with the public chrome, heading `Page not found.`
- `headers()` in `next.config`: security headers and `X-Robots-Tag: noindex, nofollow` on `/host`, `/admin`, `/account`, `/checkout`.
- Workspace layouts set `robots: { index: false, follow: false }`.
- Unit tests, with Node’s built-in test runner and no new test dependency, for place filtering, guest filtering, invalid dates being ignored, NOK formatting, and slug lookup. Include `flam` → Flåm and a Tromsø query that returns two stays.

Do not build: page design beyond tokens and headings, the session store, forms that submit, images, sitemap content, Supabase, middleware, `.env.example`.

Measure the button, body, muted, footer, error, and focus pairs with a contrast checker. Adjust lightness inside the token list’s rule if a pair fails. Record the measured ratios in a short comment at the top of `tokens.css`.

Exit: `tsc --noEmit` clean, unit tests pass, every route responds with the right `h1`, view-source of `/host/login` contains `noindex`, view-source of `/` does not.

## Phase 2 — Public site

Build the public pages to the design system.

- Home: exact headline, exact CTA to `/apartments`, lead sentence, place strip, three featured stays, one cold/warm band, footer disclosure.
- `/apartments`: GET search, stay cards, empty state when guests exclude every stay (`No stay sleeps that many in this demo.`).
- Stay pages for all seven slugs: gallery, fictional price caption, host byline, booking link, amenities. Unknown slug uses the 404 screen.
- About: fictional demo, six places, no real booking, image sources in plain language.
- Contact: progressive radios via CSS, confirmation status, no network call. Confirm in the browser devtools that submit fires no request.
- Legal: `#privacy` and `#terms`. State that the demo stores nothing on a server. Do not invent a data controller.
- `sitemap.ts` and `robots.ts` as specified. Canonicals. Home JSON-LD without prices. OG image file.
- Fourteen listing images plus the OG image, with `src/images/SOURCES.md`.
- Contrast check of text next to the real photographs. No text placed on a photograph.

Exit: at 320px and 1280px the home headline is fully visible and matches the exact string, including the comma and the final period. The hero CTA matches the exact string. A search for Tromsø shows two stays. A search with guests `12` shows only stays that sleep 12, or the empty state if none do. Contact confirmation appears with JavaScript disabled for the reveal (the `:has()` path) and submit still does not navigate away to an error. Public routes remain free of client components.

## Phase 3 — Host, admin, renter, checkout

Build the client store and the workspace UI.

- `demo-store.ts` with `useSyncExternalStore` and the server snapshot `{ status: "unknown" }`.
- Host gate, dashboard, list, and one form for new and edit, acting as Edda Nord. New stays stay in the tab and do not gain a public URL. The form says that. No file input.
- Admin gate, dashboard, and apartment table, separate components from the host form. Unpublish flips `unpublishedIds` for the tab only. The public stay page still returns 200.
- Account login, register, verify-email, bookings. Verify-email has no code entry. Bookings empty state links to `/apartments`.
- Checkout: `h1` `Demo checkout`, summary of the stay, name, email, dates, guests, button `Confirm demo booking`. No card field, no card icon, no payment request UI. Confirm appends a `demo-confirmed` booking and moves to `/account/bookings`. Unknown `stay` shows the empty state.
- Banner `Kept in this tab only.` A refresh restores fixtures and clears bookings.

Exit: from a fresh tab, complete a demo checkout without typing a card number (the field does not exist) and see the booking. Refresh and see it gone. Open `/host/apartments/new`, create a stay, confirm `/apartments` does not list it. Open `/admin/apartments` and confirm the host form is not on that page. View-source or the response header shows `noindex` on all four workspace prefixes. No request leaves the origin during any of these flows.

## Phase 4 — Motion

Only after Phase 3’s flows work with motion durations set to zero.

- Apply `--sn-dur-1` and `--sn-dur-2` to hover, the details panel, and the contact reveal.
- Optional single hero-panel fade of opacity and at most `8px` translate, once.
- The reduced-motion block from the design system, in `base.css`, not per component.
- No new dependency. No View Transitions. No parallax. No bounce curve.

Exit: with `prefers-reduced-motion: reduce`, the hero text is present on first paint and nothing translates. With motion allowed, the primary button does not travel or bounce. Keyboard focus is visible throughout.

## Phase 5 — QA

- Keyboard pass: home, search, a stay gallery, contact, checkout, host form, admin table, mobile menu at 320px.
- Screen reader pass on contact errors, the contact status, checkout’s `h1`, and the three workspace banners. At minimum one pass with VoiceOver or NVDA, noted in the phase record.
- 320px, 768px, 1280px on home, apartments, one stay, contact, checkout, host list.
- Exact string checks for the headline and the CTA.
- `noindex` on workspaces and checkout; those URLs absent from the sitemap; public URLs present.
- No third-party host in the document, the font files, or the image URLs.
- No password input, no file input, no input whose name or autocomplete is `cc-number`, `cc-exp`, or `cc-csc`.
- Image files are unique per listing, sources noted, no competitor watermarks.
- Lighthouse on `/` and one stay page, recorded, not used as a numeric merge gate. The merge gates are the bullets above.
- `tsc --noEmit` and the unit tests.

Exit: a written QA note in the implementation repo listing what was tried and what failed. Failures go back to the phase that owns them. They do not become “known issues” in Phase 6.

## Phase 6 — Polish

Copy, focus order, the OG image crop, footer wording, empty states. No new route, no new dependency, no backend, no motion system beyond Phase 4.

Exit: the QA note from Phase 5 is clean, and the demo disclosure still appears on the home footer, stay prices, checkout, and auth pages.

## Review checklist

The reviewer is checking the documents, not the app. The app does not exist yet.

- [ ] The VoltPro findings match the repo, and the plan does not edit that site.
- [ ] Phase 1 is blocked on a new repository, not only on a vague “later”.
- [ ] The headline and CTA are specified as exact strings, on the home hero, and the wide header CTA is the same string.
- [ ] Routes cover the brief, admin is not the host editor, checkout cannot collect a card.
- [ ] Mock types cover apartments, hosts, renters, bookings, and search, and the public catalog cannot see tab-local edits.
- [ ] Tokens are OKLCH, with a 60 / 30 / 10 usage rule, and amber is not used as text or as the focus color.
- [ ] Motion respects `prefers-reduced-motion` and forbids bounce.
- [ ] Dashboards and checkout are `noindex` without a `robots.txt` disallow that would hide the tag.
- [ ] The expensive-to-undo list was actually used to cut scope (no Supabase, no passwords, no uploads, no Offer schema, no i18n library).
- [ ] Deviations in [DECISIONS.md](DECISIONS.md) are acceptable, or the reviewer has written a replacement decision before Phase 1.

## Non-blocking questions

These do not stop Phase 1 once a repository exists. They should be answered before Phase 2 copy and images.

1. Is **Sølvnatt** the wordmark, or does the owner already have a name? It is isolated in `site.ts`.
2. Are generated images acceptable, or will the owner supply a licensed set before Phase 2?
3. Should the demo store survive a refresh via `localStorage`? The plan says no. A presentation that reloads the tab will lose the booking on purpose.
