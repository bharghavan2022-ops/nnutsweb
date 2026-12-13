# SEO, AEO and GEO: audit, strategy and change log

Status as of 7 Dec 2026. The site is still **pre-launch (noindex)**; everything below is built so that flipping
`NEXT_PUBLIC_SITE_INDEXABLE=true` is the only switch needed at launch.

Nothing here promises rankings, AI citations or recommendations. No search volumes or difficulty scores appear
because none were measured: those need Search Console data after launch or a paid tool (see "Needs third-party access").

---

**13 Dec 2026 re-check against the old site:** every old sitemap URL redirects or resolves; contacts and social
profiles all present. Services published only on the old site (web and app design, scripting, reels, ad creatives,
print design) and two "what sets us apart" points were carried over. Case studies are condensed rewrites, not
verbatim copies. The logo is now in the Organization schema. Search Console, Bing, analytics and a Google Business
Profile still need account access, so nothing here has been measured in search or AI answers.

## 1. Baseline audit (what was found, with evidence)

Evidence: a crawl of all 24 sitemap URLs on `nnutsweb.vercel.app` (title, description, canonical, headings, schema, alt text, status), plus code review.

| # | Finding | Evidence | Priority | Status |
|---|---|---|---|---|
| 1 | 5 old blog posts and `/blog` would 404 after the domain switch, losing their ranking history | Old sitemap lists `/post/<slug>` ×5, `/blog`; new site had no such routes | **P0** | Fixed: migrated, 308-redirected |
| 2 | `/privacy-policy`, `/blank-2`, `/accessibility-statement` (old URLs) 404 | Old `pages-sitemap.xml` | **P0** | Fixed: redirects |
| 3 | Root layout set `canonical="/"`; any page without its own canonical inherited it | `layout.tsx` metadata | **P1** | Fixed: no site-wide canonical, every page sets its own |
| 4 | Index and utility pages had weak titles ("Work", "About", "Contact" = 18–23 chars, no intent) | crawl `titleLen` | **P1** | Fixed |
| 5 | Descriptions 40–120 chars on most pages (one post: 40) | crawl `descLen` | **P1** | Fixed: 129–160 chars, enforced by tests |
| 6 | Blog titles 85–90 chars (truncated in results) | crawl | **P1** | Fixed: separate `seoTitle`, ≤ 57 chars |
| 7 | Solution pages had no `og:image` (page-level `openGraph` replaced the default share card) | crawl `og=false` ×3 | **P1** | Fixed |
| 8 | One generic `ProfessionalService` block, no `@id`, no `WebSite`, no breadcrumbs; nodes did not reference each other | crawl `ld` | **P1** | Fixed: one linked entity graph |
| 9 | Home H1 is brand voice ("For brands that don't like being ignored.") and never says what the company is | page source | **P2** | Mitigated: visible "In short" definition below the hero (H1 unchanged: needs your headline approval) |
| 10 | No answer-first content or FAQs on service pages | page source | **P2** | Fixed |
| 11 | No `llms.txt` | 404 | **P3** | Added (benefit unproven) |
| 12 | Blog images had empty `alt` | `alt=""` | **P2** | Fixed: described from the actual images |
| 13 | **An infographic in the 360 post showed "Brand Visibility 98%, Qualified Leads 86%, ROI 100%"**, unsourced results | viewed the image | **P1 (trust)** | Removed |
| 14 | Posts quoted unsourced statistics (92%, 3.4×, 73%, 85%, 40–60%, 33%, 88%, 10×); one cited FID, retired by Google in 2024 | `posts.ts` | **P1 (trust)** | Softened; FID→INP; a test blocks new `%`/`×` claims |

Verified OK at baseline: robots/sitemap/manifest present, all 24 URLs 200, one H1 per page, no missing alt, no broken
internal links, security headers, 0 WCAG 2.2 AA violations, Lighthouse desktop performance 99–100.

## 2. What was implemented

**Technical SEO**
- `lib/seo/metadata.ts`: one helper builds title, description, canonical, Open Graph and Twitter tags, so they always agree. Default share image applied to every page.
- Per-page `<title>` ≤ 61 characters and unique; descriptions 129–160; `robots` meta allows large previews at launch.
- Redirects: `/post/:slug`→`/blog/:slug`, `/privacy-policy`→`/privacy`, `/blank-2` and `/accessibility-statement`→`/`, plus the earlier legacy work URLs.
- Sitemap lists the Journal and posts (with publish dates). `robots.txt` allows all crawlers at launch, blocks `/api/`.
- `<html lang="en-IN">`, `og:locale en_IN`.
- Search Console / Bing ownership tags supported through env vars (`NEXT_PUBLIC_GSC_VERIFICATION`, `NEXT_PUBLIC_BING_VERIFICATION`).

**Structured data** (`lib/seo/schema.ts`, one `@graph` per page, nodes linked by `@id`)
- Site-wide: `ProfessionalService` (name, alias "NNUTS", address, phone, email, area served Chennai/Tamil Nadu/India, `knowsAbout` from the real service scope, founder as published on About, service catalogue, social profiles) and `WebSite`.
- Per page: `WebPage` (or `AboutPage`/`ContactPage`/`CollectionPage`), `BreadcrumbList`, `Service` (+ deliverables as an offer catalogue), `FAQPage`, `BlogPosting` (+ `Blog`), `CreativeWork` for case studies.
- Deliberately **not** included: ratings, reviews, founding date, employee counts, `Product`, `LocalBusiness` geo coordinates, logo (the wordmark is still a placeholder). A test fails the build if any ratings/review/count property appears.
- FAQ markup is generated from the same array as the visible text. Note: Google only shows FAQ rich results for a few site types; the markup is kept because it is accurate and machine-readable, not for a SERP feature.

**AEO (answer readiness)**
- Home: visible one-paragraph definition of the company with links to each service (same text as About, `llms.txt` and structured data).
- Service pages: always-visible "common questions" (what's included, who it's for, how it works, how it's priced, how to start), derived from existing copy so it cannot drift. Pricing answers say scope sets the cost because no prices are published.
- About: entity questions (what is NNUTS Media, where, what services, who leads, how to start). 9X Audit: what it checks, what data, why "Not assessed", when a score appears.
- Journal: an "In short" answer-first summary under each headline.

**GEO (entity and AI discoverability)**
- One consistent company definition and name/alias/address/contact across the site, schema, `llms.txt`.
- `/llms.txt`: plain-text map of services, case studies, posts and contact, generated from site content.
- Internal linking by entity: home→services→case studies→journal→services (each post links its related service; each service lists related posts).
- `lib/analytics/referrer.ts` classifies each visit once per session (search / AI assistant / social / referral / direct) and pushes `traffic_source` to the GTM dataLayer. This measures **verified AI referrals only** (referrer or `utm_source=chatgpt.com`); many AI apps strip referrers, so it is a floor, not an estimate.

**Content integrity**
- Unsourced statistics replaced with qualitative wording in all affected posts; the fabricated-metrics infographic removed.

## 3. Keyword and page map (intent only; no volumes invented)

Targets are hypotheses from the business and the old site's own language. Validate against Search Console after launch.

| Page | Primary intent | Target phrases (examples) | Intent type |
|---|---|---|---|
| `/` | Find the agency | growth marketing agency Chennai; creative agency Chennai | Commercial |
| `/solutions/growth-marketing` | Hire growth marketing | growth marketing services Chennai; social media marketing agency Chennai | Commercial |
| `/solutions/creative-production` | Hire a production house | ad film / brand film production Chennai; product photography Chennai | Commercial |
| `/solutions/branding-design` | Hire a branding studio | branding agency Chennai; packaging design Chennai | Commercial |
| `/9x-audit` | Free tool | Instagram audit for business; Instagram profile audit | Transactional (lead magnet) |
| `/work/<slug>` | Proof | `<client>` + industry; brand-specific long tail | Navigational / validation |
| Journal posts | Learn | one primary question each (see below) | Informational |

Cannibalisation guard: each post targets an informational question; commercial phrases belong only to the matching service page. Posts link to their service page with descriptive anchor text.

## 4. Content cluster roadmap (P3, needs your approval and real expertise)

Only topics NNUTS genuinely does. Each needs original substance (process, checklists, real examples) and any figure needs a source.

1. **Growth marketing for Chennai businesses** (pillar: Growth & Marketing page). Existing: 360 partner, startup order of investment, content that converts, SEO. Next: a Chennai local-SEO checklist; "how to brief a marketing agency".
2. **Instagram audit** (pillar: 9X Audit). Next: "The 9X framework explained" (one short article per area). Original IP, strong answer-engine fit.
3. **Brand and packaging** (pillar: Branding & Design). Existing: brand strategy post. Next: "What goes into brand guidelines"; "packaging design process".
4. **Production** (pillar: Creative Production). Next: "How to brief a commercial"; "what a production schedule and budget look like" (use a real, client-approved example).

## 5. Status of every change

| Status | Items |
|---|---|
| **Implemented** | Everything in section 2; tests (`tests/seo.test.ts`, `tests/posts.test.ts`) guard titles, descriptions, schema links, FAQ/markup parity, no fabricated rating properties, no statistics in posts, AI-referrer classification |
| **Needs content approval** | Home H1 and positioning; real logo (then add `logo` to the Organization node); client permission for case studies and testimonials; sources for the 4 home stats (hidden at launch unless confirmed); legal review of privacy notice; founding story and date (then add `foundingDate`); whether to publish price ranges |
| **Needs credentials / access** | Search Console + Bing Webmaster verification (domain DNS or the two env tags); GTM container ID + GA4 property; Google Business Profile for the Nungambakkam studio; Instagram Graph API for the live audit |
| **Needs third-party platform work** | Consistent profiles and listings (Google Business Profile, LinkedIn, Instagram, YouTube, Facebook already linked; agency directories such as Clutch/GoodFirms only if genuinely listed); client-site mentions and case-study links; local press; Google Business reviews from real clients |
| **At launch** | Set `NEXT_PUBLIC_SITE_INDEXABLE=true` and `NEXT_PUBLIC_SHOW_PLACEHOLDERS=false`, attach nnutsmedia.com, confirm `NEXT_PUBLIC_SITE_URL`, submit `/sitemap.xml` in both webmaster tools, run Rich Results Test and Schema Markup Validator on the home, one service, one case study and one post |
| **Recommended policy decision** | AI crawlers: `robots.txt` currently allows everything. Blocking AI *training* bots (e.g. `GPTBot`, `Google-Extended`, `CCBot`) while allowing AI *search* bots (`OAI-SearchBot`, `PerplexityBot`) is a business choice: decide before launch |

## 6. Measurement plan

| Layer | Source | Honest limits |
|---|---|---|
| SEO | Search Console: impressions, clicks, CTR, position, indexed pages, landing pages | Available only after launch + verification |
| AEO | Search Console queries phrased as questions; landing-page performance for FAQ/answer pages | Featured-snippet and AI Overview presence are **not** reported directly by Google: track by manual spot-checks, labelled as such |
| GEO | GA4 `traffic_channel = ai_assistant` (this build); lead `referrer` field in Supabase; manual prompts to ChatGPT/Perplexity/Gemini/Copilot recorded monthly for accuracy of how the company is described | Referral counts are a floor (referrers are often stripped). Citations/mentions are only counted when observed, never estimated |
| Business | Enquiries by route and by `source`/`landing_page` in `lead_pipeline`; audit starts/completions | Needs the GTM container ID set |

## 7. Validation

Done locally on the production build: 24/24 pages 200; one H1; canonical, `og:image`, `twitter:image` present; titles/descriptions in bounds; every JSON-LD block parses; every `@id` reference resolves; no schema ratings/reviews. 71 automated tests pass.

Not done (needs the public domain or external tools): Google Rich Results Test, Schema Markup Validator, PageSpeed Insights field data (CrUX), Search Console coverage. Run them right after the domain goes live.
