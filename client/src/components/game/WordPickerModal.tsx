import React from 'react';

interface WordPickerModalProps {
  wordOptions: string[];
  onChooseWord: (word: string) => void;
}

export const WordPickerModal: React.FC<WordPickerModalProps> = ({ wordOptions, onChooseWord }) => {
  return (
    <div className="absolute inset-0 bg-[#fffdf7]/95 backdrop-blur-sm z-30 flex flex-col items-center justify-center gap-5 p-6 rounded-xl">
      <div className="text-center">
        <h3 className="font-caveat font-extrabold text-3xl sm:text-4xl text-indigo-950 animate-bounce mb-1">✏️ Pick a word to draw!</h3>
        <p className="font-kalam text-sm sm:text-base text-indigo-950/70">Choose one of the 3 secret options before the timer runs out:</p>
      </div>

      <div className="flex flex-col sm:flex-row gap-3.5 w-full max-w-md">
        {wordOptions.map((word) => (
          <button
            key={word}
            type="button"
            onClick={() => onChooseWord(word)}
            className="flex-1 btn-sketch bg-amber-200 hover:bg-amber-300 text-indigo-950 font-kalam font-extrabold text-xl sm:text-2xl py-3.5 px-4 capitalize transition-transform hover:scale-105 shadow-sketch-sm rounded-xl">
            {word}
          </button>
        ))}
      </div>
    </div>
  );
};

export default WordPickerModal;
