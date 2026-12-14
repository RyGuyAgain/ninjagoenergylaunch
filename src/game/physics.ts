import Matter from 'matter-js';
import {
  FIXED_DT,
  GRAVITY_SCALE,
  GRAVITY_Y,
  GROUND_THICKNESS,
  GROUND_Y,
  MATERIAL_CONFIGS,
  MONSTER_CONFIGS,
  NINJA_CONFIGS,
  PROJECTILE_AIR_FRICTION,
  SPAWN_GRACE_MS,
  WORLD_HEIGHT,
} from './constants';
import type {
  BlockMaterial,
  LevelDef,
  MonsterType,
  NinjaType,
  SpinjitzuMoveId,
} from './types';

export interface BlockEntity {
  id: number;
  kind: 'block';
  body: Matter.Body;
  material: BlockMaterial;
  w: number;
  h: number;
  shape: 'rect' | 'circle';
  hp: number;
  maxHp: number;
  isStatic: boolean;
  objectSpinjitzuTimer: number;
  destroyed: boolean;
}

export interface MonsterEntity {
  id: number;
  kind: 'monster';
  body: Matter.Body;
  type: MonsterType;
  radius: number;
  hp: number;
  maxHp: number;
  santaHat: boolean;
  hitFlash: number;
  destroyed: boolean;
}

export interface ProjectileEntity {
  id: number;
  kind: 'projectile';
  body: Matter.Body;
  type: NinjaType;
  radius: number;
  abilityUsed: boolean;
  activeMove: SpinjitzuMoveId | null;
  abilityActiveTimer: number;
  tornadoTimer: number;
  tornadoTickMs: number;
  dragonForm: boolean;
  swoopPhase: 'none' | 'flare' | 'dive' | 'done';
  swoopTimerMs: number;
  swoopTargetId: number | null;
  swoopTargetPos: { x: number; y: number } | null;
  pendingDiveSlam: boolean;
  hasCollided: boolean;
  timeSinceFirstCollisionMs: number;
  flightTimeMs: number;
}

export interface SubProjectileEntity {
  id: number;
  kind: 'subprojectile';
  body: Matter.Body;
  radius: number;
  color: string;
  secondaryColor: string;
  lifeMs: number;
  maxLifeMs: number;
  destroyed: boolean;
}

export interface PlatformEntity {
  body: Matter.Body;
  x: number;
  y: number;
  w: number;
  h: number;
  style: 'stone' | 'wood' | 'snow';
}

export interface PhysicsCallbacks {
  onScore?: (points: number, x: number, y: number, color?: string) => void;
  onBlockDamaged?: (block: BlockEntity, intensity: number) => void;
  onBlockDestroyed?: (block: BlockEntity) => void;
  onMonsterDamaged?: (monster: MonsterEntity, intensity: number) => void;
  onMonsterDefeated?: (monster: MonsterEntity) => void;
  onExplosion?: (x: number, y: number, radius: number, isChristmas: boolean) => void;
  onDiveImpact?: (x: number, y: number, color: string, secondary: string) => void;
  onAbilityTriggered?: (
    ninja: NinjaType,
    move: SpinjitzuMoveId,
    x: number,
    y: number,
    chargedBlocks: BlockEntity[]
  ) => void;
}

type EntityRecord = BlockEntity | MonsterEntity | ProjectileEntity | SubProjectileEntity;

export class PhysicsWorld {
  engine: Matter.Engine;
  world: Matter.World;
  level!: LevelDef;
  blocks: BlockEntity[] = [];
  monsters: MonsterEntity[] = [];
  platforms: PlatformEntity[] = [];
  projectile: ProjectileEntity | null = null;
  subProjectiles: SubProjectileEntity[] = [];
  elapsedMs = 0;

  private bodyToEntity = new Map<number, EntityRecord>();
  private callbacks: PhysicsCallbacks;
  private pendingExplosions: Array<{
    x: number;
    y: number;
    radius: number;
    maxDmg: number;
    force: number;
    isDive?: boolean;
  }> = [];
  private nextId = 1;

  constructor(callbacks: PhysicsCallbacks = {}) {
    this.callbacks = callbacks;
    this.engine = Matter.Engine.create({
      gravity: { x: 0, y: GRAVITY_Y, scale: GRAVITY_SCALE },
      positionIterations: 12,
      velocityIterations: 10,
      constraintIterations: 4,
      enableSleeping: false,
    });
    this.world = this.engine.world;
    Matter.Events.on(this.engine, 'collisionStart', (ev) => this.handleCollisions(ev));
  }

  loadLevel(level: LevelDef): void {
    Matter.World.clear(this.world, false);
    this.level = level;
    this.blocks = [];
    this.monsters = [];
    this.platforms = [];
    this.projectile = null;
    this.subProjectiles = [];
    this.bodyToEntity.clear();
    this.pendingExplosions = [];
    this.elapsedMs = 0;

    const ground = Matter.Bodies.rectangle(
      level.worldWidth / 2,
      GROUND_Y + GROUND_THICKNESS / 2,
      level.worldWidth + 1000,
      GROUND_THICKNESS,
      {
        isStatic: true,
        friction: 0.9,
        frictionStatic: 1.0,
        restitution: 0.04,
        label: 'ground',
      }
    );
    Matter.World.add(this.world, ground);

    for (const p of level.platforms ?? []) {
      const body = Matter.Bodies.rectangle(p.x, p.y, p.w, p.h, {
        isStatic: true,
        friction: 0.88,
        frictionStatic: 1.0,
        restitution: 0.04,
        label: 'platform',
      });
      Matter.World.add(this.world, body);
      this.platforms.push({
        body,
        x: p.x,
        y: p.y,
        w: p.w,
        h: p.h,
        style: p.style ?? (level.theme === 'christmas' ? 'snow' : 'stone'),
      });
    }

    for (const spec of level.blocks) {
      const cfg = MATERIAL_CONFIGS[spec.material];
      const shape = spec.shape ?? (spec.material === 'boulder' ? 'circle' : 'rect');
      const isStatic = Boolean(spec.static);
      const opts: Matter.IBodyDefinition = {
        isStatic,
        density: cfg.density,
        friction: cfg.friction,
        frictionStatic: Math.min(1, cfg.friction + 0.18),
        frictionAir: 0.005,
        restitution: cfg.restitution,
        slop: 0.02,
        angle: spec.angle ?? 0,
        label: `block:${spec.material}`,
      };
      const body =
        shape === 'circle'
          ? Matter.Bodies.circle(spec.x, spec.y, spec.w / 2, opts)
          : Matter.Bodies.rectangle(spec.x, spec.y, spec.w, spec.h, {
              ...opts,
              chamfer: { radius: 1.5 },
            });

      const entity: BlockEntity = {
        id: this.nextId++,
        kind: 'block',
        body,
        material: spec.material,
        w: spec.w,
        h: spec.h,
        shape,
        hp: cfg.maxHp,
        maxHp: cfg.maxHp,
        isStatic,
        objectSpinjitzuTimer: 0,
        destroyed: false,
      };
      this.blocks.push(entity);
      this.bodyToEntity.set(body.id, entity);
      Matter.World.add(this.world, body);
    }

    for (const mSpec of level.monsters) {
      const cfg = MONSTER_CONFIGS[mSpec.type];
      const body = Matter.Bodies.circle(mSpec.x, mSpec.y, cfg.radius, {
        density: cfg.density,
        friction: 0.72,
        frictionStatic: 0.9,
        frictionAir: 0.006,
        restitution: 0.12,
        slop: 0.02,
        label: `monster:${mSpec.type}`,
      });
      const entity: MonsterEntity = {
        id: this.nextId++,
        kind: 'monster',
        body,
        type: mSpec.type,
        radius: cfg.radius,
        hp: cfg.maxHp,
        maxHp: cfg.maxHp,
        santaHat: mSpec.santaHat ?? level.theme === 'christmas',
        hitFlash: 0,
        destroyed: false,
      };
      this.monsters.push(entity);
      this.bodyToEntity.set(body.id, entity);
      Matter.World.add(this.world, body);
    }
  }

  launchProjectile(
    type: NinjaType,
    startX: number,
    startY: number,
    vx: number,
    vy: number
  ): ProjectileEntity {
    this.removeProjectile();
    const cfg = NINJA_CONFIGS[type];
    const body = Matter.Bodies.circle(startX, startY, cfg.radius, {
      density: cfg.density,
      friction: 0.48,
      frictionAir: PROJECTILE_AIR_FRICTION,
      restitution: cfg.restitution,
      label: `ninja:${type}`,
    });
    Matter.Body.setVelocity(body, { x: vx, y: vy });
    Matter.Body.setAngularVelocity(body, 0.24);

    const proj: ProjectileEntity = {
      id: this.nextId++,
      kind: 'projectile',
      body,
      type,
      radius: cfg.radius,
      abilityUsed: false,
      activeMove: null,
      abilityActiveTimer: 0,
      tornadoTimer: 0,
      tornadoTickMs: 0,
      dragonForm: false,
      swoopPhase: 'none',
      swoopTimerMs: 0,
      swoopTargetId: null,
      swoopTargetPos: null,
      pendingDiveSlam: false,
      hasCollided: false,
      timeSinceFirstCollisionMs: 0,
      flightTimeMs: 0,
    };
    this.projectile = proj;
    this.bodyToEntity.set(body.id, proj);
    Matter.World.add(this.world, body);
    return proj;
  }

  removeProjectile(): void {
    if (this.projectile) {
      this.bodyToEntity.delete(this.projectile.body.id);
      Matter.World.remove(this.world, this.projectile.body);
      this.projectile = null;
    }
    this.clearSubProjectiles();
  }

  clearSubProjectiles(): void {
    for (const sp of this.subProjectiles) {
      this.bodyToEntity.delete(sp.body.id);
      Matter.World.remove(this.world, sp.body);
    }
    this.subProjectiles = [];
  }

  canTriggerAbility(): boolean {
    if (!this.projectile) return false;
    if (this.projectile.abilityUsed) return false;
    if (this.projectile.hasCollided && this.projectile.timeSinceFirstCollisionMs > 340) {
      return false;
    }
    return true;
  }

  triggerAbility(requestedMove?: SpinjitzuMoveId): boolean {
    if (!this.canTriggerAbility() || !this.projectile) return false;
    const proj = this.projectile;
    const allowedMoves = NINJA_CONFIGS[proj.type].moves;
    const move: SpinjitzuMoveId =
      requestedMove && allowedMoves.includes(requestedMove)
        ? requestedMove
        : allowedMoves[0];

    proj.abilityUsed = true;
    proj.activeMove = move;
    const pos = proj.body.position;
    const vel = proj.body.velocity;

    if (move === 'golden-pulse') {
      // GOLDEN SPINJITZU PULSE: Massive radial Source Energy shockwave
      proj.abilityActiveTimer = 0.85;
      Matter.Body.setVelocity(proj.body, {
        x: vel.x * 0.72,
        y: Math.min(vel.y * 0.4, -3.5),
      });
      Matter.Body.setAngularVelocity(proj.body, 0.6);
      this.applyRadialBlast(pos.x, pos.y, 265, 138, 162, 0.26, true);
      this.callbacks.onAbilityTriggered?.(proj.type, move, pos.x, pos.y, []);
      return true;
    }

    if (move === 'dragon-cyclone') {
      // GOLDEN DRAGON TORNADO: Sustained towering cyclone that pulls & flings debris!
      proj.abilityActiveTimer = 2.4;
      proj.tornadoTimer = 2.4;
      proj.tornadoTickMs = 0;
      Matter.Body.setVelocity(proj.body, {
        x: Math.max(vel.x * 1.15, 11),
        y: Math.min(vel.y * 0.45, -1.5),
      });
      Matter.Body.setAngularVelocity(proj.body, 0.85);
      this.callbacks.onAbilityTriggered?.(proj.type, move, pos.x, pos.y, []);
      return true;
    }

    if (move === 'rising-dragon' || move === 'arin-dragon-swoop') {
      // DRAGON FORM SWOOP: Transform into full LEGO Ninjago Dragon Form, flare wings, lock onto nearest bad guy & swoop straight at them!
      proj.dragonForm = true;
      proj.abilityActiveTimer = 2.6;
      proj.swoopPhase = 'flare';
      proj.swoopTimerMs = 0;
      proj.pendingDiveSlam = true;

      const target = this.findBestSwoopTarget(pos.x, pos.y);
      proj.swoopTargetId = target?.id ?? null;
      proj.swoopTargetPos = target
        ? { x: target.body.position.x, y: target.body.position.y }
        : { x: pos.x + 220, y: GROUND_Y - 60 };

      // Majestic brief upward wing flare before swooping into the bad guys!
      Matter.Body.setVelocity(proj.body, {
        x: Math.max(vel.x * 0.45, 3.5),
        y: -6.8,
      });
      Matter.Body.setAngularVelocity(proj.body, 0);
      this.callbacks.onAbilityTriggered?.(proj.type, move, pos.x, pos.y, []);
      return true;
    }

    if (move === 'object-surge') {
      // ARIN: OBJECT SPINJITZU SURGE!
      proj.abilityActiveTimer = 1.5;
      const speed = Math.hypot(vel.x, vel.y);
      const dirX = speed > 0.5 ? vel.x / speed : 1;
      const dirY = speed > 0.5 ? vel.y / speed : 0;
      const surgeSpeed = Math.max(22.5, Math.min(29, speed * 1.65));
      const flatDirY = Math.max(-0.45, Math.min(0.45, dirY * 0.55));
      const norm = Math.hypot(dirX, flatDirY) || 1;
      Matter.Body.setVelocity(proj.body, {
        x: (dirX / norm) * surgeSpeed,
        y: (flatDirY / norm) * surgeSpeed,
      });
      Matter.Body.setAngularVelocity(proj.body, 0.72);

      const candidates = this.blocks
        .filter((b) => !b.destroyed && !b.isStatic)
        .map((b) => ({
          block: b,
          dist: Math.hypot(b.body.position.x - pos.x, b.body.position.y - pos.y),
        }))
        .filter((item) => item.dist <= 230)
        .sort((a, b) => a.dist - b.dist)
        .slice(0, 6);

      const charged: BlockEntity[] = [];
      for (const { block } of candidates) {
        block.objectSpinjitzuTimer = 1.9;
        charged.push(block);
        Matter.Body.setVelocity(block.body, {
          x: (dirX / norm) * 16.5 + (Math.random() - 0.5) * 3,
          y: (flatDirY / norm) * 11 - 3.2,
        });
        Matter.Body.setAngularVelocity(block.body, (Math.random() > 0.5 ? 1 : -1) * 0.45);
      }
      this.callbacks.onAbilityTriggered?.(proj.type, move, pos.x, pos.y, charged);
      return true;
    }

    if (move === 'tornado-whirl') {
      // ARIN: SPINJITZU CYCLONE SPIN — high-bounce spinning top tearing through towers!
      proj.abilityActiveTimer = 2.4;
      proj.tornadoTimer = 2.4;
      proj.tornadoTickMs = 0;
      proj.body.restitution = 0.78;
      Matter.Body.setVelocity(proj.body, {
        x: Math.max(vel.x * 1.25, 14),
        y: Math.min(vel.y * 0.5, -2.5),
      });
      Matter.Body.setAngularVelocity(proj.body, 0.95);
      this.callbacks.onAbilityTriggered?.(proj.type, move, pos.x, pos.y, []);
      return true;
    }

    // move === 'spinjitzu-scatter' -> ARIN GOLDEN KATANA BURST (3 spinning Spinjitzu orbs!)
    proj.abilityActiveTimer = 1.1;
    const baseAngle = Math.atan2(vel.y, Math.max(vel.x, 4));
    const launchSpeed = Math.max(22, Math.hypot(vel.x, vel.y) * 1.35);
    const angles = [-0.24, 0, 0.24];
    for (const delta of angles) {
      const ang = baseAngle + delta;
      const sx = pos.x + Math.cos(ang) * 34;
      const sy = pos.y + Math.sin(ang) * 34;
      const orbBody = Matter.Bodies.circle(sx, sy, 13, {
        density: 0.0044,
        friction: 0.2,
        frictionAir: 0.0018,
        restitution: 0.45,
        label: 'subproj:katana',
      });
      Matter.Body.setVelocity(orbBody, {
        x: Math.cos(ang) * launchSpeed,
        y: Math.sin(ang) * launchSpeed,
      });
      Matter.Body.setAngularVelocity(orbBody, 0.85);
      const sub: SubProjectileEntity = {
        id: this.nextId++,
        kind: 'subprojectile',
        body: orbBody,
        radius: 13,
        color: '#FACC15',
        secondaryColor: '#2563EB',
        lifeMs: 0,
        maxLifeMs: 2600,
        destroyed: false,
      };
      this.subProjectiles.push(sub);
      this.bodyToEntity.set(orbBody.id, sub);
      Matter.World.add(this.world, orbBody);
    }
    Matter.Body.setAngularVelocity(proj.body, 0.7);
    this.callbacks.onAbilityTriggered?.(proj.type, move, pos.x, pos.y, []);
    return true;
  }

  step(): void {
    this.elapsedMs += FIXED_DT;
    const dtSec = FIXED_DT / 1000;

    if (this.projectile) {
      const proj = this.projectile;
      proj.flightTimeMs += FIXED_DT;
      if (proj.hasCollided) {
        proj.timeSinceFirstCollisionMs += FIXED_DT;
      }
      if (proj.abilityActiveTimer > 0) {
        proj.abilityActiveTimer = Math.max(0, proj.abilityActiveTimer - dtSec);
      }
      if (proj.tornadoTimer > 0) {
        proj.tornadoTimer = Math.max(0, proj.tornadoTimer - dtSec);
        proj.tornadoTickMs += FIXED_DT;
        // Maintain dramatic spin
        Matter.Body.setAngularVelocity(proj.body, 0.85);
        if (proj.tornadoTickMs >= 140) {
          proj.tornadoTickMs = 0;
          this.applyTornadoPulse(proj);
        }
      }
      if (proj.swoopPhase === 'flare' || proj.swoopPhase === 'dive') {
        this.stepDragonSwoop(proj);
      }
    }

    // Update Arin's spinning Katana sub-projectiles
    for (let i = this.subProjectiles.length - 1; i >= 0; i--) {
      const sp = this.subProjectiles[i];
      sp.lifeMs += FIXED_DT;
      if (sp.lifeMs >= sp.maxLifeMs || sp.destroyed) {
        this.bodyToEntity.delete(sp.body.id);
        Matter.World.remove(this.world, sp.body);
        this.subProjectiles.splice(i, 1);
      }
    }

    for (const b of this.blocks) {
      if (b.objectSpinjitzuTimer > 0) {
        b.objectSpinjitzuTimer = Math.max(0, b.objectSpinjitzuTimer - dtSec);
      }
    }
    for (const m of this.monsters) {
      if (m.hitFlash > 0) {
        m.hitFlash = Math.max(0, m.hitFlash - dtSec);
      }
    }

    Matter.Engine.update(this.engine, FIXED_DT);

    while (this.pendingExplosions.length > 0) {
      const ex = this.pendingExplosions.shift()!;
      this.applyRadialBlast(
        ex.x,
        ex.y,
        ex.radius,
        ex.maxDmg,
        ex.maxDmg * 1.15,
        ex.force,
        Boolean(ex.isDive)
      );
      if (ex.isDive) {
        this.callbacks.onDiveImpact?.(ex.x, ex.y, '#FFD700', '#22C55E');
      } else {
        this.callbacks.onExplosion?.(ex.x, ex.y, ex.radius, this.level.theme === 'christmas');
      }
    }

    this.cullOutOfBounds();
  }

  private findBestSwoopTarget(px: number, py: number): MonsterEntity | null {
    const alive = this.monsters.filter((m) => !m.destroyed);
    if (alive.length === 0) return null;
    // Prefer closest Elemental Monster ahead of or near the ninja!
    let best = alive[0];
    let bestScore = Infinity;
    for (const m of alive) {
      const dx = m.body.position.x - px;
      const dy = m.body.position.y - py;
      const dist = Math.hypot(dx, dy);
      // Slight preference for monsters ahead of the ninja & Bosses
      const penalty = dx < -80 ? 220 : 0;
      const bossBonus = m.type === 'mutation' ? -60 : 0;
      const score = dist + penalty + bossBonus;
      if (score < bestScore) {
        bestScore = score;
        best = m;
      }
    }
    return best;
  }

  private stepDragonSwoop(proj: ProjectileEntity): void {
    proj.swoopTimerMs += FIXED_DT;

    // Refresh live target position if target monster is still alive
    let liveTarget = this.monsters.find((m) => m.id === proj.swoopTargetId && !m.destroyed);
    if (!liveTarget) {
      liveTarget = this.findBestSwoopTarget(proj.body.position.x, proj.body.position.y) ?? undefined;
      if (liveTarget) {
        proj.swoopTargetId = liveTarget.id;
      }
    }
    if (liveTarget) {
      proj.swoopTargetPos = { x: liveTarget.body.position.x, y: liveTarget.body.position.y };
    }

    if (proj.swoopPhase === 'flare') {
      // Hover/flare upward briefly (220ms) as Dragon wings unfurl!
      Matter.Body.setAngularVelocity(proj.body, 0);
      if (proj.swoopTimerMs >= 220) {
        proj.swoopPhase = 'dive';
        proj.swoopTimerMs = 0;
        const target = proj.swoopTargetPos ?? { x: proj.body.position.x + 220, y: GROUND_Y - 50 };
        const dx = target.x - proj.body.position.x;
        const dy = target.y - proj.body.position.y;
        const dist = Math.hypot(dx, dy) || 1;
        const diveSpeed = 27.5;
        Matter.Body.setVelocity(proj.body, {
          x: (dx / dist) * diveSpeed,
          y: (dy / dist) * diveSpeed,
        });
      }
      return;
    }

    // Active homing Dragon Swoop Dive toward the Elemental Monster!
    if (proj.swoopPhase === 'dive') {
      if (proj.swoopTimerMs > 1350 || !proj.pendingDiveSlam) {
        proj.swoopPhase = 'done';
        return;
      }
      const target = proj.swoopTargetPos;
      if (target) {
        const dx = target.x - proj.body.position.x;
        const dy = target.y - proj.body.position.y;
        const dist = Math.hypot(dx, dy) || 1;
        const desiredSpeed = 27.5;
        const desVx = (dx / dist) * desiredSpeed;
        const desVy = (dy / dist) * desiredSpeed;
        // Smooth aggressive aerodynamic steering right into the bad guy!
        const cur = proj.body.velocity;
        const steer = 0.26;
        Matter.Body.setVelocity(proj.body, {
          x: cur.x + (desVx - cur.x) * steer,
          y: cur.y + (desVy - cur.y) * steer,
        });
        Matter.Body.setAngularVelocity(proj.body, 0);
      }
    }
  }

  private applyTornadoPulse(proj: ProjectileEntity): void {
    const pos = proj.body.position;
    const isLloydCyclone = proj.activeMove === 'dragon-cyclone';
    const radius = isLloydCyclone ? 185 : 145;

    for (const block of [...this.blocks]) {
      if (block.destroyed || block.isStatic) continue;
      const dx = block.body.position.x - pos.x;
      const dy = block.body.position.y - pos.y;
      const dist = Math.hypot(dx, dy);
      if (dist > radius || dist < 1) continue;

      const falloff = 1 - dist / radius;
      const nx = dx / dist;
      const ny = dy / dist;
      // Tangential swirl + upward lift + outward fling!
      const tx = -ny;
      const ty = nx;
      const fMag = (isLloydCyclone ? 0.085 : 0.072) * (0.4 + falloff * 0.6) * Math.min(block.body.mass, 6);
      Matter.Body.applyForce(block.body, block.body.position, {
        x: (nx * 0.65 + tx * 0.75) * fMag,
        y: (ny * 0.4 + ty * 0.45 - 0.55) * fMag,
      });
      Matter.Body.setAngularVelocity(block.body, (Math.random() > 0.5 ? 1 : -1) * 0.35);

      if (dist < radius * 0.78) {
        this.damageBlock(block, (isLloydCyclone ? 26 : 22) * falloff + 6, 5);
      }
    }

    for (const monster of [...this.monsters]) {
      if (monster.destroyed) continue;
      const dx = monster.body.position.x - pos.x;
      const dy = monster.body.position.y - pos.y;
      const dist = Math.hypot(dx, dy);
      if (dist > radius || dist < 1) continue;

      const falloff = 1 - dist / radius;
      const nx = dx / dist;
      const ny = dy / dist;
      const fMag = (isLloydCyclone ? 0.075 : 0.068) * (0.4 + falloff * 0.6) * Math.min(monster.body.mass, 5);
      Matter.Body.applyForce(monster.body, monster.body.position, {
        x: nx * fMag,
        y: (ny - 0.55) * fMag,
      });
      this.damageMonster(monster, (isLloydCyclone ? 30 : 25) * falloff + 7, 5);
    }
  }

  private handleCollisions(event: Matter.IEventCollision<Matter.Engine>): void {
    const inGrace = this.elapsedMs < SPAWN_GRACE_MS;

    for (const pair of event.pairs) {
      const a = pair.bodyA;
      const b = pair.bodyB;
      const entA = this.bodyToEntity.get(a.id);
      const entB = this.bodyToEntity.get(b.id);

      if (entA?.kind === 'projectile') {
        entA.hasCollided = true;
        if (entA.pendingDiveSlam && entA.swoopPhase === 'dive') {
          entA.pendingDiveSlam = false;
          entA.swoopPhase = 'done';
          this.pendingExplosions.push({
            x: a.position.x,
            y: a.position.y,
            radius: 245,
            maxDmg: 162,
            force: 0.27,
            isDive: true,
          });
        }
      }
      if (entB?.kind === 'projectile') {
        entB.hasCollided = true;
        if (entB.pendingDiveSlam && entB.swoopPhase === 'dive') {
          entB.pendingDiveSlam = false;
          entB.swoopPhase = 'done';
          this.pendingExplosions.push({
            x: b.position.x,
            y: b.position.y,
            radius: 245,
            maxDmg: 162,
            force: 0.27,
            isDive: true,
          });
        }
      }

      if (inGrace) continue;

      const rvx = a.velocity.x - b.velocity.x;
      const rvy = a.velocity.y - b.velocity.y;
      const relSpeed = Math.hypot(rvx, rvy);
      if (relSpeed < 0.85) continue;

      const normal = pair.collision.normal;
      const normalSpeed = Math.abs(rvx * normal.x + rvy * normal.y);
      const impactSpeed = normalSpeed * 0.85 + relSpeed * 0.15;
      if (impactSpeed < 1.15) continue;

      this.applyCollisionDamage(entA, entB, a, b, impactSpeed);
      this.applyCollisionDamage(entB, entA, b, a, impactSpeed);
    }
  }

  private applyCollisionDamage(
    target: EntityRecord | undefined,
    other: EntityRecord | undefined,
    targetBody: Matter.Body,
    otherBody: Matter.Body,
    impactSpeed: number
  ): void {
    if (!target || target.kind === 'projectile' || target.kind === 'subprojectile') return;
    if (target.destroyed) return;
    if (target.kind === 'block' && target.isStatic) return;

    const otherMass = otherBody.isStatic ? Math.max(targetBody.mass * 2.2, 6) : otherBody.mass;
    const massFactor = Math.min(2.8, Math.max(0.45, Math.sqrt(otherMass / 3.2)));

    let multiplier = 1.0;
    if (other?.kind === 'projectile') {
      multiplier = other.type === 'golden-lloyd' ? 1.45 : 1.3;
      if (other.dragonForm) {
        multiplier *= 2.25;
      } else if (other.abilityActiveTimer > 0) {
        multiplier *= 1.75;
      }
    } else if (other?.kind === 'subprojectile') {
      multiplier = 1.95;
    } else if (other?.kind === 'block' && other.objectSpinjitzuTimer > 0) {
      multiplier = 2.15;
    } else if (other?.kind === 'block' && other.material === 'boulder') {
      multiplier = 1.6;
    }

    if (target.kind === 'block') {
      const cfg = MATERIAL_CONFIGS[target.material];
      if (impactSpeed < cfg.damageThreshold) return;
      const dmg = (impactSpeed - cfg.damageThreshold * 0.55) * 6.8 * massFactor * multiplier;
      if (dmg <= 0.5) return;
      this.damageBlock(target, dmg, impactSpeed);
    } else if (target.kind === 'monster') {
      const threshold = target.type === 'earth' || target.type === 'mutation' ? 2.1 : 1.5;
      if (impactSpeed < threshold) return;
      const dmg = (impactSpeed - threshold * 0.5) * 7.8 * massFactor * multiplier;
      if (dmg <= 0.5) return;
      this.damageMonster(target, dmg, impactSpeed);
    }
  }

  damageBlock(block: BlockEntity, dmg: number, intensity = 5): void {
    if (block.destroyed || block.isStatic) return;
    block.hp -= dmg;
    if (block.hp <= 0) {
      this.destroyBlock(block);
    } else {
      this.callbacks.onBlockDamaged?.(block, intensity);
    }
  }

  destroyBlock(block: BlockEntity): void {
    if (block.destroyed) return;
    block.destroyed = true;
    const pos = { x: block.body.position.x, y: block.body.position.y };
    const cfg = MATERIAL_CONFIGS[block.material];

    this.bodyToEntity.delete(block.body.id);
    Matter.World.remove(this.world, block.body);
    const idx = this.blocks.indexOf(block);
    if (idx !== -1) this.blocks.splice(idx, 1);

    this.callbacks.onScore?.(cfg.score, pos.x, pos.y, cfg.highlight);
    this.callbacks.onBlockDestroyed?.(block);

    if (block.material === 'tnt') {
      this.pendingExplosions.push({
        x: pos.x,
        y: pos.y,
        radius: 235,
        maxDmg: 165,
        force: 0.25,
      });
    }
  }

  damageMonster(monster: MonsterEntity, dmg: number, intensity = 5): void {
    if (monster.destroyed) return;
    monster.hp -= dmg;
    monster.hitFlash = 0.18;
    if (monster.hp <= 0) {
      this.defeatMonster(monster);
    } else {
      this.callbacks.onMonsterDamaged?.(monster, intensity);
    }
  }

  defeatMonster(monster: MonsterEntity): void {
    if (monster.destroyed) return;
    monster.destroyed = true;
    const pos = { x: monster.body.position.x, y: monster.body.position.y };
    const cfg = MONSTER_CONFIGS[monster.type];

    this.bodyToEntity.delete(monster.body.id);
    Matter.World.remove(this.world, monster.body);
    const idx = this.monsters.indexOf(monster);
    if (idx !== -1) this.monsters.splice(idx, 1);

    this.callbacks.onScore?.(cfg.score, pos.x, pos.y, cfg.auraColor);
    this.callbacks.onMonsterDefeated?.(monster);

    if (monster.type === 'fire') {
      this.pendingExplosions.push({
        x: pos.x,
        y: pos.y,
        radius: 118,
        maxDmg: 34,
        force: 0.08,
      });
    }
  }

  private applyRadialBlast(
    cx: number,
    cy: number,
    radius: number,
    blockMaxDmg: number,
    monsterMaxDmg: number,
    forceStrength: number,
    isGoldenEnergy: boolean
  ): void {
    const blocksSnap = [...this.blocks];
    for (const block of blocksSnap) {
      if (block.destroyed || block.isStatic) continue;
      const dx = block.body.position.x - cx;
      const dy = block.body.position.y - cy;
      const dist = Math.hypot(dx, dy);
      if (dist > radius) continue;

      const falloff = 1 - dist / radius;
      const nx = dist > 0.01 ? dx / dist : 0;
      const ny = dist > 0.01 ? dy / dist : -1;
      const push = forceStrength * (0.35 + falloff * 0.65) * Math.min(block.body.mass, 8);
      Matter.Body.applyForce(block.body, block.body.position, {
        x: nx * push,
        y: (ny - 0.28) * push,
      });

      const dmg = blockMaxDmg * (0.28 + falloff * 0.72);
      this.damageBlock(block, dmg, 10 * falloff);
    }

    const monstersSnap = [...this.monsters];
    for (const monster of monstersSnap) {
      if (monster.destroyed) continue;
      const dx = monster.body.position.x - cx;
      const dy = monster.body.position.y - cy;
      const dist = Math.hypot(dx, dy);
      if (dist > radius) continue;

      const falloff = 1 - dist / radius;
      const nx = dist > 0.01 ? dx / dist : 0;
      const ny = dist > 0.01 ? dy / dist : -1;
      const push = forceStrength * 0.9 * (0.35 + falloff * 0.65) * Math.min(monster.body.mass, 6);
      Matter.Body.applyForce(monster.body, monster.body.position, {
        x: nx * push,
        y: (ny - 0.3) * push,
      });

      const bonus = isGoldenEnergy ? 1.18 : 1.0;
      const dmg = monsterMaxDmg * bonus * (0.32 + falloff * 0.68);
      this.damageMonster(monster, dmg, 10 * falloff);
    }
  }

  private cullOutOfBounds(): void {
    const maxX = this.level.worldWidth + 260;
    const minX = -260;
    const maxY = WORLD_HEIGHT + 180;

    for (const m of [...this.monsters]) {
      const p = m.body.position;
      if (p.x < minX || p.x > maxX || p.y > maxY) {
        this.defeatMonster(m);
      }
    }

    for (const b of [...this.blocks]) {
      if (b.isStatic) continue;
      const p = b.body.position;
      if (p.x < minX || p.x > maxX || p.y > maxY) {
        this.destroyBlock(b);
      }
    }
  }

  isProjectileStopped(): boolean {
    if (!this.projectile) return true;
    if (this.projectile.tornadoTimer > 0) return false;
    if (this.projectile.swoopPhase === 'flare' || this.projectile.swoopPhase === 'dive') return false;
    const p = this.projectile.body.position;
    if (p.x < -160 || p.x > this.level.worldWidth + 160 || p.y > WORLD_HEIGHT + 120) {
      return true;
    }
    const speed = this.projectile.body.speed;
    return this.projectile.hasCollided && speed < 0.45 && this.projectile.flightTimeMs > 600;
  }

  isWorldSettled(): boolean {
    if (this.projectile && !this.isProjectileStopped()) {
      return false;
    }
    if (this.subProjectiles.some((sp) => sp.body.speed > 1.0 && sp.lifeMs < 1800)) {
      return false;
    }
    for (const m of this.monsters) {
      if (m.body.speed > 0.38 || Math.abs(m.body.angularVelocity) > 0.05) {
        return false;
      }
    }
    for (const b of this.blocks) {
      if (b.isStatic) continue;
      if (b.body.speed > 0.48 || Math.abs(b.body.angularVelocity) > 0.06) {
        return false;
      }
    }
    return true;
  }
}
