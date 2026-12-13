import { WORLD_HEIGHT } from './constants';

export class Camera {
  x = 0;
  y = 0;
  zoom = 1;
  targetX = 0;
  targetZoom = 1;
  worldWidth = 2200;
  viewWidth = 1280;
  viewHeight = 720;
  manualOverride = false;

  resize(viewWidth: number, viewHeight: number): void {
    this.viewWidth = Math.max(320, viewWidth);
    this.viewHeight = Math.max(240, viewHeight);
    this.clamp();
  }

  getBaseScale(): number {
    return this.viewHeight / WORLD_HEIGHT;
  }

  getEffectiveScale(): number {
    return this.getBaseScale() * this.zoom;
  }

  getMinZoom(): number {
    const baseScale = this.getBaseScale();
    const fitAll = this.viewWidth / (this.worldWidth * baseScale);
    return Math.max(0.55, Math.min(0.82, fitAll));
  }

  getMaxZoom(): number {
    return 1.25;
  }

  setWorldWidth(width: number): void {
    this.worldWidth = width;
    this.clamp();
  }

  focusOn(worldX: number, desiredZoom?: number, instant = false): void {
    this.manualOverride = false;
    if (desiredZoom !== undefined) {
      this.targetZoom = Math.max(this.getMinZoom(), Math.min(this.getMaxZoom(), desiredZoom));
    }
    const scale = this.getBaseScale() * (instant ? this.targetZoom : this.zoom);
    const visibleW = this.viewWidth / scale;
    this.targetX = worldX - visibleW * 0.42;
    if (instant) {
      this.zoom = this.targetZoom;
      this.x = this.targetX;
      this.clamp();
    }
  }

  panByScreenDelta(dxScreen: number): void {
    this.manualOverride = true;
    const scale = this.getEffectiveScale();
    this.x -= dxScreen / scale;
    this.targetX = this.x;
    this.clamp();
  }

  zoomBy(factor: number): void {
    const prevScale = this.getEffectiveScale();
    const centerWorldX = this.x + this.viewWidth / (2 * prevScale);
    this.zoom = Math.max(this.getMinZoom(), Math.min(this.getMaxZoom(), this.zoom * factor));
    this.targetZoom = this.zoom;
    const nextScale = this.getEffectiveScale();
    this.x = centerWorldX - this.viewWidth / (2 * nextScale);
    this.targetX = this.x;
    this.clamp();
  }

  update(dtSec: number): void {
    const smooth = 1 - Math.exp(-dtSec * 6.5);
    this.zoom += (this.targetZoom - this.zoom) * smooth;
    if (!this.manualOverride) {
      this.x += (this.targetX - this.x) * smooth;
    }
    this.clamp();
  }

  clamp(): void {
    const scale = this.getEffectiveScale();
    const visibleW = this.viewWidth / scale;
    const visibleH = this.viewHeight / scale;
    const maxX = Math.max(0, this.worldWidth - visibleW);
    this.x = Math.max(0, Math.min(maxX, this.x));
    this.targetX = Math.max(0, Math.min(maxX, this.targetX));
    // Anchor bottom of world near bottom of viewport
    this.y = WORLD_HEIGHT - visibleH;
  }

  screenToWorld(sx: number, sy: number): { x: number; y: number } {
    const scale = this.getEffectiveScale();
    return {
      x: this.x + sx / scale,
      y: this.y + sy / scale,
    };
  }

  worldToScreen(wx: number, wy: number): { x: number; y: number } {
    const scale = this.getEffectiveScale();
    return {
      x: (wx - this.x) * scale,
      y: (wy - this.y) * scale,
    };
  }
}
