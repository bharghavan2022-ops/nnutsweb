"use client";

import Link from "next/link";
import { useEffect, useRef, useState, type FormEvent, type ReactNode } from "react";
import type { Action, AuditVerdict, DimensionResult } from "@/lib/audit/score";
import { parseInstagramProfile } from "@/lib/audit/instagram";
import { EFFORT_LABEL, RELATED_SOLUTION, SCORING_NOTES, DIMENSIONS, questionsFor, type DimensionKey } from "@/lib/audit/rubric";
import type { Answers } from "@/lib/audit/selfcheck";
import { solutions } from "@/content/solutions";
import { track } from "@/lib/analytics/events";
import { EnquiryForm } from "@/components/forms/EnquiryForm";
import { CheckboxField } from "@/components/forms/fields";
import { Turnstile, turnstileEnabled } from "@/components/forms/Turnstile";
import { Arrow, buttonClasses } from "@/components/ui/Button";
import { SelfCheck } from "./SelfCheck";

type State =
  | { kind: "idle" }
  | { kind: "loading" }
  | { kind: "verdict"; verdict: AuditVerdict; auditRunId: string }
  | { kind: "ineligible"; handle: string; message: string; auditRunId: string }
  | { kind: "error"; message: string };

const LIVE_STEPS = ["Validating the profile link", "Reading the public profile", "Assessing public signals"];
const SELF_CHECK_STEPS = ["Validating the profile link", "Preparing your self-check"];

type Mode = "self" | "automated";

export function AuditTool({ mode }: { mode: Mode }) {
  const automated = mode === "automated";
  const steps = automated ? LIVE_STEPS : SELF_CHECK_STEPS;
  const [profile, setProfile] = useState("");
  const [consent, setConsent] = useState(false);
  const [fieldError, setFieldError] = useState<string>();
  const [consentError, setConsentError] = useState<string>();
  const [state, setState] = useState<State>({ kind: "idle" });
  const [token, setToken] = useState<string>();
  const [resetKey, setResetKey] = useState(0);
  const [step, setStep] = useState(0);
  const [selfBusy, setSelfBusy] = useState(false);
  const [selfError, setSelfError] = useState<string>();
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
    const t = setInterval(() => setStep((s) => Math.min(s + 1, steps.length - 1)), 900);
    return () => clearInterval(t);
  }, [state.kind, steps.length]);

  /** One request shape for both the first read and the self-check re-score. */
  async function post(handle: string, answers?: Answers) {
    const res = await fetch("/api/audit", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        profile: handle,
        mode,
        consent: true,
        form_started_at: startedAt.current || Date.now() - 10_000,
        company_website: "",
        turnstile_token: token,
        ...(answers ? { answers } : {}),
      }),
    });
    const data = await res.json().catch(() => null);
    setResetKey((k) => k + 1);
    return { res, data };
  }

  function showResult() {
    requestAnimationFrame(() => {
      resultRef.current?.focus({ preventScroll: true });
      resultRef.current?.scrollIntoView({ block: "start" });
    });
  }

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
      const { res, data } = await post(parsed.handle);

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
      showResult();
    } catch {
      setState({ kind: "error", message: "We couldn't reach the server. Check your connection and try again." });
    }
  }

  async function submitSelfCheck(handle: string, answers: Answers) {
    if (turnstileEnabled && !token) return setSelfError("Please complete the verification first.");
    setSelfBusy(true);
    setSelfError(undefined);
    try {
      const { res, data } = await post(handle, answers);
      if (!res.ok || !data?.ok || !data.verdict) {
        return setSelfError(data?.error?.message ?? "We couldn't build the scorecard. Please try again.");
      }
      setState({ kind: "verdict", verdict: data.verdict, auditRunId: data.auditRunId });
      track("audit_completed", { audit_status: data.status, assessed: data.verdict.assessed_count, self_check: true });
      showResult();
    } catch {
      setSelfError("We couldn't reach the server. Check your connection and try again.");
    } finally {
      setSelfBusy(false);
    }
  }

  const reset = () => {
    setState({ kind: "idle" });
    setSelfError(undefined);
    startedAt.current = Date.now();
  };

  if (state.kind === "verdict" || state.kind === "ineligible") {
    const handle = state.kind === "verdict" ? state.verdict.handle : state.handle;
    const verdict = state.kind === "verdict" ? state.verdict : null;
    const missing = verdict && !automated
      ? verdict.dimensions.filter((d) => d.status === "not_assessed" && d.key !== "growth" && questionsFor(d.key).length > 0).map((d) => d.key)
      : [];

    return (
      <div ref={resultRef} tabIndex={-1} className="scroll-mt-28 outline-none">
        {verdict ? (
          <Verdict
            verdict={verdict}
            mode={mode}
            selfCheck={
              missing.length > 0 ? (
                <SelfCheck
                  dimensions={missing}
                  measured={measuredSoFar(verdict)}
                  intro="Answer a few questions about the profile and we'll build a scorecard from your answers. It's labelled self-reported, and the detailed audit checks it by hand."
                  busy={selfBusy}
                  error={selfError}
                  onSubmit={(a) => submitSelfCheck(handle, a)}
                  onToken={setToken}
                  resetKey={resetKey}
                />
              ) : null
            }
          />
        ) : (
          <Ineligible handle={handle} message={state.kind === "ineligible" ? state.message : ""} />
        )}

        <section aria-labelledby="detailed" className="mt-20 border-t border-ink pt-12 print:hidden md:mt-28">
          <div className="grid-12 gap-y-10">
            <div className="col-span-12 lg:col-span-4">
              <p className="eyebrow text-muted">Next step</p>
              <h2 id="detailed" className="mt-4 text-h2 font-semibold">
                {verdict && verdict.status !== "manual_review" ? "Get the full picture." : "Request a manual review."}
              </h2>
              <p className="mt-4 text-muted">
                A member of the team reviews all nine areas by hand, including visual identity, content quality and
                positioning, which no automated tool can judge, and sends you a written audit.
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
        <p id="audit-profile-hint" className="mt-3 text-sm text-muted">
          {automated
            ? "Paste the profile link or @handle. Works for public Business and Creator accounts."
            : "Paste the profile link or @handle, then answer a short set of questions."}
        </p>
      )}

      {!automated && (
        <p className="mt-3 text-sm">
          <a
            href={automatedHref(profile)}
            target="_blank"
            rel="noopener"
            className="link-underline hit-area text-ink"
          >
            The automated test for your profile <span aria-hidden>↗</span>
            <span className="sr-only"> (opens in a new tab)</span>
          </a>
        </p>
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
            {steps.map((s, i) => (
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

/** What public data already settled, for the running total in the self-check. */
function measuredSoFar(verdict: AuditVerdict) {
  const areas: Partial<Record<DimensionKey, number>> = {};
  for (const d of verdict.dimensions) if (d.status === "assessed" && d.evidence === "measured") areas[d.key] = d.score;
  return { areas, actions: verdict.actions.filter((a) => a.evidence === "measured") };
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

/** Carries a valid typed handle over to the automated test tab. */
function automatedHref(profile: string) {
  const parsed = parseInstagramProfile(profile);
  return parsed.ok ? `/9x-audit/automated?profile=${encodeURIComponent(parsed.handle)}` : "/9x-audit/automated";
}

function headline(v: AuditVerdict, mode: Mode) {
  if (v.status === "manual_review") return mode === "self" ? "Answer these to get your scorecard." : "We couldn't read this profile right now.";
  if (v.overall_score !== null) return v.basis.measured === 0 ? "Here's your self-assessed scorecard." : "Here's how your profile scores.";
  return "A limited, but honest, first read.";
}

function basisLine(v: AuditVerdict) {
  const { measured, self_reported } = v.basis;
  const parts = [
    measured > 0 && `${measured} ${measured === 1 ? "area" : "areas"} measured from public data`,
    self_reported > 0 && `${self_reported} from your own answers`,
  ].filter(Boolean);
  return parts.join(" · ");
}

function Verdict({ verdict, mode, selfCheck }: { verdict: AuditVerdict; mode: Mode; selfCheck: ReactNode }) {
  const manual = verdict.status === "manual_review";
  const startHere = verdict.actions.slice(0, 3);
  const then = verdict.actions.slice(3);

  return (
    <div>
      <div className="grid-12 gap-y-8 border-b border-line pb-12">
        <div className="col-span-12 md:col-span-8">
          <p className="eyebrow text-muted">Quick verdict · @{verdict.handle}</p>
          <h2 className="mt-4 max-w-[18ch] text-h2 font-semibold">{headline(verdict, mode)}</h2>
          {verdict.band && (
            <p className="mt-5 max-w-[56ch] text-lead text-muted">
              <span className="font-semibold text-ink">{verdict.band.label}.</span> {verdict.band.meaning}
            </p>
          )}
          {!manual && <p className="mt-3 text-sm text-muted">{basisLine(verdict)}</p>}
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
          {!manual && (
            <button type="button" onClick={() => window.print()} className="link-underline hit-area mt-6 block text-sm text-muted hover:text-ink print:hidden md:ml-auto">
              Save as PDF
            </button>
          )}
        </div>
      </div>

      {startHere.length > 0 && (
        <section aria-labelledby="start-here" className="border-b border-line py-12">
          <h3 id="start-here" className="eyebrow text-muted">Start here</h3>
          <ol className="mt-6 grid gap-px bg-line md:grid-cols-3">
            {startHere.map((a, i) => (
              <li key={a.title} className="bg-paper py-6 md:px-6 md:first:pl-0 md:last:pr-0">
                <ActionCard action={a} n={i + 1} />
              </li>
            ))}
          </ol>
        </section>
      )}

      {!manual && (verdict.strengths.length > 0 || verdict.insights.length > 0) && (
        <div className="grid gap-px border-b border-line bg-line md:grid-cols-2">
          <FindingList title="What's working" items={verdict.strengths} empty="We didn't find clear strengths in what we could check." />
          {verdict.basis.measured > 0 && (
            <FindingList title="From your own posts" items={verdict.insights} empty="Nothing stands out in the recent public posts we could read." accent />
          )}
        </div>
      )}

      {selfCheck && <div className="border-b border-line py-12">{selfCheck}</div>}

      {manual ? (
        selfCheck ? null : (
          <p className="mt-10 max-w-[60ch] text-lead text-muted">
            All nine areas ({verdict.dimensions.map((d) => d.label).join(", ")}) are covered in the manual review.
          </p>
        )
      ) : (
        <div className="mt-12">
          <h3 className="eyebrow text-muted">The nine areas</h3>
          <ul className="mt-4 divide-y divide-line border-y border-line">
            {verdict.dimensions.map((d, i) => (
              <AreaRow key={d.key} d={d} n={i + 1} />
            ))}
          </ul>
        </div>
      )}

      {then.length > 0 && (
        <section aria-labelledby="then" className="mt-12">
          <h3 id="then" className="eyebrow text-muted">Then</h3>
          <ul className="mt-4 divide-y divide-line border-y border-line">
            {then.map((a) => (
              <li key={a.title} className="grid gap-x-8 gap-y-1 py-5 md:grid-cols-[1fr_1.6fr_auto] md:items-baseline">
                <span className="font-medium">{a.title}</span>
                <span className="text-sm text-muted">{a.how}</span>
                <span className="text-xs text-muted md:text-right">{EFFORT_LABEL[a.effort]}</span>
              </li>
            ))}
          </ul>
        </section>
      )}

      {!(manual && mode === "self") && (
        <p className="mt-8 max-w-[75ch] text-sm leading-relaxed text-muted">{verdict.disclaimer}</p>
      )}
      {manual && mode === "automated" && (
        <Link href="/9x-audit#audit" className="link-underline mt-4 inline-block text-sm text-ink">
          Take the question audit instead
        </Link>
      )}

      {!manual && (
        <details className="mt-6 max-w-[75ch] text-sm text-muted print:hidden">
          <summary className="cursor-pointer font-medium text-ink">How we score</summary>
          <ul className="mt-3 space-y-2">
            {DIMENSIONS.map((d) => (
              <li key={d.key}>
                <span className="font-medium text-ink">{d.label}.</span> {SCORING_NOTES[d.key]}
              </li>
            ))}
          </ul>
          <p className="mt-3">
            The overall score is the plain average of the areas that could be assessed, and appears only when enough of them
            were. Bands are descriptive labels, not predictions. The thresholds are a draft that the NNUTS team reviews.
          </p>
        </details>
      )}
    </div>
  );
}

function ActionCard({ action, n }: { action: Action; n: number }) {
  return (
    <div>
      <div className="flex items-center gap-3">
        <span className="flex size-6 items-center justify-center rounded-full bg-signal text-xs font-semibold text-paper">{n}</span>
        <span className="text-xs text-muted">{EFFORT_LABEL[action.effort]}</span>
      </div>
      <p className="mt-4 text-lg font-semibold leading-snug">{action.title}</p>
      <p className="mt-2 text-sm text-muted">{action.why}</p>
      <p className="mt-3 text-sm">{action.how}</p>
      <p className="mt-3 text-xs text-muted">
        {DIMENSIONS.find((d) => d.key === action.dimension)?.label} · {action.evidence === "measured" ? "Measured" : "Self-reported"}
      </p>
    </div>
  );
}

function AreaRow({ d, n }: { d: DimensionResult; n: number }) {
  const related =
    d.status === "assessed" && d.score < 60 ? solutions.find((s) => s.slug === RELATED_SOLUTION[d.key]) : undefined;
  return (
    <li className="grid grid-cols-[2.5rem_1fr] gap-x-4 gap-y-1 py-4 md:grid-cols-[2.5rem_1fr_1.4fr_auto] md:items-center">
      <span className="text-sm tabular-nums text-muted">{String(n).padStart(2, "0")}</span>
      <span className="font-medium">
        {d.label}
        {d.status === "assessed" && (
          <span className="ml-3 rounded-full border border-ink/25 px-2 py-0.5 align-middle text-[0.7rem] font-normal text-muted">
            {d.evidence === "measured" ? "Measured" : "Self-reported"}
          </span>
        )}
      </span>
      <span className="col-start-2 text-sm text-muted md:col-start-auto">
        {d.status === "assessed" ? d.signals.join(" · ") : d.reason}
        {related && (
          <Link href={`/solutions/${related.slug}`} className="link-underline mt-1 block w-fit text-ink print:hidden">
            How we help: {related.title}
          </Link>
        )}
      </span>
      <span className="col-start-2 md:col-start-auto md:text-right">
        {d.status === "assessed" ? (
          <ScoreBar score={d.score} />
        ) : (
          <span className="inline-flex rounded-full border border-dashed border-ink/40 px-3 py-1 text-xs text-muted">Not assessed</span>
        )}
      </span>
    </li>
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
