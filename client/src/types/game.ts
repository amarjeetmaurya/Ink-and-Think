export interface ChatMessage {
  senderName: string;
  text: string;
  system: boolean;
  style?: string;
}

export interface Point {
  x: number; // Normalized x coordinate (0 to 1)
  y: number; // Normalized y coordinate (0 to 1)
}

export interface StrokeData {
  points: Point[];
  color: string;
  width: number;
}

export interface Player {
  id: string;
  username: string;
  score: number;
  isReady: boolean;
  hasGuessed: boolean;
}

export interface GameSettings {
  maxRounds: number;
  drawTime: number;
  maxPlayers: number;
  customWords?: string[];
  customWordsOnly?: boolean;
}

export type RoomState = 'LOBBY' | 'CHOOSING_WORD' | 'DRAWING' | 'ROUND_END' | 'GAME_OVER';

export interface Room {
  id: string;
  hostId?: string | null;
  state: RoomState;
  players: Player[];
  settings: GameSettings;
  currentRound: number;
  currentDrawerId: string | null;
  currentWord: string | null;
  wordHints: string;
  timer: number;
  drawHistory: StrokeData[];
}

export interface LeaderboardEntry {
  username: string;
  score: number;
  date: string;
}
