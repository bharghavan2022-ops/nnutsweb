# Launch checklist

State on 13 December 2026. The new site is live at `new.nnutsmedia.com` and hidden from search engines.
The old Wix site still serves `nnutsmedia.com`.

## Done

- Site built and deployed; enquiry forms save to Supabase. Growth and creative enquiries email
  `accounts@nnutsmedia.com`; audit manual-review requests email `nnuts.media@gmail.com` (`OWNER_AUDIT_EMAIL`).
- Daily keep-alive job running (08:30 IST). It also deletes unused audit records after 90 days and spam after 30.
- Email domain verified (Resend).
- Every page in the old site's sitemap redirects to a matching new page.
- 24 pages checked: titles, descriptions, canonicals, one heading each, image alt text, no broken links.
- NNUTS "NM" logo, icons and share image.

## Needs NNUTS before launch

**Urgent**

- [ ] Pay the overdue Vercel invoice.
- [ ] Rotate the Supabase secret key and database password, update Vercel and `.env.local`, redeploy.

**Content sign-off**

- [ ] Homepage headline.
- [ ] Permission to show each client and their work.
- [ ] A source for every number on the site.
- [ ] Founding story.
- [ ] Confirm these are still offered (copied from the old site on 13 December 2026): website and wireframe design,
      app interfaces and user flows, scripting, reels and ad films, social and ad creatives, print design.
- [ ] 9X Audit questions, weights and score bands.
- [ ] Privacy notice: legal review, registered company name, contact for privacy requests.
      Remove the "Draft — pending legal review" label once approved.
- [ ] Original logo as SVG or a large file (the site uses a tracing of a 242×117 image).

**Accounts and keys (only an account owner can create these)**

- [ ] Google Analytics / Tag Manager ID → `NEXT_PUBLIC_GTM_ID`.
- [ ] Cloudflare Turnstile keys for spam protection → `TURNSTILE_SECRET_KEY`, `NEXT_PUBLIC_TURNSTILE_SITE_KEY`.
- [ ] Meta access token for the live 9X Audit (see `BACKEND.md`). Optional for launch.

**Known gap**

- [ ] Deleting an old spam enquiry leaves the sender's contact row (name, email) behind. Needs a small SQL change
      to `purge_expired` if the privacy notice should cover it.

## Launch day

1. In Vercel, set `NEXT_PUBLIC_SITE_URL=https://nnutsmedia.com`, `NEXT_PUBLIC_SITE_INDEXABLE=true`
   and `NEXT_PUBLIC_SHOW_PLACEHOLDERS=false`, then redeploy.
2. In Vercel → Domains, make `www.nnutsmedia.com` redirect to `nnutsmedia.com`.
   In `next.config.ts`, point `vercelHostForward` at `nnutsmedia.com` (it sends `nnutsweb.vercel.app` to `new.` today).
3. In Wix DNS, replace the apex A records and the `www` CNAME with the values Vercel shows.
   Write the old values down first. **Do not touch MX or the Resend records.**
4. Check: both addresses load over HTTPS, a test enquiry arrives, `/robots.txt` allows crawling.
5. Add the site to Google Search Console and Bing Webmaster Tools; submit `/sitemap.xml`.
6. Keep the Wix site for at least two weeks so the DNS change can be reversed.

## After launch

- Upgrade Next.js and other dependencies, with the tests as a safety net.
- Move the keep-alive from Vercel Cron Jobs (now marked deprecated) to Schedules.
- Add an uptime monitor on `/api/health`.
- Point the old `post/` links in social profiles and ads at the new addresses.
