import React, { useEffect, useRef, useCallback } from 'react';
import {
  ActiveEcho,
  EchoItem,
  Enemy,
  FloatingText,
  LevelData,
  MovingPlatform,
  Particle,
  Player,
  PlayerUpgrades,
  Projectile,
  TILE,
  TriPartner
} from '../types/game';
import { soundManager } from '../utils/audio';

interface GameCanvasProps {
  level: LevelData;
  selectedEcho: EchoItem;
  upgrades: PlayerUpgrades;
  onLevelComplete: (stats: { time: number; echoes: number; damage: number }) => void;
  onGameOver: () => void;
  onCollectCrystal: () => void;
  onUpdateHUD: (data: {
    hp: number;
    maxHp: number;
    usedTri: number;
    maxTri: number;
    activeCount: number;
    bossHp?: { current: number; max: number; name: string };
    swordfighterTimer?: number;
    isSwordfighter?: boolean;
  }) => void;
  activeEchoTrigger: number; // Increment to trigger echo spawn from UI
  recallEchoTrigger: number; // Increment to trigger recall from UI
  swordfighterTrigger?: number; // Increment to trigger swordfighter form
  swordAttackTrigger?: number; // Increment to trigger sword slash
  moveInput: { dx: number; dy: number }; // From virtual touch d-pad or keyboard
}

const TILE_SIZE = 40;
const COLS = 20;
const ROWS = 13;

export const GameCanvas: React.FC<GameCanvasProps> = ({
  level,
  selectedEcho,
  upgrades,
  onLevelComplete,
  onGameOver,
  onCollectCrystal,
  onUpdateHUD,
  activeEchoTrigger,
  recallEchoTrigger,
  swordfighterTrigger = 0,
  swordAttackTrigger = 0,
  moveInput
}) => {
  const canvasRef = useRef<HTMLCanvasElement | null>(null);

  // Callbacks and input refs to prevent infinite loop restarts
  const onLevelCompleteRef = useRef(onLevelComplete);
  onLevelCompleteRef.current = onLevelComplete;

  const onGameOverRef = useRef(onGameOver);
  onGameOverRef.current = onGameOver;

  const onCollectCrystalRef = useRef(onCollectCrystal);
  onCollectCrystalRef.current = onCollectCrystal;

  const onUpdateHUDRef = useRef(onUpdateHUD);
  onUpdateHUDRef.current = onUpdateHUD;

  const moveInputRef = useRef(moveInput);
  moveInputRef.current = moveInput;

  const upgradesRef = useRef(upgrades);
  upgradesRef.current = upgrades;

  // Track previous HUD state to only trigger React updates when values actually change
  const lastHudStateRef = useRef<{
    hp: number;
    maxHp: number;
    usedTri: number;
    maxTri: number;
    activeCount: number;
    bossHpCurrent?: number;
    isSwordfighter?: boolean;
    swordfighterTimerSec?: number;
  }>({
    hp: -1,
    maxHp: -1,
    usedTri: -1,
    maxTri: -1,
    activeCount: -1,
    bossHpCurrent: undefined,
    isSwordfighter: false,
    swordfighterTimerSec: 0
  });

  // Core Game State Ref
  const gameStateRef = useRef<{
    map: number[][];
    player: Player;
    tri: TriPartner;
    echoes: ActiveEcho[];
    enemies: Enemy[];
    projectiles: Projectile[];
    particles: Particle[];
    floatingTexts: FloatingText[];
    movingPlatforms: MovingPlatform[];
    keys: Record<string, boolean>;
    switchActivated: boolean;
    isCompleted: boolean;
    isDead: boolean;
    screenShake: number;
    echoCount: number;
    damageCount: number;
    startTime: number;
    levelId: number;
  }>({
    map: [],
    player: {
      x: 80,
      y: 200,
      w: 26,
      h: 26,
      hp: 3,
      maxHp: 3,
      dir: 'right',
      speed: 2.8,
      invulnerable: 0,
      isMoving: false,
      castAnim: 0,
      isSwordfighter: false,
      swordfighterTimer: 0,
      swordfighterEnergy: 100,
      swordCooldown: 0,
      slashAnim: 0
    },
    tri: { x: 80, y: 200, targetX: 80, targetY: 200, pulse: 0 },
    echoes: [],
    enemies: [],
    projectiles: [],
    particles: [],
    floatingTexts: [],
    movingPlatforms: [],
    keys: {},
    switchActivated: false,
    isCompleted: false,
    isDead: false,
    screenShake: 0,
    echoCount: 0,
    damageCount: 0,
    startTime: Date.now(),
    levelId: level.id
  });

  const selectedEchoRef = useRef(selectedEcho);
  selectedEchoRef.current = selectedEcho;

  // Initialize Level
  const initLevel = useCallback((lvl: LevelData) => {
    const mapCopy = lvl.map.map(row => [...row]);
    const px = lvl.playerStart.x * TILE_SIZE + 7;
    const py = lvl.playerStart.y * TILE_SIZE + 7;

    const initialEnemies: Enemy[] = lvl.enemies.map((e, idx) => ({
      id: `enemy-${idx}-${Date.now()}`,
      type: e.type,
      name:
        e.type === 'shadow_lord'
          ? '暗影魔君的黑影'
          : e.type === 'boss'
          ? '虛無黑影騎士'
          : e.type === 'dark_boarguard'
          ? '暗影野豬兵'
          : e.type === 'dark_bat'
          ? '暗影夜蝠'
          : '暗影史萊姆',
      x: e.x,
      y: e.y,
      w: e.boss ? 46 : e.ranged ? 34 : 26,
      h: e.boss ? 46 : e.ranged ? 34 : 26,
      hp: e.hp,
      maxHp: e.hp,
      speed: e.speed || (e.boss ? 1.4 : 1.2),
      ranged: e.ranged,
      boss: e.boss,
      attackCooldown: 30,
      dir: 'left',
      state: 'idle',
      chargeTimer: 0
    }));

    const maxHp = 3 + upgradesRef.current.bonusHearts;
    const baseSpeed = upgradesRef.current.pegasusBoots ? 3.5 : 2.8;

    gameStateRef.current = {
      map: mapCopy,
      player: {
        x: px,
        y: py,
        w: 26,
        h: 26,
        hp: maxHp,
        maxHp: maxHp,
        dir: 'right',
        speed: baseSpeed,
        invulnerable: 0,
        isMoving: false,
        castAnim: 0,
        isSwordfighter: false,
        swordfighterTimer: 0,
        swordfighterEnergy: 100,
        swordCooldown: 0,
        slashAnim: 0
      },
      tri: { x: px, y: py, targetX: px, targetY: py, pulse: 0 },
      echoes: [],
      enemies: initialEnemies,
      projectiles: [],
      particles: [],
      floatingTexts: [],
      movingPlatforms: lvl.movingPlatforms ? lvl.movingPlatforms.map(mp => ({ ...mp })) : [],
      keys: gameStateRef.current.keys || {},
      switchActivated: false,
      isCompleted: false,
      isDead: false,
      screenShake: 0,
      echoCount: 0,
      damageCount: 0,
      startTime: Date.now(),
      levelId: lvl.id
    };

    lastHudStateRef.current = {
      hp: -1,
      maxHp: -1,
      usedTri: -1,
      maxTri: -1,
      activeCount: -1,
      bossHpCurrent: undefined,
      isSwordfighter: false,
      swordfighterTimerSec: 0
    };
  }, []);

  // Sync Level changes
  useEffect(() => {
    initLevel(level);
  }, [level, initLevel]);

  // Utility to calculate current used energy
  const getUsedTriEnergy = (echoes: ActiveEcho[]) => {
    return echoes.reduce((sum, echo) => sum + echo.cost, 0);
  };

  // Particle helper
  const addParticles = (
    x: number,
    y: number,
    color: string,
    count = 8,
    shape: 'circle' | 'spark' | 'triangle' | 'ring' | 'water' = 'circle'
  ) => {
    for (let i = 0; i < count; i++) {
      const angle = Math.random() * Math.PI * 2;
      const speed = 1 + Math.random() * 3.5;
      gameStateRef.current.particles.push({
        x,
        y,
        vx: Math.cos(angle) * speed,
        vy: Math.sin(angle) * speed,
        color,
        life: 25 + Math.floor(Math.random() * 15),
        maxLife: 40,
        size: 2 + Math.random() * 3,
        shape
      });
    }
  };

  const addFloatingText = (x: number, y: number, text: string, color: string) => {
    gameStateRef.current.floatingTexts.push({
      x,
      y,
      text,
      color,
      life: 45,
      maxLife: 45,
      vy: -1.2
    });
  };

  // Despawn oldest echo
  const removeOldestEcho = useCallback(() => {
    const s = gameStateRef.current;
    if (s.echoes.length > 0) {
      const removed = s.echoes.shift()!;
      addParticles(removed.x + removed.w / 2, removed.y + removed.h / 2, '#ffe066', 12, 'spark');
      soundManager.play('recall');
    }
  }, []);

  // Spawn currently selected Echo
  const spawnEcho = useCallback(() => {
    const s = gameStateRef.current;
    if (s.isCompleted || s.isDead) return;

    const echoItem = selectedEchoRef.current;
    const maxTri = upgradesRef.current.maxTriEnergy;

    // Check Lumi Energy limit
    while (getUsedTriEnergy(s.echoes) + echoItem.cost > maxTri && s.echoes.length > 0) {
      const removed = s.echoes.shift()!;
      addParticles(removed.x + removed.w / 2, removed.y + removed.h / 2, '#ffea75', 10, 'spark');
    }

    // Determine spawn coordinate based on direction
    let sx = s.player.x;
    let sy = s.player.y;

    if (echoItem.solid) {
      // Clear clearance for solid objects so Aria is not embedded
      if (s.player.dir === 'left') sx = s.player.x - echoItem.w - 8;
      else if (s.player.dir === 'right') sx = s.player.x + s.player.w + 8;
      else if (s.player.dir === 'up') sy = s.player.y - echoItem.h - 8;
      else if (s.player.dir === 'down') sy = s.player.y + s.player.h + 8;
    } else {
      const offset = 38;
      if (s.player.dir === 'left') sx -= offset;
      else if (s.player.dir === 'right') sx += offset;
      else if (s.player.dir === 'up') sy -= offset;
      else if (s.player.dir === 'down') sy += offset;
    }

    // Constrain inside bounds
    sx = Math.max(TILE_SIZE, Math.min((COLS - 2) * TILE_SIZE - echoItem.w, sx));
    sy = Math.max(TILE_SIZE, Math.min((ROWS - 2) * TILE_SIZE - echoItem.h, sy));

    // Prevent Aria from being trapped inside solid echo upon spawn
    if (echoItem.solid) {
      const echoBox = { x: sx, y: sy, w: echoItem.w, h: echoItem.h };
      if (
        s.player.x < echoBox.x + echoBox.w &&
        s.player.x + s.player.w > echoBox.x &&
        s.player.y < echoBox.y + echoBox.h &&
        s.player.y + s.player.h > echoBox.y
      ) {
        if (s.player.dir === 'right') s.player.x = Math.max(TILE_SIZE, sx - s.player.w - 6);
        else if (s.player.dir === 'left') s.player.x = Math.min((COLS - 2) * TILE_SIZE - s.player.w, sx + echoItem.w + 6);
        else if (s.player.dir === 'down') s.player.y = Math.max(TILE_SIZE, sy - s.player.h - 6);
        else if (s.player.dir === 'up') s.player.y = Math.min((ROWS - 2) * TILE_SIZE - s.player.h, sy + echoItem.h + 6);
      }
    }

    const bonusHp = upgradesRef.current.echoMastery ? 4 : 0;

    const newEcho: ActiveEcho = {
      ...echoItem,
      uid: `echo-${Date.now()}-${Math.random()}`,
      x: sx,
      y: sy,
      attackCooldown: 0,
      dir: s.player.dir,
      currentHp: (echoItem.hp || (echoItem.isDecoy ? 15 : 5)) + bonusHp,
      spawnTime: Date.now(),
      animFrame: 0,
      alpha: 1,
      fuseTimer: echoItem.isBomb ? 180 : undefined,
      platformVx: echoItem.isPlatform ? 1.4 : undefined,
      slideVx: 0,
      slideVy: 0,
      bounceCooldown: 0
    };

    s.echoes.push(newEcho);
    s.echoCount++;
    s.player.castAnim = 15;

    // Shimmer effect & sound
    addParticles(sx + echoItem.w / 2, sy + echoItem.h / 2, '#70f0c0', 16, 'spark');
    addFloatingText(sx + echoItem.w / 2, sy, `${echoItem.name}!`, '#ffd700');
    soundManager.play('echo');
  }, []);

  // Helper to detonate bomb flower immediately (via attack, timer, or chain reaction)
  const triggerBombExplosion = useCallback((bombEchoUid: string) => {
    const s = gameStateRef.current;
    const bombIdx = s.echoes.findIndex(e => e.uid === bombEchoUid);
    if (bombIdx === -1) return;
    const echo = s.echoes[bombIdx];
    if (!echo || !echo.isBomb) return;

    soundManager.play('explosion');
    const isMastery = upgradesRef.current.bombMastery;
    s.screenShake = isMastery ? 22 : 16;
    const bx = echo.x + echo.w / 2;
    const by = echo.y + echo.h / 2;
    const blastRadius = isMastery ? 115 : 85;
    const blastDmg = isMastery ? 12 : (upgradesRef.current.echoMastery ? 8 : 6);

    addParticles(bx, by, '#f97316', 26, 'spark');
    addParticles(bx, by, '#ef4444', 18, 'circle');
    addParticles(bx, by, '#fde047', 18, 'spark');

    // 1. Break adjacent cracked walls in blast radius
    for (let r = 0; r < ROWS; r++) {
      for (let c = 0; c < COLS; c++) {
        if (s.map[r][c] === TILE.CRACKED_WALL) {
          const wx = c * TILE_SIZE + 20;
          const wy = r * TILE_SIZE + 20;
          if (Math.hypot(wx - bx, wy - by) < blastRadius) {
            s.map[r][c] = TILE.FLOOR;
            addParticles(wx, wy, '#cbd5e1', 16, 'spark');
            addFloatingText(wx, wy - 10, '石壁炸開！', '#cbd5e1');
          }
        }
      }
    }

    // 2. Destroy cracked rock echoes or trigger chain reaction bomb flowers
    const chainUids: string[] = [];
    for (let j = s.echoes.length - 1; j >= 0; j--) {
      const other = s.echoes[j];
      if (other.uid === echo.uid) continue;
      const d = Math.hypot(other.x + other.w / 2 - bx, other.y + other.h / 2 - by);
      if (d < blastRadius) {
        if (other.isCrackedRock) {
          addParticles(other.x + other.w / 2, other.y + other.h / 2, '#cbd5e1', 12, 'spark');
          s.echoes.splice(j, 1);
        } else if (other.isBomb && other.fuseTimer !== undefined && other.fuseTimer > 8) {
          chainUids.push(other.uid);
        }
      }
    }

    // 3. Heavy blast damage to all enemies in blast radius
    s.enemies.forEach(en => {
      const dist = Math.hypot(en.x + en.w / 2 - bx, en.y + en.h / 2 - by);
      if (dist < blastRadius) {
        en.hp -= blastDmg;
        addParticles(en.x + en.w / 2, en.y + en.h / 2, '#ff4444', 14);
        addFloatingText(en.x + en.w / 2, en.y - 12, `-${blastDmg}💥`, '#facc15');
        soundManager.play('hit');
        const angle = Math.atan2(en.y - by, en.x - bx);
        en.x += Math.cos(angle) * 35;
        en.y += Math.sin(angle) * 35;
      }
    });

    // 4. Player blast damage if standing too close
    if (Math.hypot(s.player.x + 13 - bx, s.player.y + 13 - by) < 55 && s.player.invulnerable === 0) {
      s.player.hp--;
      s.damageCount++;
      s.player.invulnerable = 60;
      addFloatingText(s.player.x, s.player.y - 12, '-1❤️ 爆風！', '#ef4444');
      soundManager.play('hit');
    }

    // Remove the detonated bomb flower
    const curIdx = s.echoes.findIndex(e => e.uid === bombEchoUid);
    if (curIdx !== -1) {
      s.echoes.splice(curIdx, 1);
    }

    // Trigger chain reactions
    chainUids.forEach(uid => {
      const chained = s.echoes.find(e => e.uid === uid);
      if (chained) {
        chained.fuseTimer = 6;
        addFloatingText(chained.x, chained.y - 10, '連鎖引爆！', '#f97316');
      }
    });
  }, []);

  // Swordfighter Mode Transformation
  const activateSwordfighter = useCallback(() => {
    const s = gameStateRef.current;
    if (s.isCompleted || s.isDead) return;
    if (!upgradesRef.current.swordfighterUnlocked) {
      addFloatingText(s.player.x, s.player.y - 12, '尚未解鎖劍士模式！', '#cbd5e1');
      return;
    }

    s.player.isSwordfighter = true;
    s.player.swordfighterTimer = 480; // 8 seconds
    soundManager.play('transform');
    addParticles(s.player.x + 13, s.player.y + 13, '#38bdf8', 24, 'ring');
    addFloatingText(s.player.x, s.player.y - 20, '⚔️ 劍士模式變身！', '#38bdf8');
  }, []);

  // Swordfighter Sword Slash Attack
  const performSwordSlash = useCallback(() => {
    const s = gameStateRef.current;
    if (s.isCompleted || s.isDead || !s.player.isSwordfighter) return;
    if (s.player.swordCooldown > 0) return;

    s.player.swordCooldown = 18;
    s.player.slashAnim = 14;
    soundManager.play('sword_slash');

    // Slash Hitbox in facing direction
    let slashX = s.player.x;
    let slashY = s.player.y;
    let slashW = 44;
    let slashH = 44;

    if (s.player.dir === 'left') {
      slashX -= 36;
      slashH = 50;
    } else if (s.player.dir === 'right') {
      slashX += 26;
      slashH = 50;
    } else if (s.player.dir === 'up') {
      slashY -= 36;
      slashW = 50;
    } else if (s.player.dir === 'down') {
      slashY += 26;
      slashW = 50;
    }

    const slashBox = { x: slashX, y: slashY, w: slashW, h: slashH };
    addParticles(slashX + slashW / 2, slashY + slashH / 2, '#60a5fa', 12, 'spark');

    // 1. Damage and knockback enemies
    const slashDamage = upgradesRef.current.echoMastery ? 4 : 3;
    s.enemies.forEach(en => {
      if (
        slashBox.x < en.x + en.w &&
        slashBox.x + slashBox.w > en.x &&
        slashBox.y < en.y + en.h &&
        slashBox.y + slashBox.h > en.y
      ) {
        en.hp -= slashDamage;
        addParticles(en.x + en.w / 2, en.y + en.h / 2, '#38bdf8', 12, 'spark');
        addFloatingText(en.x + en.w / 2, en.y - 12, `-${slashDamage}`, '#38bdf8');
        soundManager.play('hit');
        // Knockback
        const pushDist = 24;
        if (s.player.dir === 'left') en.x -= pushDist;
        else if (s.player.dir === 'right') en.x += pushDist;
        else if (s.player.dir === 'up') en.y -= pushDist;
        else if (s.player.dir === 'down') en.y += pushDist;
      }
    });

    // 2. Attack and interact with Echo objects!
    // 2.1 Attack Bomb Flowers to trigger instant detonation!
    const bombToDetonate = s.echoes.find(
      e =>
        e.isBomb &&
        slashBox.x < e.x + e.w &&
        slashBox.x + slashBox.w > e.x &&
        slashBox.y < e.y + e.h &&
        slashBox.y + slashBox.h > e.y
    );
    if (bombToDetonate) {
      addFloatingText(bombToDetonate.x + bombToDetonate.w / 2, bombToDetonate.y - 10, '劈砍引爆！', '#f97316');
      triggerBombExplosion(bombToDetonate.uid);
    }

    // 2.2 Attack Cracked Rock Blocks
    for (let rIdx = s.echoes.length - 1; rIdx >= 0; rIdx--) {
      const rock = s.echoes[rIdx];
      if (
        rock.isCrackedRock &&
        slashBox.x < rock.x + rock.w &&
        slashBox.x + slashBox.w > rock.x &&
        slashBox.y < rock.y + rock.h &&
        slashBox.y + slashBox.h > rock.y
      ) {
        rock.currentHp -= slashDamage;
        addParticles(rock.x + rock.w / 2, rock.y + rock.h / 2, '#cbd5e1', 10, 'spark');
        soundManager.play('hit');
        if (rock.currentHp <= 0) {
          soundManager.play('explosion');
          addFloatingText(rock.x + rock.w / 2, rock.y - 10, '石壁擊碎！', '#cbd5e1');
          s.echoes.splice(rIdx, 1);
        }
      }
    }

    // 2.3 Attack Ice Blocks to launch them sliding
    s.echoes.forEach(ice => {
      if (
        ice.isIceBlock &&
        slashBox.x < ice.x + ice.w &&
        slashBox.x + slashBox.w > ice.x &&
        slashBox.y < ice.y + ice.h &&
        slashBox.y + slashBox.h > ice.y
      ) {
        const slideSpeed = 6.5;
        ice.slideVx = s.player.dir === 'left' ? -slideSpeed : s.player.dir === 'right' ? slideSpeed : 0;
        ice.slideVy = s.player.dir === 'up' ? -slideSpeed : s.player.dir === 'down' ? slideSpeed : 0;
        soundManager.play('shoot');
        addParticles(ice.x + ice.w / 2, ice.y + ice.h / 2, '#38bdf8', 10, 'spark');
        addFloatingText(ice.x + ice.w / 2, ice.y - 10, '滑冰推進！', '#38bdf8');
      }
    });

    // 3. Break adjacent Cracked Walls with sword slash
    for (let r = 0; r < ROWS; r++) {
      for (let c = 0; c < COLS; c++) {
        if (s.map[r][c] === TILE.CRACKED_WALL) {
          const wallBox = { x: c * TILE_SIZE, y: r * TILE_SIZE, w: TILE_SIZE, h: TILE_SIZE };
          if (
            slashBox.x < wallBox.x + wallBox.w &&
            slashBox.x + slashBox.w > wallBox.x &&
            slashBox.y < wallBox.y + wallBox.h &&
            slashBox.y + slashBox.h > wallBox.y
          ) {
            s.map[r][c] = TILE.FLOOR;
            soundManager.play('explosion');
            addParticles(c * TILE_SIZE + 20, r * TILE_SIZE + 20, '#cbd5e1', 16, 'spark');
            addFloatingText(c * TILE_SIZE + 20, r * TILE_SIZE + 10, '石壁碎裂！', '#e2e8f0');
          }
        }
      }
    }

    // 3. Reflect hostile projectiles!
    s.projectiles.forEach(p => {
      if (!p.isPlayer) {
        if (
          slashBox.x < p.x + 8 &&
          slashBox.x + slashBox.w > p.x - 8 &&
          slashBox.y < p.y + 8 &&
          slashBox.y + slashBox.h > p.y - 8
        ) {
          p.isPlayer = true;
          p.vx *= -1.2;
          p.vy *= -1.2;
          p.damage = 3;
          soundManager.play('sword_slash');
          addParticles(p.x, p.y, '#38bdf8', 10, 'spark');
          addFloatingText(p.x, p.y - 12, '反彈！', '#38bdf8');
        }
      }
    });

    // 4. Fire Dawn Blade Beam if at full health!
    if (s.player.hp >= s.player.maxHp) {
      let bvx = 0;
      let bvy = 0;
      const bSpeed = 6.8;
      if (s.player.dir === 'left') bvx = -bSpeed;
      else if (s.player.dir === 'right') bvx = bSpeed;
      else if (s.player.dir === 'up') bvy = -bSpeed;
      else if (s.player.dir === 'down') bvy = bSpeed;

      s.projectiles.push({
        x: s.player.x + 13,
        y: s.player.y + 13,
        vx: bvx,
        vy: bvy,
        isPlayer: true,
        type: 'sword_beam',
        life: 80,
        maxLife: 80,
        damage: 3,
        pierce: 2,
        spawnGraceTicks: 4
      });
    }
  }, []);

  // UI button triggers
  const prevActiveTriggerRef = useRef(activeEchoTrigger);
  useEffect(() => {
    if (activeEchoTrigger > prevActiveTriggerRef.current) {
      if (gameStateRef.current.player.isSwordfighter) {
        performSwordSlash();
      } else {
        spawnEcho();
      }
      prevActiveTriggerRef.current = activeEchoTrigger;
    }
  }, [activeEchoTrigger, spawnEcho, performSwordSlash]);

  const prevRecallTriggerRef = useRef(recallEchoTrigger);
  useEffect(() => {
    if (recallEchoTrigger > prevRecallTriggerRef.current) {
      removeOldestEcho();
      prevRecallTriggerRef.current = recallEchoTrigger;
    }
  }, [recallEchoTrigger, removeOldestEcho]);

  const prevSwordTriggerRef = useRef(swordfighterTrigger);
  useEffect(() => {
    if (swordfighterTrigger > prevSwordTriggerRef.current) {
      activateSwordfighter();
      prevSwordTriggerRef.current = swordfighterTrigger;
    }
  }, [swordfighterTrigger, activateSwordfighter]);

  const prevSwordAttackRef = useRef(swordAttackTrigger);
  useEffect(() => {
    if (swordAttackTrigger > prevSwordAttackRef.current) {
      performSwordSlash();
      prevSwordAttackRef.current = swordAttackTrigger;
    }
  }, [swordAttackTrigger, performSwordSlash]);

  // Keyboard Handlers
  useEffect(() => {
    const handleKeyDown = (e: KeyboardEvent) => {
      gameStateRef.current.keys[e.key] = true;

      if (e.code === 'Space') {
        e.preventDefault();
        if (gameStateRef.current.player.isSwordfighter) {
          performSwordSlash();
        } else {
          spawnEcho();
        }
      } else if (e.key === 'c' || e.key === 'C') {
        e.preventDefault();
        removeOldestEcho();
      } else if (e.key === 'e' || e.key === 'E') {
        e.preventDefault();
        activateSwordfighter();
      }
    };

    const handleKeyUp = (e: KeyboardEvent) => {
      gameStateRef.current.keys[e.key] = false;
    };

    window.addEventListener('keydown', handleKeyDown);
    window.addEventListener('keyup', handleKeyUp);
    return () => {
      window.removeEventListener('keydown', handleKeyDown);
      window.removeEventListener('keyup', handleKeyUp);
    };
  }, [spawnEcho, removeOldestEcho, activateSwordfighter, performSwordSlash]);

  // Main Loop
  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    let animationFrameId: number;

    // AABB Collision helper
    const checkAABB = (
      r1: { x: number; y: number; w: number; h: number },
      r2: { x: number; y: number; w: number; h: number }
    ) => {
      return (
        r1.x < r2.x + r2.w &&
        r1.x + r1.w > r2.x &&
        r1.y < r2.y + r2.h &&
        r1.y + r1.h > r2.y
      );
    };

    // Check if tile is solid
    const isSolidTile = (tileX: number, tileY: number, switchActivated: boolean) => {
      const s = gameStateRef.current;
      if (tileX < 0 || tileX >= COLS || tileY < 0 || tileY >= ROWS) return true;
      const t = s.map[tileY][tileX];
      if (t === TILE.WALL) return true;
      if (t === TILE.CRACKED_WALL) return true;
      if (t === TILE.DOOR && !switchActivated) return true;
      return false;
    };

    // Check if position is bridged by Old Bed, Water Block, Moving Platform echo, or Level Moving Platform
    const isBridged = (px: number, py: number) => {
      const s = gameStateRef.current;
      const onEchoBridge = s.echoes.some(
        e =>
          (e.bridge || e.isWater || e.isPlatform) &&
          px >= e.x &&
          px <= e.x + e.w &&
          py >= e.y &&
          py <= e.y + e.h
      );
      if (onEchoBridge) return true;
      const onLevelPlatform = s.movingPlatforms.some(
        mp =>
          px >= mp.x - 2 &&
          px <= mp.x + mp.w + 2 &&
          py >= mp.y - 2 &&
          py <= mp.y + mp.h + 2
      );
      return onLevelPlatform;
    };

    // Move check for entities with tolerance and sliding resolution
    const canEntityMoveTo = (
      x: number,
      y: number,
      w: number,
      h: number,
      isPlayer = false,
      ignoreSolidEchoes = false
    ) => {
      const s = gameStateRef.current;
      const left = Math.floor(x / TILE_SIZE);
      const right = Math.floor((x + w - 1) / TILE_SIZE);
      const top = Math.floor(y / TILE_SIZE);
      const bottom = Math.floor((y + h - 1) / TILE_SIZE);

      for (let ty = top; ty <= bottom; ty++) {
        for (let tx = left; tx <= right; tx++) {
          if (isSolidTile(tx, ty, s.switchActivated)) return false;

          // Chasm (void rift) detection
          if (s.map[ty] && s.map[ty][tx] === TILE.CHASM) {
            if (!isBridged(x + w / 2, y + h / 2)) {
              return false;
            }
          }
        }
      }

      // Solid Echoes check (wooden boxes, boulders, bomb flowers, torches, rock blocks)
      if (!ignoreSolidEchoes) {
        for (const echo of s.echoes) {
          if (echo.solid) {
            // Apply 2px inner margin on player hitbox for smooth edge sliding
            const testBox = isPlayer
              ? { x: x + 2, y: y + 2, w: w - 4, h: h - 4 }
              : { x, y, w, h };

            if (checkAABB(testBox, echo)) {
              if (isPlayer) {
                const curBox = { x: s.player.x + 2, y: s.player.y + 2, w: w - 4, h: h - 4 };
                if (checkAABB(curBox, echo)) {
                  // Player is currently overlapping: calculate penetrations
                  const curPenX = Math.min(curBox.x + curBox.w - echo.x, echo.x + echo.w - curBox.x);
                  const curPenY = Math.min(curBox.y + curBox.h - echo.y, echo.y + echo.h - curBox.y);
                  const newPenX = Math.min(testBox.x + testBox.w - echo.x, echo.x + echo.w - testBox.x);
                  const newPenY = Math.min(testBox.y + testBox.h - echo.y, echo.y + echo.h - testBox.y);
                  // Allow movement only if it reduces penetration or moves out!
                  if (newPenX > curPenX + 0.1 || newPenY > curPenY + 0.1) {
                    return false;
                  }
                } else {
                  return false;
                }
              } else {
                return false;
              }
            }
          }
        }
      }

      return true;
    };

    // Game Update Function
    const update = () => {
      const s = gameStateRef.current;
      if (s.isCompleted || s.isDead) return;

      // 0. Update Level Moving Platforms (Ancient Ancient Hover Platforms)
      s.movingPlatforms.forEach(mp => {
        mp.x += mp.vx;
        mp.y += mp.vy;

        if (mp.minX !== undefined && mp.x <= mp.minX) {
          mp.x = mp.minX;
          mp.vx = Math.abs(mp.vx);
        }
        if (mp.maxX !== undefined && mp.x + mp.w >= mp.maxX) {
          mp.x = mp.maxX - mp.w;
          mp.vx = -Math.abs(mp.vx);
        }
        if (mp.minY !== undefined && mp.y <= mp.minY) {
          mp.y = mp.minY;
          mp.vy = Math.abs(mp.vy);
        }
        if (mp.maxY !== undefined && mp.y + mp.h >= mp.maxY) {
          mp.y = mp.maxY - mp.h;
          mp.vy = -Math.abs(mp.vy);
        }

        // Riding Physics: Player standing on moving platform is carried smoothly across chasms
        const feetX = s.player.x + s.player.w / 2;
        const feetY = s.player.y + s.player.h - 4;
        if (
          feetX >= mp.x - 4 &&
          feetX <= mp.x + mp.w + 4 &&
          feetY >= mp.y - 2 &&
          feetY <= mp.y + mp.h + 8
        ) {
          const nextPx = s.player.x + mp.vx;
          const nextPy = s.player.y + mp.vy;
          if (canEntityMoveTo(nextPx, s.player.y, s.player.w, s.player.h, true, true)) {
            s.player.x = nextPx;
          }
          if (canEntityMoveTo(s.player.x, nextPy, s.player.w, s.player.h, true, true)) {
            s.player.y = nextPy;
          }
        }
      });

      // 1. Player Movement (Combine keyboard and virtual touch input)
      let dx = moveInputRef.current.dx;
      let dy = moveInputRef.current.dy;

      if (s.keys['ArrowLeft'] || s.keys['a'] || s.keys['A']) dx = -1;
      else if (s.keys['ArrowRight'] || s.keys['d'] || s.keys['D']) dx = 1;

      if (s.keys['ArrowUp'] || s.keys['w'] || s.keys['W']) dy = -1;
      else if (s.keys['ArrowDown'] || s.keys['s'] || s.keys['S']) dy = 1;

      if (dx !== 0 && dy !== 0) {
        dx *= 0.7071;
        dy *= 0.7071;
      }

      const moveDistX = dx * s.player.speed;
      const moveDistY = dy * s.player.speed;

      s.player.isMoving = dx !== 0 || dy !== 0;

      if (dx < -0.2) s.player.dir = 'left';
      else if (dx > 0.2) s.player.dir = 'right';
      else if (dy < -0.2) s.player.dir = 'up';
      else if (dy > 0.2) s.player.dir = 'down';

      if (moveDistX !== 0 && canEntityMoveTo(s.player.x + moveDistX, s.player.y, s.player.w, s.player.h, true)) {
        s.player.x += moveDistX;
      }
      if (moveDistY !== 0 && canEntityMoveTo(s.player.x, s.player.y + moveDistY, s.player.w, s.player.h, true)) {
        s.player.y += moveDistY;
      }

      // Smooth MTV depenetration pass if player overlaps any solid echo (eliminates stuttering)
      for (const echo of s.echoes) {
        if (echo.solid && checkAABB(s.player, echo)) {
          const overlapLeft = (s.player.x + s.player.w) - echo.x;
          const overlapRight = (echo.x + echo.w) - s.player.x;
          const overlapTop = (s.player.y + s.player.h) - echo.y;
          const overlapBottom = (echo.y + echo.h) - s.player.y;

          const minX = Math.min(overlapLeft, overlapRight);
          const minY = Math.min(overlapTop, overlapBottom);

          if (minX < minY) {
            const pushX = overlapLeft < overlapRight ? -(overlapLeft + 0.5) : (overlapRight + 0.5);
            if (canEntityMoveTo(s.player.x + pushX, s.player.y, s.player.w, s.player.h, true, true)) {
              s.player.x += pushX;
            }
          } else {
            const pushY = overlapTop < overlapBottom ? -(overlapTop + 0.5) : (overlapBottom + 0.5);
            if (canEntityMoveTo(s.player.x, s.player.y + pushY, s.player.w, s.player.h, true, true)) {
              s.player.y += pushY;
            }
          }
        }
      }

      // Check Trampoline bounce for player
      for (const echo of s.echoes) {
        if (echo.isTrampoline) {
          if (echo.bounceCooldown && echo.bounceCooldown > 0) {
            echo.bounceCooldown--;
          } else if (checkAABB(s.player, echo)) {
            echo.bounceCooldown = 25;
            soundManager.play('switch');
            addParticles(s.player.x + 13, s.player.y + 13, '#38bdf8', 14, 'ring');
            addFloatingText(s.player.x + 13, s.player.y - 14, '彈射飛越！', '#38bdf8');
            const jumpTiles = upgradesRef.current.advancedEchoesUnlocked ? 4 : 3;
            const jumpDist = jumpTiles * TILE_SIZE;
            let jx = s.player.x + (s.player.dir === 'left' ? -jumpDist : s.player.dir === 'right' ? jumpDist : 0);
            let jy = s.player.y + (s.player.dir === 'up' ? -jumpDist : s.player.dir === 'down' ? jumpDist : 0);
            jx = Math.max(TILE_SIZE, Math.min((COLS - 2) * TILE_SIZE, jx));
            jy = Math.max(TILE_SIZE, Math.min((ROWS - 2) * TILE_SIZE, jy));
            s.player.x = jx;
            s.player.y = jy;
          }
        }
      }

      // Check Crystal Orb pickups
      const centerTileX = Math.floor((s.player.x + s.player.w / 2) / TILE_SIZE);
      const centerTileY = Math.floor((s.player.y + s.player.h / 2) / TILE_SIZE);
      if (s.map[centerTileY] && s.map[centerTileY][centerTileX] === TILE.CRYSTAL_ORB) {
        s.map[centerTileY][centerTileX] = TILE.FLOOR;
        soundManager.play('crystal');
        addParticles(centerTileX * TILE_SIZE + 20, centerTileY * TILE_SIZE + 20, '#38bdf8', 14, 'spark');
        addFloatingText(centerTileX * TILE_SIZE + 20, centerTileY * TILE_SIZE + 10, '+1 力量結晶！', '#38bdf8');
        onCollectCrystalRef.current();
      }

      if (s.player.invulnerable > 0) s.player.invulnerable--;
      if (s.player.castAnim > 0) s.player.castAnim--;
      if (s.player.swordCooldown > 0) s.player.swordCooldown--;
      if (s.player.slashAnim > 0) s.player.slashAnim--;

      // Swordfighter Timer
      if (s.player.isSwordfighter) {
        s.player.swordfighterTimer--;
        if (s.player.swordfighterTimer <= 0) {
          s.player.isSwordfighter = false;
          addFloatingText(s.player.x, s.player.y - 15, '劍士形態解除', '#94a3b8');
        }
      }

      // 2. Lumi Fairy Companion Smooth Follow
      const targetTriX = s.player.x + (s.player.dir === 'left' ? 22 : -16);
      const targetTriY = s.player.y - 18;
      s.tri.x += (targetTriX - s.tri.x) * 0.12;
      s.tri.y += (targetTriY - s.tri.y) * 0.12;
      s.tri.pulse = (s.tri.pulse + 0.08) % (Math.PI * 2);

      // 3. Pressure Switch Trigger
      let isPressed = false;
      for (let r = 0; r < ROWS; r++) {
        for (let c = 0; c < COLS; c++) {
          if (s.map[r][c] === TILE.SWITCH) {
            const switchBox = { x: c * TILE_SIZE + 4, y: r * TILE_SIZE + 4, w: 32, h: 32 };
            if (checkAABB(s.player, switchBox)) isPressed = true;
            for (const echo of s.echoes) {
              if (echo.canPress && checkAABB(echo, switchBox)) {
                isPressed = true;
                break;
              }
            }
          }
        }
      }

      if (isPressed !== s.switchActivated) {
        s.switchActivated = isPressed;
        if (isPressed) {
          soundManager.play('switch');
          soundManager.play('secret');
          addFloatingText(s.player.x, s.player.y - 10, '機關已開啟！', '#55ff77');
        } else {
          soundManager.play('switch');
        }
      }

      // 4. Exit portal (star pedestal) detection
      for (let r = 0; r < ROWS; r++) {
        for (let c = 0; c < COLS; c++) {
          if (s.map[r][c] === TILE.EXIT) {
            const exitBox = { x: c * TILE_SIZE, y: r * TILE_SIZE, w: TILE_SIZE, h: TILE_SIZE };
            if (checkAABB(s.player, exitBox)) {
              s.isCompleted = true;
              soundManager.play('win');
              const elapsedSec = Math.floor((Date.now() - s.startTime) / 1000);
              onLevelCompleteRef.current({
                time: elapsedSec,
                echoes: s.echoCount,
                damage: s.damageCount
              });
              return;
            }
          }
        }
      }

      // Find any Roasted Meat or Decoy Statue to distract enemies
      const roastedMeat = s.echoes.find(e => e.id === 'meat');
      const decoyStatue = s.echoes.find(e => e.isDecoy);

      // 5. Echo Logic
      for (let eIdx = s.echoes.length - 1; eIdx >= 0; eIdx--) {
        const echo = s.echoes[eIdx];
        echo.animFrame++;

        // Moving Platform echo logic: glides and carries player
        if (echo.isPlatform) {
          const vx = echo.platformVx || 1.4;
          echo.x += vx;

          // Wall or map boundary bounce
          if (
            echo.x <= TILE_SIZE ||
            echo.x + echo.w >= (COLS - 1) * TILE_SIZE ||
            !canEntityMoveTo(echo.x + (vx > 0 ? echo.w : 0), echo.y, 4, echo.h, false, true)
          ) {
            echo.platformVx = -vx;
          }

          // If player is riding on this platform, carry player along!
          if (
            s.player.x + s.player.w / 2 >= echo.x &&
            s.player.x + s.player.w / 2 <= echo.x + echo.w &&
            s.player.y + s.player.h >= echo.y &&
            s.player.y + s.player.h <= echo.y + echo.h + 8
          ) {
            s.player.x += vx;
          }
        }

        // Bomb Flower logic: countdown fuse spark and explosion
        if (echo.isBomb) {
          if (echo.fuseTimer !== undefined) {
            echo.fuseTimer--;

            // Fuse spark particles
            if (echo.animFrame % 6 === 0) {
              addParticles(echo.x + echo.w / 2, echo.y + 4, '#fbbf24', 2, 'spark');
            }

            // Explode!
            if (echo.fuseTimer <= 0) {
              triggerBombExplosion(echo.uid);
              continue;
            }
          }
        }

        // Ice Block sliding physics & enemy collision
        if (echo.isIceBlock) {
          if (echo.slideVx || echo.slideVy) {
            const vx = echo.slideVx || 0;
            const vy = echo.slideVy || 0;
            echo.x += vx;
            echo.y += vy;

            // Friction
            echo.slideVx = (echo.slideVx || 0) * 0.98;
            echo.slideVy = (echo.slideVy || 0) * 0.98;
            if (Math.hypot(echo.slideVx, echo.slideVy) < 0.2) {
              echo.slideVx = 0;
              echo.slideVy = 0;
            }

            // Damage and slow enemies in slide path
            s.enemies.forEach(en => {
              if (checkAABB(echo, en)) {
                en.hp -= 2;
                en.speed = Math.max(0.4, en.speed * 0.5);
                soundManager.play('hit');
                addParticles(en.x + en.w / 2, en.y + en.h / 2, '#38bdf8', 8, 'spark');
                addFloatingText(en.x, en.y - 10, '急凍重擊！', '#38bdf8');
                echo.slideVx = -(echo.slideVx || 0) * 0.5;
                echo.slideVy = -(echo.slideVy || 0) * 0.5;
              }
            });

            // Stop on wall collision
            if (!canEntityMoveTo(echo.x + vx, echo.y + vy, echo.w, echo.h, false, true)) {
              soundManager.play('hit');
              addParticles(echo.x + echo.w / 2, echo.y + echo.h / 2, '#e0f2fe', 10, 'spark');
              echo.slideVx = 0;
              echo.slideVy = 0;
            }
          }
        }

        // Torch logic: burns nearby bomb flowers immediately
        if (echo.isTorch) {
          if (echo.animFrame % 10 === 0) {
            addParticles(echo.x + echo.w / 2, echo.y + 6, '#f97316', 3, 'spark');
          }
          // Ignites any adjacent bomb flower
          s.echoes.forEach(other => {
            if (other.isBomb && other.fuseTimer !== undefined && other.fuseTimer > 20) {
              if (Math.hypot(other.x - echo.x, other.y - echo.y) < 45) {
                other.fuseTimer = 15; // Rapid explosion
                addFloatingText(other.x, other.y - 10, '引燃！', '#f97316');
              }
            }
          });
        }

        // Gust weed
        if (echo.id === 'gust' && echo.animFrame % 60 === 0) {
          soundManager.play('shoot');
          for (let w = 0; w < 4; w++) {
            s.particles.push({
              x: echo.x + echo.w / 2,
              y: echo.y + echo.h / 2,
              vx: (echo.dir === 'left' ? -4 : echo.dir === 'right' ? 4 : 0) + (Math.random() - 0.5) * 1,
              vy: (echo.dir === 'up' ? -4 : echo.dir === 'down' ? 4 : 0) + (Math.random() - 0.5) * 1,
              color: '#d1fae5',
              life: 30,
              maxLife: 30,
              size: 5,
              shape: 'circle'
            });
          }
          s.enemies.forEach(en => {
            const dist = Math.hypot(en.x - echo.x, en.y - echo.y);
            if (dist < 150) {
              const pushX = echo.dir === 'left' ? -25 : echo.dir === 'right' ? 25 : 0;
              const pushY = echo.dir === 'up' ? -25 : echo.dir === 'down' ? 25 : 0;
              en.x += pushX;
              en.y += pushY;
              en.hp -= 1;
              addParticles(en.x, en.y, '#6ee7b7', 6);
            }
          });
        }

        // Friendly Slime Slime
        if (echo.id === 'zol') {
          let target: Enemy | null = null;
          let minDist = 9999;
          s.enemies.forEach(en => {
            const dist = Math.hypot(en.x + en.w / 2 - (echo.x + echo.w / 2), en.y + en.h / 2 - (echo.y + echo.h / 2));
            if (dist < minDist) {
              minDist = dist;
              target = en;
            }
          });

          if (target) {
            const angle = Math.atan2((target as Enemy).y - echo.y, (target as Enemy).x - echo.x);
            const ex = Math.cos(angle) * (echo.speed || 1.4);
            const ey = Math.sin(angle) * (echo.speed || 1.4);
            if (canEntityMoveTo(echo.x + ex, echo.y + ey, echo.w, echo.h, false, true)) {
              echo.x += ex;
              echo.y += ey;
            }

            if (checkAABB(echo, target)) {
              const slimeDmg = upgradesRef.current.echoMastery ? 2 : 1;
              (target as Enemy).hp -= slimeDmg;
              addParticles((target as Enemy).x, (target as Enemy).y, '#ff4d4d', 8);
              addFloatingText((target as Enemy).x, (target as Enemy).y - 12, `-${slimeDmg}`, '#ff4d4d');
              soundManager.play('hit');
              (target as Enemy).x += Math.cos(angle) * 16;
              (target as Enemy).y += Math.sin(angle) * 16;
              echo.x -= Math.cos(angle) * 10;
              echo.y -= Math.sin(angle) * 10;
            }
          }
        }

        // Friendly Boarguard
        if (echo.id === 'boarguard') {
          echo.attackCooldown++;
          let target: Enemy | null = null;
          let minDist = 320;
          s.enemies.forEach(en => {
            const dist = Math.hypot(en.x + en.w / 2 - (echo.x + echo.w / 2), en.y + en.h / 2 - (echo.y + echo.h / 2));
            if (dist < minDist) {
              minDist = dist;
              target = en;
            }
          });

          if (target && echo.attackCooldown >= 65) {
            echo.attackCooldown = 0;
            const angle = Math.atan2((target as Enemy).y - echo.y, (target as Enemy).x - echo.x);
            const spearDmg = upgradesRef.current.echoMastery ? 3 : 2;

            s.projectiles.push({
              sourceUid: echo.uid,
              x: echo.x + echo.w / 2,
              y: echo.y + echo.h / 2,
              prevX: echo.x + echo.w / 2,
              prevY: echo.y + echo.h / 2,
              vx: Math.cos(angle) * 5.4,
              vy: Math.sin(angle) * 5.4,
              isPlayer: true,
              type: 'spear',
              life: 80,
              maxLife: 80,
              damage: spearDmg,
              spawnGraceTicks: 4
            });
            soundManager.play('shoot');
          }
        }
      }

      // 6. Enemies AI Logic
      s.enemies.forEach(en => {
        let targetX = s.player.x;
        let targetY = s.player.y;

        // Enemies target priority: Roasted Meat -> Decoy Statue -> Allied Monsters -> Aria
        if (roastedMeat) {
          const meatDist = Math.hypot(roastedMeat.x - en.x, roastedMeat.y - en.y);
          if (meatDist < 260) {
            targetX = roastedMeat.x;
            targetY = roastedMeat.y;
          }
        } else if (decoyStatue) {
          const decoyDist = Math.hypot(decoyStatue.x - en.x, decoyStatue.y - en.y);
          if (decoyDist < 300) {
            targetX = decoyStatue.x;
            targetY = decoyStatue.y;
          }
        } else {
          let nearestAlliedDist = Math.hypot(s.player.x - en.x, s.player.y - en.y);
          s.echoes.forEach(e => {
            if (e.monster) {
              const d = Math.hypot(e.x - en.x, e.y - en.y);
              if (d < nearestAlliedDist) {
                nearestAlliedDist = d;
                targetX = e.x;
                targetY = e.y;
              }
            }
          });
        }

        const angle = Math.atan2(targetY - en.y, targetX - en.x);
        en.dir = Math.cos(angle) > 0 ? 'right' : 'left';

        if (en.type === 'dark_bat') {
          en.x += Math.cos(angle) * en.speed;
          en.y += Math.sin(angle) * en.speed;
        } else if (en.boss) {
          en.chargeTimer = (en.chargeTimer || 0) + 1;

          if (en.type === 'shadow_lord') {
            if (en.chargeTimer % 90 === 0) {
              soundManager.play('boss_roar');
              for (let spread = -0.3; spread <= 0.3; spread += 0.3) {
                s.projectiles.push({
                  x: en.x + en.w / 2,
                  y: en.y + en.h / 2,
                  prevX: en.x + en.w / 2,
                  prevY: en.y + en.h / 2,
                  vx: Math.cos(angle + spread) * 3.6,
                  vy: Math.sin(angle + spread) * 3.6,
                  isPlayer: false,
                  type: 'fireball',
                  life: 85,
                  maxLife: 85,
                  damage: 1,
                  spawnGraceTicks: 5
                });
              }
            }
          }

          if (en.chargeTimer > 130) {
            en.state = 'charge';
            const chargeSpeed = 4.2;
            const ex = Math.cos(angle) * chargeSpeed;
            const ey = Math.sin(angle) * chargeSpeed;

            // Check if boss charges into a Bomb Flower or Destructible Rock
            const hitBombInCharge = s.echoes.find(e => e.isBomb && checkAABB(en, e));
            if (hitBombInCharge) {
              triggerBombExplosion(hitBombInCharge.uid);
              en.chargeTimer = 0;
              en.state = 'idle';
            } else if (canEntityMoveTo(en.x + ex, en.y + ey, en.w, en.h, false, false)) {
              en.x += ex;
              en.y += ey;
            } else {
              s.screenShake = 12;
              soundManager.play('hit');
              addParticles(en.x + en.w / 2, en.y + en.h / 2, '#ffd700', 14, 'spark');
              addFloatingText(en.x, en.y - 12, '暈眩中！', '#ffd700');
              en.chargeTimer = 0;
              en.state = 'idle';
            }

            if (en.chargeTimer > 180) {
              en.chargeTimer = 0;
              en.state = 'idle';
            }
          } else {
            const ex = Math.cos(angle) * en.speed;
            const ey = Math.sin(angle) * en.speed;
            if (canEntityMoveTo(en.x + ex, en.y + ey, en.w, en.h, false, true)) {
              en.x += ex;
              en.y += ey;
            }
          }
        } else {
          if (!en.ranged) {
            const ex = Math.cos(angle) * en.speed;
            const ey = Math.sin(angle) * en.speed;
            if (canEntityMoveTo(en.x + ex, en.y + ey, en.w, en.h, false, true)) {
              en.x += ex;
              en.y += ey;
            }
          } else {
            en.attackCooldown++;
            if (en.attackCooldown > 100) {
              en.attackCooldown = 0;
              s.projectiles.push({
                sourceUid: en.id,
                x: en.x + en.w / 2,
                y: en.y + en.h / 2,
                prevX: en.x + en.w / 2,
                prevY: en.y + en.h / 2,
                vx: Math.cos(angle) * 3.4,
                vy: Math.sin(angle) * 3.4,
                isPlayer: false,
                type: 'spear',
                life: 80,
                maxLife: 80,
                damage: 1,
                spawnGraceTicks: 5
              });
              soundManager.play('shoot');
            }
          }
        }

        // Damage Player check
        if (checkAABB(en, s.player) && s.player.invulnerable === 0) {
          s.player.hp--;
          s.damageCount++;
          s.player.invulnerable = 60;
          s.screenShake = 8;
          soundManager.play('hit');
          addFloatingText(s.player.x, s.player.y - 15, '-1❤️', '#ef4444');
          addParticles(s.player.x + 13, s.player.y + 13, '#ef4444', 10);

          if (s.player.hp <= 0) {
            s.isDead = true;
            soundManager.play('gameover');
            onGameOverRef.current();
          }
        }
      });

      // 7. Projectiles Continuous Collision Detection (CCD) & Dense Combat Fix
      for (let i = s.projectiles.length - 1; i >= 0; i--) {
        const p = s.projectiles[i];
        p.prevX = p.x;
        p.prevY = p.y;
        p.x += p.vx;
        p.y += p.vy;
        p.life--;

        if (p.spawnGraceTicks && p.spawnGraceTicks > 0) {
          p.spawnGraceTicks--;
        }

        // Swept Bounding Box along trajectory
        const minX = Math.min(p.x, p.prevX) - 6;
        const minY = Math.min(p.y, p.prevY) - 6;
        const maxX = Math.max(p.x, p.prevX) + 6;
        const maxY = Math.max(p.y, p.prevY) + 6;
        const sweptBox = { x: minX, y: minY, w: maxX - minX + 1, h: maxY - minY + 1 };

        // Check map wall collision
        const tileX = Math.floor(p.x / TILE_SIZE);
        const tileY = Math.floor(p.y / TILE_SIZE);
        if (isSolidTile(tileX, tileY, s.switchActivated)) {
          addParticles(p.x, p.y, '#94a3b8', 4);
          s.projectiles.splice(i, 1);
          continue;
        }

        // Check Bomb Flower hit: ANY projectile detonates it immediately!
        const hitBomb = s.echoes.find(e => e.isBomb && checkAABB(sweptBox, e));
        if (hitBomb) {
          addFloatingText(hitBomb.x + hitBomb.w / 2, hitBomb.y - 10, '射擊引爆！', '#f97316');
          triggerBombExplosion(hitBomb.uid);
          s.projectiles.splice(i, 1);
          continue;
        }

        // Check Ice Block hit: projectile pushes ice block!
        const hitIce = s.echoes.find(e => e.isIceBlock && checkAABB(sweptBox, e));
        if (hitIce) {
          const slideSpeed = 6;
          hitIce.slideVx = Math.sign(p.vx || 1) * slideSpeed;
          hitIce.slideVy = Math.sign(p.vy || 1) * slideSpeed;
          soundManager.play('shoot');
          addParticles(hitIce.x + hitIce.w / 2, hitIce.y + hitIce.h / 2, '#38bdf8', 8, 'spark');
          s.projectiles.splice(i, 1);
          continue;
        }

        // Friendly Projectiles hit enemies: CHECKED BEFORE SOLID ECHOES to fix dense contact bug!
        if (p.isPlayer) {
          let hitEnemy = false;
          for (const en of s.enemies) {
            if (checkAABB(sweptBox, en)) {
              en.hp -= p.damage;
              addParticles(en.x + en.w / 2, en.y + en.h / 2, '#ff3366', 10);
              addFloatingText(en.x + en.w / 2, en.y - 10, `-${p.damage}`, '#facc15');
              soundManager.play('hit');

              // Pierce logic (Sword beam can pierce multiple enemies)
              if (p.pierce && p.pierce > 1) {
                p.pierce--;
              } else {
                hitEnemy = true;
                break;
              }
            }
          }
          if (hitEnemy) {
            s.projectiles.splice(i, 1);
            continue;
          }
        }

        // Water block extinguishes fireballs
        let extinguished = false;
        for (const echo of s.echoes) {
          if (echo.isWater && checkAABB(sweptBox, echo)) {
            if (p.type === 'fireball') {
              extinguished = true;
              soundManager.play('splash');
              addParticles(p.x, p.y, '#38bdf8', 10, 'water');
              addFloatingText(p.x, p.y - 12, '水流撲滅！', '#38bdf8');
              break;
            }
          }
        }
        if (extinguished) {
          s.projectiles.splice(i, 1);
          continue;
        }

        // Blocked by Wooden Box, Boulder, or Decoy Statue
        let blocked = false;
        if (!p.spawnGraceTicks || p.spawnGraceTicks <= 0) {
          for (const echo of s.echoes) {
            if (echo.solid && !echo.isBomb && checkAABB(sweptBox, echo)) {
              if (echo.isDecoy && !p.isPlayer) {
                // Ancient Decoy Statue reflects hostile projectiles back!
                p.isPlayer = true;
                p.vx *= -1.2;
                p.vy *= -1.2;
                p.damage = 3;
                soundManager.play('sword_slash');
                addParticles(echo.x + echo.w / 2, echo.y + echo.h / 2, '#38bdf8', 10, 'spark');
                addFloatingText(echo.x + echo.w / 2, echo.y - 12, '神像反彈！', '#38bdf8');
                blocked = false;
                break;
              } else {
                blocked = true;
                addParticles(p.x, p.y, '#b45309', 6);
                addFloatingText(echo.x + echo.w / 2, echo.y - 6, '格擋！', '#fde047');
                soundManager.play('hit');
                break;
              }
            }
          }
        }
        if (blocked) {
          s.projectiles.splice(i, 1);
          continue;
        }

        // Hostile projectile hits player
        if (!p.isPlayer) {
          if (checkAABB(sweptBox, s.player) && s.player.invulnerable === 0) {
            s.player.hp -= p.damage;
            s.damageCount++;
            s.player.invulnerable = 60;
            s.screenShake = 6;
            addParticles(s.player.x + 13, s.player.y + 13, '#ef4444', 10);
            addFloatingText(s.player.x, s.player.y - 12, `-${p.damage}❤️`, '#ef4444');
            soundManager.play('hit');
            s.projectiles.splice(i, 1);

            if (s.player.hp <= 0) {
              s.isDead = true;
              soundManager.play('gameover');
              onGameOverRef.current();
            }
            continue;
          }
        }

        if (p.life <= 0) {
          s.projectiles.splice(i, 1);
        }
      }

      // 8. Filter dead enemies
      s.enemies = s.enemies.filter(en => {
        if (en.hp <= 0) {
          addParticles(en.x + en.w / 2, en.y + en.h / 2, '#a855f7', 18, 'spark');
          addFloatingText(en.x + en.w / 2, en.y - 14, '淨化消散！', '#c084fc');
          soundManager.play('secret');
          if (en.boss) {
            // Boss defeat drops 2 Might Crystals!
            soundManager.play('crystal');
            addFloatingText(en.x + en.w / 2, en.y - 28, '💎 +2 力量結晶！', '#38bdf8');
            onCollectCrystalRef.current();
            onCollectCrystalRef.current();
          }
          return false;
        }
        return true;
      });

      // 9. Update Particles & Floating Text
      s.particles.forEach(p => {
        p.x += p.vx;
        p.y += p.vy;
        p.life--;
      });
      s.particles = s.particles.filter(p => p.life > 0);

      s.floatingTexts.forEach(ft => {
        ft.y += ft.vy;
        ft.life--;
      });
      s.floatingTexts = s.floatingTexts.filter(ft => ft.life > 0);

      if (s.screenShake > 0) s.screenShake--;

      // 10. Update HUD Data only when state changed
      const boss = s.enemies.find(e => e.boss);
      const usedTri = getUsedTriEnergy(s.echoes);
      const maxTri = upgradesRef.current.maxTriEnergy;
      const bossHpCurrent = boss ? Math.max(0, boss.hp) : undefined;
      const isSword = s.player.isSwordfighter;
      const swordSec = Math.ceil(s.player.swordfighterTimer / 60);
      const last = lastHudStateRef.current;

      if (
        last.hp !== s.player.hp ||
        last.maxHp !== s.player.maxHp ||
        last.usedTri !== usedTri ||
        last.maxTri !== maxTri ||
        last.activeCount !== s.echoes.length ||
        last.bossHpCurrent !== bossHpCurrent ||
        last.isSwordfighter !== isSword ||
        last.swordfighterTimerSec !== swordSec
      ) {
        lastHudStateRef.current = {
          hp: s.player.hp,
          maxHp: s.player.maxHp,
          usedTri,
          maxTri,
          activeCount: s.echoes.length,
          bossHpCurrent,
          isSwordfighter: isSword,
          swordfighterTimerSec: swordSec
        };
        onUpdateHUDRef.current({
          hp: s.player.hp,
          maxHp: s.player.maxHp,
          usedTri,
          maxTri,
          activeCount: s.echoes.length,
          bossHp: boss ? { current: Math.max(0, boss.hp), max: boss.maxHp, name: boss.name } : undefined,
          isSwordfighter: isSword,
          swordfighterTimer: s.player.swordfighterTimer
        });
      }
    };

    // Draw Function
    const draw = () => {
      const s = gameStateRef.current;
      ctx.save();

      // Screen shake translation
      if (s.screenShake > 0) {
        const shakeX = (Math.random() - 0.5) * s.screenShake;
        const shakeY = (Math.random() - 0.5) * s.screenShake;
        ctx.translate(shakeX, shakeY);
      }

      ctx.clearRect(0, 0, canvas.width, canvas.height);

      // --- 1. Draw Map Tiles ---
      for (let r = 0; r < ROWS; r++) {
        for (let c = 0; c < COLS; c++) {
          const t = s.map[r][c];
          const x = c * TILE_SIZE;
          const y = r * TILE_SIZE;

          if (t === TILE.WALL) {
            // Ornate stone dungeon wall
            ctx.fillStyle = '#1e2433';
            ctx.fillRect(x, y, TILE_SIZE, TILE_SIZE);
            ctx.strokeStyle = '#2d3748';
            ctx.lineWidth = 1;
            ctx.strokeRect(x, y, TILE_SIZE, TILE_SIZE);
            ctx.fillStyle = '#2b3447';
            ctx.fillRect(x + 2, y + 2, TILE_SIZE - 4, 3);
          } else if (t === TILE.CRACKED_WALL) {
            // Destructible Cracked Stone Wall
            ctx.fillStyle = '#332720';
            ctx.fillRect(x, y, TILE_SIZE, TILE_SIZE);
            ctx.strokeStyle = '#573f32';
            ctx.lineWidth = 2;
            ctx.strokeRect(x, y, TILE_SIZE, TILE_SIZE);

            // Glowing yellow/orange fissures
            ctx.strokeStyle = '#f59e0b';
            ctx.lineWidth = 2;
            ctx.beginPath();
            ctx.moveTo(x + 8, y + 6);
            ctx.lineTo(x + 20, y + 20);
            ctx.lineTo(x + 14, y + 34);
            ctx.moveTo(x + 20, y + 20);
            ctx.lineTo(x + 32, y + 24);
            ctx.stroke();

            ctx.fillStyle = '#fbbf24';
            ctx.font = 'bold 9px sans-serif';
            ctx.fillText('炸開', x + 11, y + 16);
          } else if (t === TILE.CRYSTAL_ORB) {
            // Collectible Might Crystal Floor Tile
            ctx.fillStyle = '#171e2e';
            ctx.fillRect(x, y, TILE_SIZE, TILE_SIZE);

            // Glowing Crystal Jewel
            const pulse = (Math.sin(Date.now() * 0.006) + 1) * 0.5;
            ctx.fillStyle = '#38bdf8';
            ctx.beginPath();
            ctx.moveTo(x + 20, y + 8 - pulse * 3);
            ctx.lineTo(x + 30, y + 20 - pulse * 3);
            ctx.lineTo(x + 20, y + 32 - pulse * 3);
            ctx.lineTo(x + 10, y + 20 - pulse * 3);
            ctx.closePath();
            ctx.fill();

            ctx.strokeStyle = '#e0f2fe';
            ctx.lineWidth = 1.5;
            ctx.stroke();

            // Diamond sparkle ring
            ctx.strokeStyle = `rgba(56, 189, 248, ${0.4 + pulse * 0.4})`;
            ctx.beginPath();
            ctx.arc(x + 20, y + 20, 14, 0, Math.PI * 2);
            ctx.stroke();
          } else if (t === TILE.CHASM) {
            // Void rift chasm
            ctx.fillStyle = '#05070d';
            ctx.fillRect(x, y, TILE_SIZE, TILE_SIZE);

            const riftPulse = (Math.sin(Date.now() * 0.003 + (c + r) * 0.5) + 1) * 0.5;
            ctx.fillStyle = `rgba(147, 51, 234, ${0.12 + riftPulse * 0.1})`;
            ctx.fillRect(x + 3, y + 3, TILE_SIZE - 6, TILE_SIZE - 6);
          } else if (t === TILE.SWITCH) {
            // Pressure Switch
            ctx.fillStyle = '#1e293b';
            ctx.fillRect(x, y, TILE_SIZE, TILE_SIZE);

            const active = s.switchActivated;
            ctx.fillStyle = active ? '#eab308' : '#715616';
            ctx.beginPath();
            ctx.arc(x + 20, y + 20, active ? 16 : 14, 0, Math.PI * 2);
            ctx.fill();

            ctx.strokeStyle = active ? '#fef08a' : '#a16207';
            ctx.lineWidth = 2;
            ctx.stroke();

            ctx.fillStyle = active ? '#ffffff' : '#3d2b09';
            ctx.beginPath();
            ctx.arc(x + 20, y + 20, 6, 0, Math.PI * 2);
            ctx.fill();
          } else if (t === TILE.DOOR) {
            // Gate Door
            const open = s.switchActivated;
            ctx.fillStyle = open ? '#064e3b' : '#7f1d1d';
            ctx.fillRect(x, y, TILE_SIZE, TILE_SIZE);

            ctx.strokeStyle = open ? '#10b981' : '#ef4444';
            ctx.lineWidth = 2;
            ctx.strokeRect(x + 2, y + 2, TILE_SIZE - 4, TILE_SIZE - 4);

            if (!open) {
              ctx.strokeStyle = '#450a0a';
              for (let bar = 8; bar < TILE_SIZE; bar += 8) {
                ctx.beginPath();
                ctx.moveTo(x + bar, y + 4);
                ctx.lineTo(x + bar, y + TILE_SIZE - 4);
                ctx.stroke();
              }
            } else {
              ctx.fillStyle = '#34d399';
              ctx.font = 'bold 12px sans-serif';
              ctx.fillText('OPEN', x + 4, y + 24);
            }
          } else if (t === TILE.EXIT) {
            // Star sanctum pedestal
            ctx.fillStyle = '#1e293b';
            ctx.fillRect(x, y, TILE_SIZE, TILE_SIZE);

            const time = Date.now() * 0.005;
            const glow = (Math.sin(time) + 1) * 0.5;

            const grad = ctx.createRadialGradient(x + 20, y + 20, 2, x + 20, y + 20, 24);
            grad.addColorStop(0, `rgba(250, 204, 21, ${0.7 + glow * 0.3})`);
            grad.addColorStop(1, 'rgba(234, 179, 8, 0)');
            ctx.fillStyle = grad;
            ctx.beginPath();
            ctx.arc(x + 20, y + 20, 22, 0, Math.PI * 2);
            ctx.fill();

            ctx.fillStyle = '#ffd700';
            ctx.beginPath();
            for (let k = 0; k < 10; k++) {
              const ang = -Math.PI / 2 + (k * Math.PI) / 5;
              const rad = k % 2 === 0 ? 14 : 6;
              const px = x + 20 + Math.cos(ang) * rad;
              const py = y + 21 + Math.sin(ang) * rad;
              if (k === 0) ctx.moveTo(px, py); else ctx.lineTo(px, py);
            }
            ctx.closePath();
            ctx.fill();

            ctx.strokeStyle = '#fffbeb';
            ctx.lineWidth = 1.5;
            ctx.stroke();
          } else {
            // General Stone Floor
            ctx.fillStyle = '#171e2e';
            ctx.fillRect(x, y, TILE_SIZE, TILE_SIZE);
            ctx.strokeStyle = '#242f44';
            ctx.lineWidth = 1;
            ctx.strokeRect(x, y, TILE_SIZE, TILE_SIZE);
          }
        }
      }

      // --- 1.5 Draw Level Moving Platforms (Ancient Ancient Hover Platforms) ---
      s.movingPlatforms.forEach(mp => {
        ctx.save();

        // Anti-gravity thruster energy glow underneath
        const thrusterGrad = ctx.createLinearGradient(mp.x, mp.y + mp.h, mp.x, mp.y + mp.h + 12);
        thrusterGrad.addColorStop(0, 'rgba(56, 189, 248, 0.65)');
        thrusterGrad.addColorStop(1, 'rgba(56, 189, 248, 0)');
        ctx.fillStyle = thrusterGrad;
        ctx.fillRect(mp.x + 4, mp.y + mp.h, mp.w - 8, 12);

        // Platform base chassis (ancient Ancient slate metal)
        ctx.fillStyle = '#0f172a';
        ctx.beginPath();
        ctx.roundRect(mp.x, mp.y, mp.w, mp.h, 6);
        ctx.fill();

        // Metallic border
        ctx.strokeStyle = '#38bdf8';
        ctx.lineWidth = 2;
        ctx.beginPath();
        ctx.roundRect(mp.x, mp.y, mp.w, mp.h, 6);
        ctx.stroke();

        // Interior tech panel
        ctx.fillStyle = '#1e293b';
        ctx.beginPath();
        ctx.roundRect(mp.x + 4, mp.y + 4, mp.w - 8, mp.h - 8, 4);
        ctx.fill();

        // Glowing Ancient blue tech circuitry lines
        const pulse = (Math.sin(Date.now() * 0.005) + 1) * 0.5;
        ctx.strokeStyle = `rgba(56, 189, 248, ${0.6 + pulse * 0.4})`;
        ctx.lineWidth = 1.5;
        ctx.beginPath();
        ctx.moveTo(mp.x + 8, mp.y + mp.h / 2);
        ctx.lineTo(mp.x + mp.w - 8, mp.y + mp.h / 2);
        ctx.stroke();

        // Direction patrol arrow
        ctx.fillStyle = '#38bdf8';
        ctx.beginPath();
        if (Math.abs(mp.vx) > 0) {
          const arrowDir = mp.vx > 0 ? 1 : -1;
          const cx = mp.x + mp.w / 2;
          const cy = mp.y + mp.h / 2;
          ctx.moveTo(cx + arrowDir * 6, cy);
          ctx.lineTo(cx - arrowDir * 4, cy - 4);
          ctx.lineTo(cx - arrowDir * 4, cy + 4);
        } else {
          const arrowDir = mp.vy > 0 ? 1 : -1;
          const cx = mp.x + mp.w / 2;
          const cy = mp.y + mp.h / 2;
          ctx.moveTo(cx, cy + arrowDir * 6);
          ctx.lineTo(cx - 4, cy - arrowDir * 4);
          ctx.lineTo(cx + 4, cy - arrowDir * 4);
        }
        ctx.fill();

        ctx.restore();
      });

      // --- 2. Draw Echoes ---
      s.echoes.forEach(echo => {
        ctx.save();

        // Summoning halo ring
        ctx.strokeStyle = 'rgba(110, 231, 183, 0.7)';
        ctx.lineWidth = 2;
        ctx.strokeRect(echo.x - 2, echo.y - 2, echo.w + 4, echo.h + 4);

        if (echo.id === 'box') {
          // Wooden Box
          ctx.fillStyle = '#854d0e';
          ctx.fillRect(echo.x, echo.y, echo.w, echo.h);
          ctx.strokeStyle = '#451a03';
          ctx.lineWidth = 2;
          ctx.strokeRect(echo.x, echo.y, echo.w, echo.h);

          ctx.beginPath();
          ctx.moveTo(echo.x + 2, echo.y + 2);
          ctx.lineTo(echo.x + echo.w - 2, echo.y + echo.h - 2);
          ctx.moveTo(echo.x + echo.w - 2, echo.y + 2);
          ctx.lineTo(echo.x + 2, echo.y + echo.h - 2);
          ctx.stroke();

          ctx.fillStyle = '#ca8a04';
          ctx.fillRect(echo.x, echo.y, 6, 6);
          ctx.fillRect(echo.x + echo.w - 6, echo.y, 6, 6);
          ctx.fillRect(echo.x, echo.y + echo.h - 6, 6, 6);
          ctx.fillRect(echo.x + echo.w - 6, echo.y + echo.h - 6, 6, 6);
        } else if (echo.id === 'bed') {
          // Old Bed
          ctx.fillStyle = '#b45309';
          ctx.fillRect(echo.x, echo.y, echo.w, echo.h);

          ctx.fillStyle = '#34d399';
          ctx.fillRect(echo.x + 22, echo.y + 3, echo.w - 25, echo.h - 6);

          ctx.fillStyle = '#f8fafc';
          ctx.beginPath();
          ctx.roundRect(echo.x + 4, echo.y + 6, 14, echo.h - 12, 3);
          ctx.fill();

          ctx.fillStyle = '#78350f';
          ctx.fillRect(echo.x, echo.y, 4, echo.h);
          ctx.fillRect(echo.x + echo.w - 4, echo.y, 4, echo.h);
        } else if (echo.isBomb) {
          // Bomb Flower with flashing fuse
          const fuseSec = echo.fuseTimer !== undefined ? echo.fuseTimer : 180;
          const flash = fuseSec < 60 && Math.floor(fuseSec / 6) % 2 === 0;

          ctx.fillStyle = flash ? '#ef4444' : '#14532d';
          ctx.beginPath();
          ctx.arc(echo.x + echo.w / 2, echo.y + echo.h / 2 + 2, 13, 0, Math.PI * 2);
          ctx.fill();

          ctx.strokeStyle = '#facc15';
          ctx.lineWidth = 2;
          ctx.stroke();

          // Sizzling Fuse
          ctx.strokeStyle = '#e2e8f0';
          ctx.beginPath();
          ctx.moveTo(echo.x + echo.w / 2, echo.y + 4);
          ctx.lineTo(echo.x + echo.w / 2 + 5, echo.y - 4);
          ctx.stroke();

          // Fuse spark
          ctx.fillStyle = '#f97316';
          ctx.beginPath();
          ctx.arc(echo.x + echo.w / 2 + 5, echo.y - 4, 3, 0, Math.PI * 2);
          ctx.fill();
        } else if (echo.isWater) {
          // Water Block (Floating Water Cube)
          const ripple = Math.sin(Date.now() * 0.005) * 2;
          ctx.fillStyle = 'rgba(56, 189, 248, 0.65)';
          ctx.fillRect(echo.x, echo.y, echo.w, echo.h);

          ctx.strokeStyle = '#38bdf8';
          ctx.lineWidth = 2;
          ctx.strokeRect(echo.x, echo.y, echo.w, echo.h);

          // Water wave lines
          ctx.strokeStyle = '#e0f2fe';
          ctx.beginPath();
          ctx.moveTo(echo.x + 4, echo.y + 14 + ripple);
          ctx.bezierCurveTo(echo.x + 14, echo.y + 8, echo.x + 26, echo.y + 20, echo.x + 36, echo.y + 14 + ripple);
          ctx.stroke();
        } else if (echo.isPlatform) {
          // Ancient Hover Platform
          ctx.fillStyle = '#0f172a';
          ctx.fillRect(echo.x, echo.y, echo.w, echo.h);

          // Cyan Tech trim
          ctx.strokeStyle = '#38bdf8';
          ctx.lineWidth = 2;
          ctx.strokeRect(echo.x, echo.y, echo.w, echo.h);

          ctx.fillStyle = '#0284c7';
          ctx.fillRect(echo.x + 4, echo.y + 6, echo.w - 8, echo.h - 12);

          // Hover thruster glow underneath
          ctx.fillStyle = 'rgba(56, 189, 248, 0.4)';
          ctx.fillRect(echo.x + 8, echo.y + echo.h, echo.w - 16, 4);
        } else if (echo.isTorch) {
          // Torchiere / Fire Brazier
          ctx.fillStyle = '#475569';
          ctx.fillRect(echo.x + 8, echo.y + 12, 16, echo.h - 12);
          ctx.fillRect(echo.x + 4, echo.y + 10, 24, 6);

          // Flame
          ctx.fillStyle = '#f97316';
          ctx.beginPath();
          ctx.arc(echo.x + echo.w / 2, echo.y + 6, 8, 0, Math.PI * 2);
          ctx.fill();
          ctx.fillStyle = '#fde047';
          ctx.beginPath();
          ctx.arc(echo.x + echo.w / 2, echo.y + 6, 4, 0, Math.PI * 2);
          ctx.fill();
        } else if (echo.id === 'zol') {
          // Slime Slime
          const bounce = Math.sin(echo.animFrame * 0.15) * 3;
          ctx.fillStyle = '#38bdf8';
          ctx.beginPath();
          ctx.ellipse(
            echo.x + echo.w / 2,
            echo.y + echo.h / 2 + bounce,
            echo.w / 2,
            echo.h / 2 - bounce * 0.4,
            0,
            0,
            Math.PI * 2
          );
          ctx.fill();

          ctx.fillStyle = '#0f172a';
          ctx.fillRect(echo.x + 7, echo.y + 8 + bounce, 3, 4);
          ctx.fillRect(echo.x + 16, echo.y + 8 + bounce, 3, 4);
        } else if (echo.id === 'boarguard') {
          // Boarguard
          ctx.fillStyle = '#ea580c';
          ctx.fillRect(echo.x, echo.y, echo.w, echo.h);

          ctx.fillStyle = '#fed7aa';
          ctx.fillRect(echo.x + 10, echo.y + 12, 14, 10);
          ctx.fillStyle = '#7c2d12';
          ctx.fillRect(echo.x + 12, echo.y + 16, 3, 3);
          ctx.fillRect(echo.x + 19, echo.y + 16, 3, 3);

          ctx.strokeStyle = '#fbbf24';
          ctx.lineWidth = 3;
          ctx.beginPath();
          ctx.moveTo(echo.x + echo.w - 4, echo.y - 6);
          ctx.lineTo(echo.x + echo.w - 4, echo.y + echo.h + 4);
          ctx.stroke();
        } else if (echo.id === 'meat') {
          // Meat
          ctx.fillStyle = '#dc2626';
          ctx.beginPath();
          ctx.ellipse(echo.x + echo.w / 2, echo.y + echo.h / 2, 14, 10, 0, 0, Math.PI * 2);
          ctx.fill();

          ctx.fillStyle = '#f8fafc';
          ctx.beginPath();
          ctx.arc(echo.x + 2, echo.y + echo.h / 2, 4, 0, Math.PI * 2);
          ctx.arc(echo.x + echo.w - 2, echo.y + echo.h / 2, 4, 0, Math.PI * 2);
          ctx.fill();
        } else if (echo.id === 'boulder') {
          // Boulder
          ctx.fillStyle = '#64748b';
          ctx.beginPath();
          ctx.arc(echo.x + echo.w / 2, echo.y + echo.h / 2, echo.w / 2, 0, Math.PI * 2);
          ctx.fill();
          ctx.strokeStyle = '#334155';
          ctx.lineWidth = 3;
          ctx.stroke();
        } else if (echo.id === 'gust') {
          // Gust plant
          ctx.fillStyle = '#10b981';
          ctx.beginPath();
          ctx.arc(echo.x + echo.w / 2, echo.y + echo.h / 2, 14, 0, Math.PI * 2);
          ctx.fill();
        } else if (echo.isCrackedRock) {
          // Destructible Rock Block
          ctx.fillStyle = '#574134';
          ctx.fillRect(echo.x, echo.y, echo.w, echo.h);
          ctx.strokeStyle = '#36241b';
          ctx.lineWidth = 2;
          ctx.strokeRect(echo.x, echo.y, echo.w, echo.h);

          // Cracked yellow fissures
          ctx.strokeStyle = '#f59e0b';
          ctx.lineWidth = 1.8;
          ctx.beginPath();
          ctx.moveTo(echo.x + 6, echo.y + 8);
          ctx.lineTo(echo.x + 18, echo.y + 18);
          ctx.lineTo(echo.x + 12, echo.y + 28);
          ctx.moveTo(echo.x + 18, echo.y + 18);
          ctx.lineTo(echo.x + 30, echo.y + 22);
          ctx.stroke();

          ctx.fillStyle = '#fbbf24';
          ctx.font = 'bold 9px sans-serif';
          ctx.fillText('可碎', echo.x + 8, echo.y + 14);
        } else if (echo.isTrampoline) {
          // Ancient Spring Trampoline
          ctx.fillStyle = '#0f172a';
          ctx.beginPath();
          ctx.roundRect(echo.x, echo.y, echo.w, echo.h, 6);
          ctx.fill();

          ctx.strokeStyle = '#38bdf8';
          ctx.lineWidth = 2;
          ctx.beginPath();
          ctx.roundRect(echo.x, echo.y, echo.w, echo.h, 6);
          ctx.stroke();

          // Concentric bouncing coils
          const coilPulse = (Math.sin(Date.now() * 0.01) + 1) * 2;
          ctx.strokeStyle = '#67e8f9';
          ctx.lineWidth = 2;
          ctx.beginPath();
          ctx.arc(echo.x + echo.w / 2, echo.y + echo.h / 2, 10 + coilPulse, 0, Math.PI * 2);
          ctx.stroke();

          ctx.fillStyle = '#38bdf8';
          ctx.beginPath();
          ctx.arc(echo.x + echo.w / 2, echo.y + echo.h / 2, 5, 0, Math.PI * 2);
          ctx.fill();
        } else if (echo.isIceBlock) {
          // Sliding Ice Block
          ctx.fillStyle = 'rgba(186, 230, 253, 0.85)';
          ctx.fillRect(echo.x, echo.y, echo.w, echo.h);

          ctx.strokeStyle = '#38bdf8';
          ctx.lineWidth = 2;
          ctx.strokeRect(echo.x, echo.y, echo.w, echo.h);

          // Ice facets & frost sheen
          ctx.strokeStyle = '#ffffff';
          ctx.lineWidth = 1.5;
          ctx.beginPath();
          ctx.moveTo(echo.x + 4, echo.y + 4);
          ctx.lineTo(echo.x + echo.w - 6, echo.y + 12);
          ctx.moveTo(echo.x + 8, echo.y + echo.h - 6);
          ctx.lineTo(echo.x + echo.w - 4, echo.y + echo.h - 4);
          ctx.stroke();

          ctx.fillStyle = '#0284c7';
          ctx.font = 'bold 9px sans-serif';
          ctx.fillText('ICE', echo.x + 10, echo.y + 22);
        } else if (echo.isDecoy) {
          // Ancient Guardian Decoy Statue
          ctx.fillStyle = '#334155';
          ctx.fillRect(echo.x + 4, echo.y + 10, echo.w - 8, echo.h - 10);

          ctx.strokeStyle = '#64748b';
          ctx.lineWidth = 2;
          ctx.strokeRect(echo.x + 4, echo.y + 10, echo.w - 8, echo.h - 10);

          // Head crest
          ctx.fillStyle = '#475569';
          ctx.beginPath();
          ctx.moveTo(echo.x + echo.w / 2, echo.y);
          ctx.lineTo(echo.x + 6, echo.y + 10);
          ctx.lineTo(echo.x + echo.w - 6, echo.y + 10);
          ctx.closePath();
          ctx.fill();

          // Glowing Ancient Eye in forehead
          ctx.fillStyle = '#38bdf8';
          ctx.beginPath();
          ctx.arc(echo.x + echo.w / 2, echo.y + 18, 5, 0, Math.PI * 2);
          ctx.fill();
          ctx.strokeStyle = '#e0f2fe';
          ctx.stroke();
        }

        ctx.restore();
      });

      // --- 3. Draw Enemies ---
      s.enemies.forEach(en => {
        ctx.save();

        if (en.type === 'shadow_lord') {
          ctx.fillStyle = '#450a0a';
          ctx.fillRect(en.x, en.y, en.w, en.h);
          ctx.strokeStyle = '#dc2626';
          ctx.lineWidth = 3;
          ctx.strokeRect(en.x, en.y, en.w, en.h);

          ctx.fillStyle = '#ef4444';
          ctx.fillRect(en.x + 8, en.y + 12, 8, 5);
          ctx.fillRect(en.x + 28, en.y + 12, 8, 5);

          ctx.strokeStyle = '#fbbf24';
          ctx.lineWidth = 3;
          ctx.beginPath();
          ctx.moveTo(en.x + 6, en.y + 4);
          ctx.lineTo(en.x - 4, en.y - 8);
          ctx.moveTo(en.x + en.w - 6, en.y + 4);
          ctx.lineTo(en.x + en.w + 4, en.y - 8);
          ctx.stroke();

          ctx.fillStyle = 'rgba(0,0,0,0.6)';
          ctx.fillRect(en.x - 4, en.y - 14, en.w + 8, 7);
          ctx.fillStyle = '#ef4444';
          ctx.fillRect(en.x - 3, en.y - 13, (en.hp / en.maxHp) * (en.w + 6), 5);
        } else if (en.boss) {
          ctx.fillStyle = '#3b0764';
          ctx.fillRect(en.x, en.y, en.w, en.h);
          ctx.strokeStyle = en.state === 'charge' ? '#ec4899' : '#a855f7';
          ctx.lineWidth = 3;
          ctx.strokeRect(en.x, en.y, en.w, en.h);

          ctx.fillStyle = '#f43f5e';
          ctx.fillRect(en.x + 8, en.y + 14, en.w - 16, 4);

          ctx.fillStyle = 'rgba(0,0,0,0.6)';
          ctx.fillRect(en.x, en.y - 12, en.w, 6);
          ctx.fillStyle = '#ec4899';
          ctx.fillRect(en.x + 1, en.y - 11, (en.hp / en.maxHp) * (en.w - 2), 4);
        } else if (en.type === 'dark_bat') {
          const flap = Math.sin(Date.now() * 0.015) * 8;
          ctx.fillStyle = '#1e1b4b';
          ctx.beginPath();
          ctx.arc(en.x + en.w / 2, en.y + en.h / 2, 8, 0, Math.PI * 2);
          ctx.fill();

          ctx.fillStyle = '#4338ca';
          ctx.beginPath();
          ctx.moveTo(en.x + en.w / 2, en.y + en.h / 2);
          ctx.lineTo(en.x - 10, en.y + flap);
          ctx.lineTo(en.x + 2, en.y + en.h / 2);
          ctx.moveTo(en.x + en.w / 2, en.y + en.h / 2);
          ctx.lineTo(en.x + en.w + 10, en.y + flap);
          ctx.lineTo(en.x + en.w - 2, en.y + en.h / 2);
          ctx.fill();

          ctx.fillStyle = '#facc15';
          ctx.fillRect(en.x + en.w / 2 - 2, en.y + en.h / 2 - 2, 4, 4);
        } else if (en.type === 'dark_slime') {
          ctx.fillStyle = '#1e112a';
          ctx.beginPath();
          ctx.arc(en.x + en.w / 2, en.y + en.h / 2, en.w / 2, 0, Math.PI * 2);
          ctx.fill();
          ctx.strokeStyle = '#c084fc';
          ctx.lineWidth = 1.5;
          ctx.stroke();

          ctx.fillStyle = '#f0abfc';
          ctx.fillRect(en.x + 6, en.y + 8, 3, 4);
          ctx.fillRect(en.x + 16, en.y + 8, 3, 4);
        } else {
          ctx.fillStyle = '#4a044e';
          ctx.fillRect(en.x, en.y, en.w, en.h);
          ctx.fillStyle = '#f43f5e';
          ctx.fillRect(en.x + 6, en.y + 8, 4, 4);
          ctx.fillRect(en.x + 22, en.y + 8, 4, 4);
        }

        ctx.restore();
      });

      // --- 4. Draw Projectiles ---
      s.projectiles.forEach(p => {
        ctx.save();
        if (p.type === 'fireball') {
          ctx.fillStyle = '#ef4444';
          ctx.beginPath();
          ctx.arc(p.x, p.y, 6, 0, Math.PI * 2);
          ctx.fill();
          ctx.strokeStyle = '#fbbf24';
          ctx.lineWidth = 2;
          ctx.stroke();
        } else if (p.type === 'sword_beam') {
          // Blue Dawn Blade Beam
          ctx.fillStyle = '#38bdf8';
          ctx.beginPath();
          ctx.arc(p.x, p.y, 7, 0, Math.PI * 2);
          ctx.fill();
          ctx.strokeStyle = '#e0f2fe';
          ctx.lineWidth = 2;
          ctx.stroke();
        } else {
          ctx.fillStyle = p.isPlayer ? '#fef08a' : '#f87171';
          ctx.beginPath();
          ctx.arc(p.x, p.y, 4, 0, Math.PI * 2);
          ctx.fill();

          ctx.strokeStyle = p.isPlayer ? '#eab308' : '#dc2626';
          ctx.lineWidth = 2;
          ctx.beginPath();
          ctx.moveTo(p.x, p.y);
          ctx.lineTo(p.x - p.vx * 3, p.y - p.vy * 3);
          ctx.stroke();
        }
        ctx.restore();
      });

      // --- 5. Draw Princess Aria or her Blade Dance form ---
      if (s.player.invulnerable % 6 < 3) {
        ctx.save();
        const runBob = s.player.isMoving ? Math.sin(Date.now() * 0.015) * 2 : 0;
        const zx = s.player.x;
        const zy = s.player.y + runBob;

        if (s.player.isSwordfighter) {
          // Blade Dance form (crimson battle coat & Dawn Blade)
          // Glowing Aura
          ctx.strokeStyle = 'rgba(251, 113, 133, 0.8)';
          ctx.lineWidth = 3;
          ctx.beginPath();
          ctx.arc(zx + 13, zy + 13, 17, 0, Math.PI * 2);
          ctx.stroke();

          // Crimson battle coat
          ctx.fillStyle = '#b91c1c';
          ctx.beginPath();
          ctx.arc(zx + 13, zy + 13, 13, 0, Math.PI * 2);
          ctx.fill();

          // Silver hair tied back
          ctx.fillStyle = '#e2e8f0';
          ctx.fillRect(zx + 7, zy + 6, 12, 6);

          // Dawn Blade in hand
          ctx.strokeStyle = '#e0f2fe';
          ctx.lineWidth = 3;
          ctx.beginPath();
          if (s.player.dir === 'left') {
            ctx.moveTo(zx + 4, zy + 13);
            ctx.lineTo(zx - 10, zy + 13);
          } else {
            ctx.moveTo(zx + 22, zy + 13);
            ctx.lineTo(zx + 36, zy + 13);
          }
          ctx.stroke();

          // Sword slash wave visual
          if (s.player.slashAnim > 0) {
            ctx.strokeStyle = '#fb7185';
            ctx.lineWidth = 4;
            ctx.beginPath();
            ctx.arc(
              zx + (s.player.dir === 'left' ? -12 : s.player.dir === 'right' ? 38 : 13),
              zy + 13,
              22,
              -Math.PI / 3,
              Math.PI / 3
            );
            ctx.stroke();
          }
        } else {
          // Princess Aria with a violet starlight cloak
          if (s.player.castAnim > 0) {
            ctx.strokeStyle = `rgba(250, 204, 21, ${s.player.castAnim / 15})`;
            ctx.lineWidth = 3;
            ctx.beginPath();
            ctx.arc(zx + 13, zy + 13, 20, 0, Math.PI * 2);
            ctx.stroke();
          }

          // Violet starlight cloak
          ctx.fillStyle = '#6d28d9';
          ctx.beginPath();
          ctx.arc(zx + 13, zy + 13, 13, 0, Math.PI * 2);
          ctx.fill();

          // Silver hair
          ctx.fillStyle = '#e2e8f0';
          ctx.fillRect(zx + 7, zy + 6, 12, 6);

          // Eyes
          ctx.fillStyle = '#1e3a8a';
          if (s.player.dir === 'left') {
            ctx.fillRect(zx + 5, zy + 10, 3, 3);
          } else if (s.player.dir === 'right') {
            ctx.fillRect(zx + 18, zy + 10, 3, 3);
          } else if (s.player.dir === 'down') {
            ctx.fillRect(zx + 8, zy + 10, 3, 3);
            ctx.fillRect(zx + 15, zy + 10, 3, 3);
          } else {
            ctx.fillStyle = '#4c1d95';
            ctx.beginPath();
            ctx.arc(zx + 13, zy + 10, 8, 0, Math.PI * 2);
            ctx.fill();
          }

          // Star brooch
          ctx.fillStyle = '#facc15';
          ctx.beginPath();
          ctx.arc(zx + 13, zy + 18, 3, 0, Math.PI * 2);
          ctx.fill();
        }

        ctx.restore();
      }

      // --- 6. Draw Lumi the star sprite companion ---
      ctx.save();
      const triFloat = Math.sin(s.tri.pulse) * 3;
      const tx = s.tri.x;
      const ty = s.tri.y + triFloat;

      const fairyGrad = ctx.createRadialGradient(tx, ty, 2, tx, ty, 14);
      fairyGrad.addColorStop(0, 'rgba(254, 240, 138, 0.9)');
      fairyGrad.addColorStop(0.6, 'rgba(250, 204, 21, 0.4)');
      fairyGrad.addColorStop(1, 'rgba(234, 179, 8, 0)');
      ctx.fillStyle = fairyGrad;
      ctx.beginPath();
      ctx.arc(tx, ty, 14, 0, Math.PI * 2);
      ctx.fill();

      ctx.fillStyle = '#ffffff';
      ctx.beginPath();
      ctx.arc(tx, ty, 4, 0, Math.PI * 2);
      ctx.fill();

      ctx.fillStyle = 'rgba(254, 240, 138, 0.7)';
      ctx.beginPath();
      ctx.ellipse(tx - 6, ty - 2, 4, 2, -0.4, 0, Math.PI * 2);
      ctx.ellipse(tx + 6, ty - 2, 4, 2, 0.4, 0, Math.PI * 2);
      ctx.fill();

      ctx.restore();

      // --- 7. Draw Particles ---
      s.particles.forEach(p => {
        ctx.save();
        ctx.fillStyle = p.color;
        if (p.shape === 'spark') {
          ctx.fillRect(p.x - p.size, p.y - 1, p.size * 2, 2);
          ctx.fillRect(p.x - 1, p.y - p.size, 2, p.size * 2);
        } else if (p.shape === 'ring') {
          ctx.strokeStyle = p.color;
          ctx.lineWidth = 2;
          ctx.beginPath();
          ctx.arc(p.x, p.y, p.size * 2, 0, Math.PI * 2);
          ctx.stroke();
        } else {
          ctx.beginPath();
          ctx.arc(p.x, p.y, p.size, 0, Math.PI * 2);
          ctx.fill();
        }
        ctx.restore();
      });

      // --- 8. Draw Floating Text ---
      s.floatingTexts.forEach(ft => {
        ctx.save();
        ctx.font = 'bold 13px sans-serif';
        ctx.fillStyle = ft.color;
        ctx.shadowColor = 'rgba(0, 0, 0, 0.8)';
        ctx.shadowBlur = 4;
        ctx.textAlign = 'center';
        ctx.fillText(ft.text, ft.x, ft.y);
        ctx.restore();
      });

      ctx.restore();
    };

    // Render loop
    const loop = () => {
      update();
      draw();
      animationFrameId = requestAnimationFrame(loop);
    };

    loop();

    return () => {
      cancelAnimationFrame(animationFrameId);
    };
  }, [level.id]);

  return (
    <div className="relative w-full max-w-[800px] mx-auto select-none">
      <div className="relative rounded-t-xl overflow-hidden border-4 border-amber-400/80 shadow-[0_0_35px_rgba(251,191,36,0.35)] bg-slate-950">
        <canvas
          ref={canvasRef}
          width={800}
          height={520}
          className="w-full h-auto block bg-slate-900 aspect-[800/520]"
        />
      </div>
    </div>
  );
};
