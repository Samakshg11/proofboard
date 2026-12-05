# ProofBoard

> A résumé says you built it. ProofBoard shows it.

ProofBoard is a proof-first product for developers. It turns public GitHub work into a focused profile with live demos, real commits, merged pull requests and a short, credible story founders can read in seconds.

## Highlights

- **Editorial landing page** — built from the MIT-licensed Teal Treasury reference component, adapted to ProofBoard with GSAP ScrollTrigger motion, a live product dashboard, morphing feature scenes, an evidence calculator and a pointer-lit call to action.
- **Public proof profiles** at `/profile/[username]` — curated projects, live demos, GitHub activity, heatmap and OG previews.
- **Dashboard editor** at `/dashboard` — a focused shortlist of repos, one-line stories, demo links and deterministic ranking; the long tail is opt-in.
- **Application board** — companies, roles, statuses and follow-up reminders.
- **Profile analytics** — see how many times your proof link was opened.
- **Explore directory** at `/explore` — browse public proof profiles.
- **Auth** — GitHub OAuth when configured, plus a demo login for local validation.
- **Performance** — in-memory hot cache, stale-while-revalidate GitHub data, request deduplication, ETag responses, and optional Upstash Redis for shared caching and distributed rate limiting.
- **Accessibility** — keyboard focus, tap targets, ARIA states, reduced-motion fallbacks and responsive layouts.

## Run locally

```bash
npm install
npx prisma generate
npm run dev
```

The dev server uses `NEXT_DIST_DIR=.next-dev`.

- Landing: `/`
- Editor: `/dashboard`
- Profile: `/profile/samakshg11`
- Directory: `/explore`
- Health: `/api/health`

To open the editor instantly without OAuth:

```text
/api/demo-login?username=samakshg11
```

## Configuration

All variables are optional; the app falls back to file storage and deterministic behavior.

| Variable | Purpose |
| --- | --- |
| `GITHUB_TOKEN` | Raises the GitHub API limit and enables the full GraphQL contribution heatmap |
| `GITHUB_CLIENT_ID` / `GITHUB_CLIENT_SECRET` | Enables real GitHub OAuth sign-in |
| `AUTH_SECRET` | Signs session cookies |
| `DATABASE_URL` | Uses Postgres through Prisma instead of the JSON file store |
| `GEMINI_API_KEY` | Optional AI-written proof lines; falls back to starter lines |
| `GEMINI_MODEL` | Comma-separated Gemini model fallback chain |
| `NEXT_PUBLIC_APP_URL` | Correct OAuth redirects and social preview URLs when deployed |
| `ALLOW_DEMO_LOGIN` | Set to `false` to disable demo login |
| `UPSTASH_REDIS_REST_URL` | Enables shared Redis caching and rate limiting |
| `UPSTASH_REDIS_REST_TOKEN` | Token for the Upstash Redis instance |

## Scripts

`npm run dev` · `npm run typecheck` · `npm test` · `npm run build`

## Design and product docs

- [ARCHITECTURE.md](./ARCHITECTURE.md) — system design, tradeoffs and scale path
- [DESIGN.md](./DESIGN.md) — visual system, typography, color and motion rules
- [PRODUCT.md](./PRODUCT.md) — audience, promise and design guardrails
- [SCORING.md](./SCORING.md) — repository ranking logic
- [WEEK1.md](./WEEK1.md) — build status

The paper-and-ink visual system lives in `src/app/globals.css`. The landing experience lives in `src/components/ui/teal-treasury-landing.tsx` and is loaded through `src/components/LandingClient.tsx`.

## Third-party credit

The landing page component is adapted from the MIT-licensed **Teal Treasury Landing** by Kedhareswer Naidu. All fintech copy, data and terminology were replaced with ProofBoard product content; the interaction system, motion and component structure were preserved.

## Contributors

- Samaksh Garg ([@Samakshg11](https://github.com/Samakshg11))

No automated tooling accounts or local workspace metadata are credited as contributors.
