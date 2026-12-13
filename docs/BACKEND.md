# NNUTS Media — Backend

Lead capture and 9X Instagram Audit backend for the NNUTS Media website.
Next.js App Router route handlers + TypeScript + Zod, Supabase (Postgres) for storage,
Resend for owner notifications. No SDK dependencies for integrations: each is a few `fetch` calls.

## Endpoints

| Method | Path | Purpose |
|---|---|---|
| `POST` | `/api/enquiries` | All three enquiry routes: `growth`, `creative`, `audit` (detailed audit request) |
| `POST` | `/api/audit` | 9X Audit quick verdict for a pasted Instagram profile |
| `GET`  | `/api/health` | Uptime check: store reachability and which integrations are live (no secrets) |

### `POST /api/enquiries`

Body is discriminated by `route`. Shared fields: `name`, `email`, `brand`, `phone?`,
`preferred_contact` (`Email`/`Phone`/`WhatsApp`), `consent: true`, `attribution{}`,
plus anti-spam fields `form_started_at` (ms epoch), `company_website` (honeypot, must be empty), `turnstile_token?`.

| route | extra fields |
|---|---|
| `growth` | `service_type`, `requirement`, `budget_range`, `timeline`, `brief?` |
| `creative` | `service_type`, `requirement`, `budget_range`, `timeline`, `brief` (≥ 20 chars) |
| `audit` | `instagram_handle`, `audit_run_id?` (from `/api/audit`), `wants_consultation`, `brief?` |

Allowed values for the enums live in [`src/lib/leads/schema.ts`](../src/lib/leads/schema.ts). The forms import the same schema.

Responses: `201 {ok:true, enquiryId, route}` · `422` field errors · `400` spam/captcha · `403` cross-origin ·
`413` too large · `429` rate-limited (with `Retry-After`) · `503` storage not configured · `500`.

Errors always look like `{ ok:false, error:{ code, message, fields? } }`.

### `POST /api/audit`

`{ profile: "instagram.com/brand" | "@brand", consent: true, form_started_at, company_website, turnstile_token?, answers? }`

`answers` is the optional self-check: `{ [questionId]: optionId | optionId[] }`, validated against the question bank in
[`src/lib/audit/rubric.ts`](../src/lib/audit/rubric.ts). Unknown questions or options are rejected (`422 invalid_answers`).
The server computes every score; the client never sends one.

Returns one of:
- `{ status: "limited" | "assessed", verdict, auditRunId }`: verdict from public data and/or self-check answers.
- `{ status: "manual_review", verdict, auditRunId }`: no automated access and no answers, so nothing is scored (MVP fallback).
- `{ status: "ineligible", message, auditRunId }`: the profile is missing, private, or a personal account.

## Request pipeline

```
origin check → rate limit (per IP) → size-capped JSON parse → Zod validation
→ honeypot + min fill time → Turnstile (if configured) → store → notify owner → 201
```

The lead is **stored before** notification. If email fails, the enquiry still exists with
`notification_status = 'failed'`, so the team can see it in the pipeline view. Conversion events
fire on the client **only after** the server returns 201.

## Data model (Supabase)

Migration: [`supabase/migrations/20261127000000_leads.sql`](../supabase/migrations/20261127000000_leads.sql)

- `contacts`: one row per email (case-insensitive, `citext unique`).
- `enquiries`: every submission. Carries route, service, budget, timeline, brief, attribution
  (source, UTM ×5, page, landing page, referrer), `status` (follow-up: new → contacted → qualified →
  proposal → won/lost/spam), `owner`, `notification_status`, and the salted IP hash.
- `audit_runs`: every audit attempt (tracks submissions → valid → assessed, per the wireframe).
- `submit_enquiry(jsonb)`: atomic upsert-contact + duplicate check + insert.
  **Duplicate handling:** a repeat on the same route within 30 days is stored with
  `is_duplicate = true` and `duplicate_of` set. It is never dropped, and the email subject is prefixed `[Repeat]`.
- `lead_pipeline`: team-facing view (open it in the Supabase table editor).
- `purge_expired(audit_days, spam_days)`: retention. Run daily by the `/api/health` cron.
- RLS is on with no policies, so only the server's service-role key can read or write. The anon key exposes nothing.

## Security & privacy

- Zod validation on the server is the single source of truth. Client validation reuses the same schema.
- Same-origin check on POSTs. Body size caps (32 KB enquiries, 4 KB audit).
- Honeypot, a 3-second minimum fill time (1 s for the one-field audit), and optional Cloudflare Turnstile (fails closed).
- In-memory sliding-window rate limits: 5 enquiries / 10 min and 10 audits / hour per IP.
  This is per instance, so on serverless it is best effort. Swap in Upstash Redis behind `RateLimiter` if abuse appears.
- Raw IPs are never stored, only `sha256(salt:ip)`.
- Owner emails HTML-escape all input and strip newlines from the subject.
- Security headers (HSTS, nosniff, frame-deny, referrer, permissions) are set in `next.config.ts`.
- Secrets are server-only (`import "server-only"` guards). Nothing secret is `NEXT_PUBLIC_`.

## 9X Audit: how it stays honest

Source: Meta's **Instagram Graph API, Business Discovery**. NNUTS' own Instagram professional
account (connected to a Meta app) can read the *public* fields of other **Business/Creator** accounts:
bio, website, follower and media counts, and recent posts with public like and comment counts.

Every assessed area has exactly one **evidence** source, shown on the result: `measured` (public data) or
`self_reported` (the visitor's answers to the self-check). They are never blended inside an area, and a measured
area is never overridden by an answer.

| Dimension | Measured | Self-reported (when not measured) |
|---|---|---|
| Profile Optimisation | name, bio, website, picture present | profile basics, link destination |
| Consistency | posts per week over the span the fetched posts cover (max 90 days) | posting frequency |
| Content Strategy | format mix, Reels share, caption use (structure only) | themes, formats used |
| Engagement Signals | median (likes + comments) / followers, when likes are visible | reply speed, reasons to respond |
| Conversion Readiness | visible signals only: link, bio call to action, captions asking for a next step | bio call to action, tracking |
| Positioning, Visual Identity, Content Quality | not measurable | bio contents, five-second test, grid consistency, craft, hooks |
| Growth Opportunities | output | the ordered action list |

- Reach, saves, demographics, leads and sales are private and **never inferred**.
- An **overall score is published only when ≥ 6 of 8 dimensions are assessed**. Public data covers at most 5, so a
  measured-only verdict is *limited*. The self-check can complete it. The score is a plain average, with a band
  (descriptive only) and a line saying how many areas were measured versus self-reported.
- A self-check area is scored only when all of its questions are answered. Answers are validated against the bank.
- **Actions** (`verdict.actions`): each gap raises an action with why, how, effort and impact. Ranked by impact then effort,
  max two per area, top eight. `insights` are descriptive facts from the account's own posts (best format, one-post
  dependence, last post), never industry benchmarks.
- Strengths are never padded. A weak profile can get zero strengths.
- Without Meta credentials, or when rate-limited, the audit falls back to the self-check. With no answers it returns
  `manual_review` and scores nothing (the brief's MVP fallback). The page copy adapts via `auditCapabilities()`.
- The public **profile** is cached per handle for 6 hours (Graph API quota), so adding answers re-scores without a second call.
- Self-check answers are stored in `audit_runs.result.self_check`.

> ⚠ **The rubric is a draft.** All thresholds in [`src/lib/audit/rubric.ts`](../src/lib/audit/rubric.ts) need
> NNUTS approval after the feasibility review, as the brief requires.

## Email alerts

Already built; they switch on when the four values below exist. Until then every enquiry is still saved, with
`notification_status = 'disabled'`.

| What | When | Content |
|---|---|---|
| Owner alert | every enquiry (repeats are tagged `[Repeat]`) | the full enquiry, source, plus, for audit requests, the visitor's score, band, basis and top three actions. Reply-to is the enquirer. |
| Acknowledgement | first enquiry only | fixed NNUTS copy with **no** user-supplied text, so it can't be used as a spam relay. Reply-to is the route owner. |

Sending is retry-safe (idempotency key per enquiry), never blocks or fails the request, and the outcome is stored on the
enquiry (`sent` / `failed` / `disabled`) so a missed alert is visible in the `lead_pipeline` view.

To turn it on:
1. Create a Resend account and an API key (sending access is enough).
2. **Verify the sending domain** in Resend (add the DNS records it shows). Until then Resend only allows
   `onboarding@resend.dev` as sender and only to the Resend account's own email, which is fine for a first test.
3. In Vercel → Project → Settings → Environment Variables (Production), set `RESEND_API_KEY`, `NOTIFY_FROM`
   (e.g. `NNUTS Website <leads@your-domain>`) and `OWNER_GROWTH_EMAIL`, `OWNER_CREATIVE_EMAIL`, `OWNER_AUDIT_EMAIL`
   (comma-separate several), then redeploy.
4. Check it: put the same values in `.env.local` and run `node scripts/verify-resend.mjs`. It sends one `[TEST]` email.

## Setup

1. Copy `.env.example` → `.env.local`. With nothing filled in, dev works: leads go to `./.data/leads.json`,
   emails are disabled, and the audit runs in manual-review mode.
2. **Supabase:** create a project, run `supabase/migrations/20261127000000_leads.sql` in the SQL editor, then set
   `SUPABASE_URL` + `SUPABASE_SERVICE_ROLE_KEY`. In production the API returns 503 without them, rather than lose leads.
3. **Resend:** verify the sending domain, then set `RESEND_API_KEY`, `NOTIFY_FROM` and `OWNER_*_EMAIL` per route.
4. **Turnstile (recommended):** create a widget, then set `TURNSTILE_SECRET_KEY` + `NEXT_PUBLIC_TURNSTILE_SITE_KEY`.
5. **9X automated audit (optional):** create a Meta app, connect NNUTS' Instagram professional account,
   get a long-lived token with `instagram_basic` and `pages_read_engagement` (and App Review for business discovery),
   then set `META_GRAPH_ACCESS_TOKEN` + `META_IG_BUSINESS_ACCOUNT_ID`.
   Check them first with `node scripts/verify-meta.mjs yourhandle` (read-only), with the values in `.env.local`.
   Add them to Vercel and redeploy. `/api/health` then reports `instagramAudit: "automated"`.
6. **Retention:** nothing to set up. The daily Vercel cron on `/api/health` calls `purge_expired(90, 30)`
   and logs `[retention] purged {...}`. If you change the periods, change the privacy page too.

```
npm install
npm run dev        # http://localhost:3000/api/health
npm test           # unit tests
npm run typecheck
npm run build
```

## Analytics

[`src/lib/analytics/events.ts`](../src/lib/analytics/events.ts) defines the brief's conversion events and a `track()`
helper that pushes to the GTM `dataLayer`. GA4 is configured inside GTM. `postEnquiry()` in
[`src/lib/leads/client.ts`](../src/lib/leads/client.ts) fires `growth_enquiry` / `creative_project_enquiry` /
`detailed_audit_requested` after a confirmed 201. It also attaches UTM, landing page and referrer captured on
the first page view. Events never contain personal data.

## Not built yet / decisions pending

- **CMS** (projects, services, testimonials, team, SEO) is not chosen yet; that's a frontend-phase decision.
- **Booking** (`consultation_booked`): needs a choice of Cal.com or Calendly, then a webhook into `enquiries.status`.
- **WhatsApp** contact channel: needs the business number.
- **Budget bands** in `schema.ts` are placeholders (₹). Confirm currency and ranges.
- **CRM:** Supabase is the system of record now. A HubSpot or other CRM sync can hang off `submitEnquiry()`.
