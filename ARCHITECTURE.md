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
| Caching | ETag + `Cache-Control`, in-memory hot cache, optional Upstash Redis | Fast locally; Redis adds shared caching and rate limits across instances |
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

## Throughput

Measured on one local instance with 12 concurrent clients, warm cache:

| Endpoint | Result |
| --- | --- |
| `GET /api/health` | ~125 requests/sec |
| `GET /api/profile?username=…` | ~31 requests/sec |

These are development-machine numbers, not a production SLA. The landing page is static and can be served from a CDN. Warm profile reads are CPU/SSR bound; cold reads are bound by GitHub's rate limit.

Hard external ceilings:

- GitHub without a token: **60 requests/hour**; each cold profile costs about four calls, so roughly **15 cold profiles/hour**.
- GitHub with a token: **5,000 requests/hour**, roughly **1,250 cold profiles/hour**.
- Redis cache and stale-while-revalidate keep warm traffic off GitHub entirely.
- Per-IP rate limits are abuse guards, not global throughput: profile 60/min, views 20/min, AI 20/min, applications 30/min.
- File-backed writes are serialized per file; use `DATABASE_URL` for real write concurrency.

## What breaks at 10,000 users

1. GitHub rate limit → shared token and longer Redis TTLs
2. Public profile SSR → CDN-cache the rendered profile or move to ISR
3. File store → Postgres only
4. Email → batched digests

## Interview lines

- "GitHub is the source of truth for activity; curation is a thin layer on top."
- "I made the product work without a database first, then added Postgres behind the same interface."
- "Writes are session-scoped, so no endpoint can edit someone else's profile."
- "Public reads are cached with ETags; writes are authenticated and rate-limited."
