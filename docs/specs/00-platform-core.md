# Spec 00: Pluggable Real-Time Game Platform Core

**Status:** Draft  
**Goal:** Decouple shared room/lobby infrastructure (`RoomManager`) from individual game rules (`IGameEngine`) so `Ink-and-Think` and future games share one tested, scalable foundation.

## 1. Scope
- **In Scope:**
  - `RoomManager` lifecycle (create, join, leave, host migration, lobby settings, GC on empty).
  - Pure `IGameEngine<TState, TAction, TPublicView>` interface for pluggable games.
- **Out of Scope:**
  - Redis Pub/Sub adapter (covered in a dedicated scaling spec).
  - Game #2 implementation (covered in its own spec once `InkEngine` is extracted).

## 2. Core Contract (`IGameEngine`)
```ts
export interface IGameEngine<TState, TAction, TPublicView> {
  readonly gameType: string;
  init(players: readonly string[], config: unknown): TState;
  handleAction(state: TState, playerId: string, action: TAction): TState;
  onTick(state: TState, nowMs: number): TState;
  serializeForPlayer(state: TState, playerId: string): TPublicView;
}
```

## 3. RoomManager Invariants
1. Room IDs are unique 4-character uppercase alphanumeric codes; lookups are case-insensitive.
2. First player to join becomes `hostId`.
3. Duplicate joins with the same `player.id` are idempotent (player is not added twice).
4. Joining a full room returns `{ error: 'Room is full' }`.
5. When `hostId` leaves and players remain, `hostId` migrates to `players[0].id`.
6. When the last player leaves, the room is immediately removed from memory.
7. `updateSettings` is only allowed when `room.state === 'LOBBY'`.

## 4. Required Test Cases
- [x] Room creation & case-insensitive lookup (`server/tests/roomManager.test.ts`)
- [x] Host assignment on first join & host migration when host leaves
- [x] Idempotent join for duplicate socket ID & rejection when room is full
- [x] Auto-cleanup when last player leaves
- [x] Settings update allowed in `LOBBY` and blocked during active game states
