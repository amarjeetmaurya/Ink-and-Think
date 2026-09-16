import { Server, Socket } from 'socket.io';
import { roomManager } from '../game/roomManager.js';
import { Player } from '../types/game.js';
import { toggleReady, startDrawing, endRound, handleGameDisconnect } from '../game/gameEngine.js';
import { updateRoomSettingsSchema } from '../validators/room.validator.js';
import { logger } from '../utils/logger.js';

/**
 * Computes the minimum edit distance (Levenshtein Distance) between two strings.
 */
function getEditDistance(a: string, b: string): number {
  const matrix = Array.from({ length: a.length + 1 }, () => Array(b.length + 1).fill(0));

  for (let i = 0; i <= a.length; i++) matrix[i][0] = i;
  for (let j = 0; j <= b.length; j++) matrix[0][j] = j;

  for (let i = 1; i <= a.length; i++) {
    for (let j = 1; j <= b.length; j++) {
      if (a[i - 1] === b[j - 1]) {
        matrix[i][j] = matrix[i - 1][j - 1];
      } else {
        matrix[i][j] = Math.min(
          matrix[i - 1][j] + 1, // deletion
          matrix[i][j - 1] + 1, // insertion
          matrix[i - 1][j - 1] + 1, // substitution
        );
      }
    }
  }
  return matrix[a.length][b.length];
}

export function registerGameHandlers(io: Server, socket: Socket) {
  let currentRoomId: string | null = null;

  // 1. Join Room Handler
  socket.on('join_room', ({ roomId, username }: { roomId: string; username: string }) => {
    const cleanRoomId = roomId.toUpperCase();
    const room = roomManager.getRoom(cleanRoomId);

    if (!room) {
      socket.emit('error_message', { message: 'Room not found' });
      return;
    }

    const player: Player = {
      id: socket.id,
      username: username.trim() || `Player_${socket.id.slice(0, 4)}`,
      score: 0,
      isReady: false,
      hasGuessed: false,
    };

    const joinResult = roomManager.addPlayer(cleanRoomId, player);
    if ('error' in joinResult) {
      socket.emit('error_message', { message: joinResult.error });
      return;
    }

    currentRoomId = cleanRoomId;
    socket.join(cleanRoomId);

    io.to(cleanRoomId).emit('room_state_update', joinResult.room);
    logger.info({ username: player.username, roomId: cleanRoomId }, '👤 Player joined room');
  });

  // 2. Toggle Ready State Handler (Lobby)
  socket.on('toggle_ready', () => {
    if (currentRoomId) {
      toggleReady(currentRoomId, socket.id, io);
    }
  });

  // 2.1 Update Room Settings (Host only during Lobby)
  socket.on('update_settings', (payload: unknown) => {
    if (!currentRoomId) return;

    const room = roomManager.getRoom(currentRoomId);
    if (!room || room.state !== 'LOBBY') {
      socket.emit('error_message', { message: 'Settings can only be changed in the lobby' });
      return;
    }

    // Host check: only host can update settings
    if (room.hostId && room.hostId !== socket.id) {
      socket.emit('error_message', { message: 'Only the room host can change game settings' });
      return;
    }

    const settingsData =
      typeof payload === 'object' && payload !== null && 'settings' in payload
        ? (payload as { settings: unknown; announce?: boolean }).settings
        : payload;

    const shouldAnnounce =
      typeof payload === 'object' && payload !== null && 'announce' in payload
        ? Boolean((payload as { announce?: boolean }).announce)
        : false;

    const parseResult = updateRoomSettingsSchema.safeParse(settingsData);
    if (!parseResult.success) {
      socket.emit('error_message', {
        message: parseResult.error.issues[0]?.message || 'Invalid settings',
      });
      return;
    }

    const updated = roomManager.updateSettings(currentRoomId, parseResult.data);
    if (updated) {
      io.to(currentRoomId).emit('room_state_update', updated);

      if (shouldAnnounce) {
        io.to(currentRoomId).emit('message_received', {
          senderName: 'System',
          text: '⚙️ Room settings saved by host',
          system: true,
          style: 'blue',
        });
      }
    }
  });

  // 3. Word Selection Handler (Drawer chooses a word)
  socket.on('select_word', ({ word }: { word: string }) => {
    if (currentRoomId) {
      startDrawing(currentRoomId, word, io);
    }
  });

  // 4. Chat & Guess Handler
  socket.on('send_message', (text: string) => {
    if (!currentRoomId) return;

    const room = roomManager.getRoom(currentRoomId);
    if (!room) return;

    const player = room.players.find((p) => p.id === socket.id);
    if (!player) return;

    const cleanText = text.trim();
    if (!cleanText) return;

    // Scenario A: Active drawing phase & player hasn't guessed yet
    if (room.state === 'DRAWING' && !player.hasGuessed) {
      // SECURITY: Active drawer cannot guess the word
      if (room.currentDrawerId === socket.id) {
        io.to(currentRoomId).emit('message_received', {
          senderName: player.username,
          text: cleanText,
          system: false,
        });
        return;
      }

      const isCorrect = cleanText.toLowerCase() === room.currentWord?.toLowerCase();

      if (isCorrect) {
        player.hasGuessed = true;

        // Scoring: 100 base + time remaining multiplier (e.g. up to 100 extra)
        const timeRatio = room.timer / room.settings.drawTime;
        const scoreAwarded = Math.round(100 + timeRatio * 100);
        player.score += scoreAwarded;

        // Reward drawer with 50 points for each player who guesses correctly
        const drawer = room.players.find((p) => p.id === room.currentDrawerId);
        if (drawer) {
          drawer.score += 50;
        }

        // Notify correct guesser privately
        socket.emit('correct_guess', { points: scoreAwarded });

        // Broadcast success message to room (obscures the actual word!)
        io.to(currentRoomId).emit('message_received', {
          senderName: 'System',
          text: `${player.username} guessed the word!`,
          system: true,
          style: 'green',
        });

        // Sync updated scores to everyone
        io.to(currentRoomId).emit('room_state_update', room);

        // Check if all active guessers have successfully guessed
        const guessers = room.players.filter((p) => p.id !== room.currentDrawerId);
        const allCorrect = guessers.every((g) => g.hasGuessed);

        if (allCorrect && guessers.length > 0) {
          endRound(currentRoomId, io, 'Everyone guessed the word!');
        }
        return;
      }

      // Close Guess Alert: 1 character difference
      if (
        room.currentWord &&
        getEditDistance(cleanText.toLowerCase(), room.currentWord.toLowerCase()) === 1
      ) {
        socket.emit('message_received', {
          senderName: 'System',
          text: `"${cleanText}" is very close!`,
          system: true,
          style: 'yellow',
        });
      }
    }

    // Scenario B: Player has already guessed.
    // They are placed in a sub-chat so they can chat together without spoiling the game
    if (room.state === 'DRAWING' && player.hasGuessed) {
      room.players.forEach((p) => {
        if (p.hasGuessed || p.id === room.currentDrawerId) {
          io.to(p.id).emit('message_received', {
            senderName: player.username,
            text: cleanText,
            system: false,
            style: 'green-chat',
          });
        }
      });
      return;
    }

    // Scenario C: Lobby/Normal chat message
    io.to(currentRoomId).emit('message_received', {
      senderName: player.username,
      text: cleanText,
      system: false,
    });
  });

  // 5. Drawing Stroke Handler
  socket.on('draw_stroke', (strokeData: unknown) => {
    if (!currentRoomId) return;

    const room = roomManager.getRoom(currentRoomId);
    if (!room) return;

    if (room.state === 'DRAWING' && room.currentDrawerId !== socket.id) {
      return;
    }

    room.drawHistory.push(strokeData);
    socket.to(currentRoomId).emit('draw_stroke_received', strokeData);
  });

  // 6. Canvas Clear Handler
  socket.on('clear_canvas', () => {
    if (!currentRoomId) return;

    const room = roomManager.getRoom(currentRoomId);
    if (!room) return;

    if (room.state === 'DRAWING' && room.currentDrawerId !== socket.id) {
      return;
    }

    room.drawHistory = [];
    socket.to(currentRoomId).emit('clear_canvas_received');
  });

  // 7. Disconnect Handler
  socket.on('disconnect', () => {
    if (currentRoomId) {
      logger.info(
        { roomId: currentRoomId, socketId: socket.id },
        '👤 Player disconnected from room',
      );

      // Notify game engine to clean up or advance turn if the active drawer left
      handleGameDisconnect(currentRoomId, socket.id, io);

      const updatedRoom = roomManager.removePlayer(currentRoomId, socket.id);

      if (updatedRoom) {
        io.to(currentRoomId).emit('room_state_update', updatedRoom);
      }
    }
  });
}
