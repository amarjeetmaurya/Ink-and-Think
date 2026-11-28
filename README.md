# Ink-and-Think

Real-time multiplayer drawing & guessing game built with React, Vite, Fastify, Socket.io, Prisma, and PostgreSQL.

## Prerequisites
- **Node.js 24** (pinned in `.nvmrc`)
- **pnpm 12.21.0** (`corepack enable`)
- **Docker** (for local PostgreSQL)

## Quick Start

```bash
# 1. Match Node & pnpm versions
nvm use
corepack enable

# 2. Start PostgreSQL
docker compose up -d

# 3. Configure environment files
cp server/.env.example server/.env
cp client/.env.example client/.env

# 4. Install dependencies & initialize database
pnpm --dir server install
pnpm --dir client install
pnpm --dir server exec prisma generate
pnpm --dir server exec prisma migrate dev
pnpm --dir server run db:seed

# 5. Run dev servers (in separate terminals)
pnpm --dir server dev
pnpm --dir client dev
```

## Verification & CI Gates

Every PR into `main` runs `.github/workflows/ci.yml`:

```bash
# Server
pnpm --dir server run typecheck
pnpm --dir server run lint
pnpm --dir server run format:check
pnpm --dir server test

# Client
pnpm --dir client run build
pnpm --dir client run lint
pnpm --dir client run format:check
```

## Engineering Workflow
- Read [`AGENTS.md`](./AGENTS.md) and [`docs/specs/`](./docs/specs/) before adding features.
- Create a feature branch (`git checkout -b feat/<name>`), open a PR into `main`, and wait for CI checks to pass before merging.
