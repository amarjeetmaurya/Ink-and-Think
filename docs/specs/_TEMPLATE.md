# Spec NN: <Feature / Module Name>

**Status:** Draft | Approved | Implemented  
**Owner:** <Name>

## 1. Goal & Scope
- What problem this solves and what is explicitly out of scope.

## 2. Interface & Event Contracts
- Exact HTTP routes, Socket.io events, or TypeScript interfaces (inputs, outputs, error shapes).

## 3. State Machine & Invariants
- Allowed states and transitions.
- Hard invariants (e.g., *"A player cannot guess their own word"*, *"Only the host can start the game"*).

## 4. Failure & Edge Cases
- Disconnect/reconnect mid-round, host leaving, duplicate actions, timer expiry, invalid payloads.

## 5. Required Test Cases
- [ ] Happy path: ...
- [ ] Edge case 1: ...
- [ ] Edge case 2: ...
- [ ] Authorization / invalid input: ...
