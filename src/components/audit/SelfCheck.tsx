"use client";

import { useId, useState, type FormEvent } from "react";
import {
  DIMENSIONS,
  MIN_ASSESSED_FOR_SCORE,
  SCORED_DIMENSIONS,
  questionsFor,
  type ActionTemplate,
  type DimensionKey,
  type SelfCheckQuestion,
} from "@/lib/audit/rubric";
import { liveScore, type Answers, type LiveScore } from "@/lib/audit/selfcheck";
import { Turnstile, turnstileEnabled } from "@/components/forms/Turnstile";
import { Arrow, buttonClasses } from "@/components/ui/Button";

const label = (key: DimensionKey) => DIMENSIONS.find((d) => d.key === key)!.label;
const isSingleAnswered = (q: SelfCheckQuestion, a: Answers) => q.type === "multi" || typeof a[q.id] === "string";

/**
 * "Add what only you can tell us." Covers the areas public data can't show, or every area
 * when Instagram can't be read. Answers are labelled self-reported everywhere they appear.
 */
export function SelfCheck({
  dimensions,
  intro,
  busy,
  error,
  onSubmit,
  onToken,
  resetKey,
  measured,
}: {
  dimensions: DimensionKey[];
  /** Areas already scored from public data, so the running total includes them. */
  measured?: { areas: Partial<Record<DimensionKey, number>>; actions: ActionTemplate[] };
  intro: string;
  busy: boolean;
  error?: string;
  onSubmit: (answers: Answers) => void;
  onToken: (t: string | undefined) => void;
  resetKey: number;
}) {
  const groups = dimensions.map((key) => ({ key, questions: questionsFor(key) })).filter((g) => g.questions.length > 0);
  const all = groups.flatMap((g) => g.questions);
  // Tick-lists start empty (a valid answer: nothing ticked). Single-choice questions must be answered.
  const [answers, setAnswers] = useState<Answers>(() => Object.fromEntries(all.filter((q) => q.type === "multi").map((q) => [q.id, [] as string[]])));
  const remaining = all.filter((q) => !isSingleAnswered(q, answers)).length;

  const running = liveScore(answers, measured);

  function submit(e: FormEvent) {
    e.preventDefault();
    if (remaining === 0 && !busy) onSubmit(answers);
  }

  return (
    <form onSubmit={submit} aria-busy={busy} className="print:hidden" noValidate>
      <p className="eyebrow text-muted">Self-check · about {Math.max(1, Math.round(all.length * 0.12))} min</p>
      <h3 className="mt-3 max-w-[22ch] text-h3 font-semibold">Add what only you can tell us.</h3>
      <p className="mt-3 max-w-[60ch] text-muted">{intro}</p>

      <div className="mt-10 space-y-12">
        {groups.map((g) => (
          <fieldset key={g.key}>
            <legend className="eyebrow flex w-full items-baseline justify-between gap-4 border-b border-ink pb-3 text-ink">
              <span>{label(g.key)}</span>
              {running.areas[g.key] !== undefined && <span className="tabular-nums">{running.areas[g.key]}/100</span>}
            </legend>
            <div className="mt-6 space-y-8">
              {g.questions.map((q) => (
                <Question
                  key={q.id}
                  q={q}
                  value={answers[q.id]}
                  onChange={(v) => setAnswers((a) => ({ ...a, [q.id]: v }))}
                />
              ))}
            </div>
          </fieldset>
        ))}
      </div>

      {turnstileEnabled && (
        <div className="mt-8">
          <Turnstile onToken={onToken} resetKey={resetKey} />
        </div>
      )}

      <RunningScore running={running} />

      <div aria-live="polite" className="mt-8 flex flex-wrap items-center gap-x-6 gap-y-3">
        <button type="submit" disabled={remaining > 0 || busy} className={buttonClasses("primary", "lg")}>
          {busy ? "Building your scorecard…" : "Build my scorecard"} {!busy && <Arrow />}
        </button>
        {remaining > 0 && <span className="text-sm text-muted">{remaining} {remaining === 1 ? "question" : "questions"} to go</span>}
      </div>
      {error && <p role="alert" className="mt-4 border-l-2 border-error pl-4 text-error">{error}</p>}
      <p className="mt-6 max-w-[60ch] text-sm text-muted">
        Your answers are used only to build this scorecard and, if you request it, the detailed audit. They&rsquo;re labelled
        self-reported, never mixed with what we measure.
      </p>
    </form>
  );
}

/** Stays in view while answering, so every tap visibly moves the score. */
function RunningScore({ running }: { running: LiveScore }) {
  const total = SCORED_DIMENSIONS.length;
  const toGo = MIN_ASSESSED_FOR_SCORE - running.assessed;
  return (
    <div className="sticky bottom-3 z-10 mt-10 rounded-3xl border border-ink bg-paper px-5 py-4 shadow-lg md:px-7">
      <div className="flex flex-wrap items-baseline justify-between gap-x-6 gap-y-1">
        <p role="status" className="text-sm">
          <span className="eyebrow mr-3 text-muted">Live score</span>
          {running.overall !== null ? (
            <>
              <span className="text-2xl font-semibold tabular-nums">{running.overall}</span>
              <span className="text-muted"> / 100 · {running.band}</span>
            </>
          ) : (
            <span className="font-medium">
              Answer {toGo} more {toGo === 1 ? "area" : "areas"} to see it
            </span>
          )}
        </p>
        <p className="text-xs text-muted">
          {running.assessed} of {total} areas
        </p>
      </div>
      <div aria-hidden className="mt-3 grid grid-cols-8 gap-1">
        {SCORED_DIMENSIONS.map((d) => (
          <span key={d.key} title={d.label} className="h-1.5 overflow-hidden rounded-full bg-ink/10">
            <span className="block h-full rounded-full bg-ink transition-[width] duration-300" style={{ width: `${running.areas[d.key] ?? 0}%` }} />
          </span>
        ))}
      </div>
      {running.topGap && (
        <p className="mt-2 truncate text-sm text-muted">
          Biggest gap so far: <span className="text-ink">{running.topGap.title}</span>
        </p>
      )}
    </div>
  );
}

function Question({ q, value, onChange }: { q: SelfCheckQuestion; value: string | string[] | undefined; onChange: (v: string | string[]) => void }) {
  const name = useId();
  return (
    <fieldset>
      <legend className="max-w-[60ch] text-lg font-medium leading-snug">{q.prompt}</legend>
      {q.hint && <p className="mt-1 text-sm text-muted">{q.hint}</p>}
      <div className="mt-4 grid gap-2 sm:grid-cols-2">
        {q.options.map((o) => {
          const checked = q.type === "single" ? value === o.id : Array.isArray(value) && value.includes(o.id);
          return (
            <label key={o.id} className="cursor-pointer">
              <input
                className="peer sr-only"
                type={q.type === "single" ? "radio" : "checkbox"}
                name={name}
                checked={checked}
                onChange={() => {
                  if (q.type === "single") return onChange(o.id);
                  const cur = Array.isArray(value) ? value : [];
                  onChange(cur.includes(o.id) ? cur.filter((x) => x !== o.id) : [...cur, o.id]);
                }}
              />
              <span className="flex min-h-12 items-center gap-3 rounded-2xl border border-ink/20 px-4 py-2.5 text-[0.95rem] leading-snug transition-colors hover:border-ink peer-checked:border-ink peer-checked:bg-ink peer-checked:text-paper peer-focus-visible:outline-2 peer-focus-visible:outline-offset-2 peer-focus-visible:outline-signal">
                <span aria-hidden className={`flex size-4 shrink-0 items-center justify-center border border-current ${q.type === "single" ? "rounded-full" : "rounded-[0.2rem]"}`}>
                  {checked && <span className={`size-2 bg-current ${q.type === "single" ? "rounded-full" : "rounded-[0.1rem]"}`} />}
                </span>
                {o.label}
              </span>
            </label>
          );
        })}
      </div>
    </fieldset>
  );
}
