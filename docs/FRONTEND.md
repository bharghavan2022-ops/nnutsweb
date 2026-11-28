# NNUTS Media — Frontend

Next.js 16 App Router, React 19, Tailwind CSS v4. No UI or animation libraries: motion is CSS and
IntersectionObserver, and it respects `prefers-reduced-motion`.

## Pages

| Route | Purpose (brief) |
|---|---|
| `/` | Hero → Problems we solve → Featured work → Solutions → 9X Audit entry → Credibility → Close (wireframe A) |
| `/work` | Editorial project index with the five brief filters, shareable via `?category=` |
| `/work/[slug]` | Project story: hero → details → challenge → thinking → execution → outcome → next story → CTA (wireframe B) |
| `/solutions`, `/solutions/[slug]` | The three solutions: problems, who it's for, approach, deliverables, proof, contextual enquiry |
| `/9x-audit` | Paste profile → verdict → detailed audit request → related work (wireframe C) |
| `/about` | Positioning, principles, process, plus story and team slots |
| `/contact` | Growth consultation or creative project brief (`?type=growth\|creative`, `&service=`, `&source=`) |
| `/privacy` | Privacy notice describing what the site actually does. **Draft, needs legal review** |

Plus `sitemap.xml`, `robots.txt`, the generated OG image, `icon.svg` and a branded 404.

## Where content lives

- [`src/content/site.ts`](../src/content/site.ts): name, nav, contact channels (shown only when filled), launch flags.
- [`src/content/solutions.ts`](../src/content/solutions.ts): three solutions and the four homepage problems. Copy is a draft.
- [`src/content/projects.ts`](../src/content/projects.ts): eight project stories **imported from nnutsmedia.com**
  (Flythrills, Arusuvai Arasu, Wraps & Knots, Homeflix, Green Tree Immigration, The Wilson's Bespoke,
  Thambulaaa, Job Booster India). Figures are quoted as NNUTS published them and labelled "as reported".
  Each has `needsReview: true`, which shows a "Confirm before launch" tag in review mode only.
  **Media** lives in `public/work/<slug>/` (imported from the old site, Nov 2026): `cover.png` (card image),
  `film.mp4` + `film-poster.jpg` (720p showcase), plus extras for Homeflix, Green Tree and Wilson's (used as heroes).
  Images are served through `next/image` (e.g. the 7 MB Wilson's PNG ships as ~94 KB WebP). Videos use
  `InlineVideo`: they load only near the viewport, play muted while visible, have pause and sound buttons,
  and don't autoplay under reduced motion. **Upgrade path:** replace the 720p videos and 1226 px covers with original masters.
  Homeflix has no video: the old site reused the Flythrills one.
- [`src/content/proof.ts`](../src/content/proof.ts): team, crew intro, testimonials and the client list (all imported).
  The homepage stats (100+ / 20K / 25%+ / 10M+) have `confirmed: false`, so they're **hidden at launch** until confirmed.
- Old nnutsmedia.com URLs (`/about-us`, `/work/baseline`, …) permanently redirect to the new pages. See `next.config.ts`.

The content model is shaped so it can move into a CMS later without changing components.

## Honesty and placeholders

Nothing factual is invented. Projects, clients, results, testimonials, team, company story and the logo are
**tagged placeholders**. Media slots render as labelled, correctly proportioned frames, not stock imagery.
Contact channels (email, phone, WhatsApp, socials) don't render until real values are set.

## Launch switches (env)

| Variable | Default | At launch |
|---|---|---|
| `NEXT_PUBLIC_SHOW_PLACEHOLDERS` | `true` | `false`: hides placeholder-only sections and placeholder project pages |
| `NEXT_PUBLIC_SITE_INDEXABLE` | `false` | `true`: allows crawling and indexing (placeholder projects stay `noindex`) |
| `NEXT_PUBLIC_SITE_URL` | localhost | the production domain (canonical, sitemap, OG) |
| `NEXT_PUBLIC_CONTACT_EMAIL` | — | shows email in the footer and contact page |
| `NEXT_PUBLIC_GTM_ID` | — | loads GTM. GA4 and conversion tags are configured there |
| `NEXT_PUBLIC_TURNSTILE_SITE_KEY` | — | shows the spam check on the forms (pair with the server secret) |

## Conversion tracking

These events are pushed to `dataLayer`:

| Event | When |
|---|---|
| `project_view` | project page mount |
| `solution_cta_click` | solution links, with placement |
| `audit_started` / `audit_completed` | 9X Audit runs |
| `growth_enquiry` / `creative_project_enquiry` / `detailed_audit_requested` | only after the server confirms the lead was stored |

`consultation_booked` waits on the booking tool choice.

## Design system

Tokens are in [`src/app/globals.css`](../src/app/globals.css):
- **Colour:** paper `#f3f0e8`, ink `#121211`, one signal accent `#ff4a1c`.
- **Type:** Inter Tight for display and body, Instrument Serif italic for the editorial accent.
- **Layout:** fluid type scale and a 12-column grid (`grid-12`, `container-x`).

The palette, type and logo are a **proposed direction** until NNUTS approves the rebrand.
