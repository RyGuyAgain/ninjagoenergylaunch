import { describe, expect, it } from 'vitest';
import { LEVELS } from '../../levels/levels';
import { LAUNCHER_X, LAUNCHER_Y, MAX_PULL_RADIUS } from '../constants';
import { clampPullPoint, computeLaunchVector, predictTrajectory } from '../launcher';
import { getTrackForLevel, LEVEL_TRACKS } from '../music';
import { PhysicsWorld } from '../physics';
import { computeStarRating } from '../storage';

describe('Ninjago: Energy Launch — MVP Requirements & Levels', () => {
  it('has exactly 10 levels with unique sequential IDs 1..10', () => {
    expect(LEVELS).toHaveLength(10);
    expect(LEVELS.map((l) => l.id)).toEqual([1, 2, 3, 4, 5, 6, 7, 8, 9, 10]);
  });

  it('uses only Golden Lloyd and Arin across all 10 levels', () => {
    const allowed = new Set(['golden-lloyd', 'arin']);
    for (const level of LEVELS) {
      expect(level.ninjas.length).toBeGreaterThanOrEqual(3);
      for (const ninja of level.ninjas) {
        expect(allowed.has(ninja)).toBe(true);
      }
    }
  });

  it('includes exactly 1 Christmas-themed level with festive features', () => {
    const christmasLevels = LEVELS.filter((l) => l.theme === 'christmas');
    expect(christmasLevels).toHaveLength(1);
    const xmas = christmasLevels[0];
    expect(xmas.blocks.some((b) => b.material === 'candy')).toBe(true);
    expect(xmas.blocks.some((b) => b.material === 'iceblock')).toBe(true);
    expect(xmas.blocks.some((b) => b.material === 'tnt')).toBe(true);
    expect(xmas.monsters.every((m) => m.santaHat === true)).toBe(true);
  });

  it('varies across all 3 custom LEGO launchers (spinner, cannon, catapult)', () => {
    const launchers = new Set(LEVELS.map((l) => l.launcher));
    expect(launchers.has('spinner')).toBe(true);
    expect(launchers.has('cannon')).toBe(true);
    expect(launchers.has('catapult')).toBe(true);
  });

  it('assigns a unique music track to every single level 1..10', () => {
    const titles = new Set(LEVELS.map((l) => getTrackForLevel(l.id).title));
    expect(Object.keys(LEVEL_TRACKS)).toHaveLength(10);
    expect(titles.size).toBe(10);
  });

  it('uses only Elemental Monsters from the show as enemies', () => {
    const allowed = new Set(['fire', 'ice', 'earth', 'acid', 'mutation']);
    for (const level of LEVELS) {
      expect(level.monsters.length).toBeGreaterThanOrEqual(3);
      for (const m of level.monsters) {
        expect(allowed.has(m.type)).toBe(true);
      }
    }
  });
});

describe('Physics Stability — All 10 Levels Stand Firm Without Player Input', () => {
  for (const level of LEVELS) {
    it(`Level ${level.id} (${level.name}) stays intact for 3 seconds idle`, () => {
      const world = new PhysicsWorld();
      world.loadLevel(level);

      const initialBlockCount = world.blocks.length;
      const initialMonsterCount = world.monsters.length;
      const initialMonsterPositions = world.monsters.map((m) => ({
        x: m.body.position.x,
        y: m.body.position.y,
      }));

      // Step 180 frames = 3 full seconds of real physics
      for (let f = 0; f < 180; f++) {
        world.step();
      }

      expect(world.monsters.length).toBe(initialMonsterCount);
      expect(world.blocks.length).toBe(initialBlockCount);

      // Monsters shouldn't topple off towers before a shot is fired
      world.monsters.forEach((m, idx) => {
        const start = initialMonsterPositions[idx];
        const drift = Math.hypot(m.body.position.x - start.x, m.body.position.y - start.y);
        expect(drift).toBeLessThan(14);
      });
    });
  }
});

describe('Launcher, Abilities & Scoring', () => {
  it('clamps pull radius and predicts parabolic trajectory forward', () => {
    const clamped = clampPullPoint(LAUNCHER_X - 500, LAUNCHER_Y + 500);
    expect(Math.hypot(clamped.x - LAUNCHER_X, clamped.y - LAUNCHER_Y)).toBeCloseTo(
      MAX_PULL_RADIUS,
      3
    );

    const vec = computeLaunchVector(LAUNCHER_X - 90, LAUNCHER_Y + 50);
    expect(vec).not.toBeNull();
    expect(vec!.vx).toBeGreaterThan(0);
    expect(vec!.vy).toBeLessThan(0);

    const dots = predictTrajectory(vec!.pullX, vec!.pullY, vec!.vx, vec!.vy, 16, 3);
    expect(dots).toHaveLength(16);
    expect(dots[15].x).toBeGreaterThan(dots[0].x);
  });

  it('Golden Lloyd pulse blasts nearby Elemental Monsters & blocks', () => {
    const world = new PhysicsWorld();
    world.loadLevel(LEVELS[0]);
    const targetMonster = world.monsters[0];
    const startHp = targetMonster.hp;

    // Advance past spawn grace period
    for (let i = 0; i < 75; i++) world.step();

    // Launch Golden Lloyd right beside the monster and trigger Golden Spinjitzu Pulse
    world.launchProjectile(
      'golden-lloyd',
      targetMonster.body.position.x - 60,
      targetMonster.body.position.y - 30,
      8,
      0
    );
    const triggered = world.triggerAbility();
    expect(triggered).toBe(true);
    // Ability can only be used once per shot
    expect(world.triggerAbility()).toBe(false);
    // Monster either took heavy damage or was defeated outright
    expect(targetMonster.destroyed || targetMonster.hp < startHp).toBe(true);
  });

  it('Arin Object Spinjitzu Surge boosts forward speed and supercharges nearby blocks', () => {
    const world = new PhysicsWorld();
    world.loadLevel(LEVELS[1]); // Level 2 has loose crates right in front

    for (let i = 0; i < 75; i++) world.step();

    const firstCrate = world.blocks[0];
    const proj = world.launchProjectile(
      'arin',
      firstCrate.body.position.x - 50,
      firstCrate.body.position.y - 20,
      10,
      -1
    );
    const speedBefore = proj.body.speed;
    let chargedCount = 0;
    const worldWithCb = new PhysicsWorld({
      onAbilityTriggered: (_n, _move, _x, _y, charged) => {
        chargedCount = charged.length;
      },
    });
    worldWithCb.loadLevel(LEVELS[1]);
    for (let i = 0; i < 75; i++) worldWithCb.step();
    const c0 = worldWithCb.blocks[0];
    const p2 = worldWithCb.launchProjectile('arin', c0.body.position.x - 45, c0.body.position.y - 20, 10, -1);
    expect(worldWithCb.triggerAbility('object-surge')).toBe(true);
    expect(p2.body.speed).toBeGreaterThan(speedBefore);
    expect(chargedCount).toBeGreaterThan(0);
  });

  it('supports Golden Lloyd Dragon Tornado & Dragon Form Swoop targeting bad guys', () => {
    const w1 = new PhysicsWorld();
    w1.loadLevel(LEVELS[0]);
    for (let i = 0; i < 75; i++) w1.step();
    const target = w1.monsters[0];
    const startHp = target.hp;
    const p1 = w1.launchProjectile('golden-lloyd', target.body.position.x - 50, target.body.position.y - 25, 8, 0);
    expect(w1.triggerAbility('dragon-cyclone')).toBe(true);
    expect(p1.tornadoTimer).toBeGreaterThan(1.5);
    for (let i = 0; i < 25; i++) w1.step();
    expect(target.destroyed || target.hp < startHp).toBe(true);

    let diveFired = false;
    const w2 = new PhysicsWorld({
      onDiveImpact: () => {
        diveFired = true;
      },
    });
    w2.loadLevel(LEVELS[0]);
    for (let i = 0; i < 75; i++) w2.step();
    const p2 = w2.launchProjectile('golden-lloyd', 920, 260, 10, -2);
    expect(w2.triggerAbility('rising-dragon')).toBe(true);
    expect(p2.dragonForm).toBe(true);
    expect(p2.swoopPhase).toBe('flare');
    expect(p2.swoopTargetId).not.toBeNull();
    // Step through flare (220ms) + homing swoop dive into the Elemental Monsters
    for (let i = 0; i < 70; i++) w2.step();
    expect(diveFired).toBe(true);
  });

  it('supports Arin Cyclone Spin, Golden Katana Burst & Dragon Form Swoop', () => {
    const w1 = new PhysicsWorld();
    w1.loadLevel(LEVELS[1]);
    for (let i = 0; i < 75; i++) w1.step();
    const p1 = w1.launchProjectile('arin', 1000, 420, 10, -1);
    expect(w1.triggerAbility('tornado-whirl')).toBe(true);
    expect(p1.tornadoTimer).toBeGreaterThan(1.5);
    expect(p1.body.restitution).toBeGreaterThan(0.6);

    const w2 = new PhysicsWorld();
    w2.loadLevel(LEVELS[1]);
    for (let i = 0; i < 75; i++) w2.step();
    w2.launchProjectile('arin', 820, 400, 14, -2);
    expect(w2.triggerAbility('spinjitzu-scatter')).toBe(true);
    expect(w2.subProjectiles).toHaveLength(3);

    let arinDiveFired = false;
    const w3 = new PhysicsWorld({
      onDiveImpact: () => {
        arinDiveFired = true;
      },
    });
    w3.loadLevel(LEVELS[1]);
    for (let i = 0; i < 75; i++) w3.step();
    const p3 = w3.launchProjectile('arin', 980, 240, 10, -1);
    expect(w3.triggerAbility('arin-dragon-swoop')).toBe(true);
    expect(p3.dragonForm).toBe(true);
    expect(p3.swoopTargetId).not.toBeNull();
    for (let i = 0; i < 75; i++) w3.step();
    expect(arinDiveFired).toBe(true);
  });

  it('computes 1–3 Golden Star ratings accurately', () => {
    const thresholds: [number, number, number] = [20000, 35000, 50000];
    expect(computeStarRating(15000, thresholds)).toBe(1);
    expect(computeStarRating(25000, thresholds)).toBe(1);
    expect(computeStarRating(35000, thresholds)).toBe(2);
    expect(computeStarRating(52000, thresholds)).toBe(3);
  });
});
