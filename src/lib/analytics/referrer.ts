/**
 * Classifies where a visit came from, using ONLY the referrer URL and utm_source the browser reports.
 *
 * This measures verified AI-assistant referrals — visits where the person clicked a link in an AI
 * answer and the app passed a referrer. It does NOT measure citations or mentions: many AI apps strip
 * referrers (those visits land as "direct"), so treat the AI count as a floor, never an estimate.
 */

export type TrafficChannel = "ai_assistant" | "search" | "social" | "internal" | "referral" | "direct";

export interface TrafficSource {
  channel: TrafficChannel;
  /** Normalised source name, e.g. "chatgpt", "perplexity", "google". */
  source?: string;
}

const AI: [RegExp, string][] = [
  [/(^|\.)chatgpt\.com$|(^|\.)chat\.openai\.com$|(^|\.)openai\.com$/, "chatgpt"],
  [/(^|\.)perplexity\.ai$/, "perplexity"],
  [/(^|\.)claude\.ai$/, "claude"],
  [/(^|\.)gemini\.google\.com$|(^|\.)bard\.google\.com$/, "gemini"],
  [/(^|\.)copilot\.microsoft\.com$|(^|\.)copilot\.cloud\.microsoft$/, "copilot"],
  [/(^|\.)you\.com$/, "you"],
  [/(^|\.)phind\.com$/, "phind"],
  [/(^|\.)kagi\.com$/, "kagi"],
  [/(^|\.)meta\.ai$/, "meta-ai"],
  [/(^|\.)grok\.com$|(^|\.)x\.ai$/, "grok"],
  [/(^|\.)chat\.deepseek\.com$/, "deepseek"],
];
const SEARCH: [RegExp, string][] = [
  [/(^|\.)google\./, "google"],
  [/(^|\.)bing\.com$/, "bing"],
  [/(^|\.)duckduckgo\.com$/, "duckduckgo"],
  [/(^|\.)yahoo\./, "yahoo"],
  [/(^|\.)ecosia\.org$/, "ecosia"],
  [/(^|\.)yandex\./, "yandex"],
  [/(^|\.)baidu\.com$/, "baidu"],
];
const SOCIAL: [RegExp, string][] = [
  [/(^|\.)instagram\.com$|(^|\.)l\.instagram\.com$/, "instagram"],
  [/(^|\.)linkedin\.com$|(^|\.)lnkd\.in$/, "linkedin"],
  [/(^|\.)facebook\.com$|(^|\.)fb\.com$|(^|\.)l\.facebook\.com$/, "facebook"],
  [/(^|\.)youtube\.com$|(^|\.)youtu\.be$/, "youtube"],
  [/(^|\.)(x|twitter)\.com$|(^|\.)t\.co$/, "x"],
  [/(^|\.)reddit\.com$/, "reddit"],
  [/(^|\.)whatsapp\.com$|(^|\.)wa\.me$/, "whatsapp"],
];

const UTM_AI = /^(chatgpt|openai|perplexity|claude|gemini|copilot|you\.com|phind|kagi|meta[-_ ]?ai|grok|deepseek)/i;

function match(host: string, table: [RegExp, string][]) {
  return table.find(([re]) => re.test(host))?.[1];
}

export function classifyTraffic(referrer: string | undefined, ownHost: string, utmSource?: string): TrafficSource {
  // OpenAI's ChatGPT appends utm_source=chatgpt.com to links it shows, so this works even without a referrer header.
  if (utmSource && UTM_AI.test(utmSource.trim())) return { channel: "ai_assistant", source: utmSource.trim().toLowerCase().replace(/\.com$/, "") };

  if (!referrer) return { channel: "direct" };
  let host: string;
  try {
    host = new URL(referrer).hostname.toLowerCase().replace(/^www\./, "");
  } catch {
    return { channel: "direct" };
  }
  if (host === ownHost.replace(/^www\./, "")) return { channel: "internal" };

  const ai = match(host, AI);
  if (ai) return { channel: "ai_assistant", source: ai };
  const search = match(host, SEARCH);
  if (search) return { channel: "search", source: search };
  const social = match(host, SOCIAL);
  if (social) return { channel: "social", source: social };
  return { channel: "referral", source: host };
}
