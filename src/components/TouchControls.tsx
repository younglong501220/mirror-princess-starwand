import React from 'react';
import { ArrowUp, ArrowDown, ArrowLeft, ArrowRight, Sparkles, Trash2, ChevronLeft, ChevronRight, Sword } from 'lucide-react';
import { EchoItem } from '../types/game';

interface TouchControlsProps {
  onMoveChange: (dx: number, dy: number) => void;
  onSummon: () => void;
  onRecall: () => void;
  onCycleEcho: (step: number) => void;
  selectedEcho: EchoItem;
  swordfighterUnlocked?: boolean;
  isSwordfighter?: boolean;
  onToggleSwordfighter?: () => void;
  onSwordAttack?: () => void;
}

export const TouchControls: React.FC<TouchControlsProps> = ({
  onMoveChange,
  onSummon,
  onRecall,
  onCycleEcho,
  selectedEcho,
  swordfighterUnlocked,
  isSwordfighter,
  onToggleSwordfighter,
  onSwordAttack
}) => {
  const activeKeys = React.useRef({ up: false, down: false, left: false, right: false });

  const updateVector = () => {
    let dx = 0;
    let dy = 0;
    if (activeKeys.current.left) dx -= 1;
    if (activeKeys.current.right) dx += 1;
    if (activeKeys.current.up) dy -= 1;
    if (activeKeys.current.down) dy += 1;
    onMoveChange(dx, dy);
  };

  const handleTouchDir = (dir: 'up' | 'down' | 'left' | 'right', pressed: boolean) => {
    activeKeys.current[dir] = pressed;
    updateVector();
  };

  return (
    <div className="w-full max-w-[800px] mx-auto mt-2 px-2 flex justify-between items-center select-none touch-none-select md:hidden">
      {/* Virtual D-Pad */}
      <div className="relative w-36 h-36 bg-slate-900/80 rounded-full border border-slate-700 p-2 shadow-inner flex items-center justify-center">
        {/* Up */}
        <button
          onTouchStart={e => { e.preventDefault(); handleTouchDir('up', true); }}
          onTouchEnd={e => { e.preventDefault(); handleTouchDir('up', false); }}
          onMouseDown={() => handleTouchDir('up', true)}
          onMouseUp={() => handleTouchDir('up', false)}
          className="absolute top-1 w-11 h-11 bg-slate-800 active:bg-amber-500 active:text-slate-950 rounded-lg flex items-center justify-center text-slate-300 border border-slate-700 shadow"
        >
          <ArrowUp className="w-6 h-6" />
        </button>

        {/* Down */}
        <button
          onTouchStart={e => { e.preventDefault(); handleTouchDir('down', true); }}
          onTouchEnd={e => { e.preventDefault(); handleTouchDir('down', false); }}
          onMouseDown={() => handleTouchDir('down', true)}
          onMouseUp={() => handleTouchDir('down', false)}
          className="absolute bottom-1 w-11 h-11 bg-slate-800 active:bg-amber-500 active:text-slate-950 rounded-lg flex items-center justify-center text-slate-300 border border-slate-700 shadow"
        >
          <ArrowDown className="w-6 h-6" />
        </button>

        {/* Left */}
        <button
          onTouchStart={e => { e.preventDefault(); handleTouchDir('left', true); }}
          onTouchEnd={e => { e.preventDefault(); handleTouchDir('left', false); }}
          onMouseDown={() => handleTouchDir('left', true)}
          onMouseUp={() => handleTouchDir('left', false)}
          className="absolute left-1 w-11 h-11 bg-slate-800 active:bg-amber-500 active:text-slate-950 rounded-lg flex items-center justify-center text-slate-300 border border-slate-700 shadow"
        >
          <ArrowLeft className="w-6 h-6" />
        </button>

        {/* Right */}
        <button
          onTouchStart={e => { e.preventDefault(); handleTouchDir('right', true); }}
          onTouchEnd={e => { e.preventDefault(); handleTouchDir('right', false); }}
          onMouseDown={() => handleTouchDir('right', true)}
          onMouseUp={() => handleTouchDir('right', false)}
          className="absolute right-1 w-11 h-11 bg-slate-800 active:bg-amber-500 active:text-slate-950 rounded-lg flex items-center justify-center text-slate-300 border border-slate-700 shadow"
        >
          <ArrowRight className="w-6 h-6" />
        </button>

        <div className="w-7 h-7 rounded-full bg-slate-950 border border-amber-500/40" />
      </div>

      {/* Action Buttons */}
      <div className="flex flex-col gap-2 items-end">
        {/* Switch Echo Prev / Next */}
        <div className="flex items-center gap-1 bg-slate-900/90 p-1 rounded-lg border border-slate-700">
          <button
            onClick={() => onCycleEcho(-1)}
            className="p-2 bg-slate-800 active:bg-slate-700 text-slate-200 rounded cursor-pointer"
          >
            <ChevronLeft className="w-4 h-4" />
          </button>
          <div className="text-xs font-bold text-amber-300 px-2 flex items-center gap-1">
            <span>{selectedEcho.icon}</span>
            <span className="truncate max-w-[70px]">{selectedEcho.name}</span>
          </div>
          <button
            onClick={() => onCycleEcho(1)}
            className="p-2 bg-slate-800 active:bg-slate-700 text-slate-200 rounded cursor-pointer"
          >
            <ChevronRight className="w-4 h-4" />
          </button>
        </div>

        {/* Main Action Buttons */}
        <div className="flex items-center gap-2.5">
          {/* Swordfighter Mode Trigger / Attack Button */}
          {swordfighterUnlocked && (
            <button
              onClick={isSwordfighter ? onSwordAttack : onToggleSwordfighter}
              className={`w-13 h-13 rounded-full flex flex-col items-center justify-center shadow-lg active:scale-95 transition-transform border-2 cursor-pointer ${
                isSwordfighter
                  ? 'bg-gradient-to-tr from-sky-500 to-cyan-300 text-slate-950 border-white animate-pulse'
                  : 'bg-slate-800 border-sky-400/60 text-sky-300'
              }`}
            >
              <Sword className="w-5 h-5" />
              <span className="text-[9px] font-bold">{isSwordfighter ? '斬擊' : '變身'}</span>
            </button>
          )}

          {/* Recall Button */}
          <button
            onClick={onRecall}
            className="w-13 h-13 rounded-full bg-slate-800 active:bg-rose-900 border-2 border-rose-500/60 text-rose-300 flex flex-col items-center justify-center shadow-lg active:scale-95 transition-transform cursor-pointer"
          >
            <Trash2 className="w-5 h-5" />
            <span className="text-[9px] font-bold">回收</span>
          </button>

          {/* Summon / Attack Button */}
          <button
            onClick={isSwordfighter && onSwordAttack ? onSwordAttack : onSummon}
            className="w-16 h-16 rounded-full bg-gradient-to-tr from-amber-500 to-yellow-300 active:from-amber-600 active:to-yellow-400 border-2 border-amber-200 text-slate-950 flex flex-col items-center justify-center shadow-xl active:scale-95 transition-transform cursor-pointer"
          >
            <Sparkles className="w-6 h-6" />
            <span className="text-[10px] font-black tracking-wider">
              {isSwordfighter ? '斬擊' : '召喚'}
            </span>
          </button>
        </div>
      </div>
    </div>
  );
};
