import React, { useRef, useEffect, type KeyboardEvent } from 'react';
import { Send } from 'lucide-react';
import type { ChatMessage, Room } from '../../types/game';

interface ChatPanelProps {
  room: Room;
  messages: ChatMessage[];
  chatInput: string;
  setChatInput: (val: string) => void;
  onSendMessage: () => void;
  currentUserId: string;
}

export const ChatPanel: React.FC<ChatPanelProps> = ({ room, messages, chatInput, setChatInput, onSendMessage, currentUserId }) => {
  const messagesEndRef = useRef<HTMLDivElement | null>(null);
  const inputRef = useRef<HTMLInputElement | null>(null);
  const currentPlayer = room.players.find((p) => p.id === currentUserId);
  const isGuesser = room.state === 'DRAWING' && !currentPlayer?.hasGuessed && room.currentDrawerId !== currentUserId;
  const hasGuessed = currentPlayer?.hasGuessed ?? false;

  // Auto-scroll chat panel to bottom when messages update
  useEffect(() => {
    messagesEndRef.current?.scrollIntoView({ behavior: 'smooth' });
  }, [messages]);

  const handleKeyDown = (e: KeyboardEvent<HTMLInputElement>) => {
    if (e.key === 'Enter') {
      e.preventDefault();
      onSendMessage();
    }
  };

  const getPlaceholder = () => {
    if (room.state === 'LOBBY') return 'Chat with room...';
    if (room.currentDrawerId === currentUserId) return 'You are drawing!';
    if (hasGuessed) return 'Chat with winners...';
    if (isGuesser) return 'Type your guess...';
    return 'Type message...';
  };

  const isInputDisabled = room.state === 'DRAWING' && room.currentDrawerId === currentUserId;

  return (
    <section className="right bg-[#fffdf7] border-sketch shadow-sketch p-2 sm:p-3 lg:p-4 rounded-xl sm:rounded-2xl flex flex-col gap-1.5 sm:gap-2.5 h-full min-h-0 overflow-hidden relative">
      {/* Tape sticker top center */}
      <div
        className="tape-sticker tape-top-left"
        style={{ left: 'calc(50% - 45px)' }}
      />

      {/* Panel Header */}
      <div className="font-caveat font-extrabold text-xl sm:text-2xl text-indigo-950 border-b-2 border-dashed border-indigo-950/20 pb-1 sm:pb-2 flex items-center justify-between shrink-0">
        <span>💬 Live Chat & Guesses</span>
        <span className="font-kalam text-xs text-indigo-900/60 font-bold">
          {messages.length} {messages.length === 1 ? 'msg' : 'msgs'}
        </span>
      </div>

      {/* Messages Viewport */}
      <div className="bg-ruled-paper border-sketch-xs rounded-xl p-1.5 sm:p-2 flex-1 min-h-0 overflow-y-auto custom-scrollbar flex flex-col gap-1 shadow-inner">
        {messages.length === 0 ? (
          <div className="m-auto text-center text-indigo-900/40 font-kalam text-xs sm:text-sm italic px-2 py-4 select-none">
            ✏️ Type a message or guess the secret word!
          </div>
        ) : (
          messages.map((msg, index) => {
            let msgStyle = 'bg-[#fef9c3] text-indigo-950 border-sketch-xs';

            if (msg.system) {
              if (msg.style === 'green') {
                msgStyle = 'bg-emerald-100 text-emerald-900 border-emerald-950 font-bold';
              } else if (msg.style === 'yellow') {
                msgStyle = 'bg-yellow-100 text-yellow-900 border-yellow-950 font-bold';
              } else if (msg.style === 'blue') {
                msgStyle = 'bg-sky-100 text-sky-900 border-sky-950 font-bold';
              } else if (msg.style === 'gold') {
                msgStyle = 'bg-amber-100 text-amber-900 border-amber-950 font-bold';
              }
            } else if (msg.style === 'green-chat') {
              msgStyle = 'bg-emerald-50 text-emerald-800 border-emerald-300 border-dashed';
            }

            return (
              <div
                key={index}
                className={`px-2 py-1 text-xs sm:text-sm rounded-lg border shadow-xs transition-all ${msgStyle}`}>
                <span className="font-kalam font-bold text-indigo-900/80 mr-1">{msg.senderName}:</span>
                <span className="font-kalam wrap-break-word leading-tight">{msg.text}</span>
              </div>
            );
          })
        )}
        <div ref={messagesEndRef} />
      </div>

      {/* Input & Send Form - Sticky at bottom above virtual keyboard */}
      <div className="sticky bottom-0 bg-[#fffdf7] pt-1 z-20 shrink-0 flex gap-1.5 sm:gap-2">
        <input
          ref={inputRef}
          type="text"
          maxLength={40}
          value={chatInput}
          disabled={isInputDisabled}
          onChange={(e) => setChatInput(e.target.value)}
          onKeyDown={handleKeyDown}
          onFocus={(e) => {
            setTimeout(() => {
              e.target.scrollIntoView({ behavior: 'smooth', block: 'nearest' });
            }, 100);
          }}
          placeholder={getPlaceholder()}
          className="flex-1 min-w-0 bg-[#fcf9f2] border-sketch-xs rounded-xl px-2.5 sm:px-3 py-1 sm:py-1.5 text-indigo-950 font-kalam font-bold text-xs sm:text-sm lg:text-base placeholder-indigo-900/40 shadow-inner focus:outline-none focus:ring-2 focus:ring-indigo-600 disabled:opacity-50 disabled:cursor-not-allowed transition-all"
        />
        <button
          type="button"
          onClick={onSendMessage}
          disabled={isInputDisabled || !chatInput.trim()}
          className="btn-sketch bg-indigo-600 hover:bg-indigo-500 disabled:opacity-50 disabled:cursor-not-allowed text-white px-2.5 sm:px-3.5 py-1 sm:py-1.5 text-xs sm:text-sm lg:text-base font-kalam font-bold shadow-sketch-sm rounded-xl flex items-center justify-center gap-1">
          <Send className="w-3.5 h-3.5 sm:w-4 sm:h-4" />
          <span className="hidden sm:inline">Send</span>
        </button>
      </div>
    </section>
  );
};

export default ChatPanel;
