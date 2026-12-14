export type SpriteKey =
  | 'golden-lloyd'
  | 'golden-lloyd-dragon'
  | 'arin'
  | 'arin-dragon'
  | 'monster-fire'
  | 'monster-ice'
  | 'monster-earth'
  | 'monster-acid'
  | 'monster-mutation'
  | 'launcher-spinner'
  | 'launcher-cannon'
  | 'launcher-catapult';

const SPRITE_PATHS: Record<SpriteKey, string> = {
  'golden-lloyd': './sprites/golden-lloyd.png',
  'golden-lloyd-dragon': './sprites/golden-lloyd-dragon.png',
  arin: './sprites/arin.png',
  'arin-dragon': './sprites/arin-dragon.png',
  'monster-fire': './sprites/monster-fire.png',
  'monster-ice': './sprites/monster-ice.png',
  'monster-earth': './sprites/monster-earth.png',
  'monster-acid': './sprites/monster-acid.png',
  'monster-mutation': './sprites/monster-mutation.png',
  'launcher-spinner': './sprites/launcher-spinner.png',
  'launcher-cannon': './sprites/launcher-cannon.png',
  'launcher-catapult': './sprites/launcher-catapult.png',
};

export class SpriteAtlas {
  private images = new Map<SpriteKey, HTMLImageElement>();
  private loaded = false;

  async loadAll(): Promise<void> {
    if (this.loaded) return;
    const entries = Object.entries(SPRITE_PATHS) as [SpriteKey, string][];
    await Promise.all(
      entries.map(
        ([key, src]) =>
          new Promise<void>((resolve) => {
            const img = new Image();
            img.onload = () => {
              this.images.set(key, img);
              resolve();
            };
            img.onerror = () => {
              console.warn(`Sprite failed to load: ${src}`);
              resolve();
            };
            img.src = src;
          })
      )
    );
    this.loaded = true;
  }

  get(key: string): HTMLImageElement | undefined {
    return this.images.get(key as SpriteKey);
  }
}
