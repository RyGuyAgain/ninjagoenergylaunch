import type { FloatingText, Particle, ShockwaveRing } from './types';

export class EffectsManager {
  particles: Particle[] = [];
  floatingTexts: FloatingText[] = [];
  shockwaves: ShockwaveRing[] = [];
  shakeTime = 0;
  shakeIntensity = 0;

  clear(): void {
    this.particles = [];
    this.floatingTexts = [];
    this.shockwaves = [];
    this.shakeTime = 0;
    this.shakeIntensity = 0;
  }

  addShake(intensity: number, durationSec = 0.25): void {
    this.shakeIntensity = Math.max(this.shakeIntensity, intensity);
    this.shakeTime = Math.max(this.shakeTime, durationSec);
  }

  getShakeOffset(): { x: number; y: number } {
    if (this.shakeTime <= 0) return { x: 0, y: 0 };
    const mag = this.shakeIntensity * Math.min(1, this.shakeTime * 4);
    return {
      x: (Math.random() * 2 - 1) * mag,
      y: (Math.random() * 2 - 1) * mag,
    };
  }

  addFloatingText(x: number, y: number, text: string, color = '#FDE047', scale = 1): void {
    this.floatingTexts.push({
      x,
      y,
      text,
      color,
      scale,
      life: 0,
      maxLife: 1.15,
    });
  }

  addShockwave(
    x: number,
    y: number,
    maxRadius: number,
    color: string,
    secondaryColor = '#FFFFFF',
    lineWidth = 10
  ): void {
    this.shockwaves.push({
      x,
      y,
      radius: 14,
      maxRadius,
      color,
      secondaryColor,
      alpha: 1,
      lineWidth,
    });
  }

  spawnDebris(x: number, y: number, color: string, count = 12, speed = 5.5): void {
    for (let i = 0; i < count; i++) {
      const ang = Math.random() * Math.PI * 2;
      const spd = (0.35 + Math.random() * 0.9) * speed;
      this.particles.push({
        x: x + (Math.random() - 0.5) * 18,
        y: y + (Math.random() - 0.5) * 18,
        vx: Math.cos(ang) * spd,
        vy: Math.sin(ang) * spd - 1.5,
        size: 4 + Math.random() * 7,
        color,
        alpha: 1,
        life: 0,
        maxLife: 0.45 + Math.random() * 0.55,
        gravity: 0.24,
        shape: Math.random() > 0.35 ? 'rect' : 'circle',
        rotation: Math.random() * Math.PI * 2,
        vRot: (Math.random() - 0.5) * 0.32,
      });
    }
  }

  spawnElementalBurst(
    x: number,
    y: number,
    primary: string,
    secondary: string,
    count = 32
  ): void {
    for (let i = 0; i < count; i++) {
      const ang = (i / count) * Math.PI * 2 + (Math.random() - 0.5) * 0.25;
      const spd = 2.5 + Math.random() * 9.5;
      this.particles.push({
        x,
        y,
        vx: Math.cos(ang) * spd,
        vy: Math.sin(ang) * spd,
        size: 5 + Math.random() * 8,
        color: i % 2 === 0 ? primary : secondary,
        alpha: 1,
        life: 0,
        maxLife: 0.4 + Math.random() * 0.48,
        gravity: 0.04,
        shape: i % 3 === 0 ? 'star' : 'spark',
        rotation: ang,
        vRot: (Math.random() - 0.5) * 0.25,
      });
    }
  }

  spawnExplosion(x: number, y: number, isChristmas = false): void {
    this.addShake(14, 0.38);
    this.addShockwave(
      x,
      y,
      235,
      isChristmas ? '#EF4444' : '#FF6B00',
      isChristmas ? '#22C55E' : '#FDE047',
      14
    );
    const colors = isChristmas
      ? ['#EF4444', '#22C55E', '#FACC15', '#FFFFFF']
      : ['#FF4500', '#FF8C00', '#FDE047', '#374151'];
    for (let i = 0; i < 42; i++) {
      const ang = Math.random() * Math.PI * 2;
      const spd = 2 + Math.random() * 11;
      this.particles.push({
        x,
        y,
        vx: Math.cos(ang) * spd,
        vy: Math.sin(ang) * spd - 1.5,
        size: 6 + Math.random() * 12,
        color: colors[i % colors.length],
        alpha: 1,
        life: 0,
        maxLife: 0.45 + Math.random() * 0.55,
        gravity: 0.14,
        shape: i % 3 === 0 ? 'star' : 'circle',
        rotation: Math.random() * Math.PI * 2,
        vRot: (Math.random() - 0.5) * 0.28,
      });
    }
  }

  spawnSpinjitzuSpark(x: number, y: number, color: string, secondary: string): void {
    const ang = Math.random() * Math.PI * 2;
    this.particles.push({
      x: x + Math.cos(ang) * 18,
      y: y + Math.sin(ang) * 18,
      vx: -Math.sin(ang) * 2.5 + (Math.random() - 0.5),
      vy: Math.cos(ang) * 2.5 + (Math.random() - 0.5),
      size: 3 + Math.random() * 4.5,
      color: Math.random() > 0.4 ? color : secondary,
      alpha: 0.95,
      life: 0,
      maxLife: 0.26 + Math.random() * 0.2,
      gravity: 0,
      shape: 'spark',
      rotation: ang,
      vRot: 0.2,
    });
  }

  update(dtSec: number): void {
    if (this.shakeTime > 0) {
      this.shakeTime = Math.max(0, this.shakeTime - dtSec);
      if (this.shakeTime === 0) this.shakeIntensity = 0;
    }

    const scale = dtSec * 60;
    for (let i = this.particles.length - 1; i >= 0; i--) {
      const p = this.particles[i];
      p.life += dtSec;
      if (p.life >= p.maxLife) {
        this.particles.splice(i, 1);
        continue;
      }
      p.x += p.vx * scale;
      p.y += p.vy * scale;
      p.vy += p.gravity * scale;
      p.rotation += p.vRot * scale;
      p.alpha = 1 - p.life / p.maxLife;
    }

    for (let i = this.floatingTexts.length - 1; i >= 0; i--) {
      const ft = this.floatingTexts[i];
      ft.life += dtSec;
      if (ft.life >= ft.maxLife) {
        this.floatingTexts.splice(i, 1);
        continue;
      }
      ft.y -= 36 * dtSec;
    }

    for (let i = this.shockwaves.length - 1; i >= 0; i--) {
      const sw = this.shockwaves[i];
      sw.radius += (sw.maxRadius - sw.radius) * Math.min(1, dtSec * 12) + 90 * dtSec;
      sw.alpha = Math.max(0, 1 - sw.radius / sw.maxRadius);
      if (sw.radius >= sw.maxRadius) {
        this.shockwaves.splice(i, 1);
      }
    }
  }
}
