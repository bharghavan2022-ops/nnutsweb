import { GAP_BELOW, SELF_CHECK, questionsFor, type ActionTemplate, type DimensionKey, type SelfCheckQuestion } from "./rubric";

/** question id → option id (single) or option ids (multi). */
export type Answers = Record<string, string | string[]>;

export type ParsedAnswers = { ok: true; answers: Answers } | { ok: false; error: string };

const byId = new Map(SELF_CHECK.map((q) => [q.id, q]));

/**
 * Validate visitor-supplied answers against the question bank.
 * Unknown questions or options are rejected rather than silently ignored, so a
 * tampered payload can never produce a score.
 */
export function parseAnswers(raw: unknown): ParsedAnswers {
  if (raw === undefined || raw === null) return { ok: true, answers: {} };
  if (typeof raw !== "object" || Array.isArray(raw)) return { ok: false, error: "Answers are malformed." };

  const answers: Answers = {};
  for (const [id, value] of Object.entries(raw as Record<string, unknown>)) {
    const q = byId.get(id);
    if (!q) return { ok: false, error: "Answers are malformed." };
    const valid = new Set(q.options.map((o) => o.id));
    if (q.type === "single") {
      if (typeof value !== "string" || !valid.has(value)) return { ok: false, error: "Answers are malformed." };
      answers[id] = value;
    } else {
      if (!Array.isArray(value) || value.some((v) => typeof v !== "string" || !valid.has(v))) {
        return { ok: false, error: "Answers are malformed." };
      }
      answers[id] = [...new Set(value as string[])];
    }
  }
  return { ok: true, answers };
}

const isAnswered = (q: SelfCheckQuestion, a: Answers) => (q.type === "single" ? typeof a[q.id] === "string" : Array.isArray(a[q.id]));

export interface SelfCheckScore {
  score: number;
  signals: string[];
  actions: ActionTemplate[];
}

/** A dimension is scored only when every one of its questions has been answered. */
export function scoreSelfCheck(dimension: DimensionKey, answers: Answers): SelfCheckScore | null {
  const questions = questionsFor(dimension);
  if (questions.length === 0 || !questions.every((q) => isAnswered(q, answers))) return null;

  const scores: number[] = [];
  const signals: string[] = [];
  const actions: ActionTemplate[] = [];

  for (const q of questions) {
    if (q.type === "single") {
      const chosen = q.options.find((o) => o.id === answers[q.id])!;
      const s = chosen.score ?? 0;
      scores.push(s);
      signals.push(`You said: ${chosen.label.charAt(0).toLowerCase()}${chosen.label.slice(1)}`);
      if (s < GAP_BELOW && q.gap) actions.push(q.gap);
    } else {
      const ticked = new Set(answers[q.id] as string[]);
      scores.push((ticked.size / q.options.length) * 100);
      const names = q.options.filter((o) => ticked.has(o.id)).map((o) => o.label.charAt(0).toLowerCase() + o.label.slice(1));
      signals.push(names.length ? `In place: ${names.join(", ")}` : "None of these in place");
      for (const o of q.options) if (!ticked.has(o.id) && o.missing) actions.push(o.missing);
    }
  }

  return { score: Math.round(scores.reduce((s, n) => s + n, 0) / scores.length), signals, actions };
}
