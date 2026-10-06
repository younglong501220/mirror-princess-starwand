import React from 'react';
import { PlayerUpgrades } from '../types/game';
import { soundManager } from '../utils/audio';
import { X, Sparkles, Heart, Zap, Sword, ShieldCheck, Footprints, Check, Flame, Layers } from 'lucide-react';

interface UpgradesModalProps {
  isOpen: boolean;
  onClose: () => void;
  upgrades: PlayerUpgrades;
  onPurchaseUpgrade: (type: keyof PlayerUpgrades, cost: number) => void;
}

export const UpgradesModal: React.FC<UpgradesModalProps> = ({
  isOpen,
  onClose,
  upgrades,
  onPurchaseUpgrade
}) => {
  if (!isOpen) return null;

  const handleBuy = (type: keyof PlayerUpgrades, cost: number) => {
    if (upgrades.mightCrystals >= cost) {
      soundManager.play('crystal');
      soundManager.play('secret');
      onPurchaseUpgrade(type, cost);
    }
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-950/85 backdrop-blur-sm animate-in fade-in duration-200">
      <div className="relative w-full max-w-lg bg-slate-900 border-2 border-amber-400 rounded-2xl shadow-[0_0_40px_rgba(251,191,36,0.3)] p-5 text-slate-100 flex flex-col max-h-[90vh]">
        {/* Modal Header */}
        <div className="flex items-center justify-between pb-3 border-b border-slate-800">
          <div className="flex items-center gap-2">
            <div className="w-8 h-8 rounded-lg bg-amber-500/20 border border-amber-400 flex items-center justify-center text-amber-300">
              <Sparkles className="w-4 h-4" />
            </div>
            <div>
              <h2 className="text-lg font-bold font-zelda text-amber-300">托力之殿 · 能力強化系統</h2>
              <span className="text-[11px] text-slate-400">消耗收集的力量結晶，永久強化薩爾達與托力之杖</span>
            </div>
          </div>
          <button
            onClick={onClose}
            className="p-1 rounded-lg hover:bg-slate-800 text-slate-400 hover:text-slate-200 transition-colors cursor-pointer"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* Current Crystal Balance Banner */}
        <div className="my-3 p-3 bg-gradient-to-r from-sky-950/80 via-slate-900 to-indigo-950/80 rounded-xl border border-sky-500/40 flex items-center justify-between">
          <div className="flex items-center gap-2">
            <span className="text-2xl animate-pulse">💎</span>
            <div>
              <div className="text-xs text-sky-200">當前持有的力量結晶</div>
              <div className="text-lg font-black text-sky-300 font-mono tracking-wider">
                {upgrades.mightCrystals} 顆
              </div>
            </div>
          </div>
          <div className="text-right text-[11px] text-slate-400 max-w-[170px]">
            在關卡中炸毀裂痕石牆或擊倒首領即可獲得！
          </div>
        </div>

        {/* Upgrades List */}
        <div className="flex flex-col gap-2.5 overflow-y-auto pr-1 py-1">
          {/* 1. Heart Container */}
          <div className="p-3 bg-slate-950/60 rounded-xl border border-slate-800 flex items-center justify-between gap-3">
            <div className="flex items-center gap-3">
              <div className="w-10 h-10 rounded-lg bg-rose-500/20 border border-rose-500/40 flex items-center justify-center text-rose-400 shrink-0">
                <Heart className="w-5 h-5 fill-rose-500" />
              </div>
              <div>
                <div className="text-sm font-bold text-slate-100 flex items-center gap-2">
                  心之容器 (生命上限 +1)
                  <span className="text-[10px] px-1.5 py-0.5 rounded bg-slate-800 text-rose-300 font-mono">
                    目前: +{upgrades.bonusHearts} 心
                  </span>
                </div>
                <div className="text-xs text-slate-400 mt-0.5">
                  增加薩爾達公主的最大體力，提高冒險容錯率。（最高 +2 顆）
                </div>
              </div>
            </div>
            {upgrades.bonusHearts >= 2 ? (
              <span className="text-xs font-bold text-emerald-400 flex items-center gap-1 shrink-0 px-3 py-1 bg-emerald-950/50 rounded-lg border border-emerald-500/30">
                <Check className="w-3.5 h-3.5" /> 已滿級
              </span>
            ) : (
              <button
                onClick={() => handleBuy('bonusHearts', 2)}
                disabled={upgrades.mightCrystals < 2}
                className={`px-3 py-1.5 rounded-lg text-xs font-bold transition-all shrink-0 cursor-pointer ${
                  upgrades.mightCrystals >= 2
                    ? 'bg-amber-500 hover:bg-amber-400 text-slate-950 shadow-md active:scale-95'
                    : 'bg-slate-800 text-slate-500 cursor-not-allowed'
                }`}
              >
                消耗 2 💎
              </button>
            )}
          </div>

          {/* 2. Tri Capacity */}
          <div className="p-3 bg-slate-950/60 rounded-xl border border-slate-800 flex items-center justify-between gap-3">
            <div className="flex items-center gap-3">
              <div className="w-10 h-10 rounded-lg bg-amber-500/20 border border-amber-500/40 flex items-center justify-center text-amber-300 shrink-0">
                <Zap className="w-5 h-5 fill-amber-400" />
              </div>
              <div>
                <div className="text-sm font-bold text-slate-100 flex items-center gap-2">
                  托力能量擴充 (上限 +1)
                  <span className="text-[10px] px-1.5 py-0.5 rounded bg-slate-800 text-amber-300 font-mono">
                    目前: {upgrades.maxTriEnergy} 點
                  </span>
                </div>
                <div className="text-xs text-slate-400 mt-0.5">
                  托力獲得更強大的力量，可同時召喚更多魔物或大型環境物件。（最高 6 點）
                </div>
              </div>
            </div>
            {upgrades.maxTriEnergy >= 6 ? (
              <span className="text-xs font-bold text-emerald-400 flex items-center gap-1 shrink-0 px-3 py-1 bg-emerald-950/50 rounded-lg border border-emerald-500/30">
                <Check className="w-3.5 h-3.5" /> 已滿級
              </span>
            ) : (
              <button
                onClick={() => handleBuy('maxTriEnergy', 3)}
                disabled={upgrades.mightCrystals < 3}
                className={`px-3 py-1.5 rounded-lg text-xs font-bold transition-all shrink-0 cursor-pointer ${
                  upgrades.mightCrystals >= 3
                    ? 'bg-amber-500 hover:bg-amber-400 text-slate-950 shadow-md active:scale-95'
                    : 'bg-slate-800 text-slate-500 cursor-not-allowed'
                }`}
              >
                消耗 3 💎
              </button>
            )}
          </div>

          {/* 3. Swordfighter Mode Unlock */}
          <div className="p-3 bg-slate-950/60 rounded-xl border border-slate-800 flex items-center justify-between gap-3">
            <div className="flex items-center gap-3">
              <div className="w-10 h-10 rounded-lg bg-sky-500/20 border border-sky-500/40 flex items-center justify-center text-sky-300 shrink-0">
                <Sword className="w-5 h-5" />
              </div>
              <div>
                <div className="text-sm font-bold text-slate-100 flex items-center gap-2">
                  解鎖：劍士模式 (Swordfighter Form)
                  {upgrades.swordfighterUnlocked && (
                    <span className="text-[10px] px-1.5 py-0.5 rounded bg-sky-950 text-sky-300 font-mono border border-sky-500/30">
                      已解鎖 [E鍵變身]
                    </span>
                  )}
                </div>
                <div className="text-xs text-slate-400 mt-0.5">
                  化身為神聖劍士幽靈，持大師之劍親自近戰斬擊、發射劍氣並反彈敵方投射物！
                </div>
              </div>
            </div>
            {upgrades.swordfighterUnlocked ? (
              <span className="text-xs font-bold text-emerald-400 flex items-center gap-1 shrink-0 px-3 py-1 bg-emerald-950/50 rounded-lg border border-emerald-500/30">
                <Check className="w-3.5 h-3.5" /> 已習得
              </span>
            ) : (
              <button
                onClick={() => handleBuy('swordfighterUnlocked', 4)}
                disabled={upgrades.mightCrystals < 4}
                className={`px-3 py-1.5 rounded-lg text-xs font-bold transition-all shrink-0 cursor-pointer ${
                  upgrades.mightCrystals >= 4
                    ? 'bg-gradient-to-r from-sky-400 to-blue-500 hover:from-sky-300 hover:to-blue-400 text-slate-950 shadow-md active:scale-95'
                    : 'bg-slate-800 text-slate-500 cursor-not-allowed'
                }`}
              >
                消耗 4 💎
              </button>
            )}
          </div>

          {/* 4. Pegasus Boots */}
          <div className="p-3 bg-slate-950/60 rounded-xl border border-slate-800 flex items-center justify-between gap-3">
            <div className="flex items-center gap-3">
              <div className="w-10 h-10 rounded-lg bg-teal-500/20 border border-teal-500/40 flex items-center justify-center text-teal-300 shrink-0">
                <Footprints className="w-5 h-5" />
              </div>
              <div>
                <div className="text-sm font-bold text-slate-100 flex items-center gap-2">
                  飛馬之靴 (移動速度 +25%)
                </div>
                <div className="text-xs text-slate-400 mt-0.5">
                  提升薩爾達跑步速度，更靈巧地躲避魔物衝撞與投擲物。
                </div>
              </div>
            </div>
            {upgrades.pegasusBoots ? (
              <span className="text-xs font-bold text-emerald-400 flex items-center gap-1 shrink-0 px-3 py-1 bg-emerald-950/50 rounded-lg border border-emerald-500/30">
                <Check className="w-3.5 h-3.5" /> 已裝備
              </span>
            ) : (
              <button
                onClick={() => handleBuy('pegasusBoots', 2)}
                disabled={upgrades.mightCrystals < 2}
                className={`px-3 py-1.5 rounded-lg text-xs font-bold transition-all shrink-0 cursor-pointer ${
                  upgrades.mightCrystals >= 2
                    ? 'bg-amber-500 hover:bg-amber-400 text-slate-950 shadow-md active:scale-95'
                    : 'bg-slate-800 text-slate-500 cursor-not-allowed'
                }`}
              >
                消耗 2 💎
              </button>
            )}
          </div>

          {/* 5. Echo Mastery */}
          <div className="p-3 bg-slate-950/60 rounded-xl border border-slate-800 flex items-center justify-between gap-3">
            <div className="flex items-center gap-3">
              <div className="w-10 h-10 rounded-lg bg-emerald-500/20 border border-emerald-500/40 flex items-center justify-center text-emerald-300 shrink-0">
                <ShieldCheck className="w-5 h-5" />
              </div>
              <div>
                <div className="text-sm font-bold text-slate-100 flex items-center gap-2">
                  魔物統御印記 (魔物增幅)
                </div>
                <div className="text-xs text-slate-400 mt-0.5">
                  友方史萊姆與莫布林血量 +50%，長矛與撞擊傷害 +1！
                </div>
              </div>
            </div>
            {upgrades.echoMastery ? (
              <span className="text-xs font-bold text-emerald-400 flex items-center gap-1 shrink-0 px-3 py-1 bg-emerald-950/50 rounded-lg border border-emerald-500/30">
                <Check className="w-3.5 h-3.5" /> 已解鎖
              </span>
            ) : (
              <button
                onClick={() => handleBuy('echoMastery', 3)}
                disabled={upgrades.mightCrystals < 3}
                className={`px-3 py-1.5 rounded-lg text-xs font-bold transition-all shrink-0 cursor-pointer ${
                  upgrades.mightCrystals >= 3
                    ? 'bg-amber-500 hover:bg-amber-400 text-slate-950 shadow-md active:scale-95'
                    : 'bg-slate-800 text-slate-500 cursor-not-allowed'
                }`}
              >
                消耗 3 💎
              </button>
            )}
          </div>

          {/* 6. Bomb Flower Mastery */}
          <div className="p-3 bg-slate-950/60 rounded-xl border border-slate-800 flex items-center justify-between gap-3">
            <div className="flex items-center gap-3">
              <div className="w-10 h-10 rounded-lg bg-orange-500/20 border border-orange-500/40 flex items-center justify-center text-orange-400 shrink-0">
                <Flame className="w-5 h-5" />
              </div>
              <div>
                <div className="text-sm font-bold text-slate-100 flex items-center gap-2">
                  炸彈花奧義 (範圍 +50% · 傷害 +4)
                </div>
                <div className="text-xs text-slate-400 mt-0.5">
                  所有炸彈花的爆風範圍擴大 50%，受攻擊引爆時造成毀滅性的 12 點巨大破甲傷害！
                </div>
              </div>
            </div>
            {upgrades.bombMastery ? (
              <span className="text-xs font-bold text-emerald-400 flex items-center gap-1 shrink-0 px-3 py-1 bg-emerald-950/50 rounded-lg border border-emerald-500/30">
                <Check className="w-3.5 h-3.5" /> 已習得
              </span>
            ) : (
              <button
                onClick={() => handleBuy('bombMastery', 3)}
                disabled={upgrades.mightCrystals < 3}
                className={`px-3 py-1.5 rounded-lg text-xs font-bold transition-all shrink-0 cursor-pointer ${
                  upgrades.mightCrystals >= 3
                    ? 'bg-amber-500 hover:bg-amber-400 text-slate-950 shadow-md active:scale-95'
                    : 'bg-slate-800 text-slate-500 cursor-not-allowed'
                }`}
              >
                消耗 3 💎
              </button>
            )}
          </div>

          {/* 7. Ancient Sheikah Echo Mastery */}
          <div className="p-3 bg-slate-950/60 rounded-xl border border-slate-800 flex items-center justify-between gap-3">
            <div className="flex items-center gap-3">
              <div className="w-10 h-10 rounded-lg bg-cyan-500/20 border border-cyan-500/40 flex items-center justify-center text-cyan-300 shrink-0">
                <Layers className="w-5 h-5" />
              </div>
              <div>
                <div className="text-sm font-bold text-slate-100 flex items-center gap-2">
                  古代席卡秘術 (強化複製物能力)
                </div>
                <div className="text-xs text-slate-400 mt-0.5">
                  解鎖古代守衛石像的高級引誘反彈護盾，彈簧跳板彈射距離提升至 4 格！
                </div>
              </div>
            </div>
            {upgrades.advancedEchoesUnlocked ? (
              <span className="text-xs font-bold text-emerald-400 flex items-center gap-1 shrink-0 px-3 py-1 bg-emerald-950/50 rounded-lg border border-emerald-500/30">
                <Check className="w-3.5 h-3.5" /> 已解鎖
              </span>
            ) : (
              <button
                onClick={() => handleBuy('advancedEchoesUnlocked', 3)}
                disabled={upgrades.mightCrystals < 3}
                className={`px-3 py-1.5 rounded-lg text-xs font-bold transition-all shrink-0 cursor-pointer ${
                  upgrades.mightCrystals >= 3
                    ? 'bg-amber-500 hover:bg-amber-400 text-slate-950 shadow-md active:scale-95'
                    : 'bg-slate-800 text-slate-500 cursor-not-allowed'
                }`}
              >
                消耗 3 💎
              </button>
            )}
          </div>
        </div>
      </div>
    </div>
  );
};
