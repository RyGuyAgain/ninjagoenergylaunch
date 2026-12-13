import {
  GRAVITY_STEP,
  LAUNCHER_X,
  LAUNCHER_Y,
  LAUNCH_POWER,
  MAX_PULL_RADIUS,
  MIN_PULL_RADIUS,
  PROJECTILE_AIR_FRICTION,
} from './constants';

export interface LaunchVector {
  vx: number;
  vy: number;
  pullRatio: number;
  pullX: number;
  pullY: number;
}

export function clampPullPoint(worldX: number, worldY: number): {
  x: number;
  y: number;
  dist: number;
  ratio: number;
} {
  const dx = worldX - LAUNCHER_X;
  const dy = worldY - LAUNCHER_Y;
  const dist = Math.hypot(dx, dy);
  if (dist <= MAX_PULL_RADIUS) {
    return { x: worldX, y: worldY, dist, ratio: dist / MAX_PULL_RADIUS };
  }
  const scale = MAX_PULL_RADIUS / dist;
  return {
    x: LAUNCHER_X + dx * scale,
    y: LAUNCHER_Y + dy * scale,
    dist: MAX_PULL_RADIUS,
    ratio: 1,
  };
}

export function computeLaunchVector(pullX: number, pullY: number): LaunchVector | null {
  const clamped = clampPullPoint(pullX, pullY);
  if (clamped.dist < MIN_PULL_RADIUS) return null;
  const vx = (LAUNCHER_X - clamped.x) * LAUNCH_POWER;
  const vy = (LAUNCHER_Y - clamped.y) * LAUNCH_POWER;
  return {
    vx,
    vy,
    pullRatio: clamped.ratio,
    pullX: clamped.x,
    pullY: clamped.y,
  };
}

/**
 * Discrete step trajectory matching Matter.js integration (frictionAir + gravity).
 */
export function predictTrajectory(
  startX: number,
  startY: number,
  vx0: number,
  vy0: number,
  dotCount = 24,
  stepInterval = 3
): Array<{ x: number; y: number }> {
  const points: Array<{ x: number; y: number }> = [];
  let x = startX;
  let y = startY;
  let vx = vx0;
  let vy = vy0;
  const totalSteps = dotCount * stepInterval;

  for (let s = 1; s <= totalSteps; s++) {
    vx *= 1 - PROJECTILE_AIR_FRICTION;
    vy = vy * (1 - PROJECTILE_AIR_FRICTION) + GRAVITY_STEP;
    x += vx;
    y += vy;
    if (s % stepInterval === 0) {
      points.push({ x, y });
    }
  }
  return points;
}
