import { Server } from 'socket.io';
import { roomManager } from './roomManager.js';
import { readDb, writeDb } from '../db/jsonStore.js';

// Holds active timer intervals for each room: roomId -> setInterval reference
const activeTimers = new Map<string, NodeJS.Timeout>();

interface LeaderboardEntry {
  username: string;
  score: number;
  date: string;
}

/**
 * Saves a high score entry into leaderboard.json
 */
async function saveToLeaderboard(username: string, score: number) {
  try {
    const list = await readDb<LeaderboardEntry[]>('leaderboard.json', []);
    list.push({
      username,
      score,
      date: new Date().toISOString(),
    });
    // Sort descending by score and keep only the top 10 historical players
    const topTen = list.sort((a, b) => b.score - a.score).slice(0, 10);
    await writeDb('leaderboard.json', topTen);
  } catch (error) {
    console.error('Failed to update leaderboard database:', error);
  }
}

/**
 * Utility to clear the active timer of a room
 */
function clearRoomTimer(roomId: string) {
  const existing = activeTimers.get(roomId);
  if (existing) {
    clearInterval(existing);
    activeTimers.delete(roomId);
  }
}

/**
 * Gets 3 random unique words from the local words database
 */
async function getRandomWordOptions(): Promise<string[]> {
  const allWords = await readDb<string[]>('words.json', ['apple', 'banana', 'rocket']);
  const shuffled = [...allWords].sort(() => 0.5 - Math.random());
  return shuffled.slice(0, 3);
}

/**
 * Generates an obfuscated hint string from a word (e.g., "apple" -> "_ _ _ _ _")
 */
function generateHint(word: string): string {
  return word
    .split('')
    .map((char) => (char === ' ' ? ' ' : '_'))
    .join(' ');
}

/**
 * Handles ready state toggle for a player.
 * If all players are ready, automatically triggers game start.
 */
export function toggleReady(roomId: string, playerId: string, io: Server) {
  const room = roomManager.getRoom(roomId);
  if (!room || room.state !== 'LOBBY') return;

  const player = room.players.find((p) => p.id === playerId);
  if (player) {
    player.isReady = !player.isReady;

    // Broadcast state update
    io.to(roomId).emit('room_state_update', room);

    // Auto-start check: Need at least 2 players, and all must be ready
    const allReady = room.players.every((p) => p.isReady);
    if (allReady && room.players.length >= 2) {
      startGame(roomId, io);
    }
  }
}

/**
 * Starts the Skribbl game, entering Phase 1: Round 1, Player 1 choosing word
 */
export async function startGame(roomId: string, io: Server) {
  const room = roomManager.getRoom(roomId);
  if (!room) return;

  clearRoomTimer(roomId);
  room.state = 'CHOOSING_WORD';
  room.currentRound = 1;
  room.drawHistory = [];

  // Reset all player scores and status flags
  room.players.forEach((p) => {
    p.score = 0;
    p.hasGuessed = false;
  });

  // Assign the first player as the drawer
  room.currentDrawerId = room.players[0]?.id || null;

  io.to(roomId).emit('message_received', {
    senderName: 'System',
    text: '🎮 The game has started!',
    system: true,
    style: 'blue',
  });

  await startWordSelection(roomId, io);
}

/**
 * Prepares options for the current drawer and sets a choosing countdown
 */
async function startWordSelection(roomId: string, io: Server) {
  const room = roomManager.getRoom(roomId);
  if (!room) return;

  clearRoomTimer(roomId);
  room.state = 'CHOOSING_WORD';
  room.currentWord = null;
  room.wordHints = '';
  room.drawHistory = [];
  room.players.forEach((p) => (p.hasGuessed = false));

  const drawer = room.players.find((p) => p.id === room.currentDrawerId);
  if (!drawer) {
    // If drawer is missing, rotate immediately
    nextTurn(roomId, io);
    return;
  }

  // Fetch 3 random words and send them privately to the drawer
  const options = await getRandomWordOptions();
  io.to(room.currentDrawerId!).emit('choose_word_options', { words: options });

  // Broadcast system log
  io.to(roomId).emit('message_received', {
    senderName: 'System',
    text: `🤔 ${drawer.username} is choosing a word...`,
    system: true,
    style: 'blue',
  });

  // Set 15-second choosing timeout
  room.timer = 15;
  io.to(roomId).emit('room_state_update', room);

  const interval = setInterval(() => {
    room.timer--;

    if (room.timer <= 0) {
      clearRoomTimer(roomId);
      // Auto-choose the first option if timeout occurs
      const autoWord = options[0] || 'apple';
      startDrawing(roomId, autoWord, io);
    } else {
      io.to(roomId).emit('timer_tick', { timer: room.timer });
    }
  }, 1000);

  activeTimers.set(roomId, interval);
}

/**
 * Transitions game state to active DRAWING
 */
export function startDrawing(roomId: string, word: string, io: Server) {
  const room = roomManager.getRoom(roomId);
  if (!room || room.state !== 'CHOOSING_WORD') return;

  clearRoomTimer(roomId);
  room.state = 'DRAWING';
  room.currentWord = word.trim().toLowerCase();
  room.wordHints = generateHint(room.currentWord);

  const drawer = room.players.find((p) => p.id === room.currentDrawerId);
  const drawerName = drawer ? drawer.username : 'Someone';

  // 1. Send the full word to the drawer only
  if (room.currentDrawerId) {
    io.to(room.currentDrawerId).emit('secret_word_reveal', { word: room.currentWord });
  }

  // 2. Broadcast system message (obscured)
  io.to(roomId).emit('message_received', {
    senderName: 'System',
    text: `🎨 ${drawerName} is drawing now! The word has ${room.currentWord.length} letters.`,
    system: true,
    style: 'blue',
  });

  // Start round drawing timer (e.g. 60 seconds)
  room.timer = room.settings.drawTime;
  io.to(roomId).emit('room_state_update', room);

  const interval = setInterval(() => {
    room.timer--;

    if (room.timer <= 0) {
      endRound(roomId, io, 'Time is up!');
    } else {
      io.to(roomId).emit('timer_tick', { timer: room.timer });
    }
  }, 1000);

  activeTimers.set(roomId, interval);
}

/**
 * Ends the round, reveals the secret word, and sets a transition delay
 */
export function endRound(roomId: string, io: Server, reason: string) {
  const room = roomManager.getRoom(roomId);
  if (!room || room.state !== 'DRAWING') return;

  clearRoomTimer(roomId);
  room.state = 'ROUND_END';

  const revealedWord = room.currentWord || '';

  io.to(roomId).emit('message_received', {
    senderName: 'System',
    text: `⌛ Round ended: ${reason} The word was "${revealedWord}"!`,
    system: true,
    style: 'blue',
  });

  io.to(roomId).emit('room_state_update', room);

  // Set 5-second round transition display before rotating turns
  room.timer = 5;
  const interval = setInterval(() => {
    room.timer--;
    if (room.timer <= 0) {
      clearRoomTimer(roomId);
      nextTurn(roomId, io);
    } else {
      io.to(roomId).emit('timer_tick', { timer: room.timer });
    }
  }, 1000);

  activeTimers.set(roomId, interval);
}

/**
 * Rotates the drawer role or advances to the next round / game over
 */
function nextTurn(roomId: string, io: Server) {
  const room = roomManager.getRoom(roomId);
  if (!room) return;

  // Find index of current drawer
  const currentIdx = room.players.findIndex((p) => p.id === room.currentDrawerId);

  // If we haven't reached the end of the player list, move to next player
  if (currentIdx !== -1 && currentIdx < room.players.length - 1) {
    room.currentDrawerId = room.players[currentIdx + 1]!.id;
    startWordSelection(roomId, io);
  } else {
    // End of player list reached. Advance round!
    if (room.currentRound < room.settings.maxRounds) {
      room.currentRound++;
      // Rotate back to first player
      room.currentDrawerId = room.players[0]?.id || null;
      startWordSelection(roomId, io);
    } else {
      // Reached max rounds. Game Over!
      endGame(roomId, io);
    }
  }
}

/**
 * Completes the game lifecycle, broadcasting winners and returning players to lobby
 */
function endGame(roomId: string, io: Server) {
  const room = roomManager.getRoom(roomId);
  if (!room) return;

  clearRoomTimer(roomId);
  room.state = 'GAME_OVER';

  // Sort players by score to determine rankings
  const leaderboard = [...room.players].sort((a, b) => b.score - a.score);
  const winner = leaderboard[0];

  io.to(roomId).emit('message_received', {
    senderName: 'System',
    text: `🏆 Game Over! The winner is ${winner ? winner.username : 'nobody'} with ${winner ? winner.score : 0} points!`,
    system: true,
    style: 'gold',
  });

  // Save the winner to the local high scores database
  if (winner && winner.score > 0) {
    saveToLeaderboard(winner.username, winner.score);
  }

  io.to(roomId).emit('room_state_update', room);

  // Set 10-second game over screen, then return players to LOBBY
  room.timer = 10;
  const interval = setInterval(() => {
    room.timer--;
    if (room.timer <= 0) {
      clearRoomTimer(roomId);

      // Reset back to LOBBY state
      room.state = 'LOBBY';
      room.currentRound = 0;
      room.currentWord = null;
      room.currentDrawerId = null;
      room.players.forEach((p) => {
        p.isReady = false;
        p.hasGuessed = false;
      });

      io.to(roomId).emit('message_received', {
        senderName: 'System',
        text: 'Returned to Lobby. Set ready to play again!',
        system: true,
        style: 'blue',
      });

      io.to(roomId).emit('room_state_update', room);
    } else {
      io.to(roomId).emit('timer_tick', { timer: room.timer });
    }
  }, 1000);

  activeTimers.set(roomId, interval);
}

/**
 * Handle mid-game disconnect cleanups or drawer leaves
 */
export function handleGameDisconnect(roomId: string, playerId: string, io: Server) {
  const room = roomManager.getRoom(roomId);
  if (!room) return;

  // If the player who disconnected was the active drawer
  if (room.currentDrawerId === playerId) {
    io.to(roomId).emit('message_received', {
      senderName: 'System',
      text: '⚠️ The drawer has disconnected. Advancing turn...',
      system: true,
      style: 'yellow',
    });

    if (room.state === 'DRAWING' || room.state === 'CHOOSING_WORD') {
      clearRoomTimer(roomId);
      nextTurn(roomId, io);
    }
  } else if (room.state === 'DRAWING') {
    // If a guesser disconnected, check if all remaining guessers have guessed
    const guessers = room.players.filter((p) => p.id !== room.currentDrawerId);
    const allCorrect = guessers.every((g) => g.hasGuessed);

    if (allCorrect && guessers.length > 0) {
      endRound(roomId, io, 'Everyone guessed the word!');
    }
  }
}
