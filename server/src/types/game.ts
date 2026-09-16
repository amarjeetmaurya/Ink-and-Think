export type RoomState = 'LOBBY' | 'CHOOSING_WORD' | 'DRAWING' | 'ROUND_END' | 'GAME_OVER';

export interface Player {
  id: string; // Socket connection ID
  username: string;
  score: number;
  isReady: boolean;
  hasGuessed: boolean; // Did they guess the word correctly in the current round?
}

export interface GameSettings {
  maxRounds: number; // E.g., 3 rounds
  drawTime: number; // Round duration in seconds (e.g., 60s)
  maxPlayers: number; // E.g., 8 players
  customWords?: string[]; // Optional in-memory custom words for this room
  customWordsOnly?: boolean; // If true, only use custom words; if false, mix with DB
}

export interface Room {
  id: string; // Unique Room Code (e.g., "A8G3")
  hostId: string | null; // Socket ID of room creator / host
  state: RoomState;
  players: Player[];
  settings: GameSettings;
  currentRound: number;
  currentDrawerId: string | null;
  currentWord: string | null;
  wordHints: string; // Obfuscated word for guessers (e.g., "_ _ _ _ _")
  timer: number; // Active countdown timer in seconds
  drawHistory: unknown[]; // List of drawing strokes recorded in the current round
  usedWords: string[]; // Words that have been chosen and drawn
  customWordDeck: string[]; // Current shuffled pool of custom words for draws
}
