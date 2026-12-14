export type NinjaType = 'golden-lloyd' | 'arin';

export type SpinjitzuMoveId =
  | 'golden-pulse'
  | 'dragon-cyclone'
  | 'rising-dragon'
  | 'object-surge'
  | 'tornado-whirl'
  | 'spinjitzu-scatter'
  | 'arin-dragon-swoop';

export type MonsterType = 'fire' | 'ice' | 'earth' | 'acid' | 'mutation';

export type BlockMaterial =
  | 'wood'
  | 'glass'
  | 'stone'
  | 'metal'
  | 'tnt'
  | 'candy'
  | 'iceblock'
  | 'boulder';

export type LauncherStyle = 'spinner' | 'cannon' | 'catapult';

export type RealmTheme =
  | 'monastery'
  | 'caves'
  | 'swamp'
  | 'volcano'
  | 'fortress'
  | 'christmas';

export interface BlockSpec {
  x: number; // center x in world coordinates
  y: number; // center y in world coordinates (GROUND_Y = 660)
  w: number;
  h: number;
  material: BlockMaterial;
  angle?: number; // radians
  shape?: 'rect' | 'circle';
  static?: boolean; // indestructible terrain/pedestal platform
}

export interface MonsterSpec {
  x: number;
  y: number;
  type: MonsterType;
  santaHat?: boolean;
}

export interface PlatformSpec {
  x: number;
  y: number;
  w: number;
  h: number;
  style?: 'stone' | 'wood' | 'snow';
}

export interface LevelDef {
  id: number;
  name: string;
  subtitle: string;
  theme: RealmTheme;
  launcher: LauncherStyle;
  worldWidth: number;
  ninjas: NinjaType[];
  blocks: BlockSpec[];
  monsters: MonsterSpec[];
  platforms?: PlatformSpec[];
  starThresholds: [number, number, number];
  tip?: string;
}

export interface LevelProgress {
  stars: number; // 0..3
  highScore: number;
  completed: boolean;
}

export type SaveData = Record<number, LevelProgress>;

export type GamePhase =
  | 'menu'
  | 'level-select'
  | 'intro-pan'
  | 'aiming'
  | 'flying'
  | 'settling'
  | 'victory'
  | 'defeat';

export interface FloatingText {
  x: number;
  y: number;
  text: string;
  color: string;
  scale: number;
  life: number;
  maxLife: number;
}

export interface Particle {
  x: number;
  y: number;
  vx: number;
  vy: number;
  size: number;
  color: string;
  alpha: number;
  life: number;
  maxLife: number;
  gravity: number;
  shape: 'circle' | 'rect' | 'star' | 'ring' | 'spark' | 'snow';
  rotation: number;
  vRot: number;
}

export interface TrailPoint {
  x: number;
  y: number;
  r: number;
  color: string;
  isAbility?: boolean;
}

export interface ShockwaveRing {
  x: number;
  y: number;
  radius: number;
  maxRadius: number;
  color: string;
  secondaryColor: string;
  alpha: number;
  lineWidth: number;
}
