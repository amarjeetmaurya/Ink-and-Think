import React, { useState, useEffect, useRef, useCallback } from 'react';
import { useNavigate, useLocation } from 'react-router';
import { socket } from '../socket/socket';
import type { Room, ChatMessage, StrokeData, GameSettings } from '../types/game';
import GameHeader from '../components/game/GameHeader';
import PlayersList from '../components/game/PlayersList';
import DrawingCanvas from '../components/game/DrawingCanvas';
import ChatPanel from '../components/game/ChatPanel';

export const GamePage: React.FC = () => {
  const navigate = useNavigate();
  const location = useLocation();

  // Parse room query parameter from url
  const searchParams = new URLSearchParams(location.search);
  const roomCode = searchParams.get('room');

  // Nickname verification
  const nickname = localStorage.getItem('nickname') || '';

  // Core Game State
  const [room, setRoom] = useState<Room | null>(null);
  const [messages, setMessages] = useState<ChatMessage[]>([]);
  const [chatInput, setChatInput] = useState('');

  // Active drawer word state
  const [wordOptions, setWordOptions] = useState<string[] | null>(null);
  const [secretWord, setSecretWord] = useState<string | null>(null);

  // Registered canvas callbacks for socket-driven drawing
  const redrawCanvasRef = useRef<((history: StrokeData[]) => void) | null>(null);
  const clearCanvasRef = useRef<(() => void) | null>(null);
  const drawStrokeRef = useRef<((stroke: StrokeData) => void) | null>(null);

  // Redirect to home if nickname or roomCode is missing
  useEffect(() => {
    if (!nickname || !roomCode) {
      navigate('/');
    }
  }, [nickname, roomCode, navigate]);

  // Core socket listeners setup
  useEffect(() => {
    if (!roomCode || !nickname) return;

    // Connect & Join Room
    socket.emit('join_room', { roomId: roomCode, username: nickname });

    // 1. Room State synchronization
    socket.on('room_state_update', (updatedRoom: Room) => {
      setRoom(updatedRoom);

      // When state shifts out of CHOOSING_WORD, reset choosing word lists
      if (updatedRoom.state !== 'CHOOSING_WORD') {
        setWordOptions(null);
      }
      // When round ends or changes, clear secret word reveals
      if (updatedRoom.state !== 'DRAWING') {
        setSecretWord(null);
      }

      // Redraw entire canvas history if new data matches
      setTimeout(() => {
        if (redrawCanvasRef.current && updatedRoom.drawHistory) {
          redrawCanvasRef.current(updatedRoom.drawHistory);
        }
      }, 50);
    });

    // 2. Incoming messages/guesses
    socket.on('message_received', (msg: ChatMessage) => {
      setMessages((prev) => [...prev, msg]);
    });

    // 3. Drawing Stroke received
    socket.on('draw_stroke_received', (stroke: StrokeData) => {
      if (drawStrokeRef.current) {
        drawStrokeRef.current(stroke);
      }
    });

    // 4. Clear canvas received
    socket.on('clear_canvas_received', () => {
      if (clearCanvasRef.current) {
        clearCanvasRef.current();
      }
    });

    // 5. Drawer choosing options
    socket.on('choose_word_options', ({ words }: { words: string[] }) => {
      setWordOptions(words);
    });

    // 6. Secret word reveal (Drawer only)
    socket.on('secret_word_reveal', ({ word }: { word: string }) => {
      setSecretWord(word);
    });

    // 7. Success guess alert
    socket.on('correct_guess', ({ points }: { points: number }) => {
      console.log(`Guessed correctly! Awarded ${points} points.`);
    });

    // 8. Timers sync fallback
    socket.on('timer_tick', ({ timer }: { timer: number }) => {
      setRoom((prev) => (prev ? { ...prev, timer } : null));
    });

    // 9. Error handling
    socket.on('error_message', ({ message }: { message: string }) => {
      alert(`⚠️ ${message}`);
      navigate('/');
    });

    return () => {
      socket.off('room_state_update');
      socket.off('message_received');
      socket.off('draw_stroke_received');
      socket.off('clear_canvas_received');
      socket.off('choose_word_options');
      socket.off('secret_word_reveal');
      socket.off('correct_guess');
      socket.off('timer_tick');
      socket.off('error_message');
    };
  }, [roomCode, nickname, navigate]);

  // --------------------------------------------------------------------------
  // User Actions
  // --------------------------------------------------------------------------
  const handleSendMessage = () => {
    if (!chatInput.trim()) return;
    socket.emit('send_message', chatInput);
    setChatInput('');
  };

  const handleToggleReady = () => {
    socket.emit('toggle_ready');
  };

  const handleChooseWord = (word: string) => {
    socket.emit('select_word', { word });
    setWordOptions(null);
  };

  const handleClearCanvas = () => {
    socket.emit('clear_canvas');
  };

  const handleSendStroke = (stroke: StrokeData) => {
    socket.emit('draw_stroke', stroke);
  };

  const handleUpdateSettings = (newSettings: Partial<GameSettings>, announce = false) => {
    socket.emit('update_settings', { settings: newSettings, announce });
  };

  const registerRedrawHandler = useCallback((handler: (history: StrokeData[]) => void) => {
    redrawCanvasRef.current = handler;
  }, []);

  const registerClearHandler = useCallback((handler: () => void) => {
    clearCanvasRef.current = handler;
  }, []);

  const registerStrokeHandler = useCallback((handler: (stroke: StrokeData) => void) => {
    drawStrokeRef.current = handler;
  }, []);

  if (!room) {
    return (
      <div className="h-full flex items-center justify-center font-kalam">
        <div className="text-center flex flex-col items-center gap-3 bg-[#fffdf7] border-sketch p-6 sm:p-8 rounded-2xl shadow-sketch">
          <div className="w-10 h-10 sm:w-12 sm:h-12 border-4 border-indigo-900 border-t-transparent rounded-full animate-spin" />
          <p className="text-xl sm:text-2xl font-bold text-indigo-950">Joining Game Room...</p>
          <p className="text-xs sm:text-sm text-indigo-900/60 font-patrick">Connecting with other players</p>
        </div>
      </div>
    );
  }

  const isCurrentDrawer = room.currentDrawerId === socket.id;

  return (
    <div className="w-full h-full flex flex-col gap-1 sm:gap-2 font-patrick min-h-0 overflow-hidden">
      {/* 1. Game Header */}
      <GameHeader
        room={room}
        isCurrentDrawer={isCurrentDrawer}
        secretWord={secretWord}
      />

      {/* 2. Responsive Three Column Layout (3 cols on desktop, Canvas on top + Players/Chat below on <=1024px) */}
      <div className="three-col-layout flex-1 min-h-0 w-full overflow-hidden">
        <PlayersList
          room={room}
          currentUserId={socket.id || ''}
          onToggleReady={handleToggleReady}
        />

        <DrawingCanvas
          room={room}
          currentUserId={socket.id || ''}
          isCurrentDrawer={isCurrentDrawer}
          wordOptions={wordOptions}
          onChooseWord={handleChooseWord}
          onSendStroke={handleSendStroke}
          onClearCanvas={handleClearCanvas}
          onUpdateSettings={handleUpdateSettings}
          registerRedrawHandler={registerRedrawHandler}
          registerClearHandler={registerClearHandler}
          registerStrokeHandler={registerStrokeHandler}
        />

        <ChatPanel
          room={room}
          messages={messages}
          chatInput={chatInput}
          setChatInput={setChatInput}
          onSendMessage={handleSendMessage}
          currentUserId={socket.id || ''}
        />
      </div>
    </div>
  );
};

export default GamePage;
