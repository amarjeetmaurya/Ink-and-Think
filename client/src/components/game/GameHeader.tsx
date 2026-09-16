import React, { useState } from 'react';
import { Clock, LogOut, Copy, Check } from 'lucide-react';
import { Link } from 'react-router';
import type { Room } from '../../types/game';

interface GameHeaderProps {
  room: Room;
  isCurrentDrawer: boolean;
  secretWord: string | null;
}

export const GameHeader: React.FC<GameHeaderProps> = ({ room, isCurrentDrawer, secretWord }) => {
  const isLowTime = room.timer <= 10 && room.state === 'DRAWING';
  const [hasCopied, setHasCopied] = useState(false);

  const handleCopyCode = async () => {
    try {
      await navigator.clipboard.writeText(room.id);
      setHasCopied(true);
      setTimeout(() => setHasCopied(false), 2000);
    } catch {
      // Fallback
    }
  };

  return (
    <header className="bg-[#fffdf7] border-sketch-sm shadow-sketch p-1.5 sm:p-2 lg:p-2.5 rounded-xl sm:rounded-2xl flex items-center justify-between gap-2 sm:gap-3 relative shrink-0">
      {/* Left: Timer & Game Status */}
      <div className="flex items-center gap-2 sm:gap-3 shrink-0">
        <div
          className={`w-9 h-9 sm:w-11 sm:h-11 border-sketch-sm rounded-lg sm:rounded-xl flex items-center justify-center font-caveat font-extrabold text-lg sm:text-2xl transition-colors ${
            isLowTime ? 'bg-rose-100 text-rose-700 animate-pulse border-rose-900' : 'bg-amber-100 text-indigo-950'
          }`}>
          {room.timer}
        </div>
        <div>
          <div className="flex items-center gap-1 font-kalam font-bold text-[10px] sm:text-xs uppercase text-indigo-950/70">
            <Clock className="w-3 h-3 sm:w-3.5 sm:h-3.5" />
            <span>
              R{room.currentRound}/{room.settings.maxRounds}
            </span>
          </div>
          <p className="font-kalam font-bold text-xs sm:text-base leading-tight text-indigo-950 truncate max-w-27.5 sm:max-w-none">
            {room.state === 'LOBBY' && 'In Lobby'}
            {room.state === 'CHOOSING_WORD' && (isCurrentDrawer ? 'Pick word!' : 'Choosing...')}
            {room.state === 'DRAWING' && (isCurrentDrawer ? 'Your turn!' : 'Guess word!')}
            {room.state === 'ROUND_END' && 'Round Over!'}
            {room.state === 'GAME_OVER' && 'Game Over!'}
          </p>
        </div>
      </div>

      {/* Center: Secret Word / Hints / Round End Reveal */}
      <div className="flex-1 flex justify-center items-center min-w-0 px-1">
        {room.state === 'DRAWING' && (
          <div className="font-kalam text-sm sm:text-2xl lg:text-3xl font-extrabold tracking-wider sm:tracking-widest text-indigo-950 bg-indigo-50/90 border-sketch-dashed px-2.5 sm:px-5 py-0.5 sm:py-1 rounded-lg sm:rounded-xl select-none text-center shadow-inner truncate max-w-full">
            {isCurrentDrawer ? secretWord || room.currentWord : room.wordHints}
          </div>
        )}

        {room.state === 'ROUND_END' && (
          <div className="font-kalam text-xs sm:text-xl lg:text-2xl font-bold text-rose-800 bg-rose-50 border-sketch px-2.5 sm:px-5 py-0.5 sm:py-1 rounded-lg sm:rounded-xl text-center truncate">
            Word: <span className="underline decoration-wavy decoration-rose-500">{room.currentWord}</span>
          </div>
        )}
      </div>

      {/* Right: Room Code & Mobile Leave Action */}
      <div className="flex items-center gap-1.5 sm:gap-2 shrink-0">
        <button
          type="button"
          onClick={handleCopyCode}
          className={`btn-sketch font-kalam font-extrabold text-xs sm:text-sm px-2 sm:px-3 py-0.5 sm:py-1 rounded-lg flex items-center gap-1.5 transition-all cursor-pointer ${
            hasCopied
              ? 'bg-emerald-300 text-emerald-950 shadow-sketch-green scale-105'
              : 'highlighter-yellow text-indigo-950 -rotate-1 hover:rotate-0'
          }`}
          title={hasCopied ? 'Copied to clipboard!' : 'Click to copy Room Code'}>
          {hasCopied ? (
            <>
              <Check className="w-3.5 h-3.5 text-emerald-800 stroke-3" />
              <span>COPIED!</span>
            </>
          ) : (
            <>
              <Copy className="w-3 h-3 text-indigo-950/70" />
              <span>
                <span className="hidden sm:inline">ROOM: </span>
                {room.id}
              </span>
            </>
          )}
        </button>

        {/* Mobile-only Leave Room button */}
        <Link
          to="/"
          className="lg:hidden btn-sketch bg-rose-500 hover:bg-rose-400 text-white p-1 sm:px-2.5 sm:py-1 text-xs font-kalam font-bold flex items-center gap-1 shadow-sketch-sm rounded-lg"
          title="Leave Room">
          <LogOut className="w-3.5 h-3.5" />
          <span className="hidden sm:inline">Leave</span>
        </Link>
      </div>
    </header>
  );
};

export default GameHeader;
