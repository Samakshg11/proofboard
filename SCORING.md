# Best-Project Scoring — how ProofBoard picks your shortlist

This document explains how ProofBoard turns a GitHub username into a small,
defensible “best projects” shortlist (default top 4). Every score is derived only
from signals the GitHub API exposes — nothing is invented.

## Pipeline

1. **Fetch** — `GET /users/{username}/repos` (+ GraphQL contribution calendar for
   real commit counts). Forks are kept but flagged; archived repos are flagged.
2. **Hard exclusions** — repos are rejected before scoring, each with a reason:
   - fork with fewer than 5 commits attributed to the user
   - no commits authored in the last year
   - tutorial / clone / learning-exercise pattern in the name
   - archived repository
3. **Score** — deterministic heuristic (see below) blended with an optional LLM
   code review (`0.6 × heuristic + 0.4 × LLM average`).
4. **Select** — top N by final score, max 2 picks per category (diversity), or fewer
   if fewer candidates pass. Everything else lands in `rejected` with a reason.

## Final score (0–10, stored as 0–100)

```
final = heuristicNorm10                       (no LLM data)
final = 0.6 × heuristicNorm10 + 0.4 × llmAvg10 (LLM data available)
```

Final score is rounded to a whole number out of 10 (displayed out of 100).
Both inputs are on the same 0–10 scale, so the LLM contributes at most 4 of
the 10 points. With the current signals a perfect repo earns 57 heuristic
points: testing is deliberately 0, and docs/shipping/ownership top out at
2/4/2 in practice.

## Heuristic sub-scores

| Block | Max pts | Signals used |
| --- | --- | --- |
| A. Engineering depth | 35 | user commits in repo (+8), typed backend-ish language (+4), DB/ORM topic (+6), auth topic (+6) |
| B. Code substance | 25 | log-scaled commit volume: `round(log2(1 + commits) * 10)` |
| C. Testing | 15 | 0 — requires a source/test scan we do not do yet |
| D. Documentation | 10 | repo description present (+2) |
| E. Shipping | 10 | live demo link (+2), push within the last 12 months (+2) |
| F. Ownership | 5 | user-authored commits present (+2) |

Stars and forks are **never** part of the score — only used as ranking context.

## Output shape

```json
{
  "username": "samakshg11",
  "generated_at": "ISO-8601",
  "selected": [
    {
      "repo": "owner/name",
      "category": "backend/api",
      "score": 63,
      "breakdown": { "engineering_depth": 24, "code_substance": 19, "testing": 0, "docs": 2, "shipping": 4, "ownership": 2 },
      "evidence": ["described on GitHub", "59 commits in the last year", "live demo link"],
      "red_flags": [],
      "llm_summary": "...",
      "talking_points": ["..."]
    }
  ],
  "rejected": [{ "repo": "owner/todo-app", "reason": "tutorial, clone or learning-exercise pattern" }],
  "warnings": []
}
```

## Diversity

Candidates are sorted by final score (deterministic — stable sort keeps GitHub's
order for ties). The picker takes the best candidate per pass and skips a category
once it holds 2 picks, so the shortlist spans more than one kind of engineering
work when evidence allows.

## LLM step

For up to eight candidates that passed the hard exclusions, Gemini scores problem
clarity, design quality, complexity handled and code readability, plus a one-line
summary and talking points. The request has a 10-second deadline; any model or
parsing failure falls back to the deterministic heuristic alone, and the API
reports `llmRefined: false` so callers can tell which path ran. Gemini never sees
source code — only the same GitHub metadata the heuristic uses.

## Assumptions & limits

- Commit counts stand in for lines of code / code depth (log scale) — no source-tree
  crawl yet.
- Testing and error-handling / env-config signals are not scored until a source
  scan exists; they are intentionally neutral rather than guessed.
- Author ownership is approximated by per-repo commit counts.
- Archived repos are skipped; pin them from the dashboard if they are real shipped work.

## Tests

`src/lib/transform.test.ts` covers fork exclusion, ownership, tutorial patterns,
diversity selection, score determinism and the shortlist shape.
