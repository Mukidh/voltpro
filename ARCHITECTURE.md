# Architecture

These documents plan a fictional winter-apartment demo for <https://iamtheguy.xyz>. They do not describe VoltPro, and they do not authorize changes to the electrician site in this repository.

Status: **Phase 0, ready for independent review.** No application code until that review approves Phase 1. The approval still does not allow implementation in this repository. See [DECISIONS.md](DECISIONS.md) D1.

Companion documents: [DESIGN_SYSTEM.md](DESIGN_SYSTEM.md), [IMPLEMENTATION_PLAN.md](IMPLEMENTATION_PLAN.md), [DECISIONS.md](DECISIONS.md).

## Repo findings

Inspected `/workspace` (symlink to `/agent/repos/voltpro`), GitHub `Mukidh/voltpro`, branch `main` at `342bb02` (“Record live production checks after the Vercel static-site deploy.”). The tree is not empty, and it is not a rental product.

| Fact | Evidence |
| --- | --- |
| Product | Hungarian electrician marketing site for Debrecen. `index.html` is `lang="hu"`, title “VoltPro \| Villanyszerelés Debrecenben”. |
| Shape | One long page (`index.html`, 581 lines) plus `styles.css`, `script.js`, `config.js`, `favicon.svg`. No router, no component tree, no TypeScript. |
| Dependencies | `package.json` has no `dependencies` and no `devDependencies`. Scripts run `node server.mjs` and `node --test`. |
| Server | `server.mjs` is a local static file server and a same-origin stand-in for the contact function. `api/contact.js` plus `lib/contact.mjs` send mail through Resend, with HMAC tokens, an origin allowlist, and rate limits. |
| Deploy | `vercel.json` copies the marketing files into a static output. Canonical and sitemap use `https://voltpro-ivory.vercel.app/`. `_config.yml` is a Jekyll exclude list for GitHub Pages. `.env.example` names Resend, `CONTACT_TOKEN_SECRET`, and optional Upstash Redis. |
| Security record | `SECURITY_AUDIT.md` is a Category 1 review, pass with notes. That work belongs to the contact API. It is not a foundation for a second product. |
| Tests | `test/contact.test.mjs` covers the contact API only. |
| Visual system | Hex navy and electric blue, Syne and DM Sans from Google Fonts, a hotlinked Unsplash hero, 14px radii, a heavy black shadow. Do not reuse any of it. |

There is no apartment, host, renter, booking, search, auth, or payment code. The rental frontend is greenfield. It is greenfield in a **new repository**, not by replacing this site. This repo’s Vercel project, Resend keys, contact API, CSP, sitemap, and robots file stay as they are.

## Product boundary

Sølvnatt is a design demo of winter apartments in six Norwegian places: Tromsø, Lofoten, Bergen, Geiranger, Oslo, and Flåm. Lofoten is a region; Geiranger and Flåm are villages; the data model calls all of them places, not cities.

The public headline is exactly `Heat, then a breath of chill.` The hero call to action is exactly `Find your winter stay` and goes to `/apartments`.

The demo has no real auth, email, uploads, payments, or external APIs. Frontend gates are not security. Copy, structured data, and form controls must not imply that a stay can be bought or that a message leaves the browser. Prices are fictional whole kroner.

The visible name Sølvnatt is one constant (`site.name`). Replacing it does not block Phase 1; it should be settled before Phase 2 titles and the Open Graph image. The domain stays `https://iamtheguy.xyz`. D8.

## Stack

Next.js (App Router, current stable when Phase 1 starts, not a canary) and TypeScript in strict mode. React Server Components are the default. Styling is plain CSS, custom properties, no preprocessor. Node is whatever that Next release requires.

Runtime dependencies: `next`, `react`, `react-dom`. Nothing else.

Not in the demo, including “so we can swap it later”:

- Tailwind, a CSS-in-JS runtime, or a reset package
- A component library, Radix, Headless UI, or a carousel
- Framer Motion or any animation package
- Supabase, NextAuth, Lucia, Stripe, Resend, an upload SDK, a map SDK, analytics
- An i18n framework
- `output: 'export'`
- `middleware.ts`

The catalog is a TypeScript interface implemented by fixtures. A later Supabase implementation can satisfy the same interface. No SQL, no generated database types, and no `.env.example` in Phases 1–6. An empty secrets file invites keys before there is a backend. D2, D3, D20.

Rejected alternative: Astro with React islands. Public pages would ship less JavaScript. Host, admin, renter, and checkout would then be a second rendering model, and the later Supabase server examples are mostly Next. One model is the smaller long-term cost. Next itself is not a small dependency; the diet is everything we refuse to add beside it.

Rejected alternative: another page like VoltPro. The route map has dynamic stays, three workspace areas, and a checkout. A single HTML file would be rewritten in Phase 3.

## Rendering

Public routes are statically generated server components. They do not import client components. Search is a native `GET` form to `/apartments`; the page reads `searchParams` and filters fixtures on the server. Contact field reveal is CSS `:has()` on the intent radios, not a client wizard.

Client components are allowed only under `host/`, `admin/`, `account/`, and `checkout/`. Those screens read and write `sessionStorage`. The server render of a workspace is a static shell (“this tab only”) and must not contain session-specific rows. The client slot subscribes with `useSyncExternalStore`, with a server snapshot of `{ status: "unknown" }`, so the first paint does not hydration-mismatch. Do not use `useEffect` plus `setState` for the session.

No Route Handlers and no Server Actions in Phases 1–6. A memory store on a serverless instance would pretend to be a database and lose data per isolate. Tab storage is the honest scope.

`next.config` `headers()`, not middleware:

- `X-Content-Type-Options: nosniff`
- `Referrer-Policy: strict-origin-when-cross-origin`
- `X-Frame-Options: DENY`
- `Permissions-Policy: camera=(), microphone=(), geolocation=()`
- `Content-Security-Policy` as strict as the Next production build allows. `script-src 'self'` with no `unsafe-eval` and no third-party host. `img-src` and `font-src` are `'self'` only. `style-src` may need `'unsafe-inline'` because App Router inlines CSS; record the reason next to the header if so. `frame-ancestors 'none'`, `base-uri 'self'`, `form-action 'self'`.
- `X-Robots-Tag: noindex, nofollow` on `/host`, `/admin`, `/account`, `/checkout` and their subpaths.

There is no middleware file. A later edit would turn it into an auth wall that does not protect anything.

Suggested tree when a new repository is approved:

```text
src/
  app/
    layout.tsx                 fonts, tokens, skip link, metadataBase
    not-found.tsx
    (public)/
      layout.tsx               public header and footer
      page.tsx
      apartments/page.tsx
      apartments/[slug]/page.tsx
      about/page.tsx
      contact/page.tsx
      legal/page.tsx
      not-found.tsx
    host/
      layout.tsx               noindex, host chrome, client slot
      login/page.tsx
      dashboard/page.tsx
      apartments/page.tsx
      apartments/new/page.tsx
      apartments/[id]/edit/page.tsx
    admin/
      layout.tsx
      login/page.tsx
      dashboard/page.tsx
      apartments/page.tsx
    account/
      layout.tsx
      login/page.tsx
      register/page.tsx
      verify-email/page.tsx
      bookings/page.tsx
    checkout/page.tsx
  components/
    ui/                        Button styles, Field, Banner — no hooks
    public/
    workspace/                 session store, role gate, forms
  lib/
    site.ts                    name, url, headline, cta, places
    types.ts
    fixtures.ts
    catalog.ts                 filter and lookup, pure
    format.ts                  NOK and dates
    demo-store.ts              sessionStorage, client-only
  styles/
    tokens.css
    base.css
    public.css
    workspace.css
  images/
    SOURCES.md
    listings/
```

`src/app` keeps the app away from repo-root config. CSS is four files, not one module per component. Primitive classes use the prefix `sn-`. Add a module only if two areas collide.

Unknown top-level URLs and unknown stay slugs both render the same screen: heading `Page not found.`, links to `/` and `/apartments`, public header and footer. Phase 2 checks the actual App Router `not-found` bubbling and keeps the file split that produces that result. Do not invent a second 404 voice.

## Routes

| URL | Render | Index |
| --- | --- | --- |
| `/` | Static. H1 is the exact headline. Hero CTA is the exact phrase. | yes |
| `/apartments` | Static shell, filtered by query. | yes |
| `/apartments/[slug]` | `generateStaticParams` from fixtures. Unknown slug calls `notFound()`. | yes |
| `/about` | What the demo is and is not. | yes |
| `/contact` | Progressive fields, no network. | yes |
| `/legal` | One page, anchors `#privacy` and `#terms`. | yes |
| `/host/login` | Demo gate. | noindex |
| `/host/dashboard` | Counts from fixtures plus this tab’s overlay. | noindex |
| `/host/apartments` | Edda Nord’s stays. | noindex |
| `/host/apartments/new` | Text form. | noindex |
| `/host/apartments/[id]/edit` | Same form. | noindex |
| `/admin/login` | Separate gate from the host. | noindex |
| `/admin/dashboard` | Separate from the host dashboard. | noindex |
| `/admin/apartments` | All fixture stays plus this tab’s overlay. Not the host editor. | noindex |
| `/account/login` | Renter gate. | noindex |
| `/account/register` | Name and email. | noindex |
| `/account/verify-email` | States that no mail was sent. | noindex |
| `/account/bookings` | This tab’s demo bookings, plus an empty state. | noindex |
| `/checkout` | H1 `Demo checkout`. No card fields. | noindex |

Query on `/apartments`: `place`, `guests`, `checkIn`, `checkOut`. `place` is a slug or omitted. `guests` is an integer 1–12; listings with `sleeps` below that are hidden. Dates must be ISO `YYYY-MM-DD` and check-out must be after check-in. Invalid dates are ignored with an inline message `Dates were not used.` They never remove a listing. There is no availability calendar. D11.

Checkout query: `stay` (slug), optional `checkIn`, `checkOut`, `guests`. A missing or unknown `stay` renders an empty state and a link to `/apartments`, still with no card fields and still noindex.

Public header from 48rem: wordmark, Apartments, About, Contact, a quiet Host link, and a button whose label is exactly `Find your winter stay`. Below 48rem the header is wordmark plus a `<details>` menu. The exact CTA string still appears in the hero; the menu links to Apartments rather than squeezing the long label into a 320px bar. Both visible CTA instances use the exact string, never a shortened synonym.

Footer on every public page: fictional-demo sentence, Legal, Contact, and quiet text links to the host and admin demo gates. No newsletter, no phone number, no social feeds.

## Component hierarchy

Public pages compose server components only.

```text
PublicLayout
  SkipLink
  PublicHeader
  main
  PublicFooter
    DemoDisclosure

Home
  Hero                      exact h1, exact CTA, one lead sentence
  PlaceStrip                six links to /apartments?place=
  StayList                  featured subset, StayCard
  ColdWarmBand              exterior column, interior column

ApartmentsPage
  SearchForm                method="get"
  StayList

StayPage
  Gallery                   two images, radio + CSS, no carousel
  StaySummary               place, sleeps, fictional price
  HostByline                name and initials, no portrait
  BookingAside              link to /checkout with the query
  AmenityList

ContactPage
  ContactForm               three intents, CSS reveal, status on submit
AboutPage
LegalPage
NotFoundScreen
```

Workspace pages share one client store and three chromes.

```text
WorkspaceLayout             server shell, noindex metadata
  DemoBanner                "Demo workspace. Not a login wall."
  WorkspaceNav              label Host demo | Admin demo | Renter demo
  ClientSlot                useSyncExternalStore
    RoleGate
    HostDashboard | HostStayTable | HostStayForm
    AdminDashboard | AdminStayTable
    AccountAuthForm | VerifyEmailPanel | BookingList
    CheckoutConfirm
```

`HostStayForm` serves both new and edit. Admin does not mount it. Admin rows can mark a fixture unpublished inside the tab overlay; the public site keeps serving the fixture. A stay created in the host form exists only in the overlay and has no public URL. The form says so.

Shared presentational pieces, with no hooks: `Banner`, `Field`, `TextInput`, `Select`, `Textarea`, `Price`, `PlaceName`. `PlaceName` wraps the six names in `lang="nb"`.

Landing sections that are intentionally absent: testimonials, star ratings, “as seen in”, live inventory, a map, a newsletter, a video, a second hero CTA. They would be fake social proof or a third-party request.

## Mock types

Ids are strings. Money is an integer number of kroner, never øre and never a float. Dates in data are ISO `YYYY-MM-DD`. The currency code is always `NOK`.

```ts
type PlaceSlug =
  | "tromso"
  | "lofoten"
  | "bergen"
  | "geiranger"
  | "oslo"
  | "flam";

type ApartmentId = string;
type HostId = string;
type RenterId = string;
type BookingId = string;

interface Place {
  slug: PlaceSlug;
  name: string; // Tromsø, Lofoten, Bergen, Geiranger, Oslo, Flåm
  kind: "city" | "region" | "village";
}

interface ImageAsset {
  src: string;
  alt: string;
  kind: "exterior" | "interior";
  width: number;
  height: number;
}

interface Apartment {
  id: ApartmentId;
  slug: string;
  title: string;
  place: PlaceSlug;
  summary: string;
  description: string;
  sleeps: number;
  bedrooms: number;
  pricePerNightNok: number;
  amenities: string[];
  images: [ImageAsset, ImageAsset]; // exterior, then interior
  hostId: HostId;
  featured: boolean;
}

interface Host {
  id: HostId;
  name: string;
  initials: string;
  bio: string;
}

interface Renter {
  id: RenterId;
  name: string;
  email: string;
}

interface Booking {
  id: BookingId;
  apartmentId: ApartmentId;
  renterName: string;
  renterEmail: string;
  checkIn: string;
  checkOut: string;
  guests: number;
  totalNok: number;
  status: "demo-confirmed";
}

interface SearchQuery {
  place?: PlaceSlug;
  checkIn?: string;
  checkOut?: string;
  guests?: number;
}

interface Catalog {
  listApartments(query: SearchQuery): Apartment[];
  getApartmentBySlug(slug: string): Apartment | undefined;
  listPlaces(): Place[];
  getHost(id: HostId): Host;
}
```

`listApartments` filters by place and guests, validates dates without applying them as availability, and returns a stable order: featured first, then place name, then title. `getApartmentBySlug` reads fixtures only. It does not read `sessionStorage`.

Fixture set, seven stays, slugs frozen once Phase 2 ships:

| Slug | Place | Host id | Role in the demo |
| --- | --- | --- | --- |
| `tromso-blue-hour-loft` | tromso | `edda-nord` | Featured |
| `tromso-snow-courtyard` | tromso | `edda-nord` | Second Tromsø hit so the place filter is visible |
| `lofoten-fisher-cabin` | lofoten | `kasper-vik` | Featured |
| `bergen-wooden-stairs` | bergen | `kasper-vik` | |
| `geiranger-fjord-annex` | geiranger | `maja-li` | Featured |
| `oslo-winter-flat` | oslo | `maja-li` | |
| `flam-valley-house` | flam | `edda-nord` | |

Hosts are fictional: Edda Nord, Kasper Vik, Maja Li. Bios say they are demo characters. No portraits, so the demo does not invent a face. Locations are neighborhood or landscape level (“Tromsøya”, “a cabin side above the Reine fjord”). No street address, because a made-up street number can collide with a real home.

Each stay has two unique image files, exterior then interior. No file is reused. Sources are generated for this demo or supplied with a license, recorded in `src/images/SOURCES.md`. Not competitor photography, not a hotlinked CDN, not Unsplash. D17.

Public copy is English. Place names keep Norwegian spelling. Format money with `Intl.NumberFormat("nb-NO", { style: "currency", currency: "NOK", maximumFractionDigits: 0 })`. Format dates with `en-GB` so the English UI keeps day-month order (`8 Mar 2027`). No translation library. D15, D16.

## Demo session

One `sessionStorage` key, `solvnatt-demo` (ASCII, because the brand’s ø does not belong in a storage key):

```ts
type DemoRole = "host" | "admin" | "renter";

interface DemoState {
  role: DemoRole | null;
  typedEmail: string;
  renterName: string;
  unpublishedIds: ApartmentId[];
  overlayApartments: Apartment[];
  bookings: Booking[];
}
```

Rules:

- One role at a time. Opening another gate replaces `role`.
- The host role always edits as Edda Nord. The typed email is shown back as “You typed …”. It is not a lookup.
- Register, login, and a checkout confirm all set `role` to `renter`. Checkout does not require a prior visit to register.
- Verify-email sets nothing cryptographic. The page says no message was sent and offers a link to bookings.
- There is no password field and no `<input type="file">` anywhere. D4.
- Refresh or a new tab restores fixtures. Overlay stays and bookings disappear with the tab. The workspace banner says “Kept in this tab only.”
- `localStorage` is out. It would survive as a false backend. D14.
- No auth cookie, no `middleware` redirect, no server session. Anyone who edits `sessionStorage` can see the same fictional rows. That is acceptable because the rows are fiction. Do not “harden” it.

Sample data on `/account/bookings` when the tab has no bookings yet: the empty state’s own sentence, not a pre-seeded booking presented as the visitor’s history. A sample row labeled as a sample is easy to misread. An empty state with a link to `/apartments` is enough.

## SEO

Canonical origin is `https://iamtheguy.xyz`, HTTPS, no `www`. `metadataBase` is that origin. Host-level redirects from HTTP and `www` are a deploy concern, not a Phase 1 code concern.

| Page | Title |
| --- | --- |
| Home | `Sølvnatt · Heat, then a breath of chill.` (absolute, not the template) |
| Apartments | `Winter apartments` |
| Stay | `{title} in {place}` |
| About, contact, legal | short page name |
| Workspaces and checkout | `Host demo`, `Admin demo`, `Renter demo`, `Demo checkout` |

Title template for the rest: `%s · Sølvnatt`.

Home meta description, used as the social description unless a page overrides it:

`A fictional demo of winter apartments in Tromsø, Lofoten, Bergen, Geiranger, Oslo, and Flåm. No real bookings or payments.`

Open Graph: `og:type=website`, `og:locale=en_GB`, canonical `og:url`, one local image `1200×630` of a winter exterior with no small type baked into the picture. The headline stays in the title, not trapped in pixels.

JSON-LD on the home page is `WebSite` plus an `ItemList` of the seven stay URLs and names. No `Offer`, no `price`, no `aggregateRating`, no `review`, no fake `address`, no `telephone`. Rich results that advertise a bookable price for fiction are a trust bug, not an SEO win. D6.

`app/sitemap.ts` lists only the indexable public URLs: `/`, `/apartments`, each stay, `/about`, `/contact`, `/legal`.

`app/robots.ts` allows `/` and points at the sitemap. It does **not** `Disallow` the workspace paths. A disallowed URL can still be indexed from a link, and Google will never see a `noindex` it is forbidden to fetch. Noindex is `metadata.robots` on those layouts plus the `X-Robots-Tag` header. D7.

Each public page has one `h1`, a unique description, and a canonical path. Stay pages set canonical to the unqueried slug. Filtered apartment URLs canonicalize to `/apartments`.

Internal links to host, admin, account, and checkout use `rel="nofollow"` so the demo gates are not treated as primary destinations. The footer still exposes them as text, because hiding the demo behind an unlisted URL is not an access model we want.

## Performance risks

| Risk | What we do |
| --- | --- |
| Next’s client runtime on the marketing pages | Public layouts and pages import zero client components. Phase 5 fails the build check if that import appears. This constraint matters more than a guessed kilobyte budget. |
| LCP hero | One local image, static import so width and height are known, priority on that image only. Target under 180 KB at the rendered size. Headline sits in a solid panel, so a heavy scrim and a text-bearing image are unnecessary. |
| Fonts | Self-hosted `woff2` latin subsets of Newsreader and Schibsted Grotesk, `font-display: swap`, a metric override on the fallback so the headline does not jump. Budget 80 KB for both families. No Google Fonts request. |
| Gallery and cards | Card uses the exterior only. The interior loads on the stay page, `loading="lazy"` if it is below the fold. Fourteen images maximum in the fixture set. |
| Third parties | None. No analytics, no tag manager, no map tiles, no remote images. A map would cost a network call and an API key the brief forbids. |
| Client store | Workspace JS must not be imported from `(public)`. The tab store module is imported only from client files under the workspace routes. |
| CSS `:has()` and `<details>` | Supported by the browser target (last two versions of Chrome, Firefox, and Safari). They replace a client menu and a client wizard. |
| OKLCH | Same browser target. No sRGB fallback file. |
| Hydration flash | Server snapshot is the unknown shell. Do not block the public pages on this; they do not subscribe. |
| Image optimizer | Use `next/image` with local static imports. Do not point `images.remotePatterns` at a CDN. Adding a remote pattern is a CSP and a privacy change and needs review. |
| Carousel and parallax | Not used. They cost JS, focus order, and motion sickness, and they fight `prefers-reduced-motion`. |

Phase 5 runs Lighthouse on `/` and on one stay page as a regression hint, not as a vanity score gate. The hard gates are: no client component on public routes, no third-party host in the document, hero image weight, and no horizontal scroll at 320px.

## Expensive to undo

These are fixed in Phase 1 or Phase 2. Changing them later rewrites routes, tokens, or trust copy.

1. **Repository.** Implementing in `Mukidh/voltpro` couples the demo to a live mail-sending site and a static Vercel build. D1.
2. **App Router segments and slugs.** The seven slugs and the place slugs (`flam` for Flåm, `tromso` for Tromsø) become canonical URLs.
3. **Server-only public catalog.** Public pages must not read the tab overlay. Moving the catalog to the client to make “new listing” show up publicly throws away static SEO.
4. **Three roles, one store, host fixed as Edda Nord.** A multi-host tenant model is a different product.
5. **No password and no file input.** Adding them later is easy. Adding them now teaches visitors to type real secrets and to attach photos of real homes. Removing that habit is the hard part.
6. **CSS custom properties as the only tokens**, in `tokens.css`. Introducing Tailwind later splits the source of truth.
7. **English literals in components**, no i18n keys. A Norwegian UI later is a content pass. An i18n library now touches every string for a single language.
8. **Integer NOK.** Switching to øre or floats corrupts every fixture and the formatter.
9. **JSON-LD without prices.** Adding `Offer` later is a one-component change. Shipping `Offer` now can put a fictional price in a search result, which is a public correction, not a refactor.
10. **Legal copy that claims we store nothing server-side.** The moment a backend exists, `/legal` must be rewritten. Do not draft a fake controller, DPO, and retention schedule in Phase 2.
11. **Brand string** in `site.ts`. Cheap now, expensive after OG images and titles ship. Decide before Phase 2, not after.
12. **Image files committed beside the stays.** Replacing the pipeline with a CMS changes `ImageAsset.src` and `SOURCES.md`, not the components, as long as components keep using the type.

## What this repository must not gain

No edits to `index.html`, `styles.css`, `script.js`, `config.js`, `api/`, `lib/`, `server.mjs`, `vercel.json`, `_config.yml`, `robots.txt`, `sitemap.xml`, `package.json`, or `SECURITY_AUDIT.md` as part of the rental work. No new dependency in this repo. No deploy of Sølvnatt from the VoltPro Vercel project. No reuse of `CONTACT_*` or Resend for the demo contact form; that form does not send.
