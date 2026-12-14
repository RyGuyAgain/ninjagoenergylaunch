import {
  GROUND_Y,
  LAUNCHER_X,
  LAUNCHER_Y,
  MATERIAL_CONFIGS,
  MAX_PULL_RADIUS,
  MONSTER_CONFIGS,
  NINJA_CONFIGS,
  WORLD_HEIGHT,
} from './constants';
import type { Camera } from './camera';
import type { EffectsManager } from './particles';
import type {
  BlockEntity,
  MonsterEntity,
  PhysicsWorld,
  PlatformEntity,
  SubProjectileEntity,
} from './physics';
import type { SpriteAtlas } from './sprites';
import type { LauncherStyle, NinjaType, RealmTheme, TrailPoint } from './types';

export interface RenderState {
  physics: PhysicsWorld;
  camera: Camera;
  effects: EffectsManager;
  sprites: SpriteAtlas;
  timeSec: number;
  ninjaQueue: NinjaType[];
  activeNinja: NinjaType | null;
  isAiming: boolean;
  pullPoint: { x: number; y: number } | null;
  launchFlashTimer: number;
  lastLaunchAngle: number;
  trajectoryDots: Array<{ x: number; y: number }>;
  activeTrail: TrailPoint[];
  previousTrail: TrailPoint[];
}

interface Snowflake {
  x: number;
  y: number;
  r: number;
  speedY: number;
  driftPhase: number;
  alpha: number;
}

export class GameRenderer {
  private snowflakes: Snowflake[] = [];

  constructor() {
    for (let i = 0; i < 110; i++) {
      this.snowflakes.push({
        x: Math.random() * 2600,
        y: Math.random() * WORLD_HEIGHT,
        r: 1.6 + Math.random() * 3.2,
        speedY: 22 + Math.random() * 44,
        driftPhase: Math.random() * Math.PI * 2,
        alpha: 0.45 + Math.random() * 0.5,
      });
    }
  }

  render(ctx: CanvasRenderingContext2D, state: RenderState): void {
    const { camera, physics, effects, timeSec } = state;
    const vw = camera.viewWidth;
    const vh = camera.viewHeight;
    const theme = physics.level?.theme ?? 'monastery';

    ctx.save();
    ctx.clearRect(0, 0, vw, vh);

    // 1. Sky & Parallax Background (screen space with parallax offset)
    this.drawSkyAndBackdrop(ctx, vw, vh, camera, theme, timeSec);

    // 2. World Space Transform (with camera + micro screen shake)
    const shake = effects.getShakeOffset();
    const scale = camera.getEffectiveScale();
    ctx.save();
    ctx.translate(shake.x, shake.y);
    ctx.scale(scale, scale);
    ctx.translate(-camera.x, -camera.y);

    // 3. World Ground & Festive / Realm Scenery
    this.drawWorldScenery(ctx, physics.level.worldWidth, theme, timeSec);
    this.drawGround(ctx, physics.level.worldWidth, theme);

    // 4. Static Platforms
    for (const p of physics.platforms) {
      this.drawPlatform(ctx, p, theme);
    }

    // 5. Previous & Active Trajectory Trails
    this.drawTrail(ctx, state.previousTrail, 0.36);
    this.drawTrail(ctx, state.activeTrail, 0.85);

    // 6. Custom LEGO Ninjago Launcher (Spinner Pod / Dragon Cannon / Golden Catapult)
    const launcherStyle: LauncherStyle = physics.level?.launcher ?? 'spinner';
    this.drawLauncherBack(ctx, state, launcherStyle, theme, timeSec);

    // 7. Waiting Ninja Queue
    this.drawNinjaQueue(ctx, state.ninjaQueue, state.sprites, timeSec);

    // 8. Aiming Trajectory Dots & Active Loaded Ninja
    if (state.activeNinja && !physics.projectile) {
      if (state.isAiming && state.trajectoryDots.length > 0) {
        this.drawTrajectoryPreview(ctx, state.trajectoryDots, state.activeNinja);
      }
      this.drawLoadedNinjaInLauncher(ctx, state, launcherStyle, timeSec);
    }

    // 9. Launcher Foreground Layer (Muzzle Flash / Catapult Frame / Ripcord Handle)
    this.drawLauncherFront(ctx, state, launcherStyle, theme, timeSec);

    // 10. Destructible Blocks
    for (const block of physics.blocks) {
      this.drawBlock(ctx, block, theme, timeSec);
    }

    // 11. Elemental Monsters (plus Dragon Swoop lock-on reticle if targeted!)
    const lockedTargetId =
      physics.projectile?.dragonForm &&
      (physics.projectile.swoopPhase === 'flare' || physics.projectile.swoopPhase === 'dive')
        ? physics.projectile.swoopTargetId
        : null;
    for (const monster of physics.monsters) {
      this.drawMonster(ctx, monster, state.sprites, timeSec, monster.id === lockedTargetId);
    }

    // 12. Flying Ninja Projectile (with Spinjitzu Tornado!) & Katana Orbs
    if (physics.projectile) {
      this.drawFlyingProjectile(ctx, physics.projectile, state.sprites, timeSec);
    }
    for (const sp of physics.subProjectiles) {
      this.drawSubProjectile(ctx, sp, timeSec);
    }

    // 13. Shockwaves, Particles & Floating Score Popups
    this.drawShockwaves(ctx, effects);
    this.drawParticles(ctx, effects);
    this.drawFloatingTexts(ctx, effects);

    // 14. Falling Snow Foreground (Christmas theme!)
    if (theme === 'christmas') {
      this.drawSnowForeground(ctx, physics.level.worldWidth, timeSec);
    }

    ctx.restore();
    ctx.restore();
  }

  private drawSkyAndBackdrop(
    ctx: CanvasRenderingContext2D,
    vw: number,
    vh: number,
    camera: Camera,
    theme: RealmTheme,
    timeSec: number
  ): void {
    const grad = ctx.createLinearGradient(0, 0, 0, vh);
    if (theme === 'monastery') {
      grad.addColorStop(0, '#1B2A59');
      grad.addColorStop(0.45, '#C25B3C');
      grad.addColorStop(0.82, '#F7A84B');
      grad.addColorStop(1, '#FDE68A');
    } else if (theme === 'caves') {
      grad.addColorStop(0, '#091026');
      grad.addColorStop(0.55, '#132B4D');
      grad.addColorStop(1, '#1E4A68');
    } else if (theme === 'swamp') {
      grad.addColorStop(0, '#130F29');
      grad.addColorStop(0.5, '#1E3A3A');
      grad.addColorStop(1, '#31573E');
    } else if (theme === 'volcano') {
      grad.addColorStop(0, '#1A0A0D');
      grad.addColorStop(0.5, '#6B1D14');
      grad.addColorStop(0.85, '#C84B18');
      grad.addColorStop(1, '#F59E0B');
    } else if (theme === 'fortress') {
      grad.addColorStop(0, '#0B091A');
      grad.addColorStop(0.5, '#221740');
      grad.addColorStop(1, '#3E2759');
    } else {
      // Christmas winter night sky!
      grad.addColorStop(0, '#071330');
      grad.addColorStop(0.45, '#102A5C');
      grad.addColorStop(0.82, '#1D4D7B');
      grad.addColorStop(1, '#5CA4D6');
    }
    ctx.fillStyle = grad;
    ctx.fillRect(0, 0, vw, vh);

    // Celestial body (Sun, Moon, or Christmas Aurora + Stars)
    if (theme === 'monastery') {
      ctx.save();
      const sunX = vw * 0.72 - camera.x * 0.04;
      const sunY = vh * 0.28;
      const rg = ctx.createRadialGradient(sunX, sunY, 10, sunX, sunY, 130);
      rg.addColorStop(0, 'rgba(255, 250, 210, 0.95)');
      rg.addColorStop(0.35, 'rgba(253, 224, 71, 0.5)');
      rg.addColorStop(1, 'rgba(253, 224, 71, 0)');
      ctx.fillStyle = rg;
      ctx.beginPath();
      ctx.arc(sunX, sunY, 130, 0, Math.PI * 2);
      ctx.fill();
      ctx.restore();
    } else if (theme === 'christmas') {
      // Twinkling stars
      ctx.save();
      for (let i = 0; i < 60; i++) {
        const sx = ((i * 197.3) % vw + vw) % vw;
        const sy = ((i * 83.7) % (vh * 0.52));
        const twinkle = 0.45 + 0.55 * Math.sin(timeSec * 2.5 + i * 1.7);
        ctx.fillStyle = `rgba(255, 255, 240, ${twinkle})`;
        ctx.beginPath();
        ctx.arc(sx, sy, (i % 3 === 0 ? 2.1 : 1.3), 0, Math.PI * 2);
        ctx.fill();
      }
      // Soft Aurora ribbon
      const aurGrad = ctx.createLinearGradient(0, vh * 0.06, vw, vh * 0.28);
      aurGrad.addColorStop(0, 'rgba(34, 211, 238, 0)');
      aurGrad.addColorStop(0.3, 'rgba(52, 211, 153, 0.22)');
      aurGrad.addColorStop(0.65, 'rgba(56, 189, 248, 0.2)');
      aurGrad.addColorStop(1, 'rgba(167, 139, 250, 0)');
      ctx.fillStyle = aurGrad;
      ctx.beginPath();
      ctx.moveTo(0, vh * 0.24);
      for (let x = 0; x <= vw; x += 60) {
        const y = vh * 0.14 + Math.sin(x * 0.006 + timeSec * 0.7) * 24;
        ctx.lineTo(x, y);
      }
      ctx.lineTo(vw, vh * 0.32);
      ctx.lineTo(0, vh * 0.32);
      ctx.closePath();
      ctx.fill();

      // Full Winter Moon
      const moonX = vw * 0.8 - camera.x * 0.03;
      const moonY = vh * 0.18;
      const mg = ctx.createRadialGradient(moonX, moonY, 8, moonX, moonY, 85);
      mg.addColorStop(0, 'rgba(255, 255, 245, 0.96)');
      mg.addColorStop(0.45, 'rgba(224, 242, 254, 0.35)');
      mg.addColorStop(1, 'rgba(224, 242, 254, 0)');
      ctx.fillStyle = mg;
      ctx.beginPath();
      ctx.arc(moonX, moonY, 85, 0, Math.PI * 2);
      ctx.fill();
      ctx.restore();
    } else if (theme === 'fortress' || theme === 'swamp') {
      // Eerie glowing moon
      const mx = vw * 0.78 - camera.x * 0.03;
      const my = vh * 0.2;
      const mg = ctx.createRadialGradient(mx, my, 12, mx, my, 95);
      mg.addColorStop(0, theme === 'swamp' ? 'rgba(190, 242, 100, 0.8)' : 'rgba(216, 180, 254, 0.8)');
      mg.addColorStop(1, 'rgba(0,0,0,0)');
      ctx.fillStyle = mg;
      ctx.beginPath();
      ctx.arc(mx, my, 95, 0, Math.PI * 2);
      ctx.fill();
    }

    // Parallax Mountain Range Layer 1 (far)
    const farShift = -(camera.x * 0.14);
    const farColor =
      theme === 'monastery'
        ? '#58334E'
        : theme === 'caves'
          ? '#0E2038'
          : theme === 'swamp'
            ? '#182F2D'
            : theme === 'volcano'
              ? '#3D120F'
              : theme === 'fortress'
                ? '#18112E'
                : '#1A3B63';
    this.drawMountainBand(ctx, vw, vh, farShift, vh * 0.56, vh * 0.16, 360, farColor);

    // Parallax Mountain Range Layer 2 (mid)
    const midShift = -(camera.x * 0.28);
    const midColor =
      theme === 'monastery'
        ? '#3E243B'
        : theme === 'caves'
          ? '#163554'
          : theme === 'swamp'
            ? '#1E4034'
            : theme === 'volcano'
              ? '#521A12'
              : theme === 'fortress'
                ? '#251842'
                : '#2C5682';
    this.drawMountainBand(ctx, vw, vh, midShift, vh * 0.68, vh * 0.13, 270, midColor);

    // Snowy ridge caps in Christmas theme
    if (theme === 'christmas') {
      ctx.save();
      ctx.fillStyle = 'rgba(241, 245, 249, 0.26)';
      this.drawMountainBand(ctx, vw, vh, midShift, vh * 0.69, vh * 0.125, 270, 'rgba(226, 242, 255, 0.28)');
      ctx.restore();
    }
  }

  private drawMountainBand(
    ctx: CanvasRenderingContext2D,
    vw: number,
    vh: number,
    shift: number,
    baseY: number,
    amp: number,
    step: number,
    color: string
  ): void {
    ctx.fillStyle = color;
    ctx.beginPath();
    ctx.moveTo(0, vh);
    const startX = (shift % step) - step;
    for (let x = startX; x <= vw + step * 2; x += step * 0.5) {
      const idx = Math.round((x - shift) / (step * 0.5));
      const peak = Math.abs(Math.sin(idx * 1.43 + 0.7)) * amp + Math.cos(idx * 0.7) * (amp * 0.25);
      ctx.lineTo(x, baseY - peak);
    }
    ctx.lineTo(vw, vh);
    ctx.closePath();
    ctx.fill();
  }

  private drawWorldScenery(
    ctx: CanvasRenderingContext2D,
    worldWidth: number,
    theme: RealmTheme,
    timeSec: number
  ): void {
    if (theme === 'monastery') {
      // Distant Monastery Pagoda silhouette & floating lanterns
      this.drawPagodaSilhouette(ctx, 560, GROUND_Y, 1.0, 'rgba(54, 24, 38, 0.45)');
      this.drawPagodaSilhouette(ctx, 1760, GROUND_Y, 0.85, 'rgba(54, 24, 38, 0.4)');
      for (let i = 0; i < 6; i++) {
        const lx = 460 + i * 280;
        const ly = 210 + Math.sin(timeSec * 1.4 + i) * 14 + (i % 2) * 55;
        ctx.fillStyle = 'rgba(251, 146, 60, 0.75)';
        ctx.beginPath();
        ctx.roundRect(lx - 7, ly - 10, 14, 20, 5);
        ctx.fill();
        ctx.fillStyle = 'rgba(254, 240, 138, 0.9)';
        ctx.beginPath();
        ctx.arc(lx, ly, 4, 0, Math.PI * 2);
        ctx.fill();
      }
    } else if (theme === 'caves') {
      // Glowing crystal clusters along the ground backdrop
      for (let x = 420; x < worldWidth - 100; x += 320) {
        ctx.save();
        ctx.translate(x, GROUND_Y);
        ctx.fillStyle = 'rgba(56, 189, 248, 0.32)';
        ctx.beginPath();
        ctx.moveTo(-26, 0);
        ctx.lineTo(-10, -78);
        ctx.lineTo(8, 0);
        ctx.closePath();
        ctx.fill();
        ctx.fillStyle = 'rgba(125, 211, 252, 0.42)';
        ctx.beginPath();
        ctx.moveTo(0, 0);
        ctx.lineTo(22, -56);
        ctx.lineTo(34, 0);
        ctx.closePath();
        ctx.fill();
        ctx.restore();
      }
    } else if (theme === 'volcano') {
      // Rising glowing embers
      for (let i = 0; i < 24; i++) {
        const ex = (i * 113 + timeSec * 18) % worldWidth;
        const ey = GROUND_Y - ((i * 59 + timeSec * 52) % 520);
        ctx.fillStyle = `rgba(253, 186, 116, ${0.35 + 0.45 * Math.sin(timeSec * 4 + i)})`;
        ctx.beginPath();
        ctx.arc(ex, ey, 2.5, 0, Math.PI * 2);
        ctx.fill();
      }
    } else if (theme === 'christmas') {
      // Decorated Snowy Christmas Pine Trees!
      const treePositions = [110, 470, 680, 840, 1860, 2060, 2220];
      treePositions.forEach((tx, idx) => {
        this.drawChristmasTree(ctx, tx, GROUND_Y, idx % 2 === 0 ? 1.05 : 0.82, timeSec + idx);
      });

      // Festive Christmas String Lights hanging across the monastery courtyard!
      this.drawChristmasStringLights(ctx, 80, 250, 740, 275, timeSec);
      this.drawChristmasStringLights(ctx, 740, 275, 1460, 235, timeSec + 1.2);
      this.drawChristmasStringLights(ctx, 1460, 235, 2200, 265, timeSec + 2.4);
    }
  }

  private drawPagodaSilhouette(
    ctx: CanvasRenderingContext2D,
    x: number,
    groundY: number,
    scale: number,
    color: string
  ): void {
    ctx.save();
    ctx.translate(x, groundY);
    ctx.scale(scale, scale);
    ctx.fillStyle = color;
    // 3 tiered pagoda roofs
    for (let tier = 0; tier < 3; tier++) {
      const y = -tier * 58;
      const w = 120 - tier * 24;
      ctx.fillRect(-w * 0.35, y - 48, w * 0.7, 48);
      ctx.beginPath();
      ctx.moveTo(-w * 0.65, y - 44);
      ctx.quadraticCurveTo(0, y - 72, w * 0.65, y - 44);
      ctx.lineTo(w * 0.45, y - 34);
      ctx.lineTo(-w * 0.45, y - 34);
      ctx.closePath();
      ctx.fill();
    }
    ctx.fillRect(-3, -210, 6, 36);
    ctx.restore();
  }

  private drawChristmasTree(
    ctx: CanvasRenderingContext2D,
    x: number,
    groundY: number,
    scale: number,
    timeSec: number
  ): void {
    ctx.save();
    ctx.translate(x, groundY);
    ctx.scale(scale, scale);

    // Trunk
    ctx.fillStyle = '#5C3A21';
    ctx.fillRect(-10, -28, 20, 28);

    // 3 snowy evergreen tiers
    const tiers = [
      { y: -22, w: 68, h: 66 },
      { y: -64, w: 54, h: 60 },
      { y: -104, w: 38, h: 52 },
    ];
    for (const t of tiers) {
      ctx.fillStyle = '#14532D';
      ctx.beginPath();
      ctx.moveTo(0, t.y - t.h);
      ctx.lineTo(-t.w, t.y);
      ctx.lineTo(t.w, t.y);
      ctx.closePath();
      ctx.fill();

      // Snow frost along bottom tips
      ctx.fillStyle = '#E0F2FE';
      ctx.beginPath();
      ctx.moveTo(0, t.y - t.h);
      ctx.lineTo(-t.w * 0.42, t.y - t.h * 0.56);
      ctx.lineTo(0, t.y - t.h * 0.64);
      ctx.lineTo(t.w * 0.42, t.y - t.h * 0.56);
      ctx.closePath();
      ctx.fill();
    }

    // Glowing ornaments
    const ornaments = [
      { ox: -24, oy: -42, c: '#EF4444' },
      { ox: 20, oy: -46, c: '#FACC15' },
      { ox: -14, oy: -82, c: '#38BDF8' },
      { ox: 15, oy: -78, c: '#EF4444' },
      { ox: 0, oy: -115, c: '#FACC15' },
    ];
    ornaments.forEach((o, i) => {
      const pulse = 0.65 + 0.35 * Math.sin(timeSec * 3.5 + i);
      ctx.fillStyle = o.c;
      ctx.globalAlpha = pulse;
      ctx.beginPath();
      ctx.arc(o.ox, o.oy, 4.5, 0, Math.PI * 2);
      ctx.fill();
    });
    ctx.globalAlpha = 1;

    // Golden Top Star
    ctx.fillStyle = '#FDE047';
    this.drawStarShape(ctx, 0, -162, 5, 11, 5);
    ctx.fill();
    ctx.restore();
  }

  private drawChristmasStringLights(
    ctx: CanvasRenderingContext2D,
    x1: number,
    y1: number,
    x2: number,
    y2: number,
    timeSec: number
  ): void {
    const midX = (x1 + x2) / 2;
    const midY = Math.max(y1, y2) + 52;
    ctx.save();
    ctx.strokeStyle = 'rgba(30, 41, 59, 0.7)';
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.moveTo(x1, y1);
    ctx.quadraticCurveTo(midX, midY, x2, y2);
    ctx.stroke();

    const bulbColors = ['#EF4444', '#22C55E', '#FACC15', '#38BDF8', '#EC4899'];
    const count = 14;
    for (let i = 1; i < count; i++) {
      const t = i / count;
      const omt = 1 - t;
      const bx = omt * omt * x1 + 2 * omt * t * midX + t * t * x2;
      const by = omt * omt * y1 + 2 * omt * t * midY + t * t * y2;
      const col = bulbColors[i % bulbColors.length];
      const glow = 0.55 + 0.45 * Math.sin(timeSec * 4.2 + i * 0.9);
      ctx.fillStyle = col;
      ctx.globalAlpha = glow * 0.35;
      ctx.beginPath();
      ctx.arc(bx, by + 5, 11, 0, Math.PI * 2);
      ctx.fill();
      ctx.globalAlpha = 0.95;
      ctx.beginPath();
      ctx.arc(bx, by + 5, 4.2, 0, Math.PI * 2);
      ctx.fill();
    }
    ctx.restore();
  }

  private drawGround(ctx: CanvasRenderingContext2D, worldWidth: number, theme: RealmTheme): void {
    const w = worldWidth + 600;
    const x0 = -300;

    // Deep earth fill
    ctx.fillStyle =
      theme === 'monastery'
        ? '#3E2C22'
        : theme === 'caves'
          ? '#1E293B'
          : theme === 'swamp'
            ? '#1F2D23'
            : theme === 'volcano'
              ? '#271515'
              : theme === 'fortress'
                ? '#1E1B2E'
                : '#1E3A5F';
    ctx.fillRect(x0, GROUND_Y, w, 260);

    // Top turf / stone / snow cap
    const topColor =
      theme === 'monastery'
        ? '#4D7C0F'
        : theme === 'caves'
          ? '#334155'
          : theme === 'swamp'
            ? '#3F6212'
            : theme === 'volcano'
              ? '#572216'
              : theme === 'fortress'
                ? '#3B3454'
                : '#F1F5F9';
    ctx.fillStyle = topColor;
    ctx.fillRect(x0, GROUND_Y, w, 22);

    // Crisp rim highlight
    ctx.fillStyle =
      theme === 'christmas'
        ? '#FFFFFF'
        : theme === 'volcano'
          ? '#EA580C'
          : 'rgba(255,255,255,0.18)';
    ctx.fillRect(x0, GROUND_Y, w, 4);

    // Subtle stone flagstones / snow drifts
    ctx.fillStyle =
      theme === 'christmas' ? 'rgba(186, 230, 253, 0.55)' : 'rgba(0, 0, 0, 0.14)';
    for (let x = 0; x < worldWidth; x += 92) {
      ctx.beginPath();
      ctx.roundRect(x + 8, GROUND_Y + 26, 68, 12, 5);
      ctx.fill();
    }
  }

  private drawPlatform(ctx: CanvasRenderingContext2D, p: PlatformEntity, theme: RealmTheme): void {
    ctx.save();
    const x = p.x - p.w / 2;
    const y = p.y - p.h / 2;
    const isSnow = p.style === 'snow' || theme === 'christmas';

    ctx.fillStyle = isSnow ? '#475569' : '#4B5563';
    ctx.strokeStyle = '#1E293B';
    ctx.lineWidth = 2.5;
    ctx.beginPath();
    ctx.roundRect(x, y, p.w, p.h, 6);
    ctx.fill();
    ctx.stroke();

    // Top ledge accent (Snow blanket on Christmas, carved trim otherwise)
    ctx.fillStyle = isSnow ? '#F8FAFC' : '#94A3B8';
    ctx.beginPath();
    ctx.roundRect(x + 1, y + 1, p.w - 2, isSnow ? 11 : 6, [5, 5, 2, 2]);
    ctx.fill();

    // Little icicles hanging under snow platforms
    if (isSnow) {
      ctx.fillStyle = 'rgba(186, 230, 253, 0.85)';
      for (let ix = x + 16; ix < x + p.w - 14; ix += 24) {
        const len = 10 + ((ix * 7) % 10);
        ctx.beginPath();
        ctx.moveTo(ix - 5, y + p.h);
        ctx.lineTo(ix + 5, y + p.h);
        ctx.lineTo(ix, y + p.h + len);
        ctx.closePath();
        ctx.fill();
      }
    }
    ctx.restore();
  }

  private getPullMetrics(state: RenderState): { ratio: number; aimAngle: number } {
    if (state.isAiming && state.pullPoint) {
      const dx = LAUNCHER_X - state.pullPoint.x;
      const dy = LAUNCHER_Y - state.pullPoint.y;
      const dist = Math.hypot(dx, dy);
      const ratio = Math.min(1, dist / MAX_PULL_RADIUS);
      const aimAngle = dist > 8 ? Math.atan2(dy, dx) : -0.45;
      return { ratio, aimAngle };
    }
    return {
      ratio: 0,
      aimAngle: state.launchFlashTimer > 0 ? state.lastLaunchAngle : -0.42,
    };
  }

  private getCatapultCupPos(state: RenderState): { x: number; y: number; armAngle: number; pivotX: number; pivotY: number } {
    const pivotX = LAUNCHER_X - 4;
    const pivotY = GROUND_Y - 102;
    const armLen = 96;
    const { ratio } = this.getPullMetrics(state);
    let armAngle = -2.25 - ratio * 0.72; // cranks further back as you pull
    if (state.launchFlashTimer > 0) {
      // Snaps rapidly forward right after release!
      const snap = Math.min(1, (0.45 - state.launchFlashTimer) * 7);
      armAngle = -2.6 + snap * 1.95;
    }
    return {
      pivotX,
      pivotY,
      armAngle,
      x: pivotX + Math.cos(armAngle) * armLen,
      y: pivotY + Math.sin(armAngle) * armLen,
    };
  }

  private drawLauncherBack(
    ctx: CanvasRenderingContext2D,
    state: RenderState,
    style: LauncherStyle,
    theme: RealmTheme,
    timeSec: number
  ): void {
    const { ratio } = this.getPullMetrics(state);
    const activeCfg = state.activeNinja ? NINJA_CONFIGS[state.activeNinja] : NINJA_CONFIGS['golden-lloyd'];

    ctx.save();
    if (style === 'spinner') {
      // Subtle Monastery Stone Plinth beneath the LEGO Spinjitzu Spinner Pod
      ctx.fillStyle = theme === 'christmas' ? '#CBD5E1' : '#334155';
      ctx.strokeStyle = '#0F172A';
      ctx.lineWidth = 2.5;
      ctx.beginPath();
      ctx.roundRect(LAUNCHER_X - 96, GROUND_Y - 18, 192, 18, [8, 8, 2, 2]);
      ctx.fill();
      ctx.stroke();

      // Glowing elemental charging pillar rising out of the Spinner Pod!
      const glowAlpha = state.isAiming ? 0.35 + ratio * 0.45 : 0.22;
      const g = ctx.createRadialGradient(
        LAUNCHER_X,
        GROUND_Y - 76,
        10,
        LAUNCHER_X,
        GROUND_Y - 76,
        74 + ratio * 38
      );
      g.addColorStop(0, activeCfg.primaryColor);
      g.addColorStop(0.55, `${activeCfg.secondaryColor}55`);
      g.addColorStop(1, 'rgba(0,0,0,0)');
      ctx.globalAlpha = glowAlpha;
      ctx.fillStyle = g;
      ctx.beginPath();
      ctx.arc(LAUNCHER_X, GROUND_Y - 76, 74 + ratio * 38, 0, Math.PI * 2);
      ctx.fill();
      ctx.globalAlpha = 1;

      // Draw glossy LEGO Spinjitzu Ripcord Spinner Pod sprite!
      this.drawSpriteCentered(ctx, state.sprites, 'launcher-spinner', LAUNCHER_X, GROUND_Y - 66, 184, 134, 0);

      // Animated Ripcord extending from the Spinner's rear gear slot to pullPoint!
      if (state.isAiming && state.pullPoint) {
        const slotX = LAUNCHER_X - 66;
        const slotY = GROUND_Y - 74;
        const px = state.pullPoint.x;
        const py = state.pullPoint.y;

        // Ripcord energy sheath
        ctx.strokeStyle = activeCfg.primaryColor;
        ctx.lineWidth = 9;
        ctx.lineCap = 'round';
        ctx.globalAlpha = 0.45;
        ctx.beginPath();
        ctx.moveTo(slotX, slotY);
        ctx.lineTo(px, py);
        ctx.stroke();

        // Toothed LEGO plastic ripcord strip
        ctx.globalAlpha = 1;
        ctx.strokeStyle = '#FACC15';
        ctx.lineWidth = 4.5;
        ctx.setLineDash([7, 5]);
        ctx.beginPath();
        ctx.moveTo(slotX, slotY);
        ctx.lineTo(px, py);
        ctx.stroke();
        ctx.setLineDash([]);
      }
    } else if (style === 'cannon') {
      // Destiny's Bounty Naval Dragon Cannon Wooden & Gold Carriage (behind barrel)
      const cx = LAUNCHER_X - 24;
      const cy = GROUND_Y - 46;
      ctx.fillStyle = '#5C1B1B';
      ctx.strokeStyle = '#D97706';
      ctx.lineWidth = 3;
      ctx.beginPath();
      ctx.moveTo(cx - 64, GROUND_Y - 18);
      ctx.lineTo(cx - 48, cy - 28);
      ctx.lineTo(cx + 36, cy - 28);
      ctx.lineTo(cx + 58, GROUND_Y - 18);
      ctx.closePath();
      ctx.fill();
      ctx.stroke();

      // Gold trim studs on naval carriage
      ctx.fillStyle = '#F59E0B';
      for (let s = -34; s <= 26; s += 20) {
        ctx.beginPath();
        ctx.arc(cx + s, cy - 16, 4.2, 0, Math.PI * 2);
        ctx.fill();
      }
    } else {
      // LEGO Golden Dragon Catapult — Articulated Throwing Arm behind frame!
      const cup = this.getCatapultCupPos(state);

      // Glowing elemental tension band stretching from front prow to throwing arm
      if (state.isAiming) {
        this.drawEnergyBand(
          ctx,
          LAUNCHER_X + 54,
          GROUND_Y - 68,
          cup.x,
          cup.y,
          activeCfg.primaryColor,
          activeCfg.secondaryColor,
          timeSec
        );
      }

      // Launch whip afterimage arc
      if (state.launchFlashTimer > 0) {
        ctx.save();
        ctx.strokeStyle = activeCfg.primaryColor;
        ctx.globalAlpha = state.launchFlashTimer * 1.6;
        ctx.lineWidth = 10;
        ctx.lineCap = 'round';
        ctx.beginPath();
        ctx.arc(cup.pivotX, cup.pivotY, 94, -2.75, -0.75);
        ctx.stroke();
        ctx.restore();
      }

      // Brick-built dark-timber & gold catapult arm
      ctx.save();
      ctx.translate(cup.pivotX, cup.pivotY);
      ctx.rotate(cup.armAngle);
      ctx.fillStyle = '#6B3418';
      ctx.strokeStyle = '#F59E0B';
      ctx.lineWidth = 2.5;
      ctx.beginPath();
      ctx.roundRect(-12, -8, 108, 16, 5);
      ctx.fill();
      ctx.stroke();

      // LEGO Technic gold rivets along arm
      ctx.fillStyle = '#FACC15';
      for (let rx = 14; rx <= 74; rx += 20) {
        ctx.beginPath();
        ctx.arc(rx, 0, 3.2, 0, Math.PI * 2);
        ctx.fill();
      }

      // Sculpted golden dragon launcher cup at arm tip
      ctx.fillStyle = '#D97706';
      ctx.strokeStyle = '#FEF08A';
      ctx.lineWidth = 2.5;
      ctx.beginPath();
      ctx.arc(96, -8, 24, 0.15, Math.PI - 0.15);
      ctx.closePath();
      ctx.fill();
      ctx.stroke();
      ctx.restore();

      // Also draw a subtle aim pull handle indicator when dragging
      if (state.isAiming && state.pullPoint) {
        ctx.strokeStyle = `${activeCfg.primaryColor}88`;
        ctx.lineWidth = 2.5;
        ctx.setLineDash([6, 6]);
        ctx.beginPath();
        ctx.moveTo(cup.x, cup.y);
        ctx.lineTo(state.pullPoint.x, state.pullPoint.y);
        ctx.stroke();
        ctx.setLineDash([]);
      }
    }
    ctx.restore();
  }

  private drawLoadedNinjaInLauncher(
    ctx: CanvasRenderingContext2D,
    state: RenderState,
    style: LauncherStyle,
    timeSec: number
  ): void {
    const ninja = state.activeNinja;
    if (!ninja) return;
    const cfg = NINJA_CONFIGS[ninja];
    const { ratio, aimAngle } = this.getPullMetrics(state);

    if (style === 'spinner') {
      // Ninja sits squarely inside the glowing LEGO Spinner Pod cradle, revving up in a charging vortex!
      const jitter = state.isAiming ? Math.sin(timeSec * 42) * ratio * 3.5 : 0;
      const nx = LAUNCHER_X + jitter;
      const ny = GROUND_Y - 104 - Math.sin(timeSec * 5) * (state.isAiming ? 1.5 : 3.5);
      const tilt = state.isAiming ? Math.sin(timeSec * (12 + ratio * 28)) * (0.08 + ratio * 0.22) : 0;

      if (state.isAiming && ratio > 0.08) {
        ctx.save();
        ctx.translate(nx, ny + 8);
        this.drawSpinjitzuTornadoLayer(
          ctx,
          cfg.primaryColor,
          cfg.secondaryColor,
          cfg.tertiaryColor,
          0.35 + ratio * 0.52,
          timeSec * (1 + ratio * 1.4),
          true
        );
        ctx.restore();
      }
      this.drawLoadedNinja(ctx, ninja, nx, ny, state.sprites, timeSec, state.isAiming, tilt);
      if (state.isAiming && ratio > 0.08) {
        ctx.save();
        ctx.translate(nx, ny + 8);
        this.drawSpinjitzuTornadoLayer(
          ctx,
          cfg.primaryColor,
          cfg.secondaryColor,
          cfg.tertiaryColor,
          0.35 + ratio * 0.52,
          timeSec * (1 + ratio * 1.4),
          false
        );
        ctx.restore();
      }
    } else if (style === 'cannon') {
      // Ninja stands heroically peeking above/inside the Destiny's Bounty Dragon Cannon breech, ready to fire!
      const pivotX = LAUNCHER_X - 24;
      const pivotY = GROUND_Y - 82;
      const recoil = state.isAiming ? ratio * 14 : 0;
      const nx = pivotX + Math.cos(aimAngle) * (16 - recoil) - Math.sin(aimAngle) * 28;
      const ny = pivotY + Math.sin(aimAngle) * (16 - recoil) + Math.cos(aimAngle) * -28;
      this.drawLoadedNinja(ctx, ninja, nx, ny, state.sprites, timeSec, state.isAiming, aimAngle * 0.35);
    } else {
      // Ninja sits snugly inside the Golden Dragon Catapult cup!
      const cup = this.getCatapultCupPos(state);
      const nx = cup.x;
      const ny = cup.y - 18;
      this.drawLoadedNinja(ctx, ninja, nx, ny, state.sprites, timeSec, state.isAiming, (cup.armAngle + 2.2) * 0.5);
    }
  }

  private drawLauncherFront(
    ctx: CanvasRenderingContext2D,
    state: RenderState,
    style: LauncherStyle,
    theme: RealmTheme,
    timeSec: number
  ): void {
    const { ratio, aimAngle } = this.getPullMetrics(state);
    const activeCfg = state.activeNinja ? NINJA_CONFIGS[state.activeNinja] : NINJA_CONFIGS['golden-lloyd'];

    ctx.save();
    if (style === 'spinner') {
      // LEGO Ripcord T-Handle grip right under the player's finger/cursor when dragging!
      if (state.isAiming && state.pullPoint) {
        const px = state.pullPoint.x;
        const py = state.pullPoint.y;
        const ang = Math.atan2(GROUND_Y - 74 - py, LAUNCHER_X - 66 - px);
        ctx.save();
        ctx.translate(px, py);
        ctx.rotate(ang);
        ctx.fillStyle = '#DC2626';
        ctx.strokeStyle = '#FACC15';
        ctx.lineWidth = 3;
        ctx.beginPath();
        ctx.roundRect(-14, -22, 16, 44, 6);
        ctx.fill();
        ctx.stroke();
        ctx.fillStyle = '#FEF08A';
        ctx.beginPath();
        ctx.arc(-6, 0, 5, 0, Math.PI * 2);
        ctx.fill();
        ctx.restore();
      }

      // Launch energy flash ring from Spinner Pod!
      if (state.launchFlashTimer > 0) {
        const t = 1 - state.launchFlashTimer / 0.45;
        ctx.strokeStyle = activeCfg.primaryColor;
        ctx.globalAlpha = Math.max(0, 1 - t);
        ctx.lineWidth = 7 * (1 - t) + 2;
        ctx.beginPath();
        ctx.ellipse(LAUNCHER_X, GROUND_Y - 82, 42 + t * 65, 16 + t * 24, 0, 0, Math.PI * 2);
        ctx.stroke();
        ctx.globalAlpha = 1;
      }

      // Festive Christmas holly wreath accent on Level 10 Spinner Pod!
      if (theme === 'christmas') {
        ctx.strokeStyle = '#15803D';
        ctx.lineWidth = 6;
        ctx.beginPath();
        ctx.arc(LAUNCHER_X + 64, GROUND_Y - 38, 12, 0, Math.PI * 2);
        ctx.stroke();
        ctx.fillStyle = '#EF4444';
        ctx.beginPath();
        ctx.arc(LAUNCHER_X + 64, GROUND_Y - 50, 4, 0, Math.PI * 2);
        ctx.arc(LAUNCHER_X + 70, GROUND_Y - 46, 3.5, 0, Math.PI * 2);
        ctx.fill();
      }
    } else if (style === 'cannon') {
      // Pivoting Destiny's Bounty LEGO Dragon-Head Energy Cannon Barrel!
      const pivotX = LAUNCHER_X - 24;
      const pivotY = GROUND_Y - 82;
      const clampedAngle = Math.max(-1.22, Math.min(0.28, aimAngle));
      const kickback =
        state.launchFlashTimer > 0
          ? Math.sin((state.launchFlashTimer / 0.45) * Math.PI) * 20
          : state.isAiming
            ? ratio * 15
            : 0;

      ctx.save();
      ctx.translate(pivotX, pivotY);
      ctx.rotate(clampedAngle);

      // Glowing Source Energy Charge Core inside the open Dragon Jaws!
      const muzzleX = 112 - kickback;
      if (state.isAiming && ratio > 0.05) {
        const orbR = 12 + ratio * 24 + Math.sin(timeSec * 24) * 3;
        const rg = ctx.createRadialGradient(muzzleX, 0, 2, muzzleX, 0, orbR);
        rg.addColorStop(0, '#FFFFFF');
        rg.addColorStop(0.45, activeCfg.primaryColor);
        rg.addColorStop(1, 'rgba(0,0,0,0)');
        ctx.fillStyle = rg;
        ctx.beginPath();
        ctx.arc(muzzleX, 0, orbR, 0, Math.PI * 2);
        ctx.fill();
      }

      // Draw the photorealistic LEGO Destiny's Bounty Dragon Cannon sprite!
      this.drawSpriteCentered(ctx, state.sprites, 'launcher-cannon', 28 - kickback, 0, 224, 68, 0);

      // Dramatic Dragon-Fire Muzzle Blast on Launch!
      if (state.launchFlashTimer > 0) {
        const f = state.launchFlashTimer / 0.45;
        const blastR = 26 + (1 - f) * 58;
        const bg = ctx.createRadialGradient(muzzleX + 18, 0, 4, muzzleX + 18, 0, blastR);
        bg.addColorStop(0, `rgba(255, 255, 230, ${f})`);
        bg.addColorStop(0.4, `rgba(255, 165, 0, ${f * 0.85})`);
        bg.addColorStop(1, 'rgba(239, 68, 68, 0)');
        ctx.fillStyle = bg;
        ctx.beginPath();
        ctx.arc(muzzleX + 18, 0, blastR, 0, Math.PI * 2);
        ctx.fill();
      }
      ctx.restore();

      // Chunky front LEGO spoked naval wheels on carriage
      for (const wx of [LAUNCHER_X - 58, LAUNCHER_X + 14]) {
        const wy = GROUND_Y - 22;
        ctx.fillStyle = '#1E293B';
        ctx.strokeStyle = '#F59E0B';
        ctx.lineWidth = 4;
        ctx.beginPath();
        ctx.arc(wx, wy, 20, 0, Math.PI * 2);
        ctx.fill();
        ctx.stroke();
        ctx.fillStyle = '#FACC15';
        ctx.beginPath();
        ctx.arc(wx, wy, 6, 0, Math.PI * 2);
        ctx.fill();
      }

      // Subtle drag power ring at player's cursor while aiming Cannon
      if (state.isAiming && state.pullPoint) {
        ctx.strokeStyle = activeCfg.primaryColor;
        ctx.lineWidth = 3;
        ctx.beginPath();
        ctx.arc(state.pullPoint.x, state.pullPoint.y, 14, 0, Math.PI * 2);
        ctx.stroke();
      }
    } else {
      // Foreground LEGO Golden Dragon Catapult Siege Frame!
      this.drawSpriteCentered(ctx, state.sprites, 'launcher-catapult', LAUNCHER_X, GROUND_Y - 64, 198, 132, 0);

      // Subtle glowing power anchor when dragging Catapult
      if (state.isAiming && state.pullPoint) {
        ctx.fillStyle = activeCfg.primaryColor;
        ctx.globalAlpha = 0.85;
        ctx.beginPath();
        ctx.arc(state.pullPoint.x, state.pullPoint.y, 10, 0, Math.PI * 2);
        ctx.fill();
        ctx.globalAlpha = 1;
      }
    }
    ctx.restore();
  }

  private drawEnergyBand(
    ctx: CanvasRenderingContext2D,
    x1: number,
    y1: number,
    x2: number,
    y2: number,
    primary: string,
    secondary: string,
    timeSec: number
  ): void {
    ctx.save();
    ctx.strokeStyle = primary;
    ctx.lineWidth = 8;
    ctx.lineCap = 'round';
    ctx.globalAlpha = 0.45;
    ctx.beginPath();
    ctx.moveTo(x1, y1);
    ctx.lineTo(x2, y2);
    ctx.stroke();

    ctx.globalAlpha = 0.95;
    ctx.strokeStyle = secondary;
    ctx.lineWidth = 3.5;
    ctx.beginPath();
    ctx.moveTo(x1, y1);
    const midX = (x1 + x2) / 2 + Math.sin(timeSec * 24) * 2.5;
    const midY = (y1 + y2) / 2 + Math.cos(timeSec * 24) * 2.5;
    ctx.quadraticCurveTo(midX, midY, x2, y2);
    ctx.stroke();
    ctx.restore();
  }

  private drawTrajectoryPreview(
    ctx: CanvasRenderingContext2D,
    dots: Array<{ x: number; y: number }>,
    ninja: NinjaType
  ): void {
    const cfg = NINJA_CONFIGS[ninja];
    ctx.save();
    dots.forEach((pt, i) => {
      const t = 1 - i / dots.length;
      ctx.globalAlpha = Math.max(0.15, t * 0.92);
      ctx.fillStyle = i % 2 === 0 ? '#FFFFFF' : cfg.primaryColor;
      ctx.beginPath();
      ctx.arc(pt.x, pt.y, Math.max(2.6, 6.2 * t), 0, Math.PI * 2);
      ctx.fill();
    });
    ctx.restore();
  }

  private drawTrail(ctx: CanvasRenderingContext2D, trail: TrailPoint[], alphaMult: number): void {
    if (trail.length === 0) return;
    ctx.save();
    for (let i = 0; i < trail.length; i++) {
      const pt = trail[i];
      ctx.globalAlpha = alphaMult * (pt.isAbility ? 0.95 : 0.72);
      ctx.fillStyle = pt.color;
      ctx.beginPath();
      ctx.arc(pt.x, pt.y, pt.isAbility ? pt.r * 1.65 : pt.r, 0, Math.PI * 2);
      ctx.fill();
    }
    ctx.restore();
  }

  private drawNinjaQueue(
    ctx: CanvasRenderingContext2D,
    queue: NinjaType[],
    sprites: SpriteAtlas,
    timeSec: number
  ): void {
    queue.forEach((ninjaType, idx) => {
      const x = LAUNCHER_X - 142 - idx * 60;
      const bounce = Math.abs(Math.sin(timeSec * 3.2 + idx * 1.1)) * 5;
      const y = GROUND_Y - 34 - bounce;
      this.drawSpriteCentered(ctx, sprites, NINJA_CONFIGS[ninjaType].spriteKey, x, y, 64, 68, 0);
    });
  }

  private drawLoadedNinja(
    ctx: CanvasRenderingContext2D,
    ninja: NinjaType,
    x: number,
    y: number,
    sprites: SpriteAtlas,
    timeSec: number,
    isAiming: boolean,
    tilt = 0
  ): void {
    const cfg = NINJA_CONFIGS[ninja];
    ctx.save();
    const pulse = isAiming ? 34 + Math.sin(timeSec * 14) * 4 : 28 + Math.sin(timeSec * 5) * 3;
    const rg = ctx.createRadialGradient(x, y, 6, x, y, pulse);
    rg.addColorStop(0, cfg.glowColor);
    rg.addColorStop(1, 'rgba(0,0,0,0)');
    ctx.fillStyle = rg;
    ctx.beginPath();
    ctx.arc(x, y, pulse, 0, Math.PI * 2);
    ctx.fill();

    this.drawSpriteCentered(ctx, sprites, cfg.spriteKey, x, y, 70, 76, tilt);
    ctx.restore();
  }

  private drawFlyingProjectile(
    ctx: CanvasRenderingContext2D,
    proj: NonNullable<PhysicsWorld['projectile']>,
    sprites: SpriteAtlas,
    timeSec: number
  ): void {
    const cfg = NINJA_CONFIGS[proj.type];
    const { x, y } = proj.body.position;
    const powered = proj.abilityActiveTimer > 0;
    const isTornado = proj.tornadoTimer > 0;
    const isDragon = proj.dragonForm;
    const isSwooping = proj.swoopPhase === 'flare' || proj.swoopPhase === 'dive';

    ctx.save();
    ctx.translate(x, y);

    // 1. Background Elemental / Dragon Aura
    const vortexRadius = isDragon
      ? proj.radius * 3.4
      : isTornado
        ? proj.radius * 3.1
        : powered
          ? proj.radius * 2.25
          : proj.radius * 1.55;
    const rg = ctx.createRadialGradient(0, 0, 8, 0, 0, vortexRadius);
    rg.addColorStop(0, cfg.glowColor);
    rg.addColorStop(0.55, isDragon || powered ? `${cfg.primaryColor}99` : 'rgba(255,255,255,0.22)');
    rg.addColorStop(1, 'rgba(0,0,0,0)');
    ctx.fillStyle = rg;
    ctx.beginPath();
    ctx.arc(0, 0, vortexRadius, 0, Math.PI * 2);
    ctx.fill();

    // 2. Blazing Dragon-Wing Energy Comet Plume during Dragon Form Swoop!
    if (isDragon && isSwooping) {
      const velAngle = Math.atan2(proj.body.velocity.y, proj.body.velocity.x);
      ctx.save();
      ctx.rotate(velAngle);
      const plumeGrad = ctx.createLinearGradient(-170, 0, 42, 0);
      plumeGrad.addColorStop(0, 'rgba(255, 215, 0, 0)');
      plumeGrad.addColorStop(0.5, `${cfg.secondaryColor}88`);
      plumeGrad.addColorStop(1, `${cfg.primaryColor}EE`);
      ctx.fillStyle = plumeGrad;
      ctx.beginPath();
      ctx.moveTo(-165, -42);
      ctx.lineTo(40, -18);
      ctx.lineTo(54, 0);
      ctx.lineTo(40, 18);
      ctx.lineTo(-165, 42);
      ctx.quadraticCurveTo(-95, 0, -165, -42);
      ctx.closePath();
      ctx.fill();
      ctx.restore();
    }

    // 3. Back layer of Iconic Ninjago Spinjitzu Tornado Funnel (non-dragon moves)
    if (!isDragon && (isTornado || powered)) {
      this.drawSpinjitzuTornadoLayer(
        ctx,
        cfg.primaryColor,
        cfg.secondaryColor,
        cfg.tertiaryColor,
        isTornado ? 1.0 : 0.65,
        timeSec,
        true
      );
    }

    // 4. Draw either the LEGO DRAGON FORM Sprite (with flapping crystal wings!) or Standard LEGO Minifig!
    if (isDragon) {
      const vx = proj.body.velocity.x;
      const vy = proj.body.velocity.y;
      const speed = Math.hypot(vx, vy);
      const diveTilt =
        isSwooping && speed > 1.5
          ? Math.max(-0.85, Math.min(0.95, Math.atan2(vy, Math.abs(vx) + 4) * 0.72))
          : proj.body.angle * 0.45;
      const flipX = isSwooping && vx < -2 ? -1 : 1;
      const wingFlap = isSwooping ? 1 + Math.sin(timeSec * 28) * 0.08 : 1;

      ctx.save();
      ctx.scale(flipX * wingFlap, 1 / Math.sqrt(wingFlap));
      this.drawSpriteCentered(ctx, sprites, cfg.dragonSpriteKey, 0, -4, 152, 122, diveTilt);
      ctx.restore();
    } else {
      const angle = isTornado ? Math.sin(timeSec * 28) * 0.28 : proj.body.angle;
      const size = isTornado ? 78 : powered ? 82 : 72;
      this.drawSpriteCentered(ctx, sprites, cfg.spriteKey, 0, 0, size, size * 1.06, angle);
    }

    // 5. Front swirling translucent Ninjago Spinjitzu Tornado ribbons (non-dragon moves)
    if (!isDragon && (isTornado || powered)) {
      this.drawSpinjitzuTornadoLayer(
        ctx,
        cfg.primaryColor,
        cfg.secondaryColor,
        cfg.tertiaryColor,
        isTornado ? 1.0 : 0.65,
        timeSec,
        false
      );
    } else if (!isDragon) {
      ctx.strokeStyle = cfg.primaryColor;
      ctx.lineWidth = 2.8;
      ctx.globalAlpha = 0.65;
      for (let ring = 0; ring < 2; ring++) {
        ctx.save();
        ctx.rotate(timeSec * (ring === 0 ? 12 : -9) + ring);
        ctx.beginPath();
        ctx.ellipse(0, 0, proj.radius * (1.28 + ring * 0.24), proj.radius * 0.55, 0, 0, Math.PI * 1.55);
        ctx.stroke();
        ctx.restore();
      }
    }

    ctx.restore();
  }

  private drawSpinjitzuTornadoLayer(
    ctx: CanvasRenderingContext2D,
    primary: string,
    secondary: string,
    tertiary: string,
    intensity: number,
    timeSec: number,
    isBack: boolean
  ): void {
    ctx.save();
    const layers = 8;
    const topY = -56 * intensity;
    const bottomY = 44 * intensity;

    for (let i = 0; i < layers; i++) {
      const t = i / (layers - 1); // 0 = bottom tip, 1 = wide top rim
      const y = bottomY + (topY - bottomY) * t;
      const rx = (18 + t * 50) * intensity + Math.sin(timeSec * 18 + i * 1.3) * 4;
      const ry = (6 + t * 11) * intensity;
      const phase = timeSec * (16 + i * 1.4) + i * 0.9;

      const color = i % 3 === 0 ? primary : i % 3 === 1 ? secondary : tertiary;
      ctx.strokeStyle = color;
      ctx.lineWidth = (4.5 + t * 4.5) * intensity;
      ctx.lineCap = 'round';
      ctx.globalAlpha = (isBack ? 0.45 : 0.85) * (0.55 + t * 0.45);

      ctx.beginPath();
      if (isBack) {
        // Upper/back arc of each tornado ring
        ctx.ellipse(0, y, rx, ry, Math.sin(phase) * 0.08, Math.PI, Math.PI * 2);
      } else {
        // Front sweeping arc of each tornado ring
        const start = 0.1 + (Math.sin(phase) * 0.25);
        const end = Math.PI - 0.1 + (Math.cos(phase) * 0.2);
        ctx.ellipse(0, y, rx, ry, Math.sin(phase) * 0.08, start, end);
      }
      ctx.stroke();
    }
    ctx.restore();
  }

  private drawSubProjectile(
    ctx: CanvasRenderingContext2D,
    sp: SubProjectileEntity,
    timeSec: number
  ): void {
    const { x, y } = sp.body.position;
    ctx.save();
    ctx.translate(x, y);

    // Glowing Spinjitzu orb halo
    const rg = ctx.createRadialGradient(0, 0, 3, 0, 0, sp.radius * 2.4);
    rg.addColorStop(0, '#FFFFFF');
    rg.addColorStop(0.45, sp.color);
    rg.addColorStop(0.8, `${sp.secondaryColor}88`);
    rg.addColorStop(1, 'rgba(0,0,0,0)');
    ctx.fillStyle = rg;
    ctx.beginPath();
    ctx.arc(0, 0, sp.radius * 2.4, 0, Math.PI * 2);
    ctx.fill();

    // Spinning golden crossed Spinjitzu katana blades!
    ctx.rotate(timeSec * 26 + sp.id);
    ctx.fillStyle = '#FDE047';
    ctx.strokeStyle = '#92400E';
    ctx.lineWidth = 1.5;
    for (let k = 0; k < 2; k++) {
      ctx.save();
      ctx.rotate((k * Math.PI) / 2);
      ctx.beginPath();
      ctx.moveTo(-22, -3);
      ctx.lineTo(22, -3);
      ctx.lineTo(26, 0);
      ctx.lineTo(22, 3);
      ctx.lineTo(-22, 3);
      ctx.lineTo(-26, 0);
      ctx.closePath();
      ctx.fill();
      ctx.stroke();
      ctx.restore();
    }

    // Royal-blue energy core
    ctx.fillStyle = '#2563EB';
    ctx.beginPath();
    ctx.arc(0, 0, 6, 0, Math.PI * 2);
    ctx.fill();
    ctx.restore();
  }

  private drawBlock(
    ctx: CanvasRenderingContext2D,
    block: BlockEntity,
    theme: RealmTheme,
    timeSec: number
  ): void {
    const cfg = MATERIAL_CONFIGS[block.material];
    const { x, y } = block.body.position;
    const w = block.w;
    const h = block.h;
    const isChristmas = theme === 'christmas';

    ctx.save();
    ctx.translate(x, y);
    ctx.rotate(block.body.angle);

    // Arin Object Spinjitzu supercharged aura!
    if (block.objectSpinjitzuTimer > 0) {
      ctx.save();
      ctx.strokeStyle = '#FF7A00';
      ctx.shadowColor = '#FACC15';
      ctx.shadowBlur = 18;
      ctx.lineWidth = 4;
      ctx.strokeRect(-w / 2 - 4, -h / 2 - 4, w + 8, h + 8);
      ctx.restore();
    }

    if (block.shape === 'circle' || block.material === 'boulder') {
      const r = w / 2;
      if (isChristmas) {
        // Giant Festive Snowball!
        const sg = ctx.createRadialGradient(-r * 0.3, -r * 0.3, r * 0.1, 0, 0, r);
        sg.addColorStop(0, '#FFFFFF');
        sg.addColorStop(0.7, '#E0F2FE');
        sg.addColorStop(1, '#93C5FD');
        ctx.fillStyle = sg;
        ctx.strokeStyle = '#60A5FA';
      } else {
        const bg = ctx.createRadialGradient(-r * 0.3, -r * 0.3, r * 0.1, 0, 0, r);
        bg.addColorStop(0, '#94A3B8');
        bg.addColorStop(0.65, '#64748B');
        bg.addColorStop(1, '#334155');
        ctx.fillStyle = bg;
        ctx.strokeStyle = '#1E293B';
      }
      ctx.lineWidth = 2.5;
      ctx.beginPath();
      ctx.arc(0, 0, r, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();

      // Crags or snow texture
      ctx.strokeStyle = isChristmas ? 'rgba(255,255,255,0.8)' : 'rgba(15, 23, 42, 0.35)';
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.arc(-r * 0.25, -r * 0.15, r * 0.28, 0.2, 1.9);
      ctx.stroke();
    } else if (block.material === 'tnt') {
      if (isChristmas) {
        // Explosive Wrapped Christmas Gift Box!!
        ctx.fillStyle = '#DC2626';
        ctx.strokeStyle = '#7F1D1D';
        ctx.lineWidth = 2.5;
        ctx.beginPath();
        ctx.roundRect(-w / 2, -h / 2, w, h, 5);
        ctx.fill();
        ctx.stroke();

        // Emerald & Gold Gift Ribbons
        ctx.fillStyle = '#16A34A';
        ctx.fillRect(-5, -h / 2 + 1, 10, h - 2);
        ctx.fillRect(-w / 2 + 1, -5, w - 2, 10);
        ctx.strokeStyle = '#FACC15';
        ctx.lineWidth = 1.5;
        ctx.strokeRect(-5, -h / 2 + 1, 10, h - 2);

        // Festive golden bow loops on top
        ctx.fillStyle = '#FACC15';
        ctx.beginPath();
        ctx.ellipse(-7, -h / 2 - 2, 7, 4, -0.35, 0, Math.PI * 2);
        ctx.ellipse(7, -h / 2 - 2, 7, 4, 0.35, 0, Math.PI * 2);
        ctx.fill();
      } else {
        // Dragon-Fire TNT Keg
        ctx.fillStyle = '#B91C1C';
        ctx.strokeStyle = '#450A0A';
        ctx.lineWidth = 2.5;
        ctx.beginPath();
        ctx.roundRect(-w / 2, -h / 2, w, h, 5);
        ctx.fill();
        ctx.stroke();

        // Hazard gold bands
        ctx.fillStyle = '#FACC15';
        ctx.fillRect(-w / 2 + 2, -h / 2 + 6, w - 4, 6);
        ctx.fillRect(-w / 2 + 2, h / 2 - 12, w - 4, 6);

        // Label
        ctx.fillStyle = '#FEF08A';
        ctx.font = '900 13px Nunito, sans-serif';
        ctx.textAlign = 'center';
        ctx.textBaseline = 'middle';
        ctx.fillText('TNT', 0, 1);

        // Pulsing danger glow
        const pulse = 0.25 + 0.25 * Math.sin(timeSec * 6);
        ctx.strokeStyle = `rgba(253, 224, 71, ${pulse})`;
        ctx.lineWidth = 3;
        ctx.strokeRect(-w / 2 - 1, -h / 2 - 1, w + 2, h + 2);
      }
    } else if (block.material === 'candy') {
      // Christmas Candy Cane Striped Pillar / Beam!
      ctx.save();
      ctx.beginPath();
      ctx.roundRect(-w / 2, -h / 2, w, h, 5);
      ctx.clip();

      ctx.fillStyle = '#FFFFFF';
      ctx.fillRect(-w / 2, -h / 2, w, h);

      ctx.fillStyle = '#DC2626';
      const diag = w + h;
      for (let d = -diag; d < diag; d += 22) {
        ctx.beginPath();
        ctx.moveTo(d, -h / 2 - 2);
        ctx.lineTo(d + 10, -h / 2 - 2);
        ctx.lineTo(d - h + 10, h / 2 + 2);
        ctx.lineTo(d - h, h / 2 + 2);
        ctx.closePath();
        ctx.fill();
      }
      ctx.restore();

      ctx.strokeStyle = '#991B1B';
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.roundRect(-w / 2, -h / 2, w, h, 5);
      ctx.stroke();
    } else {
      // Standard Wood / Glass / Iceblock / Stone / Metal
      ctx.fillStyle = cfg.fill;
      ctx.strokeStyle = cfg.stroke;
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.roundRect(-w / 2, -h / 2, w, h, 3);
      ctx.fill();
      ctx.stroke();

      // Top glossy bevel highlight
      ctx.fillStyle = cfg.highlight;
      ctx.globalAlpha = block.material === 'glass' || block.material === 'iceblock' ? 0.55 : 0.28;
      ctx.fillRect(-w / 2 + 2, -h / 2 + 2, w - 4, Math.min(6, h * 0.25));
      ctx.globalAlpha = 1;

      if (block.material === 'wood') {
        // Wood grain & LEGO/temple nails
        ctx.strokeStyle = 'rgba(70, 32, 6, 0.35)';
        ctx.lineWidth = 1.2;
        ctx.beginPath();
        if (w >= h) {
          ctx.moveTo(-w / 2 + 5, 0);
          ctx.lineTo(w / 2 - 5, 0);
        } else {
          ctx.moveTo(0, -h / 2 + 5);
          ctx.lineTo(0, h / 2 - 5);
        }
        ctx.stroke();
      } else if (block.material === 'glass' || block.material === 'iceblock') {
        // Specular diagonal crystal shine
        ctx.strokeStyle = 'rgba(255, 255, 255, 0.65)';
        ctx.lineWidth = 2;
        ctx.beginPath();
        ctx.moveTo(-w * 0.25, -h * 0.35);
        ctx.lineTo(w * 0.15, h * 0.25);
        ctx.stroke();
      } else if (block.material === 'metal') {
        // Corner iron rivets
        ctx.fillStyle = '#CBD5E1';
        const rx = Math.max(3, w / 2 - 6);
        const ry = Math.max(3, h / 2 - 6);
        for (const [cx, cy] of [[-rx, -ry], [rx, -ry], [-rx, ry], [rx, ry]]) {
          ctx.beginPath();
          ctx.arc(cx, cy, 2.2, 0, Math.PI * 2);
          ctx.fill();
        }
      } else if (block.material === 'stone') {
        // Stone masonry detail
        ctx.strokeStyle = 'rgba(30, 41, 59, 0.32)';
        ctx.lineWidth = 1.3;
        ctx.strokeRect(-w / 2 + 4, -h / 2 + 4, w - 8, h - 8);
      }
    }

    // Damage Crack Overlay!
    const hpRatio = block.hp / block.maxHp;
    if (hpRatio < 0.72) {
      ctx.strokeStyle = block.material === 'glass' || block.material === 'iceblock'
        ? 'rgba(255, 255, 255, 0.85)'
        : 'rgba(15, 23, 42, 0.72)';
      ctx.lineWidth = hpRatio < 0.38 ? 2.2 : 1.4;
      ctx.beginPath();
      ctx.moveTo(-w * 0.22, -h * 0.28);
      ctx.lineTo(0, 0);
      ctx.lineTo(w * 0.24, h * 0.18);
      if (hpRatio < 0.38) {
        ctx.moveTo(0, 0);
        ctx.lineTo(-w * 0.26, h * 0.3);
        ctx.moveTo(0, 0);
        ctx.lineTo(w * 0.18, -h * 0.32);
      }
      ctx.stroke();
    }

    ctx.restore();
  }

  private drawMonster(
    ctx: CanvasRenderingContext2D,
    monster: MonsterEntity,
    sprites: SpriteAtlas,
    timeSec: number,
    isDragonTarget = false
  ): void {
    const cfg = MONSTER_CONFIGS[monster.type];
    const { x, y } = monster.body.position;
    const isBoss = monster.type === 'mutation';

    ctx.save();
    ctx.translate(x, y);

    // Subtle Elemental Aura behind the monster
    const auraR = monster.radius * (isBoss ? 1.55 : 1.35) + Math.sin(timeSec * 4 + monster.id) * 2.5;
    const rg = ctx.createRadialGradient(0, 0, monster.radius * 0.25, 0, 0, auraR);
    rg.addColorStop(0, `${cfg.auraColor}55`);
    rg.addColorStop(1, 'rgba(0,0,0,0)');
    ctx.fillStyle = rg;
    ctx.beginPath();
    ctx.arc(0, 0, auraR, 0, Math.PI * 2);
    ctx.fill();

    // Rotate with physics body
    ctx.rotate(monster.body.angle);
    const drawScale = isBoss ? 2.55 : 2.35;
    const drawW = monster.radius * drawScale;
    const drawH = monster.radius * drawScale;

    if (monster.hitFlash > 0) {
      ctx.filter = 'brightness(2.1)';
    }
    this.drawSpriteCentered(ctx, sprites, cfg.spriteKey, 0, -monster.radius * 0.08, drawW, drawH, 0);
    ctx.filter = 'none';

    // Festive Santa Hat on Christmas Level!!
    if (monster.santaHat) {
      this.drawSantaHat(ctx, 0, -monster.radius * (isBoss ? 0.92 : 0.85), monster.radius * 0.88);
    }

    ctx.restore();

    // Glowing Dragon Swoop Target Lock-On Reticle!
    if (isDragonTarget) {
      ctx.save();
      ctx.translate(x, y);
      ctx.rotate(timeSec * 4.5);
      const r = monster.radius * 1.48 + Math.sin(timeSec * 16) * 4;
      ctx.strokeStyle = '#FDE047';
      ctx.lineWidth = 3.5;
      ctx.setLineDash([12, 8]);
      ctx.beginPath();
      ctx.arc(0, 0, r, 0, Math.PI * 2);
      ctx.stroke();
      ctx.setLineDash([]);
      ctx.restore();
    }

    // Compact health bar above damaged monsters (or always on Boss)
    const hpRatio = Math.max(0, monster.hp / monster.maxHp);
    if (hpRatio < 0.99 || isBoss) {
      const barW = isBoss ? 72 : 46;
      const barH = isBoss ? 7 : 5;
      const bx = x - barW / 2;
      const by = y - monster.radius * (isBoss ? 1.48 : 1.38) - 10;
      ctx.save();
      ctx.fillStyle = 'rgba(15, 23, 42, 0.82)';
      ctx.beginPath();
      ctx.roundRect(bx - 1, by - 1, barW + 2, barH + 2, 4);
      ctx.fill();
      ctx.fillStyle = hpRatio > 0.5 ? '#22C55E' : hpRatio > 0.25 ? '#FACC15' : '#EF4444';
      ctx.beginPath();
      ctx.roundRect(bx, by, barW * hpRatio, barH, 3);
      ctx.fill();
      ctx.restore();
    }
  }

  private drawSantaHat(ctx: CanvasRenderingContext2D, x: number, y: number, size: number): void {
    ctx.save();
    ctx.translate(x, y);
    // Red conical hat curving slightly right
    ctx.fillStyle = '#DC2626';
    ctx.strokeStyle = '#7F1D1D';
    ctx.lineWidth = 1.6;
    ctx.beginPath();
    ctx.moveTo(-size * 0.72, 0);
    ctx.quadraticCurveTo(-size * 0.1, -size * 1.15, size * 0.72, -size * 0.55);
    ctx.quadraticCurveTo(size * 0.35, -size * 0.2, size * 0.72, 0);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();

    // Fluffy white brim
    ctx.fillStyle = '#FFFFFF';
    ctx.beginPath();
    ctx.roundRect(-size * 0.78, -size * 0.16, size * 1.56, size * 0.3, size * 0.15);
    ctx.fill();

    // White pom-pom
    ctx.beginPath();
    ctx.arc(size * 0.74, -size * 0.54, size * 0.2, 0, Math.PI * 2);
    ctx.fill();
    ctx.restore();
  }

  private drawSpriteCentered(
    ctx: CanvasRenderingContext2D,
    sprites: SpriteAtlas,
    key: string,
    x: number,
    y: number,
    maxW: number,
    maxH: number,
    rotation: number
  ): void {
    const img = sprites.get(key);
    ctx.save();
    ctx.translate(x, y);
    if (rotation !== 0) ctx.rotate(rotation);

    if (img && img.complete && img.naturalWidth > 0) {
      const aspect = img.naturalWidth / img.naturalHeight;
      let w = maxW;
      let h = w / aspect;
      if (h > maxH) {
        h = maxH;
        w = h * aspect;
      }
      ctx.drawImage(img, -w / 2, -h / 2, w, h);
    } else {
      // Crisp fallback badge if image is still loading
      ctx.fillStyle = key.includes('lloyd') ? '#FFD700' : key.includes('arin') ? '#FF7A00' : '#EF4444';
      ctx.beginPath();
      ctx.arc(0, 0, maxW * 0.38, 0, Math.PI * 2);
      ctx.fill();
    }
    ctx.restore();
  }

  private drawShockwaves(ctx: CanvasRenderingContext2D, effects: EffectsManager): void {
    for (const sw of effects.shockwaves) {
      ctx.save();
      ctx.globalAlpha = sw.alpha;
      ctx.strokeStyle = sw.color;
      ctx.lineWidth = sw.lineWidth * sw.alpha + 2;
      ctx.beginPath();
      ctx.arc(sw.x, sw.y, sw.radius, 0, Math.PI * 2);
      ctx.stroke();

      ctx.strokeStyle = sw.secondaryColor;
      ctx.lineWidth = Math.max(2, sw.lineWidth * 0.4 * sw.alpha);
      ctx.beginPath();
      ctx.arc(sw.x, sw.y, sw.radius * 0.82, 0, Math.PI * 2);
      ctx.stroke();
      ctx.restore();
    }
  }

  private drawParticles(ctx: CanvasRenderingContext2D, effects: EffectsManager): void {
    for (const p of effects.particles) {
      ctx.save();
      ctx.globalAlpha = Math.max(0, p.alpha);
      ctx.translate(p.x, p.y);
      ctx.rotate(p.rotation);
      ctx.fillStyle = p.color;

      if (p.shape === 'rect') {
        ctx.fillRect(-p.size / 2, -p.size / 2, p.size, p.size * 0.72);
      } else if (p.shape === 'star') {
        this.drawStarShape(ctx, 0, 0, 4, p.size, p.size * 0.4);
        ctx.fill();
      } else if (p.shape === 'spark') {
        ctx.fillRect(-p.size, -p.size * 0.22, p.size * 2, p.size * 0.44);
      } else {
        ctx.beginPath();
        ctx.arc(0, 0, p.size * 0.55, 0, Math.PI * 2);
        ctx.fill();
      }
      ctx.restore();
    }
  }

  private drawFloatingTexts(ctx: CanvasRenderingContext2D, effects: EffectsManager): void {
    for (const ft of effects.floatingTexts) {
      const alpha = Math.max(0, 1 - Math.pow(ft.life / ft.maxLife, 1.8));
      ctx.save();
      ctx.globalAlpha = alpha;
      ctx.font = `900 ${Math.round(24 * ft.scale)}px Bangers, Nunito, sans-serif`;
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      ctx.lineWidth = 5;
      ctx.strokeStyle = '#0F172A';
      ctx.strokeText(ft.text, ft.x, ft.y);
      ctx.fillStyle = ft.color;
      ctx.fillText(ft.text, ft.x, ft.y);
      ctx.restore();
    }
  }

  private drawSnowForeground(
    ctx: CanvasRenderingContext2D,
    worldWidth: number,
    timeSec: number
  ): void {
    ctx.save();
    for (const flake of this.snowflakes) {
      const y = (flake.y + timeSec * flake.speedY) % (GROUND_Y + 40);
      const x =
        ((flake.x + Math.sin(timeSec * 1.3 + flake.driftPhase) * 28) % worldWidth + worldWidth) %
        worldWidth;
      ctx.fillStyle = `rgba(255, 255, 255, ${flake.alpha})`;
      ctx.beginPath();
      ctx.arc(x, y, flake.r, 0, Math.PI * 2);
      ctx.fill();
    }
    ctx.restore();
  }

  private drawStarShape(
    ctx: CanvasRenderingContext2D,
    cx: number,
    cy: number,
    spikes: number,
    outerR: number,
    innerR: number
  ): void {
    let rot = (Math.PI / 2) * 3;
    const step = Math.PI / spikes;
    ctx.beginPath();
    ctx.moveTo(cx, cy - outerR);
    for (let i = 0; i < spikes; i++) {
      ctx.lineTo(cx + Math.cos(rot) * outerR, cy + Math.sin(rot) * outerR);
      rot += step;
      ctx.lineTo(cx + Math.cos(rot) * innerR, cy + Math.sin(rot) * innerR);
      rot += step;
    }
    ctx.closePath();
  }
}
