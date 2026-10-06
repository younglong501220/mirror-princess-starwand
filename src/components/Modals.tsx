import React from 'react';
import { LevelData, EchoItem } from '../types/game';
import { ECHO_CATALOG, LEVELS } from '../utils/levels';
import { Trophy, Clock, Sparkles, ShieldAlert, CheckCircle2, ChevronRight, X, ArrowRight, RotateCcw } from 'lucide-react';

// --- Level Complete Modal ---
interface LevelCompleteModalProps {
  isOpen: boolean;
  level: LevelData;
  stats: { time: number; echoes: number; damage: number };
  onNextLevel: () => void;
  onReplay: () => void;
  isLastLevel: boolean;
}

export const LevelCompleteModal: React.FC<LevelCompleteModalProps> = ({
  isOpen,
  level,
  stats,
  onNextLevel,
  onReplay,
  isLastLevel
}) => {
  if (!isOpen) return null;

  // Calculate Rank
  let rank = 'B';
  if (stats.damage === 0 && stats.time <= (level.parTimeSeconds || 60)) {
    rank = 'S';
  } else if (stats.damage <= 1 && stats.time <= (level.parTimeSeconds || 60) * 1.4) {
    rank = 'A';
  }

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-950/80 backdrop-blur-sm animate-in fade-in duration-200">
      <div className="relative w-full max-w-md bg-slate-900 border-2 border-amber-400 rounded-2xl shadow-[0_0_50px_rgba(251,191,36,0.3)] p-6 text-slate-100 flex flex-col items-center text-center">
        {/* Glowing Crest */}
        <div className="w-16 h-16 rounded-full bg-amber-400/20 border-2 border-amber-300 flex items-center justify-center mb-3 shadow-[0_0_20px_#f59e0b]">
          <Trophy className="w-8 h-8 text-amber-300 animate-bounce" />
        </div>

        <h2 className="text-2xl font-bold font-zelda text-amber-300 tracking-wider">
          {isLastLevel ? '海拉魯全境光復！' : `${level.title} 突破！`}
        </h2>
        <p className="text-sm text-slate-300 mt-1 max-w-xs">
          {isLastLevel
            ? '恭喜你！薩爾達公主運用智慧與複製之力，徹底驅逐了虛無裂縫，拯救了林克與整座海拉魯王國！'
            : '虛無裂縫已被托力之杖撫平，神聖的光芒再次照亮這片大地。'}
        </p>

        {/* Stats Grid */}
        <div className="w-full grid grid-cols-3 gap-2.5 my-5 bg-slate-950/80 p-3 rounded-xl border border-slate-800">
          <div className="flex flex-col items-center">
            <span className="text-xs text-slate-400 flex items-center gap-1">
              <Clock className="w-3.5 h-3.5 text-sky-400" /> 通關時間
            </span>
            <span className="text-base font-bold text-slate-100 mt-1 font-mono">
              {stats.time} 秒
            </span>
          </div>

          <div className="flex flex-col items-center border-x border-slate-800">
            <span className="text-xs text-slate-400 flex items-center gap-1">
              <Sparkles className="w-3.5 h-3.5 text-amber-400" /> 召喚次數
            </span>
            <span className="text-base font-bold text-amber-300 mt-1 font-mono">
              {stats.echoes} 次
            </span>
          </div>

          <div className="flex flex-col items-center">
            <span className="text-xs text-slate-400 flex items-center gap-1">
              <Trophy className="w-3.5 h-3.5 text-emerald-400" /> 評價評級
            </span>
            <span
              className={`text-xl font-black mt-0.5 ${
                rank === 'S'
                  ? 'text-amber-300 drop-shadow-[0_0_8px_#facc15]'
                  : rank === 'A'
                  ? 'text-emerald-400'
                  : 'text-sky-400'
              }`}
            >
              {rank} 級
            </span>
          </div>
        </div>

        {/* Action Buttons */}
        <div className="w-full flex flex-col gap-2.5">
          {!isLastLevel ? (
            <button
              onClick={onNextLevel}
              className="w-full py-3 bg-gradient-to-r from-amber-500 to-yellow-400 hover:from-amber-400 hover:to-yellow-300 text-slate-950 font-bold text-base rounded-xl flex items-center justify-center gap-2 shadow-lg transition-transform active:scale-[0.98] cursor-pointer"
            >
              進入下一關
              <ArrowRight className="w-5 h-5" />
            </button>
          ) : (
            <button
              onClick={onReplay}
              className="w-full py-3 bg-gradient-to-r from-amber-500 to-yellow-400 hover:from-amber-400 hover:to-yellow-300 text-slate-950 font-bold text-base rounded-xl flex items-center justify-center gap-2 shadow-lg transition-transform active:scale-[0.98] cursor-pointer"
            >
              重溫史詩旅程
              <RotateCcw className="w-5 h-5" />
            </button>
          )}

          <button
            onClick={onReplay}
            className="w-full py-2 bg-slate-800 hover:bg-slate-700 text-slate-300 text-xs rounded-xl transition-colors cursor-pointer"
          >
            再次挑戰此關卡（挑戰更高評級）
          </button>
        </div>
      </div>
    </div>
  );
};

// --- Game Over Modal ---
interface GameOverModalProps {
  isOpen: boolean;
  onRetry: () => void;
}

export const GameOverModal: React.FC<GameOverModalProps> = ({ isOpen, onRetry }) => {
  if (!isOpen) return null;

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-950/85 backdrop-blur-sm animate-in fade-in duration-200">
      <div className="relative w-full max-w-sm bg-slate-900 border-2 border-rose-500 rounded-2xl shadow-[0_0_40px_rgba(244,63,94,0.3)] p-6 text-slate-100 flex flex-col items-center text-center">
        <div className="w-14 h-14 rounded-full bg-rose-500/20 border-2 border-rose-400 flex items-center justify-center mb-3">
          <ShieldAlert className="w-7 h-7 text-rose-400" />
        </div>

        <h2 className="text-xl font-bold font-zelda text-rose-400">薩爾達公主倒下了...</h2>
        <p className="text-xs text-slate-300 mt-2 mb-5 leading-relaxed">
          虛無裂縫的暗影能量暫時佔據了上風。但托力的光芒仍在守護著你，重新振作並再次運用智慧解開謎題吧！
        </p>

        <button
          onClick={onRetry}
          className="w-full py-2.5 bg-rose-600 hover:bg-rose-500 text-white font-bold text-sm rounded-xl flex items-center justify-center gap-2 shadow-lg transition-transform active:scale-[0.98] cursor-pointer"
        >
          <RotateCcw className="w-4 h-4" />
          重新挑戰此關卡
        </button>
      </div>
    </div>
  );
};

// --- Level Select Modal ---
interface LevelSelectModalProps {
  isOpen: boolean;
  onClose: () => void;
  currentLevelId: number;
  onSelectLevel: (levelId: number) => void;
}

export const LevelSelectModal: React.FC<LevelSelectModalProps> = ({
  isOpen,
  onClose,
  currentLevelId,
  onSelectLevel
}) => {
  if (!isOpen) return null;

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-950/80 backdrop-blur-sm">
      <div className="relative w-full max-w-lg bg-slate-900 border-2 border-amber-400/80 rounded-2xl shadow-2xl p-5 text-slate-100 flex flex-col max-h-[85vh]">
        <div className="flex items-center justify-between pb-3 border-b border-slate-800">
          <div className="flex items-center gap-2">
            <Trophy className="w-5 h-5 text-amber-400" />
            <h2 className="text-lg font-bold text-amber-300 font-zelda">關卡選擇</h2>
          </div>
          <button
            onClick={onClose}
            className="p-1 rounded-lg hover:bg-slate-800 text-slate-400 hover:text-slate-200 transition-colors"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        <div className="flex flex-col gap-2.5 py-4 overflow-y-auto pr-1">
          {LEVELS.map(lvl => {
            const isCurrent = lvl.id === currentLevelId;
            return (
              <button
                key={lvl.id}
                onClick={() => {
                  onSelectLevel(lvl.id);
                  onClose();
                }}
                className={`p-3 rounded-xl border text-left flex items-center justify-between transition-all cursor-pointer ${
                  isCurrent
                    ? 'bg-amber-500/20 border-amber-400 shadow-[0_0_15px_rgba(251,191,36,0.2)]'
                    : 'bg-slate-950/60 border-slate-800 hover:border-slate-700 hover:bg-slate-800/50'
                }`}
              >
                <div>
                  <div className="flex items-center gap-2">
                    <span className="text-xs font-mono font-bold px-2 py-0.5 rounded bg-slate-800 text-amber-300">
                      第 {lvl.id} 關
                    </span>
                    <span className="font-bold text-sm text-slate-100">{lvl.title}</span>
                  </div>
                  <div className="text-xs text-slate-400 mt-1 line-clamp-1">{lvl.subtitle}</div>
                </div>

                <div className="flex items-center gap-2">
                  {isCurrent && (
                    <span className="text-[11px] font-bold text-emerald-400 flex items-center gap-1">
                      <CheckCircle2 className="w-3.5 h-3.5" /> 進行中
                    </span>
                  )}
                  <ChevronRight className="w-4 h-4 text-slate-500" />
                </div>
              </button>
            );
          })}
        </div>
      </div>
    </div>
  );
};

// --- Echo Encyclopedia & Guide Modal ---
interface EncyclopediaModalProps {
  isOpen: boolean;
  onClose: () => void;
  selectedEcho: EchoItem;
  onSelectEcho: (echo: EchoItem) => void;
}

export const EncyclopediaModal: React.FC<EncyclopediaModalProps> = ({
  isOpen,
  onClose,
  selectedEcho,
  onSelectEcho
}) => {
  if (!isOpen) return null;

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-950/80 backdrop-blur-sm">
      <div className="relative w-full max-w-xl bg-slate-900 border-2 border-amber-400 rounded-2xl shadow-2xl p-5 text-slate-100 flex flex-col max-h-[90vh]">
        <div className="flex items-center justify-between pb-3 border-b border-slate-800">
          <div className="flex items-center gap-2">
            <span className="text-xl">📜</span>
            <h2 className="text-lg font-bold text-amber-300 font-zelda">托力之杖：複製物圖鑑與智慧指南</h2>
          </div>
          <button
            onClick={onClose}
            className="p-1 rounded-lg hover:bg-slate-800 text-slate-400 hover:text-slate-200 transition-colors"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* Content Tabs */}
        <div className="py-4 overflow-y-auto flex flex-col gap-4 pr-1">
          {/* Echo Catalog Items */}
          <div className="flex flex-col gap-2.5">
            <h3 className="text-xs font-bold text-amber-400 tracking-wider">★ 複製物庫 (ECHOES)</h3>
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
              {ECHO_CATALOG.map(echo => {
                const isSelected = selectedEcho.id === echo.id;
                return (
                  <div
                    key={echo.id}
                    onClick={() => onSelectEcho(echo)}
                    className={`p-3 rounded-xl border text-left cursor-pointer transition-all flex flex-col justify-between ${
                      isSelected
                        ? 'bg-emerald-950/60 border-emerald-400 shadow-[0_0_12px_rgba(52,211,153,0.2)]'
                        : 'bg-slate-950/60 border-slate-800 hover:border-slate-700'
                    }`}
                  >
                    <div className="flex items-center justify-between mb-1.5">
                      <div className="flex items-center gap-2">
                        <span className="text-2xl">{echo.icon}</span>
                        <div>
                          <div className="text-sm font-bold text-slate-100">{echo.name}</div>
                          <div className="text-[10px] text-slate-400">{echo.subname}</div>
                        </div>
                      </div>
                      <span className="text-xs font-mono font-bold px-2 py-0.5 bg-amber-400/20 text-amber-300 rounded border border-amber-400/30">
                        耗能 {echo.cost}
                      </span>
                    </div>

                    <p className="text-xs text-slate-300 mt-1">{echo.description}</p>
                    <p className="text-[11px] text-amber-200/70 italic mt-2 border-t border-slate-800/80 pt-1.5">
                      {echo.flavorText}
                    </p>
                  </div>
                );
              })}
            </div>
          </div>

          {/* Game Tips & Rules */}
          <div className="bg-slate-950/80 p-4 rounded-xl border border-slate-800 flex flex-col gap-2 text-xs text-slate-300">
            <h3 className="text-xs font-bold text-amber-400 tracking-wider">💡 冒險指南與操作訣竅</h3>
            <ul className="list-disc list-inside space-y-1 text-slate-300 leading-relaxed">
              <li><strong className="text-amber-200">深淵搭橋</strong>：老舊床鋪具備寬面跨度，朝紫黑裂縫召喚可架起穩固橋樑。</li>
              <li><strong className="text-amber-200">托力能量法則</strong>：托力最多提供 4 點力量。召喚超出容量時，最早召喚的複製品會自動消散。</li>
              <li><strong className="text-amber-200">首領牽制戰術</strong>：遇到首領蓄力衝撞時，放置木箱或巨石可將其反震暈眩；丟出烤肉可暫時分散魔物注意力。</li>
              <li><strong className="text-amber-200">主動回收</strong>：隨時按下鍵盤 <kbd className="bg-slate-800 px-1.5 py-0.5 rounded text-amber-300">C</kbd> 鍵，可收回最舊的複製品換取能量！</li>
            </ul>
          </div>
        </div>
      </div>
    </div>
  );
};
