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
| Source of truth | GitHub API via Octokit; curation stored separately | Real data, but rate-limited |
| Curation store | Postgres via Prisma when configured, JSON file otherwise | Works locally with ₹0 setup |
| Auth | GitHub OAuth via Auth.js with Prisma adapter | Needed before multi-user launch |
| Caching | Redis + ETag planned; currently no cache | GitHub limits are the first bottleneck |
| Jobs | BullMQ planned for sync and email | Eventual consistency |
| Uploads | Presigned S3 planned | Stateless API |
| Isolation | All queries scoped by username/user ID | Authorization at data layer |
| Observability | Sentry + PostHog planned | Free tiers cover launch |

## Data flow

**Public profile**
`GET /profile/[username]` → `fetchGitHubProfile(username)` → `getSavedProfile(username)` → merge pinned stories → SSR HTML with live links and OG metadata.

**Editor**
`/dashboard` → `GET /api/profile?username=` → list repos → developer pins 3–4 and writes a story → `POST /api/profile` → store → public page reflects it.

## Failure modes

- GitHub rate limited: public page falls back to `data/snapshots/<username>.json` and labels it as an offline snapshot.
- No database: JSON file store handles curation.
- GitHub event API down: heatmap renders empty.

## What breaks at 10,000 users

1. GitHub rate limit → shared token, queue, cache with TTL
2. File store → Postgres only
3. Page load → cached compiled profile + CDN
4. Email → batched digests

## Interview lines

- "GitHub is the source of truth for activity; curation is a thin layer on top."
- "I made the product work without a database first, then added Postgres behind the same interface."
- "Sync and email move to a queue before the request path becomes slow."
