import React, { useState, useEffect } from 'react';
import { useNavigate } from 'react-router';
import { SkribbleLogo } from '../components/common/SkribbleLogo';
import { SKIN_COLORS, EYE_STYLES, MOUTH_STYLES, HAT_STYLES, PEEKING_AVATARS } from '../constants/avatarConfig';
import type { LeaderboardEntry } from '../types/game';

// Helper to generate a random index
function getRandomIndex<T>(arr: T[]): number {
  return Math.floor(Math.random() * arr.length);
}

export const HomePage: React.FC = () => {
  const navigate = useNavigate();

  // Navigation / View step ('main' menu vs 'join' room step)
  const [viewMode, setViewMode] = useState<'main' | 'join'>('main');

  // State for input settings
  const [nickname, setNickname] = useState(() => localStorage.getItem('nickname') || '');
  const [roomCode, setRoomCode] = useState('');
  const [errorMsg, setErrorMsg] = useState('');
  const [leaderboard, setLeaderboard] = useState<LeaderboardEntry[]>([]);

  // Avatar Builder Indices
  const [skinIndex, setSkinIndex] = useState(() => {
    const saved = localStorage.getItem('avatar_skin');
    return saved !== null ? Number(saved) : getRandomIndex(SKIN_COLORS);
  });
  const [eyeIndex, setEyeIndex] = useState(() => {
    const saved = localStorage.getItem('avatar_eyes');
    return saved !== null ? Number(saved) : getRandomIndex(EYE_STYLES);
  });
  const [mouthIndex, setMouthIndex] = useState(() => {
    const saved = localStorage.getItem('avatar_mouth');
    return saved !== null ? Number(saved) : getRandomIndex(MOUTH_STYLES);
  });
  const [hatIndex, setHatIndex] = useState(() => {
    const saved = localStorage.getItem('avatar_hat');
    return saved !== null ? Number(saved) : getRandomIndex(HAT_STYLES);
  });

  // How to Play Carousel Slide
  const [carouselStep, setCarouselStep] = useState(0);

  // Randomize Avatar
  const randomizeAvatar = () => {
    setSkinIndex(getRandomIndex(SKIN_COLORS));
    setEyeIndex(getRandomIndex(EYE_STYLES));
    setMouthIndex(getRandomIndex(MOUTH_STYLES));
    setHatIndex(getRandomIndex(HAT_STYLES));
  };

  const saveProfile = () => {
    localStorage.setItem('nickname', nickname.trim());
    localStorage.setItem('avatar_skin', String(skinIndex));
    localStorage.setItem('avatar_eyes', String(eyeIndex));
    localStorage.setItem('avatar_mouth', String(mouthIndex));
    localStorage.setItem('avatar_hat', String(hatIndex));
  };

  // Fetch global rankings
  useEffect(() => {
    const fetchLeaderboard = async () => {
      try {
        const baseUrl = import.meta.env.VITE_BASE_URL || '';
        const res = await fetch(`${baseUrl}/api/leaderboard`);
        if (res.ok) {
          const data = await res.json();
          if (data.leaderboard) {
            setLeaderboard(data.leaderboard);
          }
        }
      } catch (err) {
        console.error('Error fetching leaderboard:', err);
      }
    };

    fetchLeaderboard();
  }, []);

  // 1. Play Now (Random / Public Room)
  const handlePlayNowRandom = async () => {
    if (!nickname.trim()) {
      setErrorMsg('✏️ Please enter a nickname first!');
      return;
    }
    setErrorMsg('');
    saveProfile();
    const baseUrl = import.meta.env.VITE_BASE_URL || '';

    try {
      const res = await fetch(`${baseUrl}/api/rooms`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' }
      });
      const data = await res.json();
      if (data.success && data.room) {
        navigate(`/game?room=${data.room.id}`);
      } else {
        setErrorMsg('❌ Failed to create or join public lobby.');
      }
    } catch (err) {
      console.error(err);
      setErrorMsg('❌ Failed to reach the server.');
    }
  };

  // 2. Click "Join Room" button on main view
  const handleGoToJoinRoom = () => {
    if (!nickname.trim()) {
      setErrorMsg('✏️ Please enter a nickname first!');
      return;
    }
    setErrorMsg('');
    saveProfile();
    setViewMode('join');
  };

  // 3. Confirm Join with Room Code
  const handleConfirmJoinRoom = async () => {
    if (!nickname.trim()) {
      setErrorMsg('✏️ Please enter a nickname first!');
      setViewMode('main');
      return;
    }

    if (!roomCode.trim()) {
      setErrorMsg('🔑 Please enter a 4-letter room code!');
      return;
    }

    setErrorMsg('');
    saveProfile();
    const baseUrl = import.meta.env.VITE_BASE_URL || '';
    const code = roomCode.trim().toUpperCase();

    try {
      const res = await fetch(`${baseUrl}/api/rooms/${code}`);
      if (!res.ok) {
        setErrorMsg('❌ Room code not found!');
        return;
      }
      const data = await res.json();
      if (!data.isJoinable) {
        setErrorMsg('⚠️ Room is already full or has started!');
        return;
      }
      navigate(`/game?room=${code}`);
    } catch (err) {
      console.error(err);
      setErrorMsg('❌ Failed to connect to server.');
    }
  };

  // 4. Create a Private Room
  const handleCreatePrivate = async () => {
    if (!nickname.trim()) {
      setErrorMsg('✏️ Please enter a nickname first!');
      return;
    }
    setErrorMsg('');
    saveProfile();
    const baseUrl = import.meta.env.VITE_BASE_URL || '';

    try {
      const res = await fetch(`${baseUrl}/api/rooms`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          maxRounds: 3,
          drawTime: 60,
          maxPlayers: 8
        })
      });
      const data = await res.json();
      if (data.success && data.room) {
        navigate(`/game?room=${data.room.id}`);
      } else {
        setErrorMsg('❌ Failed to generate private lobby.');
      }
    } catch (err) {
      console.error(err);
      setErrorMsg('❌ Server connection failure.');
    }
  };

  // Avatar Builder Component
  const renderAvatarBox = () => (
    <div className="bg-[#f6eedb] border-sketch rounded-xl p-4 flex items-center justify-between h-48 relative shadow-inner group">
      {/* Randomizer dice in top right corner */}
      <button
        type="button"
        onClick={randomizeAvatar}
        title="Randomize Avatar"
        className="btn-sketch absolute top-2.5 right-2.5 bg-amber-200 hover:bg-amber-300 text-indigo-950 p-2 rounded-lg cursor-pointer active:scale-95 z-20 shadow-sketch-sm">
        <svg
          xmlns="http://www.w3.org/2000/svg"
          className="w-5 h-5 transition-transform duration-300 hover:rotate-45"
          fill="none"
          viewBox="0 0 24 24"
          stroke="currentColor"
          strokeWidth={2.5}>
          <rect
            x="3"
            y="3"
            width="18"
            height="18"
            rx="2"
            ry="2"
          />
          <circle
            cx="8.5"
            cy="8.5"
            r="1.5"
            fill="currentColor"
          />
          <circle
            cx="15.5"
            cy="8.5"
            r="1.5"
            fill="currentColor"
          />
          <circle
            cx="15.5"
            cy="15.5"
            r="1.5"
            fill="currentColor"
          />
          <circle
            cx="8.5"
            cy="15.5"
            r="1.5"
            fill="currentColor"
          />
          <circle
            cx="12"
            cy="12"
            r="1.5"
            fill="currentColor"
          />
        </svg>
      </button>

      {/* Left arrow column */}
      <div className="flex flex-col gap-2.5 z-10">
        <button
          type="button"
          onClick={() => setEyeIndex((prev) => (prev - 1 + EYE_STYLES.length) % EYE_STYLES.length)}
          className="btn-sketch bg-white hover:bg-yellow-100 text-indigo-950 w-9 h-8 flex items-center justify-center font-bold text-lg rounded-lg"
          title="Change Eyes">
          &lt;
        </button>
        <button
          type="button"
          onClick={() => setMouthIndex((prev) => (prev - 1 + MOUTH_STYLES.length) % MOUTH_STYLES.length)}
          className="btn-sketch bg-white hover:bg-yellow-100 text-indigo-950 w-9 h-8 flex items-center justify-center font-bold text-lg rounded-lg"
          title="Change Mouth">
          &lt;
        </button>
        <button
          type="button"
          onClick={() => setHatIndex((prev) => (prev - 1 + HAT_STYLES.length) % HAT_STYLES.length)}
          className="btn-sketch bg-white hover:bg-yellow-100 text-indigo-950 w-9 h-8 flex items-center justify-center font-bold text-lg rounded-lg"
          title="Change Hat">
          &lt;
        </button>
      </div>

      {/* Center Avatar Preview Container */}
      <div className="flex-1 flex justify-center items-center h-full relative">
        <svg
          viewBox="0 0 120 120"
          className="w-32 h-32 drop-shadow-[4px_6px_0px_rgba(30,27,75,0.2)]">
          <ellipse
            cx="60"
            cy="67"
            rx="34"
            ry="31"
            fill="rgba(0,0,0,0.12)"
          />
          <ellipse
            cx="60"
            cy="65"
            rx="33"
            ry="30"
            fill={SKIN_COLORS[skinIndex]}
            stroke="#1e1b4b"
            strokeWidth="4.5"
          />
          {HAT_STYLES[hatIndex].element}
          {EYE_STYLES[eyeIndex].element}
          {MOUTH_STYLES[mouthIndex].element}
        </svg>
      </div>

      {/* Right arrow column */}
      <div className="flex flex-col gap-2.5 z-10">
        <button
          type="button"
          onClick={() => setEyeIndex((prev) => (prev + 1) % EYE_STYLES.length)}
          className="btn-sketch bg-white hover:bg-yellow-100 text-indigo-950 w-9 h-8 flex items-center justify-center font-bold text-lg rounded-lg"
          title="Change Eyes">
          &gt;
        </button>
        <button
          type="button"
          onClick={() => setMouthIndex((prev) => (prev + 1) % MOUTH_STYLES.length)}
          className="btn-sketch bg-white hover:bg-yellow-100 text-indigo-950 w-9 h-8 flex items-center justify-center font-bold text-lg rounded-lg"
          title="Change Mouth">
          &gt;
        </button>
        <button
          type="button"
          onClick={() => setHatIndex((prev) => (prev + 1) % HAT_STYLES.length)}
          className="btn-sketch bg-white hover:bg-yellow-100 text-indigo-950 w-9 h-8 flex items-center justify-center font-bold text-lg rounded-lg"
          title="Change Hat">
          &gt;
        </button>
      </div>

      {/* Skin color change controls at bottom center */}
      <div className="absolute bottom-1.5 left-1/2 -translate-x-1/2 flex items-center gap-2">
        <button
          type="button"
          onClick={() => setSkinIndex((prev) => (prev - 1 + SKIN_COLORS.length) % SKIN_COLORS.length)}
          className="btn-sketch bg-white hover:bg-yellow-100 text-indigo-950 px-2 py-0.5 text-xs font-bold rounded"
          title="Previous Color">
          &lt;
        </button>
        <span className="text-xs font-kalam font-extrabold text-indigo-950 uppercase tracking-wide highlighter-yellow px-1">Skin Color</span>
        <button
          type="button"
          onClick={() => setSkinIndex((prev) => (prev + 1) % SKIN_COLORS.length)}
          className="btn-sketch bg-white hover:bg-yellow-100 text-indigo-950 px-2 py-0.5 text-xs font-bold rounded"
          title="Next Color">
          &gt;
        </button>
      </div>
    </div>
  );

  return (
    <div className="min-h-screen bg-paper-grid text-[#1e1b4b] flex flex-col items-center justify-between font-patrick relative pb-8">
      {/* Header section with bouncing logo */}
      <header className="sticky top-0 z-50 bg-[#fffdf7] border-b-4 border-[#1e1b4b] shadow-sketch-sm w-full flex flex-col items-center py-4">
        <SkribbleLogo textSize={4} />
        <div className="inline-block mt-2 font-kalam text-base sm:text-lg font-bold text-indigo-900 highlighter-yellow -rotate-1 shadow-sm px-3 py-1">
          ✏️ The Hand-Drawn Skribbl & Guessing Game!
        </div>
      </header>

      {/* Main Container Card Area */}
      <main className="w-full flex-1 flex flex-col items-center justify-center gap-8 sm:gap-10 px-4 max-w-6xl">
        <div className="w-full flex justify-center">
          {/* Peeking Avatars & Main Card wrapper */}
          <div className="relative w-full max-w-md mt-6">
            {/* Masking tape stickers holding down the main card */}
            <div className="tape-sticker tape-top-left" />
            <div className="tape-sticker tape-top-right" />

            {/* Peeking characters behind the card */}
            <div className="absolute top-0 left-1/2 -translate-x-1/2 -translate-y-7 flex justify-center items-end h-8 overflow-visible z-0 pointer-events-none select-none">
              {PEEKING_AVATARS.map((item, idx) => (
                <div
                  key={idx}
                  className={`w-9 h-9 rounded-t-full border-t-2 border-x-2 border-[#1e1b4b] shadow-inner transition-transform duration-300 hover:-translate-y-2 flex items-center justify-center ${item.rot} ${item.offset}`}
                  style={{ backgroundColor: item.bg }}>
                  <svg
                    viewBox="0 0 120 120"
                    className="w-8 h-8">
                    {EYE_STYLES[item.eyes].element}
                    {MOUTH_STYLES[item.mouth].element}
                  </svg>
                </div>
              ))}
            </div>

            {/* Central sketch pad panel */}
            <div className="bg-[#fffdf7] border-sketch-lg shadow-sketch-lg p-5 sm:p-6 rounded-2xl flex flex-col gap-4 sm:gap-5 relative z-10">
              {/* Card Title Banner */}
              <div className="text-center font-caveat font-extrabold text-2xl sm:text-3xl text-indigo-950 border-b-2 border-dashed border-indigo-900/30 pb-2">
                🎨 Sketch Your Avatar & Join!
              </div>

              {/* Error message slot */}
              {errorMsg && (
                <div className="bg-rose-100 border-sketch-sm text-rose-900 px-3 py-2 text-center text-sm font-kalam font-bold wobbly-shake rounded-xl">
                  {errorMsg}
                </div>
              )}

              {/* VIEW 1: Main Menu (Name + Avatar + 3 Buttons) */}
              {viewMode === 'main' ? (
                <>
                  {/* Nickname Input */}
                  <div className="flex flex-col gap-1">
                    <label
                      htmlFor="player-nickname"
                      className="text-sm font-kalam font-bold text-indigo-950 uppercase tracking-wider">
                      Player Name:
                    </label>
                    <input
                      id="player-nickname"
                      type="text"
                      maxLength={12}
                      value={nickname}
                      onChange={(e) => setNickname(e.target.value)}
                      placeholder="Enter your nickname..."
                      className="bg-[#fcf9f2] border-sketch px-4 py-2 text-indigo-950 font-kalam font-bold text-lg sm:text-xl placeholder-indigo-900/40 shadow-sketch-sm focus:outline-none focus:ring-2 focus:ring-indigo-600 transition-all text-center rounded-xl"
                    />
                  </div>

                  {/* Avatar Customizer */}
                  {renderAvatarBox()}

                  {/* 3 Main Action Buttons */}
                  <div className="flex flex-col gap-2.5 mt-1">
                    <button
                      type="button"
                      onClick={handlePlayNowRandom}
                      className="btn-sketch bg-emerald-400 hover:bg-emerald-300 text-indigo-950 font-kalam font-extrabold text-xl sm:text-2xl py-3 shadow-sketch-green uppercase tracking-wider flex justify-center items-center gap-2 rounded-xl">
                      <span>✏️</span> PLAY NOW!
                    </button>

                    <button
                      type="button"
                      onClick={handleGoToJoinRoom}
                      className="btn-sketch bg-amber-300 hover:bg-amber-200 text-indigo-950 font-kalam font-extrabold text-lg sm:text-xl py-2.5 shadow-sketch-sm tracking-wide rounded-xl flex justify-center items-center gap-2">
                      <span>🚪</span> Join Room
                    </button>

                    <button
                      type="button"
                      onClick={handleCreatePrivate}
                      className="btn-sketch bg-indigo-500 hover:bg-indigo-400 text-white font-kalam font-bold text-base sm:text-lg py-2 shadow-sketch-indigo tracking-wide rounded-xl">
                      🔒 Create a Room
                    </button>
                  </div>
                </>
              ) : (
                /* VIEW 2: Join Room Step (Badge + Avatar + Room Code + Play Now & Back) */
                <>
                  {/* Active Nickname Badge */}
                  <div className="flex items-center justify-between px-3.5 py-2 bg-amber-100/80 border-sketch-sm rounded-xl font-kalam text-sm text-indigo-950">
                    <span>
                      Playing as: <strong className="font-extrabold text-indigo-900 text-base">{nickname}</strong>
                    </span>
                    <button
                      type="button"
                      onClick={() => {
                        setErrorMsg('');
                        setViewMode('main');
                      }}
                      className="text-xs text-indigo-700 hover:text-indigo-950 underline font-bold cursor-pointer">
                      Edit Name
                    </button>
                  </div>

                  {/* Avatar Customizer */}
                  {renderAvatarBox()}

                  {/* Room Code Input */}
                  <div className="flex flex-col gap-1">
                    <label
                      htmlFor="room-code-input"
                      className="text-sm font-kalam font-bold text-indigo-950 uppercase tracking-wider">
                      Enter Room Code:
                    </label>
                    <input
                      id="room-code-input"
                      type="text"
                      maxLength={6}
                      autoFocus
                      value={roomCode}
                      onChange={(e) => setRoomCode(e.target.value.toUpperCase())}
                      placeholder="e.g. A8G3"
                      className="bg-[#fcf9f2] border-sketch px-4 py-2 text-indigo-950 font-kalam font-bold text-lg sm:text-xl placeholder-indigo-900/40 shadow-sketch-sm focus:outline-none focus:ring-2 focus:ring-indigo-600 transition-all text-center rounded-xl uppercase"
                    />
                  </div>

                  {/* Join Actions */}
                  <div className="flex flex-col gap-2.5 mt-1">
                    <button
                      type="button"
                      onClick={handleConfirmJoinRoom}
                      className="btn-sketch bg-emerald-400 hover:bg-emerald-300 text-indigo-950 font-kalam font-extrabold text-xl sm:text-2xl py-3 shadow-sketch-green uppercase tracking-wider flex justify-center items-center gap-2 rounded-xl">
                      <span>🚀</span> PLAY NOW!
                    </button>

                    <button
                      type="button"
                      onClick={() => {
                        setErrorMsg('');
                        setViewMode('main');
                      }}
                      className="btn-sketch bg-slate-100 hover:bg-slate-200 text-indigo-950 font-kalam font-bold text-base py-2 rounded-xl">
                      ← Back
                    </button>
                  </div>
                </>
              )}
            </div>
          </div>
        </div>

        {/* Info Grid (About, Hall of Fame, How to Play) */}
        <div className="w-full grid grid-cols-1 md:grid-cols-3 gap-6 mt-4">
          {/* About Section - Yellow Sticky Note */}
          <div className="sticky-note-yellow p-5 flex flex-col gap-3 shadow-sketch-lg -rotate-1 relative rounded-2xl">
            <div
              className="tape-sticker tape-top-left"
              style={{ width: '70px', height: '20px' }}
            />
            <div className="flex items-center gap-2 border-b-2 border-dashed border-indigo-950/30 pb-2">
              <span className="text-2xl">📌</span>
              <h2 className="font-caveat text-3xl font-extrabold text-indigo-950">About Ink & Think</h2>
            </div>
            <div className="text-indigo-950 font-patrick text-lg leading-relaxed flex flex-col gap-2">
              <p>
                <strong className="highlighter-pink">Ink & Think</strong> is a fun online multiplayer drawing and guessing game!
              </p>
              <p>Each round, one player draws a chosen word while everyone else scribbles their guesses to score points.</p>
              <p className="font-bold font-kalam text-indigo-900 mt-1">🏆 Highest score at the end wins! Have fun doodling!</p>
            </div>
          </div>

          {/* Leaderboard Section - Lined Notebook Sheet */}
          <div className="bg-ruled-paper border-sketch p-5 flex flex-col gap-3 shadow-sketch-lg rotate-1 relative rounded-2xl">
            <div
              className="tape-sticker tape-top-right"
              style={{ width: '70px', height: '20px' }}
            />
            <div className="flex items-center gap-2 border-b-2 border-indigo-950/30 pb-2">
              <span className="text-2xl">🏆</span>
              <h2 className="font-caveat text-3xl font-extrabold text-indigo-950">Hall of Fame</h2>
            </div>
            <div className="custom-scrollbar overflow-y-auto max-h-60 pr-2 text-indigo-950 font-patrick text-lg flex flex-col gap-2">
              {leaderboard.length === 0 ? (
                <div className="text-center font-kalam text-indigo-900/40 italic py-8">No high scores yet. Draw the first score!</div>
              ) : (
                leaderboard.map((entry, idx) => (
                  <div
                    key={idx}
                    className="flex justify-between items-baseline border-b border-indigo-900/10 pb-0.5 font-kalam font-bold text-sm">
                    <span className="text-indigo-950 flex items-center gap-1.5 truncate mr-2">
                      <span className="text-xs text-indigo-900/60 font-bold shrink-0">#{idx + 1}</span>
                      <span className="truncate">{entry.username}</span>
                    </span>
                    <span className="highlighter-yellow text-indigo-950 px-2 py-0.5 rounded text-xs shrink-0">{entry.score} pts</span>
                  </div>
                ))
              )}
            </div>
          </div>

          {/* Interactive How to Play Section - Pink Sticky Note */}
          <div className="sticky-note-pink p-5 flex flex-col justify-between gap-3 shadow-sketch-lg rotate-[-0.5deg] relative rounded-2xl">
            <div
              className="tape-sticker tape-top-left"
              style={{ width: '70px', height: '20px' }}
            />
            <div className="flex items-center gap-2 border-b-2 border-dashed border-indigo-950/30 pb-2">
              <span className="text-2xl">💡</span>
              <h2 className="font-caveat text-3xl font-extrabold text-indigo-950">How to Play</h2>
            </div>

            {/* Carousel Content */}
            <div className="flex-1 flex flex-col justify-center items-center text-center py-2 h-44">
              {carouselStep === 0 && (
                <div className="flex flex-col items-center gap-2 animate-fadeIn">
                  <span className="font-kalam text-xs uppercase font-extrabold highlighter-yellow text-indigo-950 px-2 py-0.5">Step 1</span>
                  <div className="font-caveat text-2xl font-black text-indigo-950">1. Choose a Secret Word!</div>
                  <div className="flex gap-2 my-1">
                    <span className="btn-sketch bg-white px-2.5 py-1 text-xs opacity-60 rounded-lg">Apple</span>
                    <span className="btn-sketch bg-yellow-200 px-2.5 py-1 text-xs text-rose-700 rounded-lg">House ✏️</span>
                    <span className="btn-sketch bg-white px-2.5 py-1 text-xs opacity-60 rounded-lg">Water</span>
                  </div>
                  <p className="text-indigo-950 text-base leading-snug max-w-xs">When it's your turn, pick 1 of 3 secret words to sketch!</p>
                </div>
              )}

              {carouselStep === 1 && (
                <div className="flex flex-col items-center gap-2 animate-fadeIn">
                  <span className="font-kalam text-xs uppercase font-extrabold highlighter-yellow text-indigo-950 px-2 py-0.5">Step 2</span>
                  <div className="font-caveat text-2xl font-black text-indigo-950">2. Draw the Word!</div>
                  <div className="w-20 h-14 bg-white border-sketch-sm rounded-lg flex items-center justify-center my-1">
                    <svg
                      viewBox="0 0 100 100"
                      className="w-10 h-10 text-indigo-900 stroke-current"
                      fill="none"
                      strokeWidth="6"
                      strokeLinecap="round"
                      strokeLinejoin="round">
                      <path d="M 20,80 L 20,50 L 50,20 L 80,50 L 80,80 Z" />
                      <path d="M 40,80 L 40,60 L 60,60 L 60,80" />
                    </svg>
                  </div>
                  <p className="text-indigo-950 text-base leading-snug max-w-xs">Draw your chosen word. No letters or numbers allowed!</p>
                </div>
              )}

              {carouselStep === 2 && (
                <div className="flex flex-col items-center gap-2 animate-fadeIn">
                  <span className="font-kalam text-xs uppercase font-extrabold highlighter-yellow text-indigo-950 px-2 py-0.5">Step 3</span>
                  <div className="font-caveat text-2xl font-black text-indigo-950">3. Guess Fast!</div>
                  <div className="flex flex-col gap-1 w-36 bg-white border-sketch-sm p-1.5 rounded-lg font-kalam text-xs text-left">
                    <div className="text-rose-600">User2: home?</div>
                    <div className="text-emerald-700 font-bold bg-emerald-100 px-1 rounded">User1 guessed it! 🎉</div>
                  </div>
                  <p className="text-indigo-950 text-base leading-snug max-w-xs">
                    Type your guesses into the chat box! Faster guesses score more points.
                  </p>
                </div>
              )}
            </div>

            {/* Navigation Dots */}
            <div className="flex justify-center items-center gap-2 pt-1">
              {[0, 1, 2].map((idx) => (
                <button
                  key={idx}
                  type="button"
                  onClick={() => setCarouselStep(idx)}
                  className={`w-4 h-4 rounded-full border-2 border-[#1e1b4b] cursor-pointer transition-all duration-200 ${
                    carouselStep === idx ? 'bg-indigo-900 scale-110 shadow-sm' : 'bg-white hover:bg-yellow-200'
                  }`}
                  title={`Go to step ${idx + 1}`}
                />
              ))}
            </div>
          </div>
        </div>
      </main>

      {/* Footer */}
      <footer className="w-full mt-10 text-center font-kalam text-sm text-indigo-950/70 border-t-2 border-dashed border-indigo-950/20 pt-4">
        <div className="flex flex-wrap justify-center gap-4 font-bold text-indigo-900">
          <a
            href="#about"
            className="hover:underline">
            About
          </a>
          <span>•</span>
          <a
            href="#rules"
            className="hover:underline">
            How to Play
          </a>
          <span>•</span>
          <a
            href="#leaderboard"
            className="hover:underline">
            Hall of Fame
          </a>
        </div>
        <p className="text-xs text-indigo-900/60 mt-1 max-w-md mx-auto">Ink & Think — Hand-crafted with ✏️ ink, paper, and code.</p>
      </footer>
    </div>
  );
};

export default HomePage;
