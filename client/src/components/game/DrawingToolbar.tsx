import React from 'react';
import { Trash2, Eraser } from 'lucide-react';
import { COLOR_PRESETS, MIN_BRUSH_WIDTH, MAX_BRUSH_WIDTH } from '../../constants/gameConfig';

interface DrawingToolbarProps {
  brushColor: string;
  setBrushColor: (color: string) => void;
  brushWidth: number;
  setBrushWidth: (width: number) => void;
  onClearCanvas: () => void;
}

export const DrawingToolbar: React.FC<DrawingToolbarProps> = ({ brushColor, setBrushColor, brushWidth, setBrushWidth, onClearCanvas }) => {
  const isEraser = brushColor === '#ffffff';

  return (
    <div className="bg-[#f6eedb] border-t-2 border-[#1e1b4b] p-1 sm:p-1.5 flex flex-wrap gap-1.5 sm:gap-2.5 items-center justify-between z-10 select-none shrink-0">
      {/* Color Palette */}
      <div className="flex items-center gap-1 sm:gap-1.5 flex-wrap">
        {COLOR_PRESETS.map((color) => {
          const isSelected = brushColor === color;
          const isColorEraser = color === '#ffffff';

          return (
            <button
              key={color}
              type="button"
              onClick={() => setBrushColor(color)}
              style={{ backgroundColor: color }}
              aria-label={isColorEraser ? 'Eraser' : `Color ${color}`}
              className={`w-5 h-5 sm:w-6 sm:h-6 rounded-full border-2 border-[#1e1b4b] cursor-pointer transition-all active:scale-90 flex items-center justify-center ${
                isSelected ? 'scale-115 shadow-md ring-2 ring-indigo-600 ring-offset-1' : 'hover:scale-105'
              }`}
              title={isColorEraser ? 'Eraser (White)' : color}>
              {isColorEraser && <Eraser className="w-2.5 h-2.5 sm:w-3 sm:h-3 text-indigo-950" />}
            </button>
          );
        })}
      </div>

      {/* Brush Size Controls */}
      <div className="flex items-center gap-1 sm:gap-1.5">
        <label
          htmlFor="brush-size-slider"
          className="text-[10px] sm:text-xs font-kalam font-bold text-indigo-950">
          Size:
        </label>
        <input
          id="brush-size-slider"
          type="range"
          min={MIN_BRUSH_WIDTH}
          max={MAX_BRUSH_WIDTH}
          value={brushWidth}
          onChange={(e) => setBrushWidth(Number(e.target.value))}
          className="cursor-pointer accent-indigo-600 w-14 sm:w-20"
          title={`Brush width: ${brushWidth}px`}
        />
        <div className="flex items-center justify-center w-4 h-4">
          <div
            className="rounded-full border border-indigo-950 transition-all"
            style={{
              width: `${Math.max(3, Math.min(14, brushWidth))}px`,
              height: `${Math.max(3, Math.min(14, brushWidth))}px`,
              backgroundColor: isEraser ? '#ffffff' : brushColor
            }}
          />
        </div>
        <span className="text-[10px] sm:text-xs font-kalam font-extrabold w-4 text-indigo-950">{brushWidth}px</span>
      </div>

      {/* Clear Canvas Action */}
      <button
        type="button"
        onClick={onClearCanvas}
        className="btn-sketch bg-rose-500 hover:bg-rose-400 text-white px-2 py-0.5 text-[10px] sm:text-xs flex items-center gap-1 shadow-sketch-sm rounded-lg"
        title="Clear Drawing Canvas">
        <Trash2 className="w-3 h-3" />
        <span>Clear</span>
      </button>
    </div>
  );
};

export default DrawingToolbar;
