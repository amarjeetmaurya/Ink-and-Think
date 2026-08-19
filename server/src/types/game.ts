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
}

export interface Room {
  id: string; // Unique Room Code (e.g., "A8G3")
  state: RoomState;
  players: Player[];
  settings: GameSettings;
  currentRound: number;
  currentDrawerId: string | null;
  currentWord: string | null;
  wordHints: string; // Obfuscated word for guessers (e.g., "_ _ _ _ _")
  timer: number; // Active countdown timer in seconds
  drawHistory: unknown[]; // List of drawing strokes recorded in the current round
}
