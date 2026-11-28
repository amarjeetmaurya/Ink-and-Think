# Ink-and-Think — Engineering & Agent Rules

## 1. Spec-First Workflow
- Every new feature, refactor, or game module **must** have a specification in `docs/specs/<nn>-<name>.md` (following `docs/specs/_TEMPLATE.md`) before writing implementation code.
- Iterate on the spec until contracts, state transitions, and edge cases are unambiguous.

## 2. Architecture & Separation of Concerns
- **Transport vs. Domain:** Keep Socket.io (`server/src/sockets/`), Fastify routes, and Prisma persistence (`server/src/lib/prisma.ts`) separate from pure game state-machine logic.
- **Pure Game Engines:** Game rules (`IGameEngine<TState, TAction>`) must be pure TypeScript functions—no `socket.io`, `prisma`, or `setInterval` inside game logic.
- **Information Hiding:** Never broadcast secret game state (e.g., `currentWord` for guessers) to unauthorized players. Always filter state per-player (`serializeForPlayer`).

## 3. Type Safety & Validation
- Strict TypeScript is mandatory across `server/` and `client/`. Do not introduce `any` or `@ts-ignore`.
- Validate all incoming HTTP and Socket.io payloads at the boundary with `zod`.
- Keep `server` and `client` contracts aligned.

## 4. Testing & Verification Gates
- Every new module or bugfix requires deterministic `vitest` tests with zero external DB/network dependencies (mock Prisma/IO, use `vi.useFakeTimers()` for round timers).
- Before finishing any task, run and verify:
  - `pnpm --dir server run typecheck`
  - `pnpm --dir server run lint`
  - `pnpm --dir server test`
  - `pnpm --dir client run build`
  - `pnpm --dir client run lint`

## 5. Package Manager
- Use `pnpm` across `server/` and `client/`. Do not commit `package-lock.json` for new changes.
