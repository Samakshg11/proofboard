import type { LlmScoreSummary } from "./transform";

type Input = {
  name: string;
  description: string | null;
  language: string | null;
};

type ScoreInput = {
  fullName: string;
  name: string;
  description: string | null;
  language: string | null;
  topics: string[];
  commits: number;
};

export type SuggestResult = { suggestions: string[]; live: boolean };

function fallback({ name, description, language }: Input): string[] {
  const tech = language ? ` Built with ${language}.` : "";
  const base = description || "a full-stack product";
  return [
    `Built ${name}, ${base}.${tech} Focused on shipping a working product rather than a demo.`,
    `Problem: users needed a faster way to get things done. Solution: ${name} — ${base}.${tech}`,
    `${name} is a deployed product,${tech ? ` written in ${language},` : ""} with real users and iterative improvements.`,
  ];
}

const PROMPT = (input: Input) =>
  `Write 3 short one-line proof-of-work descriptions (max 25 words each) for a developer portfolio. ` +
  `Project: ${input.name}. Description: ${input.description ?? "none"}. Language: ${input.language ?? "unknown"}. ` +
  `Write a problem + what was shipped. Use ONLY these facts. ` +
  `Never invent numbers, percentages, users, revenue, dates, outcomes or metrics of any kind — if none were provided, describe the work without them. ` +
  `Return one line per suggestion, no numbering.`;

async function askModel(model: string, key: string, input: Input, signal: AbortSignal): Promise<string[]> {
  const response = await fetch(
    `https://generativelanguage.googleapis.com/v1beta/models/${encodeURIComponent(model)}:generateContent?key=${encodeURIComponent(key)}`,
    {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      signal,
      body: JSON.stringify({ contents: [{ parts: [{ text: PROMPT(input) }] }] }),
    },
  );
  if (!response.ok) throw new Error(`Gemini ${response.status}: ${(await response.text()).slice(0, 120)}`);
  const data = (await response.json()) as {
    candidates?: { content?: { parts?: { text?: string }[] } }[];
  };
  const text = data.candidates?.[0]?.content?.parts?.[0]?.text ?? "";
  return text
    .split("\n")
    .map((line) => line.replace(/^\d+[.)]\s*/, "").trim())
    .filter((line) => line.length > 10 && line.length < 220)
    .slice(0, 3);
}

const SCORE_PROMPT = (repos: ScoreInput[]) =>
  `Score these GitHub repositories for how convincingly they show shipped engineering work. ` +
  `Use ONLY the facts below; never invent metrics, users, outcomes or dates. ` +
  `For each repository return an object with problem_clarity, design_quality, complexity_handled and code_readability ` +
  `(each a number from 0 to 10), one_line_summary (max 20 words) and talking_points (max 2 short strings). ` +
  `Return ONE JSON object keyed by the exact fullName of each repository, with no prose or markdown fences. ` +
  `Repositories: ${JSON.stringify(repos)}`;

function models(): string[] {
  return (process.env.GEMINI_MODEL || "gemini-3.8-flash,gemini-3.5-flash,gemini-flash-lite-latest")
    .split(",")
    .map((model) => model.trim())
    .filter(Boolean);
}

function parseScores(text: string, repos: ScoreInput[]): Partial<Record<string, LlmScoreSummary>> {
  const cleaned = text.trim().replace(/^```(?:json)?\s*/i, "").replace(/\s*```$/, "");
  const parsed = JSON.parse(cleaned) as Record<string, Partial<LlmScoreSummary>>;
  const allowed = new Set(repos.map((repo) => repo.fullName));
  const scores: Partial<Record<string, LlmScoreSummary>> = {};

  for (const [fullName, value] of Object.entries(parsed)) {
    if (!allowed.has(fullName) || !value || typeof value !== "object") continue;
    const values = [value.problem_clarity, value.design_quality, value.complexity_handled, value.code_readability]
      .map((number) => typeof number === "number" && Number.isFinite(number) ? Math.min(10, Math.max(0, number)) : NaN);
    if (values.some((number) => Number.isNaN(number))) continue;
    scores[fullName] = {
      problem_clarity: values[0],
      design_quality: values[1],
      complexity_handled: values[2],
      code_readability: values[3],
      one_line_summary: typeof value.one_line_summary === "string" ? value.one_line_summary.slice(0, 240) : "",
      talking_points: Array.isArray(value.talking_points)
        ? value.talking_points.filter((point): point is string => typeof point === "string").slice(0, 2).map((point) => point.slice(0, 160))
        : [],
    };
  }
  return scores;
}

async function askForScores(
  model: string,
  key: string,
  repos: ScoreInput[],
  signal: AbortSignal,
): Promise<Partial<Record<string, LlmScoreSummary>>> {
  const response = await fetch(
    `https://generativelanguage.googleapis.com/v1beta/models/${encodeURIComponent(model)}:generateContent?key=${encodeURIComponent(key)}`,
    {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      signal,
      body: JSON.stringify({
        contents: [{ parts: [{ text: SCORE_PROMPT(repos) }] }],
        generationConfig: { responseMimeType: "application/json", temperature: 0 },
      }),
    },
  );
  if (!response.ok) throw new Error(`Gemini ${response.status}`);
  const data = (await response.json()) as {
    candidates?: { content?: { parts?: { text?: string }[] } }[];
  };
  const text = data.candidates?.[0]?.content?.parts?.[0]?.text ?? "";
  if (!text.trim()) throw new Error("Gemini returned no scoring text");
  return parseScores(text, repos);
}

// Optional LLM refinement of the shortlist. Never blocks the core flow: one
// bounded deadline across all attempts, and an empty result means the
// deterministic heuristic is used alone.
// The cheap flash-lite model is the most available; bigger flashes often 503.
function scoreModels(): string[] {
  const configured = models();
  return ["gemini-flash-lite-latest", ...configured.filter((model) => model !== "gemini-flash-lite-latest")];
}

const scoreCache = new Map<string, { scores: Partial<Record<string, LlmScoreSummary>>; expires: number }>();
const SCORE_CACHE_MS = 10 * 60 * 1000;

export async function scoreReposWithLlm(repos: ScoreInput[]): Promise<Partial<Record<string, LlmScoreSummary>>> {
  const key = process.env.GEMINI_API_KEY;
  if (!key || !repos.length) return {};

  const cacheKey = repos.map((repo) => `${repo.fullName}:${repo.commits}`).join("|");
  const hit = scoreCache.get(cacheKey);
  if (hit && hit.expires > Date.now()) return hit.scores;

  const deadline = AbortSignal.timeout(8_000);
  for (const model of scoreModels()) {
    try {
      const scores = await askForScores(model, key, repos, deadline);
      if (Object.keys(scores).length) {
        if (scoreCache.size > 20) scoreCache.clear();
        scoreCache.set(cacheKey, { scores, expires: Date.now() + SCORE_CACHE_MS });
        return scores;
      }
    } catch (error) {
      if (process.env.NODE_ENV !== "production") {
        console.warn(`[ai] scoring with ${model} unavailable — trying next.`, error instanceof Error ? error.message : error);
      }
      if (deadline.aborted) break;
    }
  }
  return {};
}

export async function suggestStory(input: Input): Promise<SuggestResult> {
  const key = process.env.GEMINI_API_KEY;
  if (!key) return { suggestions: fallback(input), live: false };

  // One bounded deadline across all attempts. AI is optional, so a slow or
  // unavailable provider must never hold the editor hostage.
  const configured = models();
  const candidates = ["gemini-flash-lite-latest", ...configured.filter((model) => model !== "gemini-flash-lite-latest")];
  const deadline = AbortSignal.timeout(5_000);

  for (const model of candidates) {
    try {
      const lines = await askModel(model, key, input, deadline);
      if (lines.length) return { suggestions: lines, live: true };
    } catch (error) {
      if (process.env.NODE_ENV !== "production") {
        console.warn(`[ai] ${model} unavailable — trying next.`, error instanceof Error ? error.message : error);
      }
      if (deadline.aborted) break;
    }
  }

  return { suggestions: fallback(input), live: false };
}
