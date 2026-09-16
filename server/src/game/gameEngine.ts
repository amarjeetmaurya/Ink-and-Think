import { Server } from 'socket.io';
import { roomManager } from './roomManager.js';
import { prisma } from '../lib/prisma.js';
import { logger } from '../utils/logger.js';
import { Room } from '../types/game.js';

// Holds active timer intervals for each room: roomId -> setInterval reference
const activeTimers = new Map<string, NodeJS.Timeout>();

/**
 * Saves a high score entry into PostgreSQL database
 */
async function saveToLeaderboard(username: string, score: number) {
  try {
    await prisma.leaderboard.create({
      data: {
        username,
        score,
      },
    });
  } catch (error) {
    logger.error(error, 'Failed to update leaderboard database');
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
 * Fetches standard words from PostgreSQL database
 */
async function getStandardDbWords(count: number, exclude: string[] = []): Promise<string[]> {
  try {
    const allWords = await prisma.word.findMany({
      select: { word: true },
    });
    if (allWords.length === 0) return ['apple', 'banana', 'rocket'].slice(0, count);
    const filtered = allWords.filter((w) => !exclude.includes(w.word.toLowerCase().trim()));
    const pool = filtered.length >= count ? filtered : allWords;
    const shuffled = [...pool].sort(() => 0.5 - Math.random());
    return shuffled.slice(0, count).map((w) => w.word);
  } catch (error) {
    logger.error(error, 'Failed to fetch random words from DB');
    return ['apple', 'banana', 'rocket'].slice(0, count);
  }
}

/**
 * Gets 3 unique word options for the drawer.
 * Supports:
 * - Exclusive custom words (shuffled & recycled deck)
 * - Mixed custom words (1 custom word + 2 database words)
 * - Standard database words (3 random words)
 */
async function getRandomWordOptions(room: Room): Promise<string[]> {
  const customList = room.settings.customWords ?? [];
  const isExclusive = room.settings.customWordsOnly && customList.length > 0;

  // Case 1: Custom Words Only (Exclusive mode)
  if (isExclusive) {
    // If deck has fewer than 3 words, replenish from full custom list
    if (room.customWordDeck.length < 3) {
      const remainingUnused = customList.filter((w) => !room.usedWords.includes(w));
      const poolToShuffle = remainingUnused.length >= 3 ? remainingUnused : customList;
      room.customWordDeck = [...poolToShuffle].sort(() => 0.5 - Math.random());
    }

    const picked: string[] = [];
    while (picked.length < 3 && room.customWordDeck.length > 0) {
      const candidate = room.customWordDeck.pop()!;
      if (!picked.includes(candidate)) {
        picked.push(candidate);
      }
    }

    // If still fewer than 3 (e.g. host provided only 1 or 2 words total), pad from DB
    if (picked.length < 3) {
      const dbFallback = await getStandardDbWords(3 - picked.length, picked);
      picked.push(...dbFallback);
    }

    return picked;
  }

  // Case 2: Mixed Mode (Custom words provided, but not exclusive)
  if (customList.length > 0) {
    if (room.customWordDeck.length === 0) {
      room.customWordDeck = [...customList].sort(() => 0.5 - Math.random());
    }
    const customWord = room.customWordDeck.pop()!;
    const dbWords = await getStandardDbWords(2, [customWord]);
    return [customWord, ...dbWords].sort(() => 0.5 - Math.random());
  }

  // Case 3: Standard Database Words only
  return getStandardDbWords(3, []);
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
  const options = await getRandomWordOptions(room);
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
  room.usedWords.push(room.currentWord);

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
