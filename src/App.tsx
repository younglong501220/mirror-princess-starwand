/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import React, { useState, useEffect, useCallback } from 'react';
import { GameCanvas } from './components/GameCanvas';
import { HUD } from './components/HUD';
import { TouchControls } from './components/TouchControls';
import {
  LevelCompleteModal,
  GameOverModal,
  LevelSelectModal,
  EncyclopediaModal
} from './components/Modals';
import { UpgradesModal } from './components/UpgradesModal';
import { ECHO_CATALOG, LEVELS } from './utils/levels';
import { soundManager } from './utils/audio';
import { EchoItem, LevelData, PlayerUpgrades } from './types/game';
import {
  Compass,
  Lightbulb,
  Maximize2,
  Minimize2,
  Sparkles,
  Layers,
  Crown
} from 'lucide-react';

export default function App() {
  const [currentLevelIndex, setCurrentLevelIndex] = useState(0);
  const [replayKey, setReplayKey] = useState(0);
  const currentLevel: LevelData = LEVELS[currentLevelIndex] || LEVELS[0];

  // Upgrades & Player progression state
  const [upgrades, setUpgrades] = useState<PlayerUpgrades>({
    mightCrystals: 2, // Initial 2 crystals for instant experimentation
    maxTriEnergy: 4,
    bonusHearts: 0,
    pegasusBoots: false,
    echoMastery: false,
    swordfighterUnlocked: false
  });

  const [selectedEcho, setSelectedEcho] = useState<EchoItem>(ECHO_CATALOG[0]);
  const [hudData, setHudData] = useState<{
    hp: number;
    maxHp: number;
    usedTri: number;
    maxTri: number;
    activeCount: number;
    bossHp?: { current: number; max: number; name: string };
    swordfighterTimer?: number;
    isSwordfighter?: boolean;
  }>({
    hp: 3,
    maxHp: 3,
    usedTri: 0,
    maxTri: 4,
    activeCount: 0,
    swordfighterTimer: 0,
    isSwordfighter: false
  });

  // Action Triggers for canvas
  const [activeEchoTrigger, setActiveEchoTrigger] = useState(0);
  const [recallEchoTrigger, setRecallEchoTrigger] = useState(0);
  const [swordfighterTrigger, setSwordfighterTrigger] = useState(0);
  const [swordAttackTrigger, setSwordAttackTrigger] = useState(0);
  const [moveInput, setMoveInput] = useState<{ dx: number; dy: number }>({ dx: 0, dy: 0 });

  // Modals & UI States
  const [isLevelCompleteOpen, setIsLevelCompleteOpen] = useState(false);
  const [isGameOverOpen, setIsGameOverOpen] = useState(false);
  const [isLevelSelectOpen, setIsLevelSelectOpen] = useState(false);
  const [isEncyclopediaOpen, setIsEncyclopediaOpen] = useState(false);
  const [isUpgradesOpen, setIsUpgradesOpen] = useState(false);
  const [showHints, setShowHints] = useState(true);
  const [isFullscreen, setIsFullscreen] = useState(false);
  const [isMuted, setIsMuted] = useState(false);
  const [isBgmActive, setIsBgmActive] = useState(false);

  const [levelStats, setLevelStats] = useState<{ time: number; echoes: number; damage: number }>({
    time: 0,
    echoes: 0,
    damage: 0
  });

  // Global Keyboard number keys 1~9 to select echoes
  useEffect(() => {
    const handleKeySelect = (e: KeyboardEvent) => {
      const num = parseInt(e.key);
      if (!isNaN(num) && num >= 1 && num <= ECHO_CATALOG.length) {
        setSelectedEcho(ECHO_CATALOG[num - 1]);
      }
    };
    window.addEventListener('keydown', handleKeySelect);
    return () => window.removeEventListener('keydown', handleKeySelect);
  }, []);

  const handleSummonEcho = useCallback(() => {
    setActiveEchoTrigger(prev => prev + 1);
  }, []);

  const handleRecallEcho = useCallback(() => {
    setRecallEchoTrigger(prev => prev + 1);
  }, []);

  const handleToggleSwordfighter = useCallback(() => {
    setSwordfighterTrigger(prev => prev + 1);
  }, []);

  const handleSwordAttack = useCallback(() => {
    setSwordAttackTrigger(prev => prev + 1);
  }, []);

  const handleCycleEcho = useCallback((step: number) => {
    setSelectedEcho(prev => {
      const currentIndex = ECHO_CATALOG.findIndex(e => e.id === prev.id);
      const nextIndex = (currentIndex + step + ECHO_CATALOG.length) % ECHO_CATALOG.length;
      return ECHO_CATALOG[nextIndex];
    });
  }, []);

  const handleCollectCrystal = useCallback(() => {
    setUpgrades(prev => ({
      ...prev,
      mightCrystals: prev.mightCrystals + 1
    }));
  }, []);

  const handlePurchaseUpgrade = (type: keyof PlayerUpgrades, cost: number) => {
    setUpgrades(prev => {
      if (prev.mightCrystals < cost) return prev;
      const next = { ...prev, mightCrystals: prev.mightCrystals - cost };
      if (type === 'bonusHearts') {
        next.bonusHearts = Math.min(2, prev.bonusHearts + 1);
      } else if (type === 'maxTriEnergy') {
        next.maxTriEnergy = Math.min(6, prev.maxTriEnergy + 1);
      } else if (type === 'pegasusBoots') {
        next.pegasusBoots = true;
      } else if (type === 'echoMastery') {
        next.echoMastery = true;
      } else if (type === 'swordfighterUnlocked') {
        next.swordfighterUnlocked = true;
      } else if (type === 'bombMastery') {
        next.bombMastery = true;
      } else if (type === 'advancedEchoesUnlocked') {
        next.advancedEchoesUnlocked = true;
      }
      return next;
    });
  };

  const handleLevelComplete = useCallback((stats: { time: number; echoes: number; damage: number }) => {
    setLevelStats(stats);
    // Reward +1 might crystal on clear
    setUpgrades(prev => ({ ...prev, mightCrystals: prev.mightCrystals + 1 }));
    setIsLevelCompleteOpen(true);
  }, []);

  const handleGameOver = useCallback(() => {
    setIsGameOverOpen(true);
  }, []);

  const handleNextLevel = useCallback(() => {
    setIsLevelCompleteOpen(false);
    setCurrentLevelIndex(prev => (prev < LEVELS.length - 1 ? prev + 1 : 0));
    setReplayKey(k => k + 1);
  }, []);

  const handleReplayLevel = useCallback(() => {
    setIsLevelCompleteOpen(false);
    setIsGameOverOpen(false);
    setReplayKey(k => k + 1);
  }, []);

  const handleSelectLevel = useCallback((levelId: number) => {
    const idx = LEVELS.findIndex(l => l.id === levelId);
    if (idx !== -1) {
      setCurrentLevelIndex(idx);
      setReplayKey(k => k + 1);
      setIsLevelSelectOpen(false);
    }
  }, []);

  const handleUpdateHUD = useCallback((data: {
    hp: number;
    maxHp: number;
    usedTri: number;
    maxTri: number;
    activeCount: number;
    bossHp?: { current: number; max: number; name: string };
    swordfighterTimer?: number;
    isSwordfighter?: boolean;
  }) => {
    setHudData(data);
  }, []);

  const toggleMute = () => {
    const nextMuted = !isMuted;
    setIsMuted(nextMuted);
    soundManager.setMuted(nextMuted);
  };

  const toggleBgm = () => {
    const active = soundManager.toggleBgm();
    setIsBgmActive(active);
  };

  const toggleFullscreen = () => {
    if (!document.fullscreenElement) {
      document.documentElement.requestFullscreen().catch(() => {});
      setIsFullscreen(true);
    } else {
      if (document.exitFullscreen) {
        document.exitFullscreen().catch(() => {});
        setIsFullscreen(false);
      }
    }
  };

  return (
    <div className="min-h-screen bg-slate-950 text-slate-100 flex flex-col items-center justify-between p-2 sm:p-4 select-none">
      {/* Top Header / Hyrule Banner */}
      <header className="w-full max-w-[800px] mb-2 flex flex-col gap-1.5">
        <div className="flex items-center justify-between gap-2 border-b border-amber-500/30 pb-2">
          {/* Logo & Title */}
          <div className="flex items-center gap-2.5">
            <div className="w-8 h-8 rounded-lg bg-amber-500/20 border border-amber-400 flex items-center justify-center text-amber-300 shadow-[0_0_10px_#f59e0b]">
              <Sparkles className="w-4 h-4" />
            </div>
            <div>
              <h1 className="text-base sm:text-lg font-bold font-zelda text-transparent bg-clip-text bg-gradient-to-r from-amber-300 via-yellow-200 to-amber-500 tracking-wider">
                薩爾達傳說：智慧的再現
              </h1>
              <span className="text-[11px] text-slate-400 font-mono tracking-tight block">
                Zelda: Echoes of Wisdom · 托力之杖強化版
              </span>
            </div>
          </div>

          {/* Quick Menu Tools */}
          <div className="flex items-center gap-1.5 sm:gap-2">
            <button
              onClick={() => setIsUpgradesOpen(true)}
              className="px-2.5 py-1 rounded-lg bg-sky-950/80 hover:bg-sky-900 border border-sky-400/50 text-sky-200 text-xs font-bold flex items-center gap-1 transition-all cursor-pointer shadow-sm active:scale-95"
            >
              <Crown className="w-3.5 h-3.5 text-amber-400" />
              <span>托力祭壇</span>
            </button>

            <button
              onClick={() => setIsLevelSelectOpen(true)}
              className="px-2.5 py-1 rounded-lg bg-slate-800 hover:bg-slate-700 text-amber-300 text-xs font-semibold flex items-center gap-1 border border-slate-700 transition-colors cursor-pointer"
            >
              <Layers className="w-3.5 h-3.5" />
              <span className="hidden sm:inline">關卡選單</span>
            </button>

            <button
              onClick={() => setShowHints(prev => !prev)}
              className={`p-1.5 rounded-lg border text-xs transition-colors cursor-pointer ${
                showHints
                  ? 'bg-amber-500/20 text-amber-300 border-amber-500/40'
                  : 'bg-slate-800 text-slate-400 border-slate-700 hover:text-slate-200'
              }`}
              title="提示說明切換"
            >
              <Lightbulb className="w-4 h-4" />
            </button>

            <button
              onClick={toggleFullscreen}
              className="p-1.5 rounded-lg bg-slate-800 hover:bg-slate-700 text-slate-400 hover:text-slate-200 border border-slate-700 text-xs transition-colors cursor-pointer"
              title="全螢幕切換"
            >
              {isFullscreen ? <Minimize2 className="w-4 h-4" /> : <Maximize2 className="w-4 h-4" />}
            </button>
          </div>
        </div>

        {/* Current Level Hints Banner */}
        {showHints && (
          <div className="bg-slate-900/90 border border-amber-500/30 rounded-lg p-2.5 flex items-start gap-2.5 text-xs text-slate-300 animate-in fade-in duration-200">
            <Compass className="w-4 h-4 text-amber-400 shrink-0 mt-0.5" />
            <div className="flex-1">
              <span className="font-bold text-amber-300 mr-2">{currentLevel.title}</span>
              <span className="text-slate-300">{currentLevel.desc}</span>
            </div>
          </div>
        )}
      </header>

      {/* Main Game Arena */}
      <main className="w-full flex flex-col items-center">
        {/* Game Canvas */}
        <GameCanvas
          key={`level-${currentLevel.id}-${replayKey}`}
          level={currentLevel}
          selectedEcho={selectedEcho}
          upgrades={upgrades}
          onLevelComplete={handleLevelComplete}
          onGameOver={handleGameOver}
          onCollectCrystal={handleCollectCrystal}
          onUpdateHUD={handleUpdateHUD}
          activeEchoTrigger={activeEchoTrigger}
          recallEchoTrigger={recallEchoTrigger}
          swordfighterTrigger={swordfighterTrigger}
          swordAttackTrigger={swordAttackTrigger}
          moveInput={moveInput}
        />

        {/* HUD Control Bar */}
        <HUD
          hp={hudData.hp}
          maxHp={hudData.maxHp}
          usedTri={hudData.usedTri}
          maxTri={hudData.maxTri}
          mightCrystals={upgrades.mightCrystals}
          selectedEcho={selectedEcho}
          onSelectEcho={setSelectedEcho}
          onSummonEcho={handleSummonEcho}
          onRecallEcho={handleRecallEcho}
          onRestartLevel={handleReplayLevel}
          onOpenEncyclopedia={() => setIsEncyclopediaOpen(true)}
          onOpenUpgrades={() => setIsUpgradesOpen(true)}
          isMuted={isMuted}
          onToggleMute={toggleMute}
          isBgmActive={isBgmActive}
          onToggleBgm={toggleBgm}
          bossHp={hudData.bossHp}
          levelTitle={currentLevel.title}
          swordfighterUnlocked={upgrades.swordfighterUnlocked}
          isSwordfighter={hudData.isSwordfighter}
          swordfighterTimer={hudData.swordfighterTimer}
          onToggleSwordfighter={handleToggleSwordfighter}
          onSwordAttack={handleSwordAttack}
        />

        {/* Mobile Touch Controls */}
        <TouchControls
          onMoveChange={(dx, dy) => setMoveInput({ dx, dy })}
          onSummon={handleSummonEcho}
          onRecall={handleRecallEcho}
          onCycleEcho={handleCycleEcho}
          selectedEcho={selectedEcho}
          swordfighterUnlocked={upgrades.swordfighterUnlocked}
          isSwordfighter={hudData.isSwordfighter}
          onToggleSwordfighter={handleToggleSwordfighter}
          onSwordAttack={handleSwordAttack}
        />
      </main>

      {/* Footer Info */}
      <footer className="w-full max-w-[800px] mt-4 pt-2 border-t border-slate-800 text-center text-xs text-slate-400 flex flex-col sm:flex-row items-center justify-between gap-1">
        <div>
          <span>智慧與戰術：</span>
          <span className="text-amber-300 font-semibold">炸彈花破石壁</span> ·{' '}
          <span className="text-sky-300 font-semibold">浮游水塊滅火</span> ·{' '}
          <span className="text-amber-300 font-semibold">移動浮板越深淵</span> ·{' '}
          <span className="text-blue-300 font-semibold">大師劍士模式</span>
        </div>
        <div className="text-[11px] text-slate-400">
          Powered by HTML5 Canvas & Web Audio API
        </div>
      </footer>

      {/* Modals */}
      <UpgradesModal
        isOpen={isUpgradesOpen}
        onClose={() => setIsUpgradesOpen(false)}
        upgrades={upgrades}
        onPurchaseUpgrade={handlePurchaseUpgrade}
      />

      <LevelCompleteModal
        isOpen={isLevelCompleteOpen}
        level={currentLevel}
        stats={levelStats}
        onNextLevel={handleNextLevel}
        onReplay={handleReplayLevel}
        isLastLevel={currentLevelIndex === LEVELS.length - 1}
      />

      <GameOverModal
        isOpen={isGameOverOpen}
        onRetry={handleReplayLevel}
      />

      <LevelSelectModal
        isOpen={isLevelSelectOpen}
        onClose={() => setIsLevelSelectOpen(false)}
        currentLevelId={currentLevel.id}
        onSelectLevel={handleSelectLevel}
      />

      <EncyclopediaModal
        isOpen={isEncyclopediaOpen}
        onClose={() => setIsEncyclopediaOpen(false)}
        selectedEcho={selectedEcho}
        onSelectEcho={echo => {
          setSelectedEcho(echo);
          setIsEncyclopediaOpen(false);
        }}
      />
    </div>
  );
}

