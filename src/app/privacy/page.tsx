import { site } from "@/content/site";
import { pageMetadata } from "@/lib/seo/metadata";

export const metadata = pageMetadata({
  title: "Privacy notice",
  description: "What NNUTS Media collects through this website, why we collect it, how long it is kept, and how to ask us about your information.",
  path: "/privacy",
});

/**
 * Describes what the website actually does (see docs/BACKEND.md).
 * ⚠ DRAFT — needs review by NNUTS' legal adviser, the registered company name,
 * a contact address for privacy requests, and the applicable law (e.g. India's DPDP Act).
 */
export default function PrivacyPage() {
  return (
    <section className="container-x pb-24 pt-10 md:pb-32 md:pt-20">
      <div className="grid-12 gap-y-10">
        <div className="col-span-12 md:col-span-4">
          <p className="eyebrow text-muted">Legal</p>
          <h1 className="mt-6 text-h1 font-semibold">Privacy notice</h1>
          <p className="mt-6 inline-block rounded-full border border-dashed border-ink/40 px-3 py-1 text-xs text-muted">
            Draft — pending legal review
          </p>
        </div>
        <div className="col-span-12 max-w-[68ch] space-y-10 text-[1.05rem] leading-relaxed md:col-span-7 md:col-start-6 [&_h2]:mb-3 [&_h2]:text-xl [&_h2]:font-semibold [&_h2]:tracking-[-0.02em] [&_li]:ml-5 [&_li]:list-disc [&_p]:text-ink/80 [&_ul]:space-y-2 [&_ul]:text-ink/80">
          <div>
            <h2>What we collect</h2>
            <p>When you send an enquiry or request a detailed audit, we collect the details you enter: your name, work email, brand or company, phone number (if given), preferred contact method, and what you tell us about your project.</p>
            <p className="mt-3">We also record how you found us — the page you came from and any campaign tags in the link (for example utm_source) — and a one-way hashed version of your IP address, used only to prevent abuse. We do not store your raw IP address.</p>
          </div>
          <div>
            <h2>The 9X Instagram Audit</h2>
            <p>Where an automated read is available, the audit only reads information Instagram makes publicly available for professional accounts, using Meta&rsquo;s official API. If you complete the self-check, we also store the answers you give with the audit record. We never ask for your Instagram password and cannot see private data such as reach, saves or audience demographics. We keep a record of each audit run so we can follow up if you request the detailed audit.</p>
          </div>
          <div>
            <h2>Why we use it</h2>
            <ul>
              <li>To reply to your enquiry and, if you want, discuss working together.</li>
              <li>To route your enquiry to the right person on the team.</li>
              <li>To understand which pages and campaigns bring in enquiries.</li>
              <li>To protect the website from spam and abuse.</li>
            </ul>
          </div>
          <div>
            <h2>Who processes it</h2>
            <p>Enquiries are stored in a secured database (Supabase). Notification emails are sent through an email delivery provider (Resend). If enabled, spam protection is provided by Cloudflare Turnstile and analytics by Google Tag Manager / Google Analytics. We do not sell your information.</p>
          </div>
          <div>
            <h2>How long we keep it</h2>
            <p>Audit records that don&rsquo;t lead to an enquiry are deleted after 90 days. Enquiries are kept for as long as needed to respond and manage any resulting work. Submissions identified as spam are deleted after 30 days.</p>
          </div>
          <div>
            <h2>Your choices</h2>
            <p>You can ask us to access, correct or delete the information you sent us at any time{site.contact.email ? <> by emailing <a className="underline underline-offset-2" href={`mailto:${site.contact.email}`}>{site.contact.email}</a></> : " using the contact details on this site"}.</p>
          </div>
        </div>
      </div>
    </section>
  );
}
