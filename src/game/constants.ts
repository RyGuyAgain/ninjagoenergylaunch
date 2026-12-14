import type { BlockMaterial, MonsterType, NinjaType, SpinjitzuMoveId } from './types';

export const WORLD_HEIGHT = 760;
export const GROUND_Y = 660;
export const GROUND_THICKNESS = 140;

export const LAUNCHER_X = 270;
export const LAUNCHER_Y = GROUND_Y - 128; // 532
export const MAX_PULL_RADIUS = 132;
export const MIN_PULL_RADIUS = 22;
export const LAUNCH_POWER = 0.185;

export const FIXED_DT = 1000 / 60;
export const GRAVITY_Y = 1.0;
export const GRAVITY_SCALE = 0.001;
export const PROJECTILE_AIR_FRICTION = 0.0025;

// Per-step gravity increment matching Matter.js default integration
export const GRAVITY_STEP = GRAVITY_Y * GRAVITY_SCALE * FIXED_DT * FIXED_DT;

export const SPAWN_GRACE_MS = 1100;
export const UNUSED_NINJA_BONUS = 10000;
export const MAX_FLIGHT_MS = 7800;
export const SETTLE_DURATION_MS = 950;
export const MAX_SETTLE_WAIT_MS = 3800;

export interface SpinjitzuMoveConfig {
  id: SpinjitzuMoveId;
  ninja: NinjaType;
  keyHint: string;
  name: string;
  shortName: string;
  bannerText: string;
  desc: string;
  color: string;
  secondaryColor: string;
}

export const SPINJITZU_MOVES: Record<SpinjitzuMoveId, SpinjitzuMoveConfig> = {
  'golden-pulse': {
    id: 'golden-pulse',
    ninja: 'golden-lloyd',
    keyHint: '1',
    name: 'Golden Spinjitzu Pulse',
    shortName: 'Golden Pulse',
    bannerText: 'GOLDEN SPINJITZU PULSE!',
    desc: 'Radial golden Source Energy shockwave that blasts towers & monsters apart!',
    color: '#FFD700',
    secondaryColor: '#22C55E',
  },
  'dragon-cyclone': {
    id: 'dragon-cyclone',
    ninja: 'golden-lloyd',
    keyHint: '2',
    name: 'Golden Dragon Tornado',
    shortName: 'Dragon Tornado',
    bannerText: 'DRAGON TORNADO!',
    desc: 'Transforms into a towering golden Spinjitzu cyclone that pulls & flings debris!',
    color: '#FACC15',
    secondaryColor: '#10B981',
  },
  'rising-dragon': {
    id: 'rising-dragon',
    ninja: 'golden-lloyd',
    keyHint: '3',
    name: 'Dragon Form Swoop',
    shortName: 'Dragon Swoop',
    bannerText: 'GOLDEN DRAGON FORM!!',
    desc: 'Transforms Lloyd into Golden Dragon Form & swoops straight at the nearest Elemental Monster!',
    color: '#FDE047',
    secondaryColor: '#22C55E',
  },
  'object-surge': {
    id: 'object-surge',
    ninja: 'arin',
    keyHint: '1',
    name: 'Object Spinjitzu Surge',
    shortName: 'Object Surge',
    bannerText: 'OBJECT SPINJITZU!',
    desc: 'Rockets forward & supercharges nearby blocks into spinning orange missiles!',
    color: '#FF7A00',
    secondaryColor: '#FACC15',
  },
  'tornado-whirl': {
    id: 'tornado-whirl',
    ninja: 'arin',
    keyHint: '2',
    name: 'Spinjitzu Cyclone Spin',
    shortName: 'Cyclone Spin',
    bannerText: 'SPINJITZU CYCLONE!',
    desc: 'Becomes a high-bounce orange & blue Spinjitzu tornado shredding everything nearby!',
    color: '#F97316',
    secondaryColor: '#2563EB',
  },
  'spinjitzu-scatter': {
    id: 'spinjitzu-scatter',
    ninja: 'arin',
    keyHint: '3',
    name: 'Golden Katana Burst',
    shortName: 'Katana Burst',
    bannerText: 'SPINJITZU KATANA BURST!',
    desc: 'Fires 3 spinning golden-orange Spinjitzu katana orbs in a wide fan!',
    color: '#FACC15',
    secondaryColor: '#2563EB',
  },
  'arin-dragon-swoop': {
    id: 'arin-dragon-swoop',
    ninja: 'arin',
    keyHint: '4',
    name: 'Dragon Form Swoop',
    shortName: 'Dragon Swoop',
    bannerText: 'RISING DRAGON FORM!!',
    desc: 'Transforms Arin into Dragon Form with crystal wings & swoops straight at bad guys!',
    color: '#FF7A00',
    secondaryColor: '#38BDF8',
  },
};

export interface NinjaConfig {
  type: NinjaType;
  name: string;
  title: string;
  moves: SpinjitzuMoveId[];
  radius: number;
  density: number;
  restitution: number;
  primaryColor: string;
  secondaryColor: string;
  tertiaryColor: string;
  glowColor: string;
  spriteKey: string;
  dragonSpriteKey: string;
}

export const NINJA_CONFIGS: Record<NinjaType, NinjaConfig> = {
  'golden-lloyd': {
    type: 'golden-lloyd',
    name: 'Golden Lloyd',
    title: 'Ultimate Spinjitzu Master',
    moves: ['golden-pulse', 'dragon-cyclone', 'rising-dragon'],
    radius: 26,
    density: 0.0040,
    restitution: 0.24,
    primaryColor: '#FFD700',
    secondaryColor: '#22C55E',
    tertiaryColor: '#FEF08A',
    glowColor: 'rgba(255, 215, 0, 0.72)',
    spriteKey: 'golden-lloyd',
    dragonSpriteKey: 'golden-lloyd-dragon',
  },
  arin: {
    type: 'arin',
    name: 'Arin',
    title: 'Master of Object Spinjitzu',
    moves: ['object-surge', 'tornado-whirl', 'spinjitzu-scatter', 'arin-dragon-swoop'],
    radius: 24,
    density: 0.0032,
    restitution: 0.28,
    primaryColor: '#FF7A00',
    secondaryColor: '#FACC15',
    tertiaryColor: '#2563EB',
    glowColor: 'rgba(255, 138, 0, 0.74)',
    spriteKey: 'arin',
    dragonSpriteKey: 'arin-dragon',
  },
};

export interface MonsterConfig {
  type: MonsterType;
  name: string;
  element: string;
  maxHp: number;
  radius: number;
  density: number;
  score: number;
  auraColor: string;
  accentColor: string;
  spriteKey: string;
}

export const MONSTER_CONFIGS: Record<MonsterType, MonsterConfig> = {
  fire: {
    type: 'fire',
    name: 'Fire Monster',
    element: 'Fire',
    maxHp: 56,
    radius: 25,
    density: 0.0022,
    score: 5000,
    auraColor: '#FF5722',
    accentColor: '#FDE047',
    spriteKey: 'monster-fire',
  },
  ice: {
    type: 'ice',
    name: 'Ice Monster',
    element: 'Ice',
    maxHp: 50,
    radius: 25,
    density: 0.0021,
    score: 5000,
    auraColor: '#38BDF8',
    accentColor: '#BAE6FD',
    spriteKey: 'monster-ice',
  },
  earth: {
    type: 'earth',
    name: 'Earth Monster',
    element: 'Earth',
    maxHp: 112,
    radius: 30,
    density: 0.0038,
    score: 7500,
    auraColor: '#EA580C',
    accentColor: '#78716C',
    spriteKey: 'monster-earth',
  },
  acid: {
    type: 'acid',
    name: 'Acid Monster',
    element: 'Acid',
    maxHp: 74,
    radius: 27,
    density: 0.0025,
    score: 6500,
    auraColor: '#A855F7',
    accentColor: '#A3E635',
    spriteKey: 'monster-acid',
  },
  mutation: {
    type: 'mutation',
    name: 'Mutation Monster',
    element: 'Corrupted Life',
    maxHp: 175,
    radius: 38,
    density: 0.0042,
    score: 12000,
    auraColor: '#84CC16',
    accentColor: '#9333EA',
    spriteKey: 'monster-mutation',
  },
};

export interface MaterialConfig {
  material: BlockMaterial;
  maxHp: number;
  density: number;
  friction: number;
  restitution: number;
  score: number;
  damageThreshold: number;
  fill: string;
  stroke: string;
  highlight: string;
  particleColor: string;
}

export const MATERIAL_CONFIGS: Record<BlockMaterial, MaterialConfig> = {
  wood: {
    material: 'wood',
    maxHp: 56,
    density: 0.0014,
    friction: 0.72,
    restitution: 0.05,
    score: 500,
    damageThreshold: 1.9,
    fill: '#B4692E',
    stroke: '#6D3912',
    highlight: '#DDA15E',
    particleColor: '#C97B3A',
  },
  glass: {
    material: 'glass',
    maxHp: 26,
    density: 0.0009,
    friction: 0.55,
    restitution: 0.06,
    score: 450,
    damageThreshold: 1.2,
    fill: 'rgba(125, 226, 255, 0.74)',
    stroke: '#0284C7',
    highlight: 'rgba(240, 249, 255, 0.9)',
    particleColor: '#7DD3FC',
  },
  stone: {
    material: 'stone',
    maxHp: 132,
    density: 0.0031,
    friction: 0.80,
    restitution: 0.04,
    score: 850,
    damageThreshold: 3.1,
    fill: '#788292',
    stroke: '#3F4856',
    highlight: '#A8B3C2',
    particleColor: '#94A3B8',
  },
  metal: {
    material: 'metal',
    maxHp: 245,
    density: 0.0048,
    friction: 0.78,
    restitution: 0.05,
    score: 1200,
    damageThreshold: 4.4,
    fill: '#475569',
    stroke: '#1E293B',
    highlight: '#94A3B8',
    particleColor: '#64748B',
  },
  tnt: {
    material: 'tnt',
    maxHp: 20,
    density: 0.0016,
    friction: 0.70,
    restitution: 0.06,
    score: 1500,
    damageThreshold: 1.4,
    fill: '#DC2626',
    stroke: '#7F1D1D',
    highlight: '#FACC15',
    particleColor: '#FF6B00',
  },
  candy: {
    material: 'candy',
    maxHp: 52,
    density: 0.0014,
    friction: 0.70,
    restitution: 0.06,
    score: 600,
    damageThreshold: 1.8,
    fill: '#EF4444',
    stroke: '#991B1B',
    highlight: '#FFFFFF',
    particleColor: '#FCA5A5',
  },
  iceblock: {
    material: 'iceblock',
    maxHp: 34,
    density: 0.0011,
    friction: 0.42,
    restitution: 0.06,
    score: 550,
    damageThreshold: 1.35,
    fill: 'rgba(186, 230, 253, 0.86)',
    stroke: '#0369A1',
    highlight: '#FFFFFF',
    particleColor: '#BAE6FD',
  },
  boulder: {
    material: 'boulder',
    maxHp: 420,
    density: 0.0046,
    friction: 0.55,
    restitution: 0.14,
    score: 1400,
    damageThreshold: 5.5,
    fill: '#64748B',
    stroke: '#334155',
    highlight: '#CBD5E1',
    particleColor: '#94A3B8',
  },
};
