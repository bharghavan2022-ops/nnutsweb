"use client";

import { useEffect, useRef, useState, type FormEvent } from "react";
import type { AuditVerdict } from "@/lib/audit/score";
import { parseInstagramProfile } from "@/lib/audit/instagram";
import { track } from "@/lib/analytics/events";
import { EnquiryForm } from "@/components/forms/EnquiryForm";
import { CheckboxField } from "@/components/forms/fields";
import { Turnstile, turnstileEnabled } from "@/components/forms/Turnstile";
import { Arrow, buttonClasses } from "@/components/ui/Button";

type State =
  | { kind: "idle" }
  | { kind: "loading" }
  | { kind: "verdict"; verdict: AuditVerdict; auditRunId: string }
  | { kind: "ineligible"; handle: string; message: string; auditRunId: string }
  | { kind: "error"; message: string };

const STEPS = ["Validating the profile link", "Checking what data is accessible", "Assessing public signals"];

export function AuditTool() {
  const [profile, setProfile] = useState("");
  const [consent, setConsent] = useState(false);
  const [fieldError, setFieldError] = useState<string>();
  const [consentError, setConsentError] = useState<string>();
  const [state, setState] = useState<State>({ kind: "idle" });
  const [token, setToken] = useState<string>();
  const [resetKey, setResetKey] = useState(0);
  const [step, setStep] = useState(0);
  const startedAt = useRef(0);
  const resultRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    startedAt.current = Date.now();
    const p = new URLSearchParams(window.location.search).get("profile");
    if (p) setProfile(p);
  }, []);

  useEffect(() => {
    if (state.kind !== "loading") return;
    setStep(0);
    const t = setInterval(() => setStep((s) => Math.min(s + 1, STEPS.length - 1)), 900);
    return () => clearInterval(t);
  }, [state.kind]);

  async function run(e: FormEvent) {
    e.preventDefault();
    const parsed = parseInstagramProfile(profile);
    setFieldError(parsed.ok ? undefined : parsed.error);
    setConsentError(consent ? undefined : "Please confirm before we run the audit.");
    if (!parsed.ok || !consent) return;
    if (turnstileEnabled && !token) return setState({ kind: "error", message: "Please complete the verification first." });

    setState({ kind: "loading" });
    track("audit_started", { placement: "audit_page" });

    try {
      const res = await fetch("/api/audit", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          profile: parsed.handle,
          consent: true,
          form_started_at: startedAt.current || Date.now() - 10_000,
          company_website: "",
          turnstile_token: token,
        }),
      });
      const data = await res.json().catch(() => null);
      setResetKey((k) => k + 1);

      if (!res.ok || !data?.ok) {
        const msg = data?.error?.message ?? "Something went wrong running the audit. Please try again.";
        if (data?.error?.code === "invalid_profile") {
          setFieldError(msg);
          return setState({ kind: "idle" });
        }
        return setState({ kind: "error", message: msg });
      }

      if (data.status === "ineligible") {
        setState({ kind: "ineligible", handle: data.handle, message: data.message, auditRunId: data.auditRunId });
      } else {
        setState({ kind: "verdict", verdict: data.verdict, auditRunId: data.auditRunId });
        track("audit_completed", { audit_status: data.status, assessed: data.verdict.assessed_count });
      }
      requestAnimationFrame(() => {
        resultRef.current?.focus({ preventScroll: true });
        resultRef.current?.scrollIntoView({ block: "start" });
      });
    } catch {
      setState({ kind: "error", message: "We couldn't reach the server. Check your connection and try again." });
    }
  }

  const reset = () => {
    setState({ kind: "idle" });
    startedAt.current = Date.now();
  };

  if (state.kind === "verdict" || state.kind === "ineligible") {
    const handle = state.kind === "verdict" ? state.verdict.handle : state.handle;
    return (
      <div ref={resultRef} tabIndex={-1} className="scroll-mt-28 outline-none">
        {state.kind === "verdict" ? <Verdict verdict={state.verdict} /> : <Ineligible handle={handle} message={state.message} />}

        <section aria-labelledby="detailed" className="mt-20 border-t border-ink pt-12 md:mt-28">
          <div className="grid-12 gap-y-10">
            <div className="col-span-12 lg:col-span-4">
              <p className="eyebrow text-muted">Step 04</p>
              <h2 id="detailed" className="mt-4 text-h2 font-semibold">
                {state.kind === "verdict" && state.verdict.status !== "manual_review" ? "Get the full picture." : "Request a manual review."}
              </h2>
              <p className="mt-4 text-muted">
                A member of the team reviews all nine areas by hand — including visual identity, content quality and
                positioning, which no automated tool can judge — and sends you a written audit.
              </p>
              <button type="button" onClick={reset} className="link-underline hit-area mt-8 text-sm text-muted hover:text-ink">
                Audit a different profile
              </button>
            </div>
            <div className="col-span-12 lg:col-span-7 lg:col-start-6">
              <EnquiryForm route="audit" defaults={{ instagram_handle: handle }} auditRunId={state.auditRunId} source="9x-audit" />
            </div>
          </div>
        </section>
      </div>
    );
  }

  const loading = state.kind === "loading";

  return (
    <form noValidate onSubmit={run} aria-busy={loading} className="max-w-3xl">
      <label htmlFor="audit-profile" className="text-sm font-medium">
        Business Instagram profile
      </label>
      <div className="mt-3 flex flex-col gap-3 sm:flex-row">
        <input
          id="audit-profile"
          type="text"
          inputMode="url"
          autoComplete="off"
          autoCapitalize="none"
          spellCheck={false}
          placeholder="instagram.com/yourbusiness"
          value={profile}
          disabled={loading}
          onChange={(e) => {
            setProfile(e.target.value);
            setFieldError(undefined);
          }}
          aria-invalid={Boolean(fieldError)}
          aria-describedby={fieldError ? "audit-profile-error" : "audit-profile-hint"}
          className="h-16 min-w-0 rounded-full sm:flex-1 border border-ink/25 bg-paper px-7 text-lg focus:border-ink focus:outline-none aria-[invalid=true]:border-error"
        />
        <button type="submit" disabled={loading} className={buttonClasses("primary", "lg", "h-16!")}>
          {loading ? "Running…" : "Run audit"} {!loading && <Arrow />}
        </button>
      </div>
      {fieldError ? (
        <p id="audit-profile-error" className="mt-3 text-sm text-error">{fieldError}</p>
      ) : (
        <p id="audit-profile-hint" className="mt-3 text-sm text-muted">Paste the profile link or @handle. Works best for public Business and Creator accounts.</p>
      )}

      <CheckboxField className="mt-6" checked={consent} onChange={(v) => { setConsent(v); setConsentError(undefined); }} error={consentError}>
        This is my business&rsquo;s account, or I&rsquo;m authorised to request an audit of it.
      </CheckboxField>
      <div className="mt-4">
        <Turnstile onToken={setToken} resetKey={resetKey} />
      </div>

      <div aria-live="polite" className="mt-8">
        {loading && (
          <ol className="space-y-2">
            {STEPS.map((s, i) => (
              <li key={s} className={`flex items-center gap-3 text-sm transition-opacity ${i <= step ? "opacity-100" : "opacity-30"}`}>
                <span className={`size-2 rounded-full ${i < step ? "bg-ink" : i === step ? "animate-pulse bg-signal" : "bg-ink/30"}`} />
                {s}
              </li>
            ))}
          </ol>
        )}
        {state.kind === "error" && (
          <p role="alert" className="border-l-2 border-error pl-4 text-error">{state.message}</p>
        )}
      </div>
    </form>
  );
}

function Ineligible({ handle, message }: { handle: string; message: string }) {
  return (
    <div>
      <p className="eyebrow text-muted">@{handle}</p>
      <h2 className="mt-4 max-w-[18ch] text-h2 font-semibold">We couldn&rsquo;t assess this profile automatically.</h2>
      <p className="mt-6 max-w-[56ch] text-lead text-muted">{message}</p>
      <p className="mt-4 max-w-[56ch] text-muted">
        That usually means the account is private, a personal account, or doesn&rsquo;t exist. Nothing has been scored or
        estimated.
      </p>
    </div>
  );
}

function Verdict({ verdict }: { verdict: AuditVerdict }) {
  const manual = verdict.status === "manual_review";
  return (
    <div>
      <div className="grid-12 gap-y-8 border-b border-line pb-12">
        <div className="col-span-12 md:col-span-8">
          <p className="eyebrow text-muted">Step 03 · Quick verdict · @{verdict.handle}</p>
          <h2 className="mt-4 max-w-[18ch] text-h2 font-semibold">
            {manual
              ? "This one needs a human eye."
              : verdict.overall_score !== null
                ? "Here's how your profile scores."
                : "A limited — but honest — first read."}
          </h2>
        </div>
        <div className="col-span-12 md:col-span-4 md:text-right">
          {verdict.overall_score !== null ? (
            <p>
              <span className="text-display font-semibold">{verdict.overall_score}</span>
              <span className="text-muted"> / 100</span>
            </p>
          ) : (
            <p className="inline-block rounded-full border border-ink px-4 py-2 text-sm font-medium">
              {verdict.assessed_count} of {verdict.scored_total} areas assessed · no overall score
            </p>
          )}
        </div>
      </div>

      {!manual && (
        <div className="grid gap-px border-b border-line bg-line md:grid-cols-2">
          <FindingList title="Strengths" items={verdict.strengths} empty="We didn't find clear strengths in the public signals we could check." />
          <FindingList title="Opportunities" items={verdict.opportunities} empty="No obvious gaps in the signals we could check." accent />
        </div>
      )}

      {manual ? (
        <p className="mt-10 max-w-[60ch] text-lead text-muted">
          All nine areas — {verdict.dimensions.map((d) => d.label).join(", ")} — are covered in the manual review.
        </p>
      ) : (
      <div className="mt-12">
        <h3 className="eyebrow text-muted">The nine areas</h3>
        <ul className="mt-4 divide-y divide-line border-y border-line">
          {verdict.dimensions.map((d, i) => (
            <li key={d.key} className="grid grid-cols-[2.5rem_1fr] gap-x-4 gap-y-1 py-4 md:grid-cols-[2.5rem_1fr_1.4fr_auto] md:items-center">
              <span className="text-sm tabular-nums text-muted">{String(i + 1).padStart(2, "0")}</span>
              <span className="font-medium">{d.label}</span>
              <span className="col-start-2 text-sm text-muted md:col-start-auto">
                {d.status === "assessed" ? d.signals.join(" · ") : d.reason}
              </span>
              <span className="col-start-2 md:col-start-auto md:text-right">
                {d.status === "assessed" ? (
                  <ScoreBar score={d.score} />
                ) : (
                  <span className="inline-flex rounded-full border border-dashed border-ink/40 px-3 py-1 text-xs text-muted">Not assessed</span>
                )}
              </span>
            </li>
          ))}
        </ul>
      </div>
      )}

      <p className="mt-8 max-w-[75ch] text-sm leading-relaxed text-muted">{verdict.disclaimer}</p>
    </div>
  );
}

function FindingList({ title, items, empty, accent }: { title: string; items: string[]; empty: string; accent?: boolean }) {
  return (
    <div className="bg-paper py-10 md:pr-10 md:[&:last-child]:pl-10">
      <h3 className="eyebrow text-muted">{title}</h3>
      {items.length ? (
        <ol className="mt-6 space-y-5">
          {items.map((t, i) => (
            <li key={t} className="flex gap-4 text-lg leading-snug">
              <span className={`mt-1.5 flex size-5 shrink-0 items-center justify-center rounded-full text-[0.7rem] font-semibold ${accent ? "bg-signal text-paper" : "bg-ink text-paper"}`}>
                {i + 1}
              </span>
              {t}
            </li>
          ))}
        </ol>
      ) : (
        <p className="mt-6 text-muted">{empty}</p>
      )}
    </div>
  );
}

function ScoreBar({ score }: { score: number }) {
  return (
    <span className="inline-flex items-center gap-3">
      <span className="relative block h-1.5 w-24 overflow-hidden rounded-full bg-ink/10" aria-hidden>
        <span className="absolute inset-y-0 left-0 rounded-full bg-ink" style={{ width: `${score}%` }} />
      </span>
      <span className="w-12 text-sm tabular-nums">{score}<span className="text-muted">/100</span></span>
    </span>
  );
}
