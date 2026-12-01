# ProofBoard

> A resume says you built something. ProofBoard shows it.

One public link that proves what a developer shipped: live apps, real commits, merged PRs and one-line stories — pulled from GitHub instead of self-reported.

## Current state

- Public profile page renders real GitHub data (repos, merged PRs, activity heatmap)
- Dashboard lets a developer choose pinned projects and write one-line stories
- Curation persists locally in `data/profiles.json`, or in Postgres when `DATABASE_URL` is set
- GitHub rate limits fall back to `data/snapshots/samakshg11.json` automatically
- GitHub OAuth and Prisma schema are wired but not yet required for the core loop

## Run locally

```bash
npm install
cp .env.example .env   # optional: DATABASE_URL and GITHUB_TOKEN improve limits
npm run dev
```

- Landing: `http://localhost:3000`
- Editor: `http://localhost:3000/dashboard?username=samakshg11`
- Public profile: `http://localhost:3000/profile/samakshg11`

Set `GITHUB_TOKEN` to raise the GitHub API limit from 60 to 5,000 requests/hour.

## Stack

Next.js 15 · React 19 · TypeScript strict · Tailwind v4 · Octokit · Auth.js + GitHub OAuth · PostgreSQL + Prisma · MongoDB (planned activity stream) · Redis + BullMQ (planned jobs) · Vercel/Neon free tiers.

## Cost

₹0 to start. The JSON store means you don't even need a database to try it.

## Docs

- [ARCHITECTURE.md](./ARCHITECTURE.md) — decisions, tradeoffs, scale path
- [WEEK1.md](./WEEK1.md) — build checklist and status
