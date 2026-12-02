# Design system

Visual rules for the Sølvnatt demo defined in [ARCHITECTURE.md](ARCHITECTURE.md). Tokens live in `src/styles/tokens.css` when implementation is approved. Do not import VoltPro’s navy, Syne, DM Sans, Unsplash hero, or 14px radius.

The palette is a usage budget, not three flat swatches.

- **Blue Snow, about 60%.** Page background, exterior bands, borders, secondary text, footer, metadata.
- **Frost White, about 30%.** Header bar, cards, form surfaces, the prose column, the hero type panel.
- **Amber Light, about 10%.** Primary button fill, the fictional-price mark, one interior lamp wash per warm band. Not text, not links, not focus rings.

If a screen is mostly amber, it is wrong. If a screen has no frost surface, it is also wrong: the cold field needs a warm interior to cut against.

## Color

All values are OKLCH. The browser target is the last two versions of Chrome, Firefox, and Safari. Phase 1 measures the named pairs with a contrast checker. If a pair misses the ratio, darken the text or lighten the fill. Do not flip amber-button text to white, and do not replace a failing pair with a hex that is “close enough” outside this list.

### Blue Snow

| Token | Value | Use |
| --- | --- | --- |
| `--sn-snow-50` | `oklch(0.97 0.012 232)` | App background |
| `--sn-snow-100` | `oklch(0.94 0.022 230)` | Exterior section, hero panel |
| `--sn-snow-200` | `oklch(0.88 0.028 228)` | Decorative divider only |
| `--sn-snow-700` | `oklch(0.40 0.055 248)` | Secondary text, input border, secondary button border |
| `--sn-snow-900` | `oklch(0.27 0.045 250)` | Primary text, footer background, focus ring |

`--sn-snow-200` is not text and not a required UI boundary. It will fail 3:1 on frost. `--sn-snow-700` on `--sn-frost-0` is the secondary-text pair (target ≥ 4.5:1). `--sn-snow-900` on `--sn-frost-0` is the body pair (target ≥ 7:1). `--sn-frost-0` on `--sn-snow-900` is the footer pair (target ≥ 7:1).

### Frost White

| Token | Value | Use |
| --- | --- | --- |
| `--sn-frost-0` | `oklch(0.995 0.003 230)` | Cards, header, inputs, hero type panel |
| `--sn-frost-50` | `oklch(0.97 0.006 232)` | Nested surface inside a card |

Frost stays a hair blue, not cream. Warmth comes from amber and from interior photographs. A warm paper color would spend the amber budget without using amber.

### Amber Light

| Token | Value | Use |
| --- | --- | --- |
| `--sn-amber-100` | `oklch(0.95 0.035 85)` | Interior band wash, at most one region per page |
| `--sn-amber-500` | `oklch(0.88 0.10 84)` | Primary button fill |
| `--sn-amber-700` | `oklch(0.62 0.12 68)` | A 2px price underline and the current-nav tick. Not text. |

Primary button pair: `--sn-snow-900` text on `--sn-amber-500` fill, target ≥ 4.5:1, aim higher. Amber is never a text color on frost. Light gold on white fails body text, and it fails large text often enough that we do not use the exception.

### Semantic

| Token | Maps to | Use |
| --- | --- | --- |
| `--sn-bg` | `--sn-snow-50` | Page |
| `--sn-bg-cold` | `--sn-snow-100` | Exterior bands |
| `--sn-bg-warm` | `--sn-amber-100` | One interior band |
| `--sn-surface` | `--sn-frost-0` | Cards, header, inputs |
| `--sn-fg` | `--sn-snow-900` | Text and icons that carry meaning |
| `--sn-fg-muted` | `--sn-snow-700` | Help text |
| `--sn-accent` | `--sn-amber-500` | Primary fill only |
| `--sn-focus` | `--sn-snow-900` | Focus ring |
| `--sn-danger` | `oklch(0.42 0.13 25)` | Error text on frost, target ≥ 4.5:1 |
| `--sn-danger-border` | `oklch(0.55 0.14 25)` | Input border when invalid, target ≥ 3:1 against frost |
| `--sn-ok` | `oklch(0.40 0.07 160)` | “Demo confirmed” text on frost, target ≥ 4.5:1 |

Links are `--sn-fg` with an underline, including inside a sentence. Do not color links amber. Visited state is the same color; an underline remains.

Focus ring: `2px` solid `--sn-focus`, offset `2px`. It is the same on frost and on the amber button. An amber ring on an amber button disappears, so amber is not the focus color.

Information is never color alone. A price also has the word `NOK` from the formatter and the caption `Fictional`. An error also has text. A current nav item also has `aria-current="page"`.

## Cold exterior, warm interior

Cold surfaces are the default: snow background, frost cards, sharp radius, no glow. Use them for the header, the apartment index, search, legal, the workspaces, and checkout.

Warm surfaces are rare: `--sn-bg-warm` behind a single editorial band on the home page, and the interior photograph on a stay page. The stay page itself stays on `--sn-bg`. The photograph carries the lamp light. Do not also paint the booking panel amber.

Hero layout, home page:

- From 48rem: two columns. Left is a `--sn-snow-100` panel with the eyebrow `Winter apartments`, the exact `h1`, one lead, and the exact CTA. Right is the exterior photograph, object-fit cover, no text on the picture.
- Below 48rem: photograph first, cropped to a 3:2 frame, then the same panel. The heading is not overlaid on the image.

The lead is: `Winter apartments in Tromsø, Lofoten, Bergen, Geiranger, Oslo, and Flåm.`

The hero does not open with “this is a demo”. The meta description, the footer, the price caption, and every workspace heading carry that fact. A disclaimer in the hero fights the required headline; a missing disclaimer on the page would be deceptive. The footer is on the same view. See D8.

Footer disclosure, exact sense if not exact punctuation: `Sølvnatt is a fictional demo. Listings, hosts, and bookings are not real. No payment is taken.`

Workspace and checkout banners are louder than the footer. Checkout’s `h1` is `Demo checkout`. Auth `h1`s are `Host demo`, `Admin demo`, and `Renter demo`.

## Typography

Two families, self-hosted `woff2`, latin subset including `Æ Ø Å æ ø å`.

| Role | Family | Fallback |
| --- | --- | --- |
| Display, `h1` and `h2` | Newsreader | `Iowan Old Style, Palatino, Palatino Linotype, serif` |
| UI, body, forms, nav | Schibsted Grotesk | `Avenir Next, Segoe UI, sans-serif` |

Schibsted Grotesk is a Norwegian news grotesque, licensed OFL, and it covers the place names. Newsreader is the warm interior voice for the headline, also OFL. Do not load them from a Google host. `font-display: swap`. Give the fallbacks a metric override (`size-adjust`, `ascent-override`, `descent-override`) tuned in Phase 1 so the headline does not shift.

Weights actually shipped: Newsreader 500 and 600, Schibsted Grotesk 400 and 500. Do not ship a full variable axis “just in case”.

| Token | Size | Line height | Notes |
| --- | --- | --- | --- |
| `--sn-step-0` | `1.125rem` | `1.55` | Body. 18px base. |
| `--sn-step-1` | `clamp(1.25rem, 1.15rem + 0.4vw, 1.5rem)` | `1.4` | `h3`, card titles |
| `--sn-step-2` | `clamp(1.6rem, 1.25rem + 1.2vw, 2.25rem)` | `1.2` | `h2` |
| `--sn-step-3` | `clamp(2.05rem, 1.35rem + 2.2vw, 3.4rem)` | `1.12` | `h1` |

`h1` uses `text-wrap: balance` and `max-width: 16ch` on the home headline so `Heat, then a breath of chill.` breaks on purpose and does not overflow at 320px. The text content is exact, with no extra word, no soft hyphen, and no period added or removed. A line break element is allowed only inside that `h1` if balance is not enough at 320px; the text nodes still concatenate to the exact sentence.

Prose measure is `38rem`. Section intros use that measure. Cards do not.

Eyebrow labels are Schibsted Grotesk, `0.8rem`, weight 500, `letter-spacing: 0.04em`, uppercase. Use them for `Winter apartments` and place kinds, not for sentences.

Workspace UI may drop body to `1rem` inside `.sn-workspace`. The public site stays at `1.125rem`.

## Spacing

A 4px base, stored in rem.

| Token | Value |
| --- | --- |
| `--sn-space-1` | `0.25rem` |
| `--sn-space-2` | `0.5rem` |
| `--sn-space-3` | `0.75rem` |
| `--sn-space-4` | `1rem` |
| `--sn-space-5` | `1.5rem` |
| `--sn-space-6` | `2rem` |
| `--sn-space-7` | `3rem` |
| `--sn-space-8` | `4rem` |
| `--sn-space-9` | `6rem` |

Page inline padding is `--sn-space-4`, and `--sn-space-6` from 48rem. Section block padding is `--sn-space-7` below 48rem and `--sn-space-8` from 48rem. Stack form fields with `--sn-space-4` between them and `--sn-space-2` between a label and its control. Do not invent a one-off `13px` gap.

Content width is `72rem`. The home cold/warm band and the stay gallery may use that full width. Prose, contact, and legal stay at `38rem`.

## Radius, border, shadow

| Token | Value | Use |
| --- | --- | --- |
| `--sn-radius-s` | `2px` | Buttons, inputs, cards |
| `--sn-radius-m` | `6px` | The single warm editorial frame and the gallery frame |

No pill radius on buttons. A pill is for a status label if one is ever needed, and Phase 1–6 do not need one. Cards use a `1px` border `--sn-snow-200` plus `--sn-radius-s`. The border is decorative; the card’s text and image carry the structure.

| Token | Value |
| --- | --- |
| `--sn-shadow-1` | `0 1px 2px oklch(0.27 0.045 250 / 0.06)` |

One shadow, used under the header when it is sticky and nowhere else by default. Interior photographs do not get a glow filter. Do not add a 20–50px black shadow; that is the VoltPro look, and it muddies snow.

## Buttons

Minimum size `2.75rem` tall, inline padding `--sn-space-5`, type UI 500 at `1rem`, radius `--sn-radius-s`. The label is centered. One primary button per view.

| Class | Fill | Text | Border |
| --- | --- | --- | --- |
| `.sn-btn-primary` | `--sn-amber-500` | `--sn-snow-900` | none |
| `.sn-btn-secondary` | `--sn-frost-0` | `--sn-snow-900` | `1px` `--sn-snow-700` |
| `.sn-btn-quiet` | transparent | `--sn-snow-900` | none, underline on hover |

Hover on primary darkens the fill to `oklch(0.84 0.11 82)` over `--sn-dur-1`. Active state darkens once more, without a translate. Disabled is `opacity: 0.45` and `cursor: not-allowed`, and the control is actually disabled, not only restyled.

`:focus-visible` uses the shared ring. Do not remove the outline without that ring. Icon-only controls are not part of this system. The menu summary has a visible text label `Menu`.

The primary on the home hero and in the wide header reads `Find your winter stay`. The checkout primary reads `Confirm demo booking`. Do not label it `Pay`, `Book now`, or `Confirm and pay`.

## Forms

Every control has a visible `<label>`. Placeholders are examples, never the only name of the field. Help and errors use `aria-describedby`. Errors set `aria-invalid="true"` and use `--sn-danger` text plus `--sn-danger-border`. On submit of the contact form, move focus to the status element (`role="status"`) whose text is `Nothing was sent. This demo has no inbox.`

Inputs: min-height `2.75rem`, padding inline `--sn-space-3`, border `1px solid var(--sn-snow-700)`, radius `--sn-radius-s`, background `--sn-frost-0`, text `--sn-fg`. Full width of the `38rem` measure.

Contact intents, in order, as radios inside a fieldset labeled `What do you need?`:

1. `A winter stay` — reveals place and guests.
2. `Listing a place` — reveals place.
3. `Something else` — name, email, message only.

Name, email, and message are always present. Email uses `type="email"` and `autocomplete="email"`. Name uses `autocomplete="name"`. No phone field. No date fields on this form. No `<input type="file">`.

Host and account gates ask for email, and register also asks for name. No password, no “confirm password”, no OTP boxes. The verify-email page has no code field. Its text says no email was sent, and it links to `/account/bookings`.

Checkout asks for name, email, the stay (prefilled from the query), dates, and guests. It does not ask for card number, expiry, CVC, cardholder name, or a postal code “for the payment”. Do not render card-brand icons.

Search on `/apartments` is a `GET` form: place select (All places, then the six), guests number 1–12, two date inputs, submit `Show stays`. It works without JavaScript.

## Navigation

Skip link is the first focusable control: `Skip to content`, visually hidden until focused, target `#content`.

Public header height `--sn-header: 4rem`, background `--sn-surface`, sticky, `border-bottom: 1px solid var(--sn-snow-200)`, shadow `--sn-shadow-1` only after the page has scrolled if that state can be done without a client component. If detecting scroll requires a client component, skip the shadow and keep the border. A client header on every public page is the wrong trade.

Wordmark is `Sølvnatt` in Newsreader 600, `--sn-step-1`, color `--sn-fg`, no amber bolt, no icon of a house.

Wide nav (`min-width: 48rem`): a row of text links, then the quiet Host link, then the primary CTA. Current page sets `aria-current="page"` and a `2px` `--sn-amber-700` underline. The underline is an addition to `aria-current`, not the only signal.

Narrow nav: `<details>` with `<summary>Menu</summary>`. The panel is in flow under the header, not a fixed modal, so focus is not trapped and Escape is the browser’s. Style `summary` as `.sn-btn-secondary`. At the wide breakpoint, hide the summary and show the links; do not leave two menus visible. Links in the panel stack with `--sn-space-4` gaps and a `2.75rem` target height.

Workspace nav is a different landmark, `aria-label` of `Host demo`, `Admin demo`, or `Renter demo`. It does not reuse the public CTA. It links only within that area, plus a text link `Leave demo` that clears the role and returns to `/`. Admin chrome and host chrome use the same tokens. Admin’s eyebrow reads `Admin`, host’s reads `Host`. That word is the distinction, not a second palette.

## Breakpoints

Content breakpoints, mobile first. No `sm` / `md` / `lg` names.

| Name | Min width | Change |
| --- | --- | --- |
| (base) | `0` | One column, narrow header, hero image then panel |
| `--sn-bp-list` | `40rem` | Stay cards in two columns |
| `--sn-bp-nav` | `48rem` | Header row, hero split, page padding grows |
| `--sn-bp-stay` | `64rem` | Stay page: gallery and summary side by side |
| Content max | `72rem` | Centered |

Below `20rem` we do not promise a layout. The QA widths are `320px`, `768px`, and `1280px`. At `320px` the headline and the hero CTA are fully on screen, with no horizontal scroll on `/`, `/apartments`, a stay page, `/contact`, and `/checkout`.

Images are fluid inside their grid area, with a fixed aspect ratio: card and hero media `3 / 2`, gallery interior `4 / 3`. Set `width` and `height` to match so the reservation is stable.

## Motion

| Token | Value |
| --- | --- |
| `--sn-dur-1` | `160ms` |
| `--sn-dur-2` | `240ms` |
| `--sn-ease` | `cubic-bezier(0.2, 0, 0, 1)` |

The curve stays inside 0–1. No bounce, no elastic, no spring, no overshoot. Hover color uses `--sn-dur-1`. The mobile `<details>` panel and the contact reveal use `--sn-dur-2` and opacity only. Entrance, if Phase 4 adds one, is opacity plus at most `8px` of `translateY` on the hero panel only, once, on first view.

Do not animate layout properties (`height`, `width`, `top`, `margin`). Do not parallax the hero. Do not Ken Burns the photograph. Do not autoplay video. There is no video. Do not use the View Transitions API in this demo; a partial cross-fade is not worth the browser differences. D19.

`prefers-reduced-motion: reduce` sets animation duration and transition duration to `0.01ms` on every element, sets `scroll-behavior: auto`, and removes the hero translate. Content is visible without waiting for motion. Focus rings stay instant and visible. Phase 4 is not allowed to gate content on an animation finishing.

## Accessibility

Target WCAG 2.2 AA.

- `html lang="en"`. The six place names are `lang="nb"` wherever they appear as names.
- Contrast pairs above, checked in Phase 1 and again when a photograph sits near text. Text does not sit on photographs.
- Target size at least `24px`, and `2.75rem` (44px) for buttons, nav links, and inputs.
- Keyboard: every page, the details menu, the gallery radios, the contact radios, checkout, and the workspace tables. Gallery controls are real radio inputs with labels (`Exterior`, `Interior`), not divs.
- Focus visible on every interactive control, including on the amber button.
- Form errors are text, tied to the field, and the contact confirmation is a live status.
- `h1` per page as specified in the architecture. Heading levels do not skip.
- Stay images: alt is the place, exterior or interior, and one concrete noun from the picture (`Tromsø exterior, blue hour on a wooden loft`). Decorative borders have empty alt or are CSS. No text in images.
- 404 heading is `Page not found.` It is plain on purpose.
- Reduced motion as above.
- No autoplaying media, no geolocation prompt, no “near me”.
- The demo banners are in the accessibility tree at the top of workspace and checkout mains, not only as color.

## Imagery

Art direction for the fourteen files (seven stays, exterior and interior):

- Winter in Norway. An apartment, cabin, or small house. Snow, low sun or overcast, wood, wool, a lamp in the interior.
- Exterior reads cold: blue snow light, no warm grade on the outside shot.
- Interior reads warm: a lamp or stove, still a real room, not an orange filter on the exterior.
- Empty of identifiable people. No faces, including generated hosts. No host portrait component exists.
- No logos, no readable business names, no watermarks, no screenshots of other rental sites, no famous hotel facade.
- Varied compositions. A loft, a cabin, a wooden stair house, a fjord annex, a city flat, a valley house. Not one cabin copied seven times.
- Generated for this demo, or a license that allows this use. Record the source in `src/images/SOURCES.md`. Do not hotlink.

Card crop favors the building. Interior crop favors the light source and a place to sit. Do not put type on the pixels; titles are HTML.

The Open Graph image is a fifteenth file: a winter exterior, `1200×630`, no baked-in sentence, so the platform title remains the text.

## Voice

Short sentences. Concrete places. No “seamless”, “curated journey”, or “book your dream”. The product name appears as Sølvnatt. The domain is not the wordmark.

Say `demo` on workspaces, checkout, the footer, the price caption (`Fictional`), and `/about`. Do not say `demo` inside the `h1` of the home page.

Do not claim reviews, occupancy, “only one left”, response time, or a superhost. Do not name a real Norwegian company, a real host, or a real street address.
