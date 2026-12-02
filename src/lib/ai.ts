type Input = {
  name: string;
  description: string | null;
  language: string | null;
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

async function askModel(model: string, key: string, input: Input): Promise<string[]> {
  const response = await fetch(
    `https://generativelanguage.googleapis.com/v1beta/models/${encodeURIComponent(model)}:generateContent?key=${encodeURIComponent(key)}`,
    {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      signal: AbortSignal.timeout(12_000),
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

export async function suggestStory(input: Input): Promise<SuggestResult> {
  const key = process.env.GEMINI_API_KEY;
  if (!key) return { suggestions: fallback(input), live: false };

  // Google rotates fast models; try a few so a 503 on one does not kill the feature.
  const models = (process.env.GEMINI_MODEL || "gemini-3.8-flash,gemini-3.5-flash,gemini-flash-lite-latest")
    .split(",")
    .map((model) => model.trim())
    .filter(Boolean);

  for (const model of models) {
    try {
      const lines = await askModel(model, key, input);
      if (lines.length) return { suggestions: lines, live: true };
    } catch (error) {
      if (process.env.NODE_ENV !== "production") {
        console.warn(`[ai] ${model} unavailable — trying next.`, error instanceof Error ? error.message : error);
      }
    }
  }

  return { suggestions: fallback(input), live: false };
}
