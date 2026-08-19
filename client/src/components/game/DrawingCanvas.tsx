import React, { useRef, useEffect, useState, useCallback } from 'react';
import { AlertTriangle, Loader2 } from 'lucide-react';
import type { Room, Point, StrokeData } from '../../types/game';
import { DEFAULT_BRUSH_COLOR, DEFAULT_BRUSH_WIDTH } from '../../constants/gameConfig';
import DrawingToolbar from './DrawingToolbar';
import WordPickerModal from './WordPickerModal';
import GameOverPodium from './GameOverPodium';

interface DrawingCanvasProps {
  room: Room;
  isCurrentDrawer: boolean;
  wordOptions: string[] | null;
  onChooseWord: (word: string) => void;
  onSendStroke: (stroke: StrokeData) => void;
  onClearCanvas: () => void;
  registerRedrawHandler: (handler: (history: StrokeData[]) => void) => void;
  registerClearHandler: (handler: () => void) => void;
  registerStrokeHandler: (handler: (stroke: StrokeData) => void) => void;
}

export const DrawingCanvas: React.FC<DrawingCanvasProps> = ({
  room,
  isCurrentDrawer,
  wordOptions,
  onChooseWord,
  onSendStroke,
  onClearCanvas,
  registerRedrawHandler,
  registerClearHandler,
  registerStrokeHandler
}) => {
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const [brushColor, setBrushColor] = useState(DEFAULT_BRUSH_COLOR);
  const [brushWidth, setBrushWidth] = useState(DEFAULT_BRUSH_WIDTH);
  const [isDrawing, setIsDrawing] = useState(false);
  const strokePoints = useRef<Point[]>([]);

  // --------------------------------------------------------------------------
  // Canvas Helper Drawing Actions
  // --------------------------------------------------------------------------
  const clearCanvasLocally = useCallback(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;
    ctx.clearRect(0, 0, canvas.width, canvas.height);
  }, []);

  const drawStrokeOnCanvas = useCallback((stroke: StrokeData) => {
    const canvas = canvasRef.current;
    if (!canvas || stroke.points.length === 0) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    ctx.strokeStyle = stroke.color;
    ctx.lineWidth = stroke.width;
    ctx.lineCap = 'round';
    ctx.lineJoin = 'round';

    ctx.beginPath();
    const startX = stroke.points[0].x * canvas.width;
    const startY = stroke.points[0].y * canvas.height;
    ctx.moveTo(startX, startY);

    for (let i = 1; i < stroke.points.length; i++) {
      const x = stroke.points[i].x * canvas.width;
      const y = stroke.points[i].y * canvas.height;
      ctx.lineTo(x, y);
    }
    ctx.stroke();
  }, []);

  const redrawHistory = useCallback(
    (history: StrokeData[]) => {
      clearCanvasLocally();
      if (!history) return;
      history.forEach((stroke) => {
        drawStrokeOnCanvas(stroke);
      });
    },
    [clearCanvasLocally, drawStrokeOnCanvas]
  );

  // Register canvas handlers with parent
  useEffect(() => {
    registerRedrawHandler(redrawHistory);
    registerClearHandler(clearCanvasLocally);
    registerStrokeHandler(drawStrokeOnCanvas);
  }, [redrawHistory, clearCanvasLocally, drawStrokeOnCanvas, registerRedrawHandler, registerClearHandler, registerStrokeHandler]);

  // Adjust canvas physical dimensions to match bounding rect on resize
  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;

    const resizeObserver = new ResizeObserver(() => {
      const rect = canvas.getBoundingClientRect();
      if (rect.width > 0 && rect.height > 0) {
        canvas.width = Math.round(rect.width);
        canvas.height = Math.round(rect.height);
        if (room.drawHistory) {
          redrawHistory(room.drawHistory);
        }
      }
    });

    resizeObserver.observe(canvas);
    return () => resizeObserver.disconnect();
  }, [room.drawHistory, redrawHistory]);

  // --------------------------------------------------------------------------
  // Coordinate Calculation (Mouse & Touch)
  // --------------------------------------------------------------------------
  const getNormalizedCoords = (clientX: number, clientY: number): Point => {
    const canvas = canvasRef.current;
    if (!canvas) return { x: 0, y: 0 };
    const rect = canvas.getBoundingClientRect();
    return {
      x: Math.max(0, Math.min(1, (clientX - rect.left) / rect.width)),
      y: Math.max(0, Math.min(1, (clientY - rect.top) / rect.height))
    };
  };

  const startStroke = (clientX: number, clientY: number) => {
    if (!isCurrentDrawer || room.state !== 'DRAWING') return;

    setIsDrawing(true);
    const point = getNormalizedCoords(clientX, clientY);
    strokePoints.current = [point];

    const canvas = canvasRef.current;
    if (canvas) {
      const ctx = canvas.getContext('2d');
      if (ctx) {
        ctx.strokeStyle = brushColor;
        ctx.lineWidth = brushWidth;
        ctx.lineCap = 'round';
        ctx.beginPath();
        ctx.moveTo(point.x * canvas.width, point.y * canvas.height);
        ctx.lineTo(point.x * canvas.width, point.y * canvas.height);
        ctx.stroke();
      }
    }
  };

  const continueStroke = (clientX: number, clientY: number) => {
    if (!isDrawing || !isCurrentDrawer || room.state !== 'DRAWING') return;

    const point = getNormalizedCoords(clientX, clientY);
    strokePoints.current.push(point);

    const canvas = canvasRef.current;
    if (canvas) {
      const ctx = canvas.getContext('2d');
      if (ctx) {
        ctx.strokeStyle = brushColor;
        ctx.lineWidth = brushWidth;
        ctx.lineCap = 'round';
        ctx.lineJoin = 'round';

        const prevPoint = strokePoints.current[strokePoints.current.length - 2];
        if (prevPoint) {
          ctx.beginPath();
          ctx.moveTo(prevPoint.x * canvas.width, prevPoint.y * canvas.height);
          ctx.lineTo(point.x * canvas.width, point.y * canvas.height);
          ctx.stroke();
        }
      }
    }

    // Broadcast stroke chunks
    if (strokePoints.current.length >= 6) {
      onSendStroke({
        points: strokePoints.current,
        color: brushColor,
        width: brushWidth
      });
      strokePoints.current = [point];
    }
  };

  const endStroke = () => {
    if (!isDrawing) return;
    setIsDrawing(false);

    if (strokePoints.current.length > 0) {
      onSendStroke({
        points: strokePoints.current,
        color: brushColor,
        width: brushWidth
      });
    }
    strokePoints.current = [];
  };

  // Mouse handlers
  const handleMouseDown = (e: React.MouseEvent<HTMLCanvasElement>) => {
    startStroke(e.clientX, e.clientY);
  };
  const handleMouseMove = (e: React.MouseEvent<HTMLCanvasElement>) => {
    continueStroke(e.clientX, e.clientY);
  };
  const handleMouseUp = () => endStroke();

  // Touch handlers
  const handleTouchStart = (e: React.TouchEvent<HTMLCanvasElement>) => {
    if (e.touches.length > 0) {
      startStroke(e.touches[0].clientX, e.touches[0].clientY);
    }
  };
  const handleTouchMove = (e: React.TouchEvent<HTMLCanvasElement>) => {
    if (e.touches.length > 0) {
      continueStroke(e.touches[0].clientX, e.touches[0].clientY);
    }
  };
  const handleTouchEnd = () => endStroke();

  const activeDrawerName = room.players.find((p) => p.id === room.currentDrawerId)?.username || 'Drawer';

  return (
    <div className="middle bg-[#fffdf7] flex flex-col h-full w-full min-h-0 relative overflow-hidden">
      {/* 4:3 Aspect-Ratio Centering Surface */}
      <div className="flex-1 min-h-0 bg-[#fffdf7] relative w-full h-full flex items-start overflow-hidden">
        <div className="border-sketch shadow-sketch relative aspect-4/3 max-w-full max-h-full bg-white border border-indigo-950/25 rounded-lg sm:rounded-xl shadow-inner overflow-hidden select-none">
          <canvas
            ref={canvasRef}
            onMouseDown={handleMouseDown}
            onMouseMove={handleMouseMove}
            onMouseUp={handleMouseUp}
            onMouseLeave={handleMouseUp}
            onTouchStart={handleTouchStart}
            onTouchMove={handleTouchMove}
            onTouchEnd={handleTouchEnd}
            className={`w-200 h-150 block bg-white border ${
              isCurrentDrawer && room.state === 'DRAWING' ? 'cursor-crosshair' : 'cursor-default pointer-events-none'
            }`}
          />

          {/* Word Choice Overlay (Drawer) */}
          {room.state === 'CHOOSING_WORD' && isCurrentDrawer && wordOptions && (
            <WordPickerModal
              wordOptions={wordOptions}
              onChooseWord={onChooseWord}
            />
          )}

          {/* Word Choice Waiting Overlay (Guessers) */}
          {room.state === 'CHOOSING_WORD' && !isCurrentDrawer && (
            <div className="absolute inset-0 bg-indigo-50/85 backdrop-blur-[2px] z-20 flex flex-col items-center justify-center gap-2 p-3 text-center">
              <Loader2 className="w-7 h-7 sm:w-10 sm:h-10 text-indigo-900 animate-spin" />
              <p className="font-kalam font-bold text-sm sm:text-xl text-indigo-950">
                <span className="font-extrabold underline">{activeDrawerName}</span> is picking a word...
              </p>
            </div>
          )}

          {/* Lobby Waiting Notice (< 2 players) */}
          {room.state === 'LOBBY' && room.players.length < 2 && (
            <div className="absolute inset-0 bg-yellow-50/70 backdrop-blur-[1px] z-20 flex flex-col items-center justify-center gap-2 p-3 text-center select-none">
              <AlertTriangle className="w-7 h-7 sm:w-10 sm:h-10 text-amber-600 animate-bounce" />
              <p className="font-kalam font-bold text-xs sm:text-xl text-indigo-950 max-w-xs sm:max-w-sm">
                Waiting for 2+ players! Invite friends with code{' '}
                <span className="highlighter-yellow font-extrabold px-1.5 py-0.5 rounded">{room.id}</span>
              </p>
            </div>
          )}

          {/* Game Over Podium Overlay */}
          {room.state === 'GAME_OVER' && <GameOverPodium players={room.players} />}
        </div>
      </div>

      {/* Slim Drawing Toolbar (Drawer Only) */}
      {room.state === 'DRAWING' && isCurrentDrawer && (
        <DrawingToolbar
          brushColor={brushColor}
          setBrushColor={setBrushColor}
          brushWidth={brushWidth}
          setBrushWidth={setBrushWidth}
          onClearCanvas={() => {
            onClearCanvas();
            clearCanvasLocally();
          }}
        />
      )}
    </div>
  );
};

export default DrawingCanvas;
