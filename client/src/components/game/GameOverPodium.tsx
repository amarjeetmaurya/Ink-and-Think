import React from 'react';
import type { Player } from '../../types/game';

interface GameOverPodiumProps {
  players: Player[];
}

const medals = ['🥇', '🥈', '🥉'];
const podiumBgs = ['bg-amber-100 border-amber-950', 'bg-slate-100 border-slate-950', 'bg-orange-100 border-orange-950'];

export const GameOverPodium: React.FC<GameOverPodiumProps> = ({ players }) => {
  const sortedPlayers = [...players].sort((a, b) => b.score - a.score);
  const topThree = sortedPlayers.slice(0, 3);

  return (
    <div className="absolute inset-0 bg-[#fffdf7]/95 backdrop-blur-sm z-30 flex flex-col items-center justify-center gap-6 p-6 rounded-xl overflow-y-auto">
      <div className="text-center">
        <h2 className="font-caveat font-extrabold text-4xl sm:text-5xl text-amber-600 animate-bounce">🏆 PODIUM FINISH 🏆</h2>
        <p className="font-kalam text-base text-indigo-950/70">Great sketching everyone!</p>
      </div>

      <div className="flex flex-col gap-3 w-full max-w-md">
        {topThree.map((player, idx) => (
          <div
            key={player.id}
            className={`border-sketch p-3.5 ${podiumBgs[idx] || 'bg-amber-50'} text-indigo-950 flex items-center justify-between text-xl sm:text-2xl font-kalam font-bold shadow-sketch rounded-xl`}>
            <span className="flex items-center gap-2">
              <span className="text-2xl">{medals[idx]}</span>
              <span>{player.username}</span>
            </span>
            <span className="highlighter-yellow px-2 py-0.5 rounded text-lg sm:text-xl font-extrabold">{player.score} pts</span>
          </div>
        ))}
      </div>
    </div>
  );
};

export default GameOverPodium;
