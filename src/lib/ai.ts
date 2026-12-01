type Input = {
  name: string;
  description: string | null;
  language: string | null;
};

function fallback({ name, description, language }: Input): string[] {
  const tech = language ? ` Built with ${language}.` : "";
  const base = description || "a full-stack product";
  return [
    `Built ${name}, ${base}.${tech} Focused on shipping a working product rather than a demo.`,
    `Problem: users needed a faster way to get things done. Solution: ${name} — ${base}.${tech}`,
    `${name} is a deployed product,${tech ? ` written in ${language},` : ""} with real users and iterative improvements.`,
  ];
}

export async function suggestStory(input: Input): Promise<string[]> {
  const key = process.env.GEMINI_API_KEY;
  if (!key) return fallback(input);

  try {
    const response = await fetch(
      `https://generativelanguage.googleapis.com/v1beta/models/gemini-2.0-flash:generateContent?key=${key}`,
      {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          contents: [
            {
              parts: [
                {
                  text: `Write 3 short one-line proof-of-work descriptions (max 25 words each) for a developer portfolio. Project: ${input.name}. Description: ${input.description ?? "none"}. Language: ${input.language ?? "unknown"}. Focus on problem, shipped solution and result. Return one per line, no numbering.`,
                },
              ],
            },
          ],
        }),
      },
    );
    const data = (await response.json()) as {
      candidates?: { content?: { parts?: { text?: string }[] } }[];
    };
    const text = data.candidates?.[0]?.content?.parts?.[0]?.text ?? "";
    const lines = text
      .split("\n")
      .map((line) => line.replace(/^\d+[.)]\s*/, "").trim())
      .filter((line) => line.length > 10 && line.length < 220)
      .slice(0, 3);
    return lines.length ? lines : fallback(input);
  } catch {
    return fallback(input);
  }
}
