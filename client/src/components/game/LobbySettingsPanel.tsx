import React, { useState } from 'react';
import { Copy, Check, Link, Crown, Clock, Users, Sparkles, BookOpen, CheckCircle2 } from 'lucide-react';
import type { Room, GameSettings } from '../../types/game';

interface LobbySettingsPanelProps {
  room: Room;
  currentUserId: string;
  onUpdateSettings: (settings: Partial<GameSettings>, announce?: boolean) => void;
}

const ROUND_OPTIONS = [2, 3, 4, 5, 6, 7, 8, 9, 10];
const DRAW_TIME_OPTIONS = [30, 45, 60, 75, 80, 90, 100, 120, 150, 180];
const MAX_PLAYERS_OPTIONS = [2, 3, 4, 5, 6, 8, 10, 12, 16, 20];

export const LobbySettingsPanel: React.FC<LobbySettingsPanelProps> = ({
  room,
  currentUserId,
  onUpdateSettings,
}) => {
  const isHost = room.hostId ? room.hostId === currentUserId : room.players[0]?.id === currentUserId;
  const hostPlayer = room.players.find((p) => p.id === (room.hostId || room.players[0]?.id));
  const hostName = hostPlayer ? hostPlayer.username : 'Host';

  // Synchronize custom words text with server room state
  const serverWordsText = (room.settings.customWords || []).join(', ');
  const [customWordsText, setCustomWordsText] = useState(serverWordsText);
  const [prevServerWords, setPrevServerWords] = useState(serverWordsText);

  if (serverWordsText !== prevServerWords) {
    setPrevServerWords(serverWordsText);
    setCustomWordsText(serverWordsText);
  }

  // Copy feedback states
  const [copiedId, setCopiedId] = useState(false);
  const [copiedLink, setCopiedLink] = useState(false);
  const [saveSuccess, setSaveSuccess] = useState(false);

  const handleCopyId = async () => {
    try {
      await navigator.clipboard.writeText(room.id);
      setCopiedId(true);
      setTimeout(() => setCopiedId(false), 2000);
    } catch (err) {
      console.error('Failed to copy room id:', err);
    }
  };

  const handleCopyLink = async () => {
    try {
      const inviteUrl = `${window.location.origin}/game?room=${room.id}`;
      await navigator.clipboard.writeText(inviteUrl);
      setCopiedLink(true);
      setTimeout(() => setCopiedLink(false), 2000);
    } catch (err) {
      console.error('Failed to copy invite link:', err);
    }
  };

  const handleSaveSettings = (e?: React.FormEvent) => {
    if (e) e.preventDefault();
    if (!isHost) return;

    const words = customWordsText
      .split(',')
      .map((w) => w.trim().toLowerCase())
      .filter((w) => w.length >= 2);

    onUpdateSettings(
      {
        maxRounds: room.settings.maxRounds,
        drawTime: room.settings.drawTime,
        maxPlayers: room.settings.maxPlayers,
        customWords: words,
        customWordsOnly: room.settings.customWordsOnly ?? false,
      },
      true // Announce once in chat
    );

    setSaveSuccess(true);
    setTimeout(() => setSaveSuccess(false), 2500);
  };

  const customWordsCount = (room.settings.customWords || []).length;
  const draftWordsCount = customWordsText
    .split(',')
    .map((w) => w.trim())
    .filter((w) => w.length >= 2).length;

  return (
    <div className="w-full h-full flex flex-col bg-[#fffdf7] border-sketch shadow-sketch p-3 sm:p-5 rounded-xl sm:rounded-2xl overflow-y-auto custom-scrollbar relative select-none">
      {/* Top Tape Sticker */}
      <div
        className="tape-sticker tape-top-left"
        style={{ left: 'calc(50% - 50px)', width: '100px', height: '22px' }}
      />

      {/* Header Banner: Title, Room Code & Quick Copy */}
      <div className="flex flex-col sm:flex-row items-center justify-between gap-3 border-b border-indigo-950/15 pb-3 mt-1">
        <div className="flex items-center gap-2">
          <span className="text-2xl sm:text-3xl">🎨</span>
          <div>
            <h2 className="font-caveat font-extrabold text-2xl sm:text-3xl text-indigo-950 leading-none">
              Game Lobby
            </h2>
            <p className="font-kalam text-xs sm:text-sm text-indigo-900/60 font-bold">
              {isHost ? 'Customize your match rules below:' : `Waiting for host ${hostName} to start the game:`}
            </p>
          </div>
        </div>

        {/* Room Code Badge with Copy Buttons */}
        <div className="flex items-center gap-1.5 sm:gap-2 shrink-0">
          <div className="highlighter-yellow font-kalam font-extrabold text-sm sm:text-base px-2.5 py-1 rounded-lg -rotate-1 border border-indigo-950/15 shadow-xs flex items-center gap-1">
            <span className="text-xs text-indigo-950/60 font-bold">ROOM:</span>
            <span className="tracking-widest text-indigo-950">{room.id}</span>
          </div>

          <button
            type="button"
            onClick={handleCopyId}
            className={`px-2.5 py-1 text-xs font-kalam font-bold rounded-lg border transition-all cursor-pointer flex items-center gap-1 shadow-xs ${
              copiedId
                ? 'bg-emerald-200 border-emerald-500 text-emerald-950'
                : 'bg-white border-indigo-950/15 hover:bg-amber-50 text-indigo-950'
            }`}
            title="Copy 4-letter Room Code"
          >
            {copiedId ? (
              <>
                <Check className="w-3.5 h-3.5 text-emerald-800 stroke-3" />
                <span>Copied!</span>
              </>
            ) : (
              <>
                <Copy className="w-3.5 h-3.5 text-indigo-950/70" />
                <span>Copy Code</span>
              </>
            )}
          </button>

          <button
            type="button"
            onClick={handleCopyLink}
            className={`px-2.5 py-1 text-xs font-kalam font-bold rounded-lg border transition-all cursor-pointer flex items-center gap-1 shadow-xs ${
              copiedLink
                ? 'bg-emerald-200 border-emerald-500 text-emerald-950'
                : 'bg-indigo-600 border-indigo-700 hover:bg-indigo-500 text-white'
            }`}
            title="Copy Shareable Invite Link"
          >
            {copiedLink ? (
              <>
                <Check className="w-3.5 h-3.5 text-emerald-950 stroke-3" />
                <span>Link Copied!</span>
              </>
            ) : (
              <>
                <Link className="w-3.5 h-3.5" />
                <span>Invite Link</span>
              </>
            )}
          </button>
        </div>
      </div>

      {/* --------------------------------------------------------------------- */}
      {/* HOST VIEW: Editable Settings with clean, subtle borders */}
      {/* --------------------------------------------------------------------- */}
      {isHost ? (
        <form onSubmit={handleSaveSettings} className="flex flex-col gap-3 mt-3 flex-1">
          {/* Host Status Badge */}
          <div className="bg-amber-50/80 border border-amber-900/15 px-3 py-1.5 rounded-xl font-kalam text-xs sm:text-sm text-indigo-950 flex items-center justify-between">
            <span className="flex items-center gap-1.5 font-bold">
              <Crown className="w-4 h-4 text-amber-600" />
              <span>
                You are the <strong className="text-amber-800">Room Host</strong>. Adjust match options and save when ready:
              </span>
            </span>
            {saveSuccess && (
              <span className="text-emerald-700 font-extrabold flex items-center gap-1">
                <CheckCircle2 className="w-3.5 h-3.5 text-emerald-600" />
                Settings saved!
              </span>
            )}
          </div>

          {/* Three Options Grid */}
          <div className="grid grid-cols-1 sm:grid-cols-3 gap-2.5">
            {/* Rounds */}
            <div className="bg-[#fcfaf5] border border-indigo-950/10 p-2.5 rounded-xl flex flex-col gap-1 shadow-xs">
              <label
                htmlFor="setting-rounds"
                className="font-kalam font-bold text-xs text-indigo-950 flex items-center gap-1"
              >
                <BookOpen className="w-3.5 h-3.5 text-indigo-700" />
                <span>Rounds</span>
              </label>
              <select
                id="setting-rounds"
                value={room.settings.maxRounds}
                onChange={(e) => {
                  onUpdateSettings({ maxRounds: Number(e.target.value) });
                }}
                className="bg-white border border-indigo-950/15 px-2.5 py-1.5 rounded-lg font-kalam font-extrabold text-sm text-indigo-950 focus:outline-none focus:ring-1 focus:ring-indigo-600 cursor-pointer"
              >
                {ROUND_OPTIONS.map((r) => (
                  <option key={r} value={r}>
                    {r} Rounds
                  </option>
                ))}
              </select>
              <span className="text-[11px] font-patrick text-indigo-900/50">
                Turns per player
              </span>
            </div>

            {/* Draw Time */}
            <div className="bg-[#fcfaf5] border border-indigo-950/10 p-2.5 rounded-xl flex flex-col gap-1 shadow-xs">
              <label
                htmlFor="setting-draw-time"
                className="font-kalam font-bold text-xs text-indigo-950 flex items-center gap-1"
              >
                <Clock className="w-3.5 h-3.5 text-indigo-700" />
                <span>Draw Time</span>
              </label>
              <select
                id="setting-draw-time"
                value={room.settings.drawTime}
                onChange={(e) => {
                  onUpdateSettings({ drawTime: Number(e.target.value) });
                }}
                className="bg-white border border-indigo-950/15 px-2.5 py-1.5 rounded-lg font-kalam font-extrabold text-sm text-indigo-950 focus:outline-none focus:ring-1 focus:ring-indigo-600 cursor-pointer"
              >
                {DRAW_TIME_OPTIONS.map((t) => (
                  <option key={t} value={t}>
                    {t} Seconds
                  </option>
                ))}
              </select>
              <span className="text-[11px] font-patrick text-indigo-900/50">
                Time to sketch & guess
              </span>
            </div>

            {/* Max Players */}
            <div className="bg-[#fcfaf5] border border-indigo-950/10 p-2.5 rounded-xl flex flex-col gap-1 shadow-xs">
              <label
                htmlFor="setting-max-players"
                className="font-kalam font-bold text-xs text-indigo-950 flex items-center gap-1"
              >
                <Users className="w-3.5 h-3.5 text-indigo-700" />
                <span>Max Players</span>
              </label>
              <select
                id="setting-max-players"
                value={room.settings.maxPlayers}
                onChange={(e) => {
                  onUpdateSettings({ maxPlayers: Number(e.target.value) });
                }}
                className="bg-white border border-indigo-950/15 px-2.5 py-1.5 rounded-lg font-kalam font-extrabold text-sm text-indigo-950 focus:outline-none focus:ring-1 focus:ring-indigo-600 cursor-pointer"
              >
                {MAX_PLAYERS_OPTIONS.map((p) => (
                  <option key={p} value={p}>
                    {p} Players
                  </option>
                ))}
              </select>
              <span className="text-[11px] font-patrick text-indigo-900/50">
                Room capacity limit
              </span>
            </div>
          </div>

          {/* Custom Words Box */}
          <div className="bg-[#fcfaf5] border border-indigo-950/10 p-3 rounded-xl flex flex-col gap-2 shadow-xs">
            <div className="flex items-center justify-between">
              <label
                htmlFor="setting-custom-words"
                className="font-kalam font-bold text-xs text-indigo-950 flex items-center gap-1.5"
              >
                <Sparkles className="w-4 h-4 text-amber-600" />
                <span>Custom Words (Optional):</span>
              </label>
              <span className="font-kalam text-xs font-bold text-indigo-900/70 bg-amber-100 px-2 py-0.5 rounded-md border border-amber-900/10">
                {draftWordsCount} custom {draftWordsCount === 1 ? 'word' : 'words'}
              </span>
            </div>

            <textarea
              id="setting-custom-words"
              rows={2}
              value={customWordsText}
              onChange={(e) => setCustomWordsText(e.target.value)}
              placeholder="Enter words separated by commas (e.g. pikachu, microwave, skateboard)..."
              className="w-full bg-white border border-indigo-950/15 p-2 rounded-lg font-kalam text-xs sm:text-sm text-indigo-950 placeholder-indigo-900/40 focus:outline-none focus:ring-1 focus:ring-indigo-600 resize-none"
            />

            <label className="flex items-center gap-2 font-kalam text-xs text-indigo-950 font-bold cursor-pointer pt-0.5">
              <input
                type="checkbox"
                checked={room.settings.customWordsOnly ?? false}
                onChange={(e) => {
                  onUpdateSettings({ customWordsOnly: e.target.checked });
                }}
                className="w-3.5 h-3.5 accent-indigo-600 rounded cursor-pointer"
              />
              <span>Use custom words exclusively (no standard words)</span>
            </label>
          </div>

          {/* Save & Waiting Row */}
          <div className="mt-auto pt-2 flex flex-col sm:flex-row items-center justify-between gap-2 border-t border-indigo-950/10 font-kalam text-xs">
            <div className="text-indigo-950/80">
              {room.players.length < 2 ? (
                <span className="text-amber-700 font-bold">
                  ⚠️ Need 2+ players! Share room code to invite friends.
                </span>
              ) : (
                <span className="text-emerald-800 font-bold">
                  👍 Players must click "Ready!" on the left sidebar to start.
                </span>
              )}
            </div>

            <button
              type="submit"
              className="btn-sketch bg-emerald-400 hover:bg-emerald-300 text-indigo-950 font-kalam font-extrabold text-sm px-4 py-1.5 rounded-xl shadow-sketch-green flex items-center gap-1.5 cursor-pointer shrink-0"
            >
              <span>💾</span>
              <span>Save Room Settings</span>
            </button>
          </div>
        </form>
      ) : (
        /* --------------------------------------------------------------------- */
        /* GUEST / NON-HOST VIEW: Clean Game Preview Card (No editable form)     */
        /* --------------------------------------------------------------------- */
        <div className="flex flex-col gap-4 mt-4 flex-1 justify-between">
          {/* Host Info Banner */}
          <div className="bg-amber-50/90 border border-amber-900/15 p-3 rounded-xl flex items-center gap-3 shadow-xs">
            <div className="w-10 h-10 rounded-full bg-amber-200/80 flex items-center justify-center text-xl shrink-0">
              👑
            </div>
            <div>
              <div className="font-kalam font-bold text-sm text-indigo-950">
                Hosted by <span className="font-extrabold text-amber-900 underline">{hostName}</span>
              </div>
              <p className="font-patrick text-xs text-indigo-900/60 leading-tight">
                The host is configuring the room. Check out the match rules below!
              </p>
            </div>
          </div>

          {/* Game Rules Summary Badges */}
          <div className="grid grid-cols-2 sm:grid-cols-4 gap-2.5">
            <div className="bg-[#fcfaf5] border border-indigo-950/10 p-3 rounded-xl flex flex-col items-center text-center shadow-xs">
              <BookOpen className="w-5 h-5 text-indigo-700 mb-1" />
              <span className="font-kalam font-extrabold text-base text-indigo-950">
                {room.settings.maxRounds} Rounds
              </span>
              <span className="font-patrick text-[11px] text-indigo-900/50">Total match turns</span>
            </div>

            <div className="bg-[#fcfaf5] border border-indigo-950/10 p-3 rounded-xl flex flex-col items-center text-center shadow-xs">
              <Clock className="w-5 h-5 text-indigo-700 mb-1" />
              <span className="font-kalam font-extrabold text-base text-indigo-950">
                {room.settings.drawTime}s Draw
              </span>
              <span className="font-patrick text-[11px] text-indigo-900/50">Seconds per sketch</span>
            </div>

            <div className="bg-[#fcfaf5] border border-indigo-950/10 p-3 rounded-xl flex flex-col items-center text-center shadow-xs">
              <Users className="w-5 h-5 text-indigo-700 mb-1" />
              <span className="font-kalam font-extrabold text-base text-indigo-950">
                Max {room.settings.maxPlayers}
              </span>
              <span className="font-patrick text-[11px] text-indigo-900/50">Player capacity</span>
            </div>

            <div className="bg-[#fcfaf5] border border-indigo-950/10 p-3 rounded-xl flex flex-col items-center text-center shadow-xs">
              <Sparkles className="w-5 h-5 text-amber-600 mb-1" />
              <span className="font-kalam font-extrabold text-base text-indigo-950">
                {customWordsCount > 0
                  ? `${customWordsCount} Custom`
                  : 'Standard'}
              </span>
              <span className="font-patrick text-[11px] text-indigo-900/50">
                {customWordsCount > 0
                  ? room.settings.customWordsOnly
                    ? 'Exclusive deck'
                    : 'Mixed deck'
                  : 'Word dictionary'}
              </span>
            </div>
          </div>

          {/* Waiting Doodle & Instructions */}
          <div className="bg-[#fffdf7] border border-dashed border-indigo-950/20 p-4 rounded-xl flex flex-col items-center justify-center text-center gap-2 my-auto">
            <div className="text-3xl animate-bounce">✏️</div>
            <p className="font-kalam font-bold text-sm sm:text-base text-indigo-950 max-w-md">
              {room.players.length < 2 ? (
                <span>
                  Waiting for at least <strong>2 players</strong> to join before starting!
                </span>
              ) : (
                <span>
                  Click <strong className="text-emerald-700 bg-emerald-100 px-1.5 py-0.5 rounded">👍 Ready!</strong> on the left sidebar to let the host know you're ready!
                </span>
              )}
            </p>
          </div>

          {/* Bottom Info Bar */}
          <div className="mt-auto pt-2 flex items-center justify-between border-t border-indigo-950/10 font-kalam text-xs text-indigo-900/70">
            <span>
              Players in lobby: <strong>{room.players.length}</strong> / {room.settings.maxPlayers}
            </span>
            <span className="highlighter-yellow px-2 py-0.5 rounded text-indigo-950 font-bold text-xs">
              Waiting for match start...
            </span>
          </div>
        </div>
      )}
    </div>
  );
};

export default LobbySettingsPanel;
