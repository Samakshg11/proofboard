# ProofBoard

> A resume says you built something. ProofBoard shows it.

A full product for proof-first job hunting: generate a public profile from GitHub, curate your best work, reach founders, and track every conversation.

## Features

- **Public proof profile** at `/profile/[username]` — live demos, real commits, merged PRs, activity heatmap, OG previews
- **Dashboard editor** — pin up to four repos, write one-line stories, get AI suggestions (Gemini optional, deterministic fallback)
- **Application board** — companies, roles, statuses, follow-up reminders
- **Profile analytics** — see how many founders opened your link
- **Explore directory** — browse verified builders by username
- **Auth** — GitHub OAuth when configured; demo login for local development
- **API hardening** — ETag caching, rate limiting, session-scoped writes
- **Offline snapshot** — GitHub rate limits fall back to `data/snapshots/samakshg11.json`

## Run locally

```bash
npm install
npx prisma generate
npm run dev
```

- Landing: `/`
- Editor: `/dashboard`
- Profile: `/profile/samakshg11`
- Directory: `/explore`
- Health: `/api/health`

For local editing, visit `/api/demo-login?username=samakshg11`.

## Configuration (all optional)

| Variable | Purpose |
|---|---|
| `GITHUB_TOKEN` | Raise API limit to 5,000/hour and load the full contribution heatmap via GraphQL |
| `GITHUB_CLIENT_ID` / `GITHUB_CLIENT_SECRET` | Real GitHub OAuth sign-in |
| `AUTH_SECRET` | Signs session cookies |
| `DATABASE_URL` | Use Postgres instead of JSON file store |
| `GEMINI_API_KEY` | AI-written proof lines (falls back to starter lines when Google is busy) |
| `GEMINI_MODEL` | Comma-separated Gemini model fallback chain (default `gemini-3.8-flash,gemini-3.5-flash,gemini-flash-lite-latest`) |
| `NEXT_PUBLIC_APP_URL` | Correct OAuth redirects and social preview URLs when deployed |
| `ALLOW_DEMO_LOGIN` | Set to `false` to disable demo login (on by default for validation) |

## Scripts

`npm run dev` · `npm run typecheck` · `npm test` · `npm run build`

## Docs

- [ARCHITECTURE.md](./ARCHITECTURE.md) — system design, tradeoffs, scale path
- [WEEK1.md](./WEEK1.md) — build status
