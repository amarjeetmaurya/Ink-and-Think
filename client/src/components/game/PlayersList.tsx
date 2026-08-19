import React from 'react';
import { Check, Pencil, Crown } from 'lucide-react';
import type { Room } from '../../types/game';

interface PlayersListProps {
  room: Room;
  currentUserId: string;
  onToggleReady: () => void;
}

export const PlayersList: React.FC<PlayersListProps> = ({ room, currentUserId, onToggleReady }) => {
  const currentPlayer = room.players.find((p) => p.id === currentUserId);
  const isReady = currentPlayer?.isReady ?? false;

  // Sort players by score descending
  const sortedPlayers = [...room.players].sort((a, b) => b.score - a.score);

  return (
    <aside className="left bg-[#fffdf7] border-sketch shadow-sketch p-2 sm:p-3 lg:p-4 rounded-xl sm:rounded-2xl flex flex-col gap-1.5 sm:gap-2.5 h-full min-h-0 overflow-hidden relative">
      {/* Tape sticker top center */}
      <div
        className="tape-sticker tape-top-left"
        style={{ left: 'calc(50% - 45px)' }}
      />

      {/* Sidebar Header */}
      <div className="font-caveat font-extrabold text-xl sm:text-2xl text-indigo-950 border-b-2 border-dashed border-indigo-950/20 pb-1 sm:pb-2 flex items-center justify-between shrink-0">
        <span>👥 Players</span>
        <span className="font-kalam text-xs sm:text-sm font-bold bg-amber-100 px-1.5 sm:px-2 py-0.5 rounded-lg text-indigo-950 border border-indigo-950/10">
          {room.players.length} / {room.settings.maxPlayers}
        </span>
      </div>

      {/* Players List Container */}
      <div className="flex flex-col gap-1.5 sm:gap-2 overflow-y-auto custom-scrollbar flex-1 min-h-0 pr-1">
        {sortedPlayers.map((player, index) => {
          const isDrawer = room.currentDrawerId === player.id;
          const isSelf = player.id === currentUserId;
          const isLeader = index === 0 && player.score > 0;

          let cardStyle = 'bg-white border-indigo-950/30';
          if (player.hasGuessed) {
            cardStyle = 'bg-emerald-100 border-emerald-950 text-emerald-950';
          } else if (isDrawer) {
            cardStyle = 'bg-amber-100 border-amber-950 text-amber-950';
          }

          return (
            <div
              key={player.id}
              className={`border-sketch-xs p-1.5 sm:p-2 rounded-xl flex items-center justify-between shadow-sketch-sm transition-all ${cardStyle}`}>
              {/* Player Rank & Name */}
              <div className="flex items-center gap-1.5 sm:gap-2 min-w-0">
                <span className="text-xs font-sans text-indigo-950/50 font-bold shrink-0">#{index + 1}</span>
                {isLeader && <Crown className="w-3 h-3 sm:w-3.5 sm:h-3.5 text-amber-600 shrink-0" />}
                <span
                  className={`font-kalam font-bold text-xs sm:text-sm lg:text-base truncate ${isSelf ? 'underline decoration-indigo-600 font-extrabold' : ''}`}>
                  {player.username} {isSelf && '(You)'}
                </span>
              </div>

              {/* Player Score & Badges */}
              <div className="flex items-center gap-1 shrink-0">
                <span className="font-kalam font-extrabold text-[10px] sm:text-xs highlighter-yellow text-indigo-950 px-1 py-0.5 rounded">
                  {player.score} pts
                </span>

                {room.state === 'LOBBY' && player.isReady && (
                  <span title="Ready!">
                    <Check className="w-3.5 h-3.5 sm:w-4 sm:h-4 text-emerald-600 stroke-3" />
                  </span>
                )}

                {isDrawer && room.state === 'DRAWING' && (
                  <span title="Drawing Now!">
                    <Pencil className="w-3.5 h-3.5 sm:w-3.5 sm:h-3.5 text-amber-700 animate-bounce" />
                  </span>
                )}
              </div>
            </div>
          );
        })}
      </div>

      {/* Lobby Ready Toggle Button */}
      {room.state === 'LOBBY' && (
        <button
          type="button"
          onClick={onToggleReady}
          className={`w-full btn-sketch font-extrabold text-sm sm:text-base lg:text-xl py-1.5 sm:py-2.5 uppercase tracking-wide flex items-center justify-center gap-1.5 transition-all rounded-xl shrink-0 ${
            isReady
              ? 'bg-rose-500 hover:bg-rose-400 text-white shadow-sketch-rose'
              : 'bg-emerald-400 hover:bg-emerald-300 text-indigo-950 shadow-sketch-green'
          }`}>
          {isReady ? '❌ Cancel' : '👍 Ready!'}
        </button>
      )}
    </aside>
  );
};

export default PlayersList;
