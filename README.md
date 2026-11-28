# NNUTS Media — website

Portfolio-first website and lead-generation platform for NNUTS Media (Chennai), built from the
*Website Rebrand & Development Brief* (Nov 2026).

**Stack:** Next.js 16 (App Router) · React 19 · TypeScript · Tailwind CSS v4 · Zod · Supabase (Postgres) · Resend.
No UI kit, animation library or SDKs for integrations. Each integration is a few `fetch` calls.

## Quick start

Requires Node.js 20.9+ (developed on 26).

```bash
npm install
cp .env.example .env.local   # everything is optional in development
npm run dev                  # http://localhost:3000
```

With an empty `.env.local`, everything still works locally:
- enquiries are saved to `./.data/leads.json`;
- emails are skipped and marked "disabled";
- the 9X Audit runs in manual-review mode.

Nothing is faked: the UI only reports success after the server has stored the lead.

| Command | What it does |
|---|---|
| `npm run dev` | Development server |
| `npm run build` / `npm start` | Production build / serve |
| `npm test` | Unit tests (Vitest) |
| `npm run typecheck` | TypeScript, no emit |
| `npm run verify:supabase [appUrl]` | Checks a live Supabase project end to end, then deletes its test rows |

## Structure

```
src/
  app/                 Pages (App Router), API routes, sitemap, robots, OG image, error boundaries
    api/enquiries      POST: growth / creative / audit enquiries
    api/audit          POST: 9X Instagram Audit quick verdict
    api/health         GET: uptime + which integrations are live
  components/          UI primitives, layout, forms, audit tool, work grid
  content/             Site settings, solutions, projects, team, testimonials (CMS-ready shapes)
  lib/
    leads/             Zod schemas (shared client/server), service, storage adapters
    audit/             Instagram URL parsing, Meta provider, draft rubric, scoring
    notify/            Owner notification + enquirer acknowledgement (Resend)
    security/          Rate limiting, spam heuristics, Turnstile, origin checks
    analytics/         Conversion events → GTM dataLayer
supabase/migrations/   Database schema, dedup function, retention, RLS
scripts/               verify-supabase.mjs
tests/                 Unit tests
docs/                  BACKEND.md, FRONTEND.md
```

## Going live: checklist

1. **Supabase:** create the project, run `supabase/migrations/20261127000000_leads.sql`, set the keys, then run `npm run verify:supabase`.
2. **Resend:** verify the sending domain; set `RESEND_API_KEY`, `NOTIFY_FROM` and `OWNER_*_EMAIL`.
3. **Turnstile** (recommended): set the site key and the secret.
4. **GTM:** set `NEXT_PUBLIC_GTM_ID`. GA4 and the conversion tags are configured in GTM.
5. **Content:**
   - add project media;
   - confirm client approvals, the case-study figures and the homepage stats (see `src/content/`);
   - approve the headline and copy;
   - get the privacy notice legally reviewed.
6. **Launch flags:** `NEXT_PUBLIC_SHOW_PLACEHOLDERS=false`, `NEXT_PUBLIC_SITE_INDEXABLE=true`,
   `NEXT_PUBLIC_SITE_URL=https://www.nnutsmedia.com`.
7. **Retention:** schedule `purge_expired()` with pg_cron (see docs/BACKEND.md).

Old nnutsmedia.com URLs redirect permanently to the new pages (`next.config.ts`).

More detail: [docs/BACKEND.md](docs/BACKEND.md) · [docs/FRONTEND.md](docs/FRONTEND.md) · [docs/VOICE.md](docs/VOICE.md) (how to write for the site)
