import { afterEach, describe, expect, it } from 'vitest';
import { roomManager } from '../src/game/roomManager.js';
import type { Player } from '../src/types/game.js';

function makePlayer(id: string, username = `user-${id}`): Player {
  return {
    id,
    username,
    score: 0,
    isReady: false,
    hasGuessed: false,
  };
}

describe('RoomManager (Spec 00)', () => {
  const createdRoomIds: string[] = [];

  afterEach(() => {
    for (const id of createdRoomIds.splice(0)) {
      roomManager.removeRoom(id);
    }
  });

  it('creates a 4-char uppercase room and supports case-insensitive lookup', () => {
    const room = roomManager.createRoom({ maxRounds: 5, drawTime: 45, maxPlayers: 6 });
    createdRoomIds.push(room.id);

    expect(room.id).toMatch(/^[A-Z0-9]{4}$/);
    expect(room.state).toBe('LOBBY');
    expect(room.settings.maxRounds).toBe(5);
    expect(roomManager.getRoom(room.id.toLowerCase())).toBe(room);
  });

  it('assigns host on first join and ignores duplicate socket joins', () => {
    const room = roomManager.createRoom();
    createdRoomIds.push(room.id);

    const p1 = makePlayer('sock-1', 'Alice');
    const first = roomManager.addPlayer(room.id, p1);
    const duplicate = roomManager.addPlayer(room.id, p1);

    expect('room' in first).toBe(true);
    expect('room' in duplicate).toBe(true);
    expect(room.hostId).toBe('sock-1');
    expect(room.players).toHaveLength(1);
  });

  it('rejects joins when room is full or missing', () => {
    const missing = roomManager.addPlayer('ZZZZ', makePlayer('sock-x'));
    expect(missing).toEqual({ error: 'Room not found' });

    const room = roomManager.createRoom({ maxPlayers: 2 });
    createdRoomIds.push(room.id);

    roomManager.addPlayer(room.id, makePlayer('sock-1'));
    roomManager.addPlayer(room.id, makePlayer('sock-2'));
    const overflow = roomManager.addPlayer(room.id, makePlayer('sock-3'));

    expect(overflow).toEqual({ error: 'Room is full' });
  });

  it('migrates host when host leaves and deletes room when empty', () => {
    const room = roomManager.createRoom();
    createdRoomIds.push(room.id);

    roomManager.addPlayer(room.id, makePlayer('sock-1'));
    roomManager.addPlayer(room.id, makePlayer('sock-2'));

    const afterHostLeft = roomManager.removePlayer(room.id, 'sock-1');
    expect(afterHostLeft?.hostId).toBe('sock-2');
    expect(afterHostLeft?.players).toHaveLength(1);

    const afterLastLeft = roomManager.removePlayer(room.id, 'sock-2');
    expect(afterLastLeft).toBeNull();
    expect(roomManager.getRoom(room.id)).toBeUndefined();
  });

  it('allows updating settings only in LOBBY state', () => {
    const room = roomManager.createRoom({ maxRounds: 3 });
    createdRoomIds.push(room.id);

    const updated = roomManager.updateSettings(room.id, {
      maxRounds: 7,
      customWords: ['  Apple ', 'a', 'Rocket '],
    });
    expect(updated?.settings.maxRounds).toBe(7);
    expect(updated?.settings.customWords).toEqual(['apple', 'rocket']);

    room.state = 'DRAWING';
    const blocked = roomManager.updateSettings(room.id, { maxRounds: 2 });
    expect(blocked).toBeNull();
  });
});
