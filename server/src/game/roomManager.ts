import { Room, GameSettings, Player } from '../types/game.js';

class RoomManager {
  // In-memory Map for O(1) room creation, lookups, and deletions
  private rooms = new Map<string, Room>();

  /**
   * Generates a unique 4-character alphanumeric room ID (e.g. "E9F4")
   */
  private generateUniqueId(): string {
    const chars = 'ABCDEFGHIJKLMNOPQRSTUVWXYZ0123456789';
    let id = '';
    do {
      id = '';
      for (let i = 0; i < 4; i++) {
        id += chars.charAt(Math.floor(Math.random() * chars.length));
      }
    } while (this.rooms.has(id)); // Guarantee no collisions

    return id;
  }

  /**
   * Creates a new game room with custom or default settings
   */
  public createRoom(customSettings?: Partial<GameSettings>): Room {
    // console.log("===================== Create Room =====================");
    // throw new Error("============= Something went wrong ================");
    
    const id = this.generateUniqueId();

    const sanitizedCustomWords = (customSettings?.customWords ?? [])
      .map((w) => w.trim().toLowerCase())
      .filter((w) => w.length >= 2);

    const settings: GameSettings = {
      maxRounds: customSettings?.maxRounds ?? 3,
      drawTime: customSettings?.drawTime ?? 60,
      maxPlayers: customSettings?.maxPlayers ?? 8,
      customWords: sanitizedCustomWords,
      customWordsOnly: customSettings?.customWordsOnly ?? false,
    };

    const newRoom: Room = {
      id,
      hostId: null,
      state: 'LOBBY',
      players: [],
      settings,
      currentRound: 0,
      currentDrawerId: null,
      currentWord: null,
      wordHints: '',
      timer: 0,
      drawHistory: [],
      usedWords: [],
      customWordDeck: [...sanitizedCustomWords].sort(() => 0.5 - Math.random()),
    };

    this.rooms.set(id, newRoom);
    return newRoom;
  }

  /**
   * Retrieves a room by its case-insensitive ID
   */
  public getRoom(roomId: string): Room | undefined {
    return this.rooms.get(roomId.toUpperCase());
  }

  /**
   * Deletes a room from memory (useful when a lobby ends or empty)
   */
  public removeRoom(roomId: string): boolean {
    return this.rooms.delete(roomId.toUpperCase());
  }

  /**
   * Adds a player to a specific room if it exists and has space
   */
  public addPlayer(roomId: string, player: Player): { room: Room } | { error: string } {
    const room = this.getRoom(roomId);
    if (!room) {
      return { error: 'Room not found' };
    }

    if (room.players.length >= room.settings.maxPlayers) {
      return { error: 'Room is full' };
    }

    // First player to join becomes the host
    if (!room.hostId || room.players.length === 0) {
      room.hostId = player.id;
    }

    // Prevent adding the same socket ID twice
    const exists = room.players.some((p) => p.id === player.id);
    if (!exists) {
      room.players.push(player);
    }

    return { room };
  }

  /**
   * Removes a player from a room by socket ID.
   * Auto-destroys the room if it becomes empty.
   */
  public removePlayer(roomId: string, playerId: string): Room | null {
    const room = this.getRoom(roomId);
    if (!room) return null;

    room.players = room.players.filter((p) => p.id !== playerId);

    // Garbage collection: If no one is left, delete the room
    if (room.players.length === 0) {
      this.removeRoom(roomId);
      return null;
    }

    // If host leaves, assign host role to the next player
    if (room.hostId === playerId && room.players.length > 0) {
      room.hostId = room.players[0].id;
    }

    return room;
  }

  /**
   * Updates room settings during the lobby phase
   */
  public updateSettings(roomId: string, newSettings: Partial<GameSettings>): Room | null {
    const room = this.getRoom(roomId);
    if (!room || room.state !== 'LOBBY') return null;

    if (newSettings.maxRounds !== undefined) {
      room.settings.maxRounds = newSettings.maxRounds;
    }
    if (newSettings.drawTime !== undefined) {
      room.settings.drawTime = newSettings.drawTime;
    }
    if (newSettings.maxPlayers !== undefined) {
      room.settings.maxPlayers = newSettings.maxPlayers;
    }
    if (newSettings.customWords !== undefined) {
      const sanitized = newSettings.customWords
        .map((w) => w.trim().toLowerCase())
        .filter((w) => w.length >= 2);
      room.settings.customWords = sanitized;
      room.customWordDeck = [...sanitized].sort(() => 0.5 - Math.random());
    }
    if (newSettings.customWordsOnly !== undefined) {
      room.settings.customWordsOnly = newSettings.customWordsOnly;
    }

    return room;
  }
}

// Export a single global instance (Singleton)
export const roomManager = new RoomManager();
