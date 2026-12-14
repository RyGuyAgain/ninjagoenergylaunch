import { LEVELS } from '../levels/levels';
import { sound } from './audio';
import { Camera } from './camera';
import {
  FIXED_DT,
  GROUND_Y,
  LAUNCHER_X,
  LAUNCHER_Y,
  MATERIAL_CONFIGS,
  MAX_FLIGHT_MS,
  MAX_SETTLE_WAIT_MS,
  MONSTER_CONFIGS,
  NINJA_CONFIGS,
  SETTLE_DURATION_MS,
  SPINJITZU_MOVES,
  UNUSED_NINJA_BONUS,
} from './constants';
import { clampPullPoint, computeLaunchVector, predictTrajectory } from './launcher';
import { music } from './music';
import { EffectsManager } from './particles';
import { PhysicsWorld } from './physics';
import { GameRenderer } from './renderer';
import { SpriteAtlas } from './sprites';
import { computeStarRating, loadSaveData, saveLevelResult } from './storage';
import type { GamePhase, LevelDef, NinjaType, SaveData, SpinjitzuMoveId, TrailPoint } from './types';

export interface HudSnapshot {
  phase: GamePhase;
  level: LevelDef;
  score: number;
  starsEarned: number;
  unusedBonus: number;
  activeNinja: NinjaType | null;
  selectedMove: SpinjitzuMoveId;
  ninjaQueue: NinjaType[];
  monstersRemaining: number;
  totalMonsters: number;
  canTriggerAbility: boolean;
  abilityUsed: boolean;
  muted: boolean;
  musicEnabled: boolean;
  trackTitle: string;
  saveData: SaveData;
}

export class GameManager {
  private canvas: HTMLCanvasElement;
  private ctx: CanvasRenderingContext2D;
  private physics: PhysicsWorld;
  private renderer = new GameRenderer();
  private camera = new Camera();
  private effects = new EffectsManager();
  private sprites = new SpriteAtlas();

  private phase: GamePhase = 'menu';
  private currentLevel: LevelDef = LEVELS[0];
  private saveData: SaveData = loadSaveData();

  private score = 0;
  private unusedBonus = 0;
  private starsEarned = 0;
  private ninjaQueue: NinjaType[] = [];
  private activeNinja: NinjaType | null = null;
  private selectedMove: SpinjitzuMoveId = 'golden-pulse';
  private totalMonsters = 0;

  // Input / aiming state
  private isAiming = false;
  private isPanning = false;
  private lastPanX = 0;
  private lastStretchSoundRatio = 0;
  private pullPoint: { x: number; y: number } | null = null;
  private launchFlashTimer = 0;
  private lastLaunchAngle = -0.42;
  private trajectoryDots: Array<{ x: number; y: number }> = [];
  private activeTrail: TrailPoint[] = [];
  private previousTrail: TrailPoint[] = [];
  private trailTimer = 0;
  private audioUnlocked = false;

  // Timers
  private rafId = 0;
  private lastFrameMs = 0;
  private accumulatorMs = 0;
  private timeSec = 0;
  private phaseTimerMs = 0;
  private settleQuietMs = 0;
  private victoryDelayMs = 0;

  private onHudChange: (snap: HudSnapshot) => void;

  constructor(canvas: HTMLCanvasElement, onHudChange: (snap: HudSnapshot) => void) {
    this.canvas = canvas;
    const ctx = canvas.getContext('2d');
    if (!ctx) throw new Error('Could not acquire 2D canvas context');
    this.ctx = ctx;
    this.onHudChange = onHudChange;

    this.physics = new PhysicsWorld({
      onScore: (pts, x, y, color) => {
        this.score += pts;
        this.effects.addFloatingText(x, y - 16, `+${pts}`, color ?? '#FDE047', pts >= 5000 ? 1.25 : 0.9);
      },
      onBlockDamaged: (block, intensity) => {
        if (intensity > 2.4) {
          sound.playImpact(block.material, intensity);
        }
      },
      onBlockDestroyed: (block) => {
        const cfg = MATERIAL_CONFIGS[block.material];
        sound.playImpact(block.material, 7);
        this.effects.spawnDebris(
          block.body.position.x,
          block.body.position.y,
          cfg.particleColor,
          block.material === 'glass' || block.material === 'iceblock' ? 16 : 11,
          5.5
        );
      },
      onMonsterDamaged: (monster, intensity) => {
        if (intensity > 2) {
          sound.playImpact('wood', intensity);
          this.effects.spawnDebris(
            monster.body.position.x,
            monster.body.position.y,
            MONSTER_CONFIGS[monster.type].auraColor,
            6,
            3.5
          );
        }
      },
      onMonsterDefeated: (monster) => {
        const cfg = MONSTER_CONFIGS[monster.type];
        sound.playMonsterDefeat();
        this.effects.addShake(monster.type === 'mutation' ? 12 : 6, 0.25);
        this.effects.spawnElementalBurst(
          monster.body.position.x,
          monster.body.position.y,
          cfg.auraColor,
          cfg.accentColor,
          monster.type === 'mutation' ? 42 : 26
        );
        this.emitHud();
      },
      onExplosion: (x, y, _radius, isChristmas) => {
        sound.playExplosion();
        this.effects.spawnExplosion(x, y, isChristmas);
      },
      onDiveImpact: (x, y, color, secondary) => {
        sound.playExplosion();
        this.effects.addShake(15, 0.4);
        this.effects.addShockwave(x, y, 250, color, secondary, 16);
        this.effects.spawnElementalBurst(x, y, color, secondary, 48);
        this.effects.addFloatingText(x, y - 34, 'DRAGON STRIKE!!', color, 1.35);
      },
      onAbilityTriggered: (ninja, move, x, y, chargedBlocks) => {
        const moveCfg = SPINJITZU_MOVES[move];
        sound.playAbility(ninja, move);
        this.effects.addShake(move === 'golden-pulse' ? 12 : 9, 0.3);
        this.effects.addShockwave(
          x,
          y,
          move === 'golden-pulse' ? 265 : 210,
          moveCfg.color,
          moveCfg.secondaryColor,
          move === 'golden-pulse' ? 14 : 10
        );
        this.effects.spawnElementalBurst(x, y, moveCfg.color, moveCfg.secondaryColor, 40);
        this.effects.addFloatingText(x, y - 38, moveCfg.bannerText, moveCfg.color, 1.25);
        for (const blk of chargedBlocks) {
          this.effects.spawnElementalBurst(
            blk.body.position.x,
            blk.body.position.y,
            '#FF7A00',
            '#FACC15',
            10
          );
        }
        this.activeTrail.push({ x, y, r: 8, color: moveCfg.color, isAbility: true });
        this.emitHud();
      },
    });

    this.bindEvents();
    this.handleResize();
  }

  async init(): Promise<void> {
    await this.sprites.loadAll();
    // Preload Level 1 backdrop behind title screen
    this.loadLevelVisualPreview(LEVELS[0]);
    this.phase = 'menu';
    this.emitHud();
    this.lastFrameMs = performance.now();
    this.rafId = requestAnimationFrame((t) => this.loop(t));
  }

  destroy(): void {
    cancelAnimationFrame(this.rafId);
  }

  openMenu(): void {
    this.phase = 'menu';
    this.isAiming = false;
    this.emitHud();
  }

  openLevelSelect(): void {
    this.phase = 'level-select';
    this.isAiming = false;
    this.emitHud();
  }

  startLevel(levelId: number): void {
    this.unlockAudio();
    const found = LEVELS.find((l) => l.id === levelId) ?? LEVELS[0];
    this.currentLevel = found;
    music.setLevelTrack(found.id);
    this.physics.loadLevel(found);
    this.effects.clear();
    this.camera.setWorldWidth(found.worldWidth);

    this.score = 0;
    this.unusedBonus = 0;
    this.starsEarned = 0;
    this.totalMonsters = found.monsters.length;
    this.ninjaQueue = [...found.ninjas];
    this.activeNinja = this.ninjaQueue.shift() ?? null;
    this.syncSelectedMoveForActiveNinja();

    this.isAiming = false;
    this.pullPoint = null;
    this.launchFlashTimer = 0;
    this.lastLaunchAngle = -0.42;
    this.trajectoryDots = [];
    this.activeTrail = [];
    this.previousTrail = [];
    this.phaseTimerMs = 0;
    this.settleQuietMs = 0;
    this.victoryDelayMs = 0;

    // Start intro pan showing the enemy fortress before gliding to the LEGO Launcher
    const fortressCenter = this.computeFortressCenterX(found);
    this.camera.focusOn(fortressCenter, 0.84, true);
    this.phase = 'intro-pan';
    this.emitHud();
  }

  restartLevel(): void {
    this.startLevel(this.currentLevel.id);
  }

  nextLevel(): void {
    const nextId = this.currentLevel.id < LEVELS.length ? this.currentLevel.id + 1 : 1;
    this.startLevel(nextId);
  }

  toggleMute(): boolean {
    this.unlockAudio();
    const muted = sound.toggleMute();
    this.emitHud();
    return muted;
  }

  toggleMusic(): boolean {
    this.unlockAudio();
    const enabled = music.toggle();
    this.emitHud();
    return enabled;
  }

  unlockAudio(): void {
    if (!this.audioUnlocked) {
      this.audioUnlocked = true;
      music.start();
    }
    void sound.preloadVoices();
  }

  private getLaunchOrigin(aimAngle: number): { x: number; y: number } {
    const style = this.currentLevel?.launcher ?? 'spinner';
    if (style === 'cannon') {
      const clamped = Math.max(-1.22, Math.min(0.28, aimAngle));
      return {
        x: LAUNCHER_X - 24 + Math.cos(clamped) * 116,
        y: GROUND_Y - 82 + Math.sin(clamped) * 116,
      };
    }
    if (style === 'catapult') {
      return { x: LAUNCHER_X + 6, y: LAUNCHER_Y - 12 };
    }
    // Spinjitzu Spinner Pod center cradle
    return { x: LAUNCHER_X, y: GROUND_Y - 104 };
  }

  resetCameraView(): void {
    if (this.phase === 'aiming') {
      this.camera.focusOn(LAUNCHER_X + 320, 0.88);
    } else {
      this.camera.focusOn(this.computeFortressCenterX(this.currentLevel), 0.78);
    }
  }

  selectSpinjitzuMove(moveId: SpinjitzuMoveId): void {
    if (!this.activeNinja) return;
    const moves = NINJA_CONFIGS[this.activeNinja].moves;
    if (!moves.includes(moveId)) return;
    this.selectedMove = moveId;
    if (this.phase === 'flying' && this.physics.canTriggerAbility()) {
      this.physics.triggerAbility(moveId);
    } else {
      this.emitHud();
    }
  }

  triggerAbilityFromUI(): void {
    if (this.phase === 'flying') {
      this.physics.triggerAbility(this.selectedMove);
    }
  }

  private syncSelectedMoveForActiveNinja(): void {
    if (!this.activeNinja) return;
    const moves = NINJA_CONFIGS[this.activeNinja].moves;
    if (!moves.includes(this.selectedMove)) {
      this.selectedMove = moves[0];
    }
  }

  private loadLevelVisualPreview(level: LevelDef): void {
    this.currentLevel = level;
    this.physics.loadLevel(level);
    this.camera.setWorldWidth(level.worldWidth);
    this.ninjaQueue = [...level.ninjas.slice(1)];
    this.activeNinja = level.ninjas[0] ?? null;
    this.camera.focusOn(this.computeFortressCenterX(level) - 220, 0.78, true);
  }

  private computeFortressCenterX(level: LevelDef): number {
    if (level.monsters.length === 0) return level.worldWidth * 0.6;
    const sum = level.monsters.reduce((acc, m) => acc + m.x, 0);
    return sum / level.monsters.length;
  }

  private bindEvents(): void {
    window.addEventListener('resize', () => this.handleResize());

    this.canvas.addEventListener('pointerdown', (e) => this.onPointerDown(e));
    window.addEventListener('pointermove', (e) => this.onPointerMove(e));
    window.addEventListener('pointerup', (e) => this.onPointerUp(e));
    window.addEventListener('pointercancel', (e) => this.onPointerUp(e));

    this.canvas.addEventListener(
      'wheel',
      (e) => {
        if (this.phase === 'menu' || this.phase === 'level-select') return;
        e.preventDefault();
        const factor = e.deltaY < 0 ? 1.09 : 0.92;
        this.camera.zoomBy(factor);
      },
      { passive: false }
    );

    window.addEventListener('keydown', (e) => {
      if (e.code === 'Space' && this.phase === 'flying') {
        e.preventDefault();
        this.physics.triggerAbility(this.selectedMove);
      } else if (
        (e.code === 'Digit1' ||
          e.code === 'Digit2' ||
          e.code === 'Digit3' ||
          e.code === 'Digit4') &&
        this.activeNinja &&
        !['menu', 'level-select', 'victory', 'defeat'].includes(this.phase)
      ) {
        const idx = Number(e.code.replace('Digit', '')) - 1;
        const moveId = NINJA_CONFIGS[this.activeNinja].moves[idx];
        if (moveId) {
          e.preventDefault();
          this.selectSpinjitzuMove(moveId);
        }
      } else if (e.code === 'KeyR' && !['menu', 'level-select'].includes(this.phase)) {
        e.preventDefault();
        this.restartLevel();
      } else if (e.code === 'Escape' && !['menu', 'level-select'].includes(this.phase)) {
        e.preventDefault();
        this.openLevelSelect();
      }
    });
  }

  private handleResize(): void {
    const dpr = Math.min(window.devicePixelRatio || 1, 2);
    const w = window.innerWidth;
    const h = window.innerHeight;
    this.canvas.width = Math.floor(w * dpr);
    this.canvas.height = Math.floor(h * dpr);
    this.canvas.style.width = `${w}px`;
    this.canvas.style.height = `${h}px`;
    this.ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    this.camera.resize(w, h);
  }

  private getCanvasPoint(e: PointerEvent): { sx: number; sy: number; wx: number; wy: number } {
    const rect = this.canvas.getBoundingClientRect();
    const sx = e.clientX - rect.left;
    const sy = e.clientY - rect.top;
    const w = this.camera.screenToWorld(sx, sy);
    return { sx, sy, wx: w.x, wy: w.y };
  }

  private onPointerDown(e: PointerEvent): void {
    this.unlockAudio();
    if (this.phase === 'menu' || this.phase === 'level-select' || this.phase === 'victory' || this.phase === 'defeat') {
      return;
    }

    const pt = this.getCanvasPoint(e);

    if (this.phase === 'flying') {
      // Mid-air tap triggers the selected Spinjitzu Move!
      if (this.physics.triggerAbility(this.selectedMove)) {
        return;
      }
      // If ability already spent, allow panning camera
      this.isPanning = true;
      this.lastPanX = pt.sx;
      return;
    }

    if (this.phase === 'intro-pan') {
      // Skip intro pan immediately
      this.phase = 'aiming';
      this.camera.focusOn(LAUNCHER_X + 320, 0.88);
      this.emitHud();
    }

    if (this.phase === 'aiming' && this.activeNinja) {
      const distToLauncher = Math.hypot(pt.wx - LAUNCHER_X, pt.wy - (LAUNCHER_Y + 35));
      if (distToLauncher <= 155) {
        this.isAiming = true;
        this.lastStretchSoundRatio = 0;
        this.updatePull(pt.wx, pt.wy);
        return;
      }
    }

    // Otherwise drag to pan camera across the level
    this.isPanning = true;
    this.lastPanX = pt.sx;
  }

  private onPointerMove(e: PointerEvent): void {
    if (!this.isAiming && !this.isPanning) return;
    const pt = this.getCanvasPoint(e);
    if (this.isAiming) {
      this.updatePull(pt.wx, pt.wy);
    } else if (this.isPanning) {
      const dx = pt.sx - this.lastPanX;
      this.lastPanX = pt.sx;
      this.camera.panByScreenDelta(dx);
    }
  }

  private onPointerUp(_e: PointerEvent): void {
    if (this.isPanning) {
      this.isPanning = false;
    }
    if (!this.isAiming) return;
    this.isAiming = false;

    if (this.pullPoint && this.activeNinja) {
      const launch = computeLaunchVector(this.pullPoint.x, this.pullPoint.y);
      if (launch) {
        const ninja = this.activeNinja;
        const aimAngle = Math.atan2(launch.vy, launch.vx);
        const origin = this.getLaunchOrigin(aimAngle);
        const cfg = NINJA_CONFIGS[ninja];

        this.previousTrail = this.activeTrail;
        this.activeTrail = [];
        this.trailTimer = 0;
        this.launchFlashTimer = 0.45;
        this.lastLaunchAngle = aimAngle;

        this.physics.launchProjectile(ninja, origin.x, origin.y, launch.vx, launch.vy);
        sound.playLaunch(ninja, this.currentLevel.launcher);
        this.effects.spawnElementalBurst(origin.x, origin.y, cfg.primaryColor, cfg.secondaryColor, 22);
        this.effects.addFloatingText(origin.x + 14, origin.y - 46, 'NINJAAAAAGOOOOO!!!!', cfg.primaryColor, 1.35);
        if (this.currentLevel.launcher === 'cannon') {
          this.effects.addShake(6, 0.18);
        }

        this.phase = 'flying';
        this.phaseTimerMs = 0;
        this.settleQuietMs = 0;
        this.pullPoint = null;
        this.trajectoryDots = [];
        this.emitHud();
        return;
      }
    }
    this.pullPoint = null;
    this.trajectoryDots = [];
  }

  private updatePull(wx: number, wy: number): void {
    const clamped = clampPullPoint(wx, wy);
    this.pullPoint = { x: clamped.x, y: clamped.y };
    if (Math.abs(clamped.ratio - this.lastStretchSoundRatio) > 0.14) {
      sound.playStretch(clamped.ratio, this.currentLevel.launcher);
      this.lastStretchSoundRatio = clamped.ratio;
    }
    const launch = computeLaunchVector(clamped.x, clamped.y);
    if (launch) {
      const aimAngle = Math.atan2(launch.vy, launch.vx);
      const origin = this.getLaunchOrigin(aimAngle);
      this.trajectoryDots = predictTrajectory(origin.x, origin.y, launch.vx, launch.vy, 24, 3);
    } else {
      this.trajectoryDots = [];
    }
  }

  private loop(nowMs: number): void {
    const rawDt = Math.min(50, Math.max(0, nowMs - this.lastFrameMs));
    this.lastFrameMs = nowMs;
    this.timeSec += rawDt / 1000;

    if (this.phase !== 'menu' && this.phase !== 'level-select') {
      this.accumulatorMs += rawDt;
      while (this.accumulatorMs >= FIXED_DT) {
        this.physics.step();
        this.stepGameState(FIXED_DT);
        this.accumulatorMs -= FIXED_DT;
      }
    } else {
      // Gentle backdrop idle animation
      this.effects.update(rawDt / 1000);
    }

    this.effects.update(rawDt / 1000);
    if (this.launchFlashTimer > 0) {
      this.launchFlashTimer = Math.max(0, this.launchFlashTimer - rawDt / 1000);
    }
    this.camera.update(rawDt / 1000);

    this.renderer.render(this.ctx, {
      physics: this.physics,
      camera: this.camera,
      effects: this.effects,
      sprites: this.sprites,
      timeSec: this.timeSec,
      ninjaQueue: this.ninjaQueue,
      activeNinja: this.activeNinja,
      isAiming: this.isAiming,
      pullPoint: this.pullPoint,
      launchFlashTimer: this.launchFlashTimer,
      lastLaunchAngle: this.lastLaunchAngle,
      trajectoryDots: this.trajectoryDots,
      activeTrail: this.activeTrail,
      previousTrail: this.previousTrail,
    });

    this.rafId = requestAnimationFrame((t) => this.loop(t));
  }

  private stepGameState(dtMs: number): void {
    this.phaseTimerMs += dtMs;

    if (this.phase === 'intro-pan') {
      if (this.phaseTimerMs >= 850) {
        this.camera.focusOn(LAUNCHER_X + 340, 0.88);
      }
      if (this.phaseTimerMs >= 1650) {
        this.phase = 'aiming';
        this.emitHud();
      }
      return;
    }

    if (this.phase === 'flying') {
      const proj = this.physics.projectile;
      if (proj) {
        const pos = proj.body.position;
        // Follow ninja smoothly across the level and zoom out slightly for impact readability
        this.camera.focusOn(pos.x + 120, 0.80);

        const cfg = NINJA_CONFIGS[proj.type];
        this.trailTimer += dtMs;
        if (!proj.hasCollided && this.trailTimer >= 42) {
          this.trailTimer = 0;
          this.activeTrail.push({ x: pos.x, y: pos.y, r: 4.5, color: cfg.primaryColor });
        }
        if (proj.dragonForm && (proj.swoopPhase === 'flare' || proj.swoopPhase === 'dive')) {
          this.effects.spawnSpinjitzuSpark(pos.x, pos.y, cfg.primaryColor, cfg.secondaryColor);
          this.effects.spawnSpinjitzuSpark(pos.x, pos.y, cfg.secondaryColor, '#FFFFFF');
        } else if (proj.body.speed > 2.5) {
          this.effects.spawnSpinjitzuSpark(pos.x, pos.y, cfg.primaryColor, cfg.secondaryColor);
        }

        if (this.physics.isProjectileStopped() || proj.flightTimeMs >= MAX_FLIGHT_MS) {
          this.phase = 'settling';
          this.phaseTimerMs = 0;
          this.settleQuietMs = 0;
          this.emitHud();
        }
      } else {
        this.phase = 'settling';
        this.phaseTimerMs = 0;
        this.settleQuietMs = 0;
      }
      return;
    }

    if (this.phase === 'settling') {
      // Check early victory celebration
      if (this.physics.monsters.length === 0) {
        this.victoryDelayMs += dtMs;
        if (this.victoryDelayMs >= 1150) {
          this.finishVictory();
        }
        return;
      }

      if (this.physics.isWorldSettled()) {
        this.settleQuietMs += dtMs;
      } else {
        this.settleQuietMs = Math.max(0, this.settleQuietMs - dtMs * 0.5);
      }

      if (this.settleQuietMs >= SETTLE_DURATION_MS || this.phaseTimerMs >= MAX_SETTLE_WAIT_MS) {
        this.advanceTurn();
      }
    }

    // Even while aiming (e.g. lingering tumble), detect victory
    if (this.phase === 'aiming' && this.physics.monsters.length === 0) {
      this.victoryDelayMs += dtMs;
      if (this.victoryDelayMs >= 950) {
        this.finishVictory();
      }
    }
  }

  private advanceTurn(): void {
    if (this.physics.monsters.length === 0) {
      this.finishVictory();
      return;
    }

    // Puff out previous projectile and load next ninja from queue
    if (this.physics.projectile) {
      const p = this.physics.projectile.body.position;
      const cfg = NINJA_CONFIGS[this.physics.projectile.type];
      this.effects.spawnElementalBurst(p.x, p.y, cfg.primaryColor, cfg.secondaryColor, 14);
      this.physics.removeProjectile();
    }

    if (this.ninjaQueue.length > 0) {
      this.activeNinja = this.ninjaQueue.shift() ?? null;
      this.syncSelectedMoveForActiveNinja();
      this.phase = 'aiming';
      this.phaseTimerMs = 0;
      this.camera.focusOn(LAUNCHER_X + 340, 0.88);
      this.emitHud();
    } else {
      this.activeNinja = null;
      this.phase = 'defeat';
      sound.playDefeat();
      this.emitHud();
    }
  }

  private finishVictory(): void {
    // Remaining unused ninjas in queue (+ active ninja if never launched) grant +10,000 bonus each!
    const unusedCount = this.ninjaQueue.length + (this.activeNinja && !this.physics.projectile ? 1 : 0);
    this.unusedBonus = unusedCount * UNUSED_NINJA_BONUS;
    this.score += this.unusedBonus;

    // Pop celebratory floating bonus text over waiting ninja
    for (let i = 0; i < unusedCount; i++) {
      this.effects.addFloatingText(
        LAUNCHER_X - 40 - i * 56,
        560 - i * 16,
        `+${UNUSED_NINJA_BONUS.toLocaleString()}`,
        '#FDE047',
        1.2
      );
    }

    this.starsEarned = computeStarRating(this.score, this.currentLevel.starThresholds);
    this.saveData = saveLevelResult(this.currentLevel.id, this.score, this.starsEarned);
    this.phase = 'victory';
    sound.playVictory(this.currentLevel.theme === 'christmas');
    this.emitHud();
  }

  private emitHud(): void {
    this.onHudChange({
      phase: this.phase,
      level: this.currentLevel,
      score: this.score,
      starsEarned: this.starsEarned,
      unusedBonus: this.unusedBonus,
      activeNinja: this.activeNinja,
      selectedMove: this.selectedMove,
      ninjaQueue: [...this.ninjaQueue],
      monstersRemaining: this.physics.monsters.length,
      totalMonsters: this.totalMonsters,
      canTriggerAbility: this.phase === 'flying' && this.physics.canTriggerAbility(),
      abilityUsed: Boolean(this.physics.projectile?.abilityUsed),
      muted: sound.muted,
      musicEnabled: music.enabled,
      trackTitle: music.getCurrentTrackTitle(),
      saveData: this.saveData,
    });
  }
}
