# Decisions

Each item is a choice the other three documents already follow. Review can replace a decision; Phase 1 should not silently reverse one.

The brief asked for a small-dependency SSR/SSG frontend, mock data shaped so Supabase, auth, email, storage, and payments can replace it later, the listed routes, OKLCH tokens at roughly 60 / 30 / 10, and no real integrations. Where this log disagrees with a typical rental template, the template was the thing likely to be thrown away.

## D1 — Do not build in this repository

**Context.** `/workspace` is `Mukidh/voltpro`, a live Hungarian electrician site: one static page, a Resend contact API, a Category 1 security audit, and a Vercel static build whose canonical host is `https://voltpro-ivory.vercel.app/`. The rental demo’s host is `https://iamtheguy.xyz`.

**Options.** Replace the site. Build a Next app at the repo root beside it. Put the app in a subfolder. Use a new repository.

**Choice.** A new repository. These four files are the only rental artifacts in VoltPro, so the plan can be reviewed. They do not authorize Phase 1 here.

**Why the others lose.** A root Next app deletes or shadows the electrician page and breaks `vercel.json`, which copies a fixed file list and rewrites `/` to `index.html`. A subfolder looks isolated until someone “fixes” the root build, the Jekyll exclude list, or the CSP and takes down a site that sends real mail. One git history would also mix a pass-with-notes contact API with a fictional checkout. That review boundary is worth more than a convenient folder.

**Rejected workaround.** “We will be careful in `stay/`.” Careful does not survive the next agent asked to deploy the repo.

## D2 — Next.js App Router, TypeScript, plain CSS, and nothing else

**Context.** The brief allows a Next.js-class stack and asks for few dependencies. The route map includes static marketing pages and three interactive workspaces.

**Choice.** Stable App Router when Phase 1 starts. Runtime packages are `next`, `react`, and `react-dom`. Styling is four CSS files and custom properties. The pages router is out.

**Rejected.**

- **Astro.** Less JavaScript on `/`, then a second component model for host, admin, account, and checkout. The later Supabase swap would also change frameworks. One model is the cheaper undo.
- **Tailwind.** A second source of truth next to OKLCH tokens, plus a toolchain, for a system this small.
- **A component or motion library.** Buttons, fields, a `<details>` menu, and CSS `:has()` cover the UI. Framer Motion is a large dependency for a 160ms color change and is where bounce easing usually comes from.
- **Supabase, an auth library, Resend, Stripe, a map SDK, analytics, an i18n library, “installed but unused”.** Unused clients become the architecture. The extension point is the `Catalog` interface, not a directory of SDKs.

Next is not small. The constraint is real only because the list beside it is empty.

## D3 — Static public pages on the default Next server, no export mode, no middleware

**Context.** The demo has no backend. Static export would match that. A later Supabase phase might want cookies and server handlers.

**Choice.** Default Next server. Public pages are generated statically. No Route Handlers and no Server Actions in Phases 1–6. No `middleware.ts`. Security headers and `X-Robots-Tag` live in `next.config` `headers()`.

**Why not export.** Leaving `output: 'export'` later is a hosting and image-loader migration, and it forbids the headers map we want for `noindex`. Staying on the server while refusing to add API routes keeps the door open without pretending the door is a database.

**Why not middleware.** The file would exist to be extended into a fake auth wall. Config headers do one job.

## D4 — No password fields and no file inputs

**Context.** The brief requires login and register routes, and a host flow that can add a stay. It also says auth is not security and uploads are not real.

**Choice.** Gates ask for an email, and register asks for a name. The host form is text fields. There is no `<input type="file">` and no password input in the project.

**Why.** A password box that accepts any string trains people to type a real password into a demo. A file input that discards the file trains people to attach photos of a real home. Both controls would be removed when a real provider arrives, and until then they are the dangerous part of an otherwise harmless page. The routes still exist and still demonstrate the flow.

## D5 — Verify-email does not pretend an inbox exists, and checkout has no card shape

**Context.** `/account/verify-email` and `/checkout` are required. Email and payments are out of scope.

**Choice.** Verify-email says that no message was sent and links onward. It has no one-time-code boxes. Checkout’s heading is `Demo checkout`. The button is `Confirm demo booking`. Fields are name, email, dates, and guests. No card number, expiry, CVC, card brands, or payment-request button.

**Why.** A six-digit code UI copies a phishing surface and a backend we will delete. A card form, even disabled, is the pattern the brief said to avoid (“no real card collection” is not satisfied by collecting cards and throwing them away). The page can be loud about being a demo without imitating a processor.

## D6 — Structured data names pages and does not advertise prices

**Context.** SEO for the public origin matters. Rental templates emit `Offer`, ratings, and reviews.

**Choice.** `WebSite` and an `ItemList` of stay URLs and titles. No `Offer`, price, `aggregateRating`, review, telephone, or street address.

**Why.** A fictional price in a rich result is a public claim, and it is harder to undo than a component. Ratings we invented are fake social proof. The meta description already says the product is a demo.

## D7 — Noindex by tag and header, not by robots.txt Disallow

**Context.** Host, admin, account, and checkout must be `noindex`.

**Choice.** `metadata.robots` on those layouts and `X-Robots-Tag: noindex, nofollow` from `headers()`. `robots.ts` allows `/` and does not disallow the workspaces. The sitemap omits them. Footer links to the gates use `rel="nofollow"`.

**Why.** Google cannot honor a `noindex` on a URL it is forbidden to crawl, and disallowed URLs can still appear from inbound links. Disallow plus noindex is the common setup, and it is the one that defeats the requirement.

## D8 — Wordmark Sølvnatt, demo disclosure in the footer and the snippet, not in the home h1

**Context.** The brief names the domain and the headline, not a brand. `iamtheguy.xyz` as a wordmark fights the headline and sounds like a personal site pretending to be a landlord.

**Choice.** Wordmark `Sølvnatt`, stored in `site.ts`, so a rename is one constant plus the font lockup. A web search during planning did not find a rental company under that name (nearby hits were Sølvbergsgata in Stavanger, a different word). Home `h1` is exactly `Heat, then a breath of chill.` The meta description, footer, price caption `Fictional`, about page, and workspace headings say the listings are not real.

**Why not a hero disclaimer.** The required sentence needs the hero. The footer is in the same view, and the snippet is what search and chat apps show when the footer is collapsed. A modal gate would be worse and was not asked for.

**Not a Phase 1 blocker.** It is a Phase 2 blocker if the owner hates the name, because OG images and titles should be generated once.

## D9 — Headline sits on a solid panel, not on the photograph

**Context.** Full-bleed heroes with white type fail contrast as soon as the photo changes. VoltPro does this. This demo’s headline is a fixed string and has to stay readable at 320px.

**Choice.** Split hero. Type on `--sn-snow-100`. Photograph beside it, or above it on narrow screens, with no text on the pixels.

**Why.** Contrast becomes a property of the tokens instead of a property of a particular JPEG. It also avoids a scrim, a text shadow, and a second mobile font scale — the failure this repo already patched once for a different hero.

## D10 — Amber is fill, underline, and wash. Never text, links, or focus

**Context.** The 10% amber budget is easy to spend on gold headings, gold links, and gold focus rings. Light amber on frost fails WCAG for text. Amber on an amber button fails as a focus ring.

**Choice.** Primary button is amber fill with snow-900 text. Links are snow-900 and underlined. Focus is a snow-900 ring on every control, including the primary button. The price is snow-900 text, an amber 2px underline, and the word `Fictional`.

**Why.** This is the contrast bug teams discover after the whole UI is gold. Fixing it in the token rules is cheaper than a visual regression later.

## D11 — Dates are collected and displayed, and they do not filter availability

**Context.** Search and checkout include dates. A calendar of blocked nights implies an inventory system.

**Choice.** Invalid dates show `Dates were not used.` Valid dates travel in the query and onto the demo booking. Every fixture stay remains listed. There is no calendar component.

**Why.** A fake calendar is a Phase 3 feature that Phase 6 would still be apologizing for, and it is the first thing a real availability API would replace. Guest count does filter, because `sleeps` is a property of the fixture and the filter is honest.

## D12 — No third-party runtime services

**Context.** The brief forbids external APIs. VoltPro hotlinks Unsplash and Google Fonts.

**Choice.** Self-hosted font subsets. Local images only. No map, no analytics, no tag manager, no remote image pattern, no Resend on the contact form. Contact submit performs no request.

**Why.** Each host is a CSP edit, a privacy edit, and a failure mode. A map is also a poor accessible way to show six named places; the place strip is the UI. Reusing VoltPro’s contact API would send demo traffic into a real Hungarian inbox and a production HMAC scheme.

## D13 — One host form, and the admin table is not that form

**Context.** The brief asks for host create and edit, and for `/admin/apartments` separate from the host.

**Choice.** `HostStayForm` is mounted by new and edit. Admin mounts `AdminStayTable` only. Admin can mark a fixture unpublished inside the tab. That flag does not change the static public page.

**Why.** Two host forms drift. An admin editor that is the host editor with a different coat of paint ignores the separate route and doubles the write paths. Public pages stay a pure function of fixtures, which is what makes them static.

## D14 — One sessionStorage key, one role, host is always Edda Nord

**Context.** Three login areas, no real users. A demo that persists in `localStorage` starts to look like an account system. A demo that picks a host record from the typed email starts to look like a directory.

**Choice.** Key `solvnatt-demo`. Roles `host`, `admin`, and `renter`, one at a time. The host gate always edits Edda Nord’s fixture stays and shows the typed email back as a string, not as an identity. Checkout may set the renter role without a prior register visit. `useSyncExternalStore` with a server snapshot of `unknown`. Refresh clears the overlay and the bookings.

**Why.** `localStorage` survives the tab and becomes a backend nobody wants to migrate. An effect-based store hydration-mismatches. Multi-host switching is a tenant product. The fixed host keeps `/host/apartments` deterministic during QA.

## D15 — Integer kroner, nb-NO currency, en-GB dates

**Choice.** `pricePerNightNok` is a whole number of kroner. Format with `nb-NO` and `NOK`. Format dates with `en-GB`.

**Why.** Øre and binary floats leak into totals (`0.1` style bugs) for a currency display that never needed subunits. `nb-NO` dates would spell Norwegian month names inside an English UI. `en-GB` keeps day-month order for a European reader without a second language.

## D16 — English UI, Norwegian place names, no i18n framework

**Choice.** Copy is English. `PlaceName` marks the six names `lang="nb"`. Strings live in components and fixtures.

**Why.** One language does not need catalogs, and a catalog now would be rewritten when the voice is still being edited in Phase 6. A later Norwegian page is a content pass. Screen readers still get a chance to pronounce Tromsø and Flåm.

## D17 — Seven stays, two unique images each, no faces, no street addresses

**Context.** The brief names six places and asks for varied images per listing, licensed or generated, not competitor photos.

**Choice.** Seven stays: Tromsø twice, so `/apartments?place=tromso` is visibly a filter, and one stay for each other place. Each stay has an exterior and an interior file that no other stay uses. Fourteen files, not a five-image carousel. No host portraits. Place copy stays at landscape or neighborhood level.

**Why.** Six single-result filters do not show that search works. A second stay in every place is fourteen more images and no new idea. Carousels cost a dependency and a keyboard model; two labeled radios do not. Portraits invent a person. Street numbers can belong to a real household. Both are avoidable and both are annoying to purge after launch.

## D18 — One legal page that admits there is no processing

**Choice.** `/legal` has `#privacy` and `#terms`. The text says the demo does not send the contact form, does not charge cards, and does not store a server-side account. It does not name a controller, a DPO, or a retention period.

**Why.** A full policy for a company that does not exist would be false. The moment a backend is added, this page is rewritten anyway. That rewrite is called out as expensive to undo if we draft the fake version first. A legal center of many routes is unused structure.

## D19 — CSS motion only, no bounce, no View Transitions, reduced motion is global

**Choice.** Two durations and one ease, `cubic-bezier(0.2, 0, 0, 1)`, with both control points inside the unit square. The reduced-motion rule is global in `base.css`. Phase 4 may fade the hero panel by opacity and at most 8px. No parallax, no Ken Burns, no scroll library, no View Transitions API.

**Why.** Bounce is a curve that leaves the unit square or a keyframe that overshoots; banning the library that ships those presets is more reliable than banning a keyword. View Transitions still differ by browser and are invisible to the demo’s goals. A global reduced-motion rule survives a component that forgot.

## D20 — Public pages are server components; the tab store is not a catalog

**Choice.** `(public)` does not import client components. Search is a GET form. Contact reveal is `:has()`. `getApartmentBySlug` reads fixtures only. Stays created in the host demo have no public URL, and the form says so.

**Why.** This is the performance plan and the SEO plan at the same time. Rendering the catalog on the client so a tab-local listing can appear on `/apartments` gives up static pages, and it still would not share that listing with any other visitor. If that surprise is unacceptable, the fix is a backend, which is out of scope, not a client store.

## D21 — Native controls instead of widget libraries

**Choice.** `<details>` for the narrow menu. Radio buttons for the gallery and the contact intent. A GET form for search. A status element for the contact result.

**Why.** These have focus, names, and disabled-JavaScript behavior already. A dialog library for a menu that is not a dialog would be the first accessibility bug. The resize quirk of `<details>` (it can stay open when the viewport grows) is acceptable; the CSS at the nav breakpoint hides the summary and shows the row.

## D22 — Security headers without copying VoltPro’s CSP wholesale

**Context.** VoltPro’s CSP allows Google Fonts, Unsplash, and the VoltPro Vercel origin, and it sets `script-src 'self'` because the site is static.

**Choice.** The rental CSP allows `'self'` only for scripts, images, and fonts. `frame-ancestors 'none'`. `style-src` may include `'unsafe-inline'` if App Router requires it, with the reason written next to the header. No `connect-src` entry for Resend, Upstash, Supabase, or the VoltPro host.

**Why.** Copying the existing CSP would permit the third parties this demo does not use, and it would suggest the two sites share a network boundary. They do not.

## Review note

If a decision is wrong, change it here and then in the other files before Phase 1. The implementation plan’s checklist is the gate. The developer does not get to treat this log as optional commentary.
