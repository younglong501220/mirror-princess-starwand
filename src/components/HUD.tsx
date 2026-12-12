import React from 'react';
import { EchoItem } from '../types/game';
import { ECHO_CATALOG } from '../utils/levels';
import { Sparkles, Trash2, Volume2, VolumeX, Music, BookOpen, RotateCcw, Crown, Sword } from 'lucide-react';

interface HUDProps {
  hp: number;
  maxHp: number;
  usedTri: number;
  maxTri: number;
  mightCrystals: number;
  selectedEcho: EchoItem;
  onSelectEcho: (echo: EchoItem) => void;
  onSummonEcho: () => void;
  onRecallEcho: () => void;
  onRestartLevel: () => void;
  onOpenEncyclopedia: () => void;
  onOpenUpgrades: () => void;
  isMuted: boolean;
  onToggleMute: () => void;
  isBgmActive: boolean;
  onToggleBgm: () => void;
  bossHp?: { current: number; max: number; name: string };
  levelTitle: string;
  swordfighterUnlocked?: boolean;
  isSwordfighter?: boolean;
  swordfighterTimer?: number;
  onToggleSwordfighter?: () => void;
  onSwordAttack?: () => void;
}

export const HUD: React.FC<HUDProps> = ({
  hp,
  maxHp,
  usedTri,
  maxTri,
  mightCrystals,
  selectedEcho,
  onSelectEcho,
  onSummonEcho,
  onRecallEcho,
  onRestartLevel,
  onOpenEncyclopedia,
  onOpenUpgrades,
  isMuted,
  onToggleMute,
  isBgmActive,
  onToggleBgm,
  bossHp,
  levelTitle,
  swordfighterUnlocked,
  isSwordfighter,
  swordfighterTimer = 0,
  onToggleSwordfighter,
  onSwordAttack
}) => {
  const freeTri = Math.max(0, maxTri - usedTri);

  return (
    <div className="w-full max-w-[800px] mx-auto bg-slate-900 border-x-4 border-b-4 border-amber-400/80 rounded-b-xl shadow-2xl p-3 text-slate-100 flex flex-col gap-2.5">
      {/* Top Status Bar: Hearts, Lumi Energy, Crystals, and Action Buttons */}
      <div className="flex flex-wrap items-center justify-between gap-2.5 bg-slate-950/70 p-2.5 rounded-lg border border-slate-800">
        {/* Left: Aria Hearts & Lumi Gauge & Crystals */}
        <div className="flex items-center gap-3 sm:gap-4 flex-wrap">
          {/* Hearts */}
          <div className="flex items-center gap-1" title="艾莉亞公主體力">
            {Array.from({ length: maxHp }).map((_, i) => (
              <span
                key={i}
                className={`text-lg transition-transform duration-200 ${
                  i < hp ? 'text-rose-500 scale-100 filter drop-shadow-[0_0_6px_rgba(244,63,94,0.6)]' : 'text-slate-600 scale-90 opacity-40'
                }`}
              >
                ❤️
              </span>
            ))}
          </div>

          {/* Lumi Energy Gauge */}
          <div className="flex items-center gap-1.5 bg-slate-900/90 px-2.5 py-1 rounded-md border border-amber-500/30">
            <span className="text-[11px] font-bold text-amber-400 flex items-center gap-1">
              <span className="text-amber-300">✦</span> 露米
            </span>
            <div className="flex items-center gap-1">
              {Array.from({ length: maxTri }).map((_, i) => {
                const isFilled = i < freeTri;
                return (
                  <div
                    key={i}
                    title={isFilled ? '剩餘力量點數' : '已被複製品佔用'}
                    className={`w-3.5 h-3.5 transition-all duration-300 ${
                      isFilled
                        ? 'bg-amber-300 drop-shadow-[0_0_6px_#fde047]'
                        : 'bg-slate-700 opacity-40'
                    }`}
                    style={{
                      clipPath: 'polygon(50% 0%, 61% 35%, 98% 35%, 68% 57%, 79% 91%, 50% 70%, 21% 91%, 32% 57%, 2% 35%, 39% 35%)'
                    }}
                  />
                );
              })}
            </div>
            <span className="text-[11px] text-amber-200/80 font-mono font-semibold">
              {freeTri}/{maxTri}
            </span>
          </div>

          {/* Might Crystals Badge */}
          <button
            onClick={onOpenUpgrades}
            title="點擊開啟露米能力強化祭壇"
            className="flex items-center gap-1 px-2.5 py-1 rounded-md bg-sky-950/70 hover:bg-sky-900/80 border border-sky-400/40 text-sky-200 text-xs font-bold transition-all cursor-pointer shadow-sm active:scale-95"
          >
            <span className="text-sm">💎</span>
            <span className="font-mono text-sky-300">{mightCrystals}</span>
            <Crown className="w-3.5 h-3.5 text-amber-400 ml-0.5" />
            <span className="text-[10px] text-sky-300/80 hidden sm:inline">強化</span>
          </button>
        </div>

        {/* Right Tools: Audio & Manual Controls */}
        <div className="flex items-center gap-1.5">
          {/* Swordfighter Mode Trigger Button if Unlocked */}
          {swordfighterUnlocked && onToggleSwordfighter && (
            <button
              onClick={onToggleSwordfighter}
              title={isSwordfighter ? '劍士模式生效中！點擊揮劍' : '變身為劍舞模式 [按 E 鍵]'}
              className={`px-2.5 py-1 rounded-lg text-xs font-bold transition-all flex items-center gap-1.5 cursor-pointer shadow ${
                isSwordfighter
                  ? 'bg-gradient-to-r from-sky-500 to-blue-600 text-white animate-pulse border border-sky-300 shadow-[0_0_15px_#38bdf8]'
                  : 'bg-slate-800 hover:bg-sky-950 text-sky-300 border border-sky-500/40'
              }`}
            >
              <Sword className="w-3.5 h-3.5" />
              <span>{isSwordfighter ? `劍士 (${Math.ceil(swordfighterTimer / 60)}s)` : '劍士模式 [E]'}</span>
            </button>
          )}

          <button
            onClick={onToggleBgm}
            title={isBgmActive ? '關閉晨露王國背景音樂' : '開啟晨露王國背景音樂'}
            className={`p-1.5 rounded text-xs transition-colors flex items-center gap-1 ${
              isBgmActive
                ? 'bg-amber-500/20 text-amber-300 border border-amber-500/40'
                : 'bg-slate-800 text-slate-400 hover:text-slate-200'
            }`}
          >
            <Music className="w-3.5 h-3.5" />
            <span className="text-[10px] hidden md:inline">BGM</span>
          </button>

          <button
            onClick={onToggleMute}
            title={isMuted ? '取消靜音' : '靜音音效'}
            className="p-1.5 rounded bg-slate-800 text-slate-400 hover:text-slate-200 text-xs transition-colors cursor-pointer"
          >
            {isMuted ? <VolumeX className="w-3.5 h-3.5" /> : <Volume2 className="w-3.5 h-3.5" />}
          </button>

          <button
            onClick={onOpenEncyclopedia}
            title="複製物圖鑑與遊戲指南"
            className="p-1.5 rounded bg-slate-800 text-slate-300 hover:bg-slate-700 text-xs transition-colors flex items-center gap-1 cursor-pointer"
          >
            <BookOpen className="w-3.5 h-3.5" />
            <span className="text-[10px] hidden sm:inline">圖鑑</span>
          </button>

          <button
            onClick={onRestartLevel}
            title="重新開始此關卡"
            className="p-1.5 rounded bg-slate-800 text-slate-300 hover:bg-slate-700 text-xs transition-colors cursor-pointer"
          >
            <RotateCcw className="w-3.5 h-3.5" />
          </button>
        </div>
      </div>

      {/* Swordfighter Mode Active Timer Bar */}
      {isSwordfighter && (
        <div className="w-full bg-slate-950 p-2 rounded-lg border border-sky-500/60 flex flex-col gap-1 shadow-[0_0_15px_rgba(56,189,248,0.2)]">
          <div className="flex justify-between items-center text-xs font-bold text-sky-300 px-1">
            <span className="flex items-center gap-1.5">
              <Sword className="w-3.5 h-3.5 text-sky-400" />
              <span>劍士模式啟動中！【空白鍵】斬擊破甲與反彈魔彈</span>
            </span>
            <span className="font-mono text-sky-400">{Math.ceil(swordfighterTimer / 60)} 秒</span>
          </div>
          <div className="w-full h-2 bg-slate-900 rounded-full overflow-hidden border border-sky-950">
            <div
              className="h-full bg-gradient-to-r from-sky-500 to-cyan-300 transition-all duration-100"
              style={{ width: `${Math.max(0, Math.min(100, (swordfighterTimer / 480) * 100))}%` }}
            />
          </div>
        </div>
      )}

      {/* Boss Health Bar if Boss exists */}
      {bossHp && (
        <div className="w-full bg-slate-950 p-2 rounded-lg border border-red-900/60 flex flex-col gap-1 animate-pulse">
          <div className="flex justify-between items-center text-xs font-bold text-red-400 px-1">
            <span className="tracking-wider">⚠️ {bossHp.name}</span>
            <span>
              {bossHp.current} / {bossHp.max}
            </span>
          </div>
          <div className="w-full h-2.5 bg-slate-900 rounded-full overflow-hidden border border-red-950">
            <div
              className="h-full bg-gradient-to-r from-red-600 to-rose-400 transition-all duration-200"
              style={{ width: `${Math.max(0, Math.min(100, (bossHp.current / bossHp.max) * 100))}%` }}
            />
          </div>
        </div>
      )}

      {/* Echo Selector Slots Bar */}
      <div className="flex items-center gap-1.5 overflow-x-auto pb-1 scrollbar-thin">
        {ECHO_CATALOG.map((echo, idx) => {
          const isSelected = selectedEcho.id === echo.id;
          return (
            <button
              key={echo.id}
              onClick={() => onSelectEcho(echo)}
              className={`flex items-center gap-1.5 px-2.5 py-1.5 rounded-lg border transition-all shrink-0 cursor-pointer text-left ${
                isSelected
                  ? 'bg-emerald-950/80 border-emerald-400 text-emerald-200 shadow-[0_0_12px_rgba(52,211,153,0.3)] -translate-y-0.5'
                  : 'bg-slate-800/80 border-slate-700 text-slate-300 hover:border-slate-500 hover:bg-slate-800'
              }`}
            >
              <span className="bg-black/60 text-amber-400 font-mono text-[10px] px-1.5 py-0.5 rounded font-bold">
                {idx + 1}
              </span>
              <span className="text-base leading-none">{echo.icon}</span>
              <div className="flex flex-col">
                <span className="text-xs font-bold leading-tight">{echo.name}</span>
                <span className="text-[10px] text-amber-300/80 font-mono leading-none">
                  耗能 {echo.cost}
                </span>
              </div>
            </button>
          );
        })}
      </div>

      {/* Quick Cast & Recall Bar for Desktop / Quick Click */}
      <div className="flex items-center justify-between gap-2 pt-1 border-t border-slate-800 text-xs text-slate-400">
        <div className="flex items-center gap-2">
          {isSwordfighter && onSwordAttack ? (
            <button
              onClick={onSwordAttack}
              className="px-3.5 py-1.5 rounded-lg bg-gradient-to-r from-sky-400 to-blue-500 hover:from-sky-300 hover:to-blue-400 text-slate-950 font-black text-xs flex items-center gap-1.5 transition-transform active:scale-95 shadow-lg cursor-pointer"
            >
              <Sword className="w-4 h-4" />
              曙光之劍斬擊！
              <kbd className="bg-sky-600 text-sky-100 text-[10px] px-1 rounded ml-1">Space</kbd>
            </button>
          ) : (
            <button
              onClick={onSummonEcho}
              className="px-3 py-1 rounded bg-amber-500 hover:bg-amber-400 text-slate-950 font-bold text-xs flex items-center gap-1.5 transition-colors shadow-sm active:translate-y-0.5 cursor-pointer"
            >
              <Sparkles className="w-3.5 h-3.5" />
              召喚【{selectedEcho.name}】
              <kbd className="bg-amber-600 text-amber-100 text-[10px] px-1 rounded ml-1">Space</kbd>
            </button>
          )}

          <button
            onClick={onRecallEcho}
            className="px-2.5 py-1 rounded bg-slate-800 hover:bg-slate-700 text-slate-300 text-xs flex items-center gap-1.5 transition-colors cursor-pointer border border-slate-700"
          >
            <Trash2 className="w-3.5 h-3.5 text-rose-400" />
            清除最舊
            <kbd className="bg-slate-900 text-slate-400 text-[10px] px-1 rounded ml-1">C</kbd>
          </button>
        </div>

        <div className="text-[11px] text-slate-400 hidden md:block">
          【1~{ECHO_CATALOG.length}】切換 ｜【WASD/方向鍵】移動 ｜【空白鍵】召喚/揮劍 ｜【E】劍士
        </div>
      </div>
    </div>
  );
};

