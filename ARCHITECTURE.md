# Architecture — ProofBoard

## Constraints

- One student developer, zero budget, six weeks to a live product.
- Public profile must open in under 2 seconds on mobile.
- GitHub API: 60 req/hr unauthenticated, 5,000/hr with a token.
- Founders judge the page in 10 seconds.

## Decisions

| Topic | Decision | Tradeoff |
|---|---|---|
| Framework | Next.js App Router, SSR for public pages | Link previews and SEO work |
| Source of truth | GitHub REST + GraphQL via Octokit; curation stored separately | GraphQL needs a token for the full contribution calendar; REST events are the ~90-day fallback |
| Store | JSON files locally, Postgres via Prisma when `DATABASE_URL` is set | Works with zero setup; swap later behind same interface |
| Auth | Signed HttpOnly cookie; GitHub OAuth when configured | Demo login for local testing, real OAuth in production |
| Caching | ETag + `Cache-Control` on public API, in-memory rate limits | Cheap, stateless; Redis is the next step |
| AI | Gemini REST API with deterministic offline fallback | Never blocks the core flow |
| Jobs | BullMQ planned for email digests | Eventual consistency |
| Observability | `/api/health`, structured logs, Sentry planned | Free tiers cover launch |
| Isolation | All writes scoped to the signed-in user | Authorization checked in every route |

## Data flow

**Public profile**
`GET /profile/[username]` → GitHub (or snapshot) → saved curation → SSR HTML → record view.

**Editor**
`/dashboard` → `GET /api/profile` → pin repos + one-line stories → `POST /api/profile` (session required) → public page updates.

**Outreach**
`/dashboard` → `GET/POST/PATCH/DELETE /api/applications` → statuses → `GET /api/reminders` flags stale applications and near deadlines.

## Failure modes

- GitHub rate limited: `data/snapshots/<username>.json` fallback, clearly labelled.
- No database: JSON file store.
- No Gemini key: template suggestions.
- OAuth not configured: demo login locally, read-only browsing otherwise.

## What breaks at 10,000 users

1. GitHub rate limit → shared token, queue, Redis cache with TTL
2. In-memory rate limits → Redis
3. File store → Postgres only
4. Page load → cached compiled profile + CDN
5. Email → batched digests

## Interview lines

- "GitHub is the source of truth for activity; curation is a thin layer on top."
- "I made the product work without a database first, then added Postgres behind the same interface."
- "Writes are session-scoped, so no endpoint can edit someone else's profile."
- "Public reads are cached with ETags; writes are authenticated and rate-limited."
