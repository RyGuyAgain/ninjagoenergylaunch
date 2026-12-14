import { GROUND_Y, MONSTER_CONFIGS } from '../game/constants';
import type {
  BlockMaterial,
  BlockSpec,
  LevelDef,
  MonsterSpec,
  MonsterType,
  PlatformSpec,
} from '../game/types';

// Exact flush-stacking geometry helpers so towers spawn with zero overlap/jitter
function pillar(
  x: number,
  baseY: number,
  h: number,
  material: BlockMaterial,
  w = 22
): BlockSpec {
  return { x, y: baseY - h / 2, w, h, material };
}

function beam(
  x: number,
  baseY: number,
  w: number,
  material: BlockMaterial,
  h = 22
): BlockSpec {
  return { x, y: baseY - h / 2, w, h, material };
}

function crate(
  x: number,
  baseY: number,
  size: number,
  material: BlockMaterial
): BlockSpec {
  return { x, y: baseY - size / 2, w: size, h: size, material };
}

function boulder(x: number, baseY: number, diameter = 52): BlockSpec {
  return {
    x,
    y: baseY - diameter / 2,
    w: diameter,
    h: diameter,
    material: 'boulder',
    shape: 'circle',
  };
}

function monster(
  x: number,
  baseY: number,
  type: MonsterType,
  santaHat?: boolean
): MonsterSpec {
  const r = MONSTER_CONFIGS[type].radius;
  return { x, y: baseY - r, type, santaHat };
}

interface BayResult {
  blocks: BlockSpec[];
  topY: number;
}

function bay(
  cx: number,
  baseY: number,
  span: number,
  pillarH: number,
  pillarMat: BlockMaterial,
  roofMat: BlockMaterial,
  pillarW = 22,
  beamH = 22
): BayResult {
  const halfOffset = span / 2 - pillarW / 2 - 4;
  const blocks: BlockSpec[] = [
    pillar(cx - halfOffset, baseY, pillarH, pillarMat, pillarW),
    pillar(cx + halfOffset, baseY, pillarH, pillarMat, pillarW),
    beam(cx, baseY - pillarH, span, roofMat, beamH),
  ];
  return { blocks, topY: baseY - pillarH - beamH };
}

function platformTop(p: PlatformSpec): number {
  return p.y - p.h / 2;
}

// ---------- LEVEL 1: Monastery Courtyard ----------
function buildLevel1(): LevelDef {
  const blocks: BlockSpec[] = [];
  const monsters: MonsterSpec[] = [];

  const f1 = bay(1160, GROUND_Y, 190, 110, 'wood', 'wood');
  blocks.push(...f1.blocks);
  monsters.push(monster(1160, GROUND_Y, 'fire'));

  const f2 = bay(1160, f1.topY, 150, 96, 'glass', 'wood');
  blocks.push(...f2.blocks);
  monsters.push(monster(1160, f1.topY, 'ice'));

  // Pagoda finial cap
  blocks.push(beam(1160, f2.topY, 96, 'wood', 18));

  // Side watchpost
  const side = bay(1400, GROUND_Y, 140, 100, 'wood', 'glass');
  blocks.push(...side.blocks);
  monsters.push(monster(1400, GROUND_Y, 'fire'));

  return {
    id: 1,
    name: 'Monastery Courtyard',
    subtitle: 'Golden Power Awakens',
    theme: 'monastery',
    launcher: 'spinner',
    worldWidth: 1950,
    ninjas: ['golden-lloyd', 'arin', 'golden-lloyd'],
    blocks,
    monsters,
    starThresholds: [18000, 29000, 38000],
    tip: 'Drag the Dragon Launcher to aim! Tap or press SPACE mid-flight for Golden Lloyd’s Spinjitzu Pulse!',
  };
}

// ---------- LEVEL 2: Arin's Object Spinjitzu ----------
function buildLevel2(): LevelDef {
  const blocks: BlockSpec[] = [];
  const monsters: MonsterSpec[] = [];

  // Loose wooden stack right in front — ideal ammo for Arin's Object Spinjitzu Surge!
  blocks.push(crate(940, GROUND_Y, 44, 'wood'));
  blocks.push(crate(940, GROUND_Y - 44, 44, 'wood'));
  blocks.push(crate(940, GROUND_Y - 88, 44, 'glass'));
  blocks.push(crate(992, GROUND_Y, 44, 'wood'));
  blocks.push(crate(992, GROUND_Y - 44, 44, 'glass'));

  // Main twin-tier pagoda behind it
  const left = bay(1200, GROUND_Y, 160, 108, 'wood', 'wood');
  const right = bay(1380, GROUND_Y, 160, 108, 'wood', 'wood');
  blocks.push(...left.blocks, ...right.blocks);
  monsters.push(monster(1200, GROUND_Y, 'ice'));
  monsters.push(monster(1380, GROUND_Y, 'fire'));

  const top = bay(1290, left.topY, 190, 98, 'glass', 'wood');
  blocks.push(...top.blocks);
  monsters.push(monster(1290, left.topY, 'ice'));
  blocks.push(crate(1290, top.topY, 42, 'wood'));

  return {
    id: 2,
    name: "Arin's Training Yard",
    subtitle: 'Object Spinjitzu Surge',
    theme: 'monastery',
    launcher: 'cannon',
    worldWidth: 2000,
    ninjas: ['arin', 'arin', 'golden-lloyd'],
    blocks,
    monsters,
    starThresholds: [22000, 34000, 44000],
    tip: 'Tap mid-air as Arin near loose crates to supercharge and fling them into the fortress!',
  };
}

// ---------- LEVEL 3: Crystal Caves of Despair ----------
function buildLevel3(): LevelDef {
  const blocks: BlockSpec[] = [];
  const monsters: MonsterSpec[] = [];

  const left = bay(1090, GROUND_Y, 180, 118, 'glass', 'stone');
  const mid = bay(1285, GROUND_Y, 195, 118, 'wood', 'wood');
  const right = bay(1480, GROUND_Y, 180, 118, 'glass', 'stone');
  blocks.push(...left.blocks, ...mid.blocks, ...right.blocks);

  monsters.push(monster(1090, GROUND_Y, 'ice'));
  // Explosive Dragon-Fire Keg right in the middle bay!
  blocks.push(crate(1285, GROUND_Y, 48, 'tnt'));
  monsters.push(monster(1480, GROUND_Y, 'fire'));

  // Upper crystal bridge squarely supported on mid's 195px roof
  const upper = bay(1285, mid.topY, 175, 102, 'glass', 'wood');
  blocks.push(...upper.blocks);
  monsters.push(monster(1285, mid.topY, 'earth'));
  monsters.push(monster(1090, left.topY, 'ice'));

  return {
    id: 3,
    name: 'Crystal Caves',
    subtitle: 'Volatile Source Shards',
    theme: 'caves',
    launcher: 'catapult',
    worldWidth: 2100,
    ninjas: ['arin', 'golden-lloyd', 'arin', 'golden-lloyd'],
    blocks,
    monsters,
    starThresholds: [28000, 42000, 54000],
    tip: 'Hit the red Dragon-Fire Keg in the center to trigger a chain-reaction cave-in!',
  };
}

// ---------- LEVEL 4: Stag-Horn Bastion ----------
function buildLevel4(): LevelDef {
  const blocks: BlockSpec[] = [];
  const monsters: MonsterSpec[] = [];

  const ledge: PlatformSpec = { x: 1020, y: 455, w: 170, h: 28, style: 'stone' };
  const ledgeTop = platformTop(ledge);

  // Rolling temple boulder poised on the ledge behind a fragile glass stopper
  blocks.push(boulder(985, ledgeTop, 54));
  blocks.push(pillar(1062, ledgeTop, 62, 'glass', 18));

  // Heavy Earth Monster stone bastion below (adjacent roofs supporting upper bridge)
  const b1 = bay(1250, GROUND_Y, 192, 116, 'stone', 'stone', 24, 24);
  const b2 = bay(1450, GROUND_Y, 192, 116, 'stone', 'wood', 24, 24);
  blocks.push(...b1.blocks, ...b2.blocks);
  monsters.push(monster(1250, GROUND_Y, 'earth'));
  monsters.push(monster(1450, GROUND_Y, 'earth'));

  // Connecting deck beam across b1 and b2 so the upper Fire Monster stands on solid stone
  blocks.push(beam(1350, b1.topY, 210, 'wood', 20));
  const deckTop = b1.topY - 20;

  const roof = bay(1350, deckTop, 185, 100, 'wood', 'stone');
  blocks.push(...roof.blocks);
  monsters.push(monster(1350, deckTop, 'fire'));
  blocks.push(crate(1475, b2.topY, 46, 'tnt'));

  return {
    id: 4,
    name: 'Stag-Horn Bastion',
    subtitle: 'Crushing Earth Monsters',
    theme: 'caves',
    launcher: 'spinner',
    worldWidth: 2150,
    ninjas: ['golden-lloyd', 'arin', 'golden-lloyd', 'arin'],
    blocks,
    monsters,
    platforms: [ledge],
    starThresholds: [30000, 45000, 58000],
    tip: 'Earth Monsters are heavily armored—drop the stone boulder or detonate the rooftop Fire Keg!',
  };
}

// ---------- LEVEL 5: Toxic Swamp Sanctum ----------
function buildLevel5(): LevelDef {
  const blocks: BlockSpec[] = [];
  const monsters: MonsterSpec[] = [];

  // Stilt village built over sturdy timber pilings
  const s1 = bay(1060, GROUND_Y, 175, 124, 'wood', 'wood');
  const s2 = bay(1250, GROUND_Y, 185, 124, 'wood', 'wood');
  const s3 = bay(1440, GROUND_Y, 175, 124, 'wood', 'wood');
  blocks.push(...s1.blocks, ...s2.blocks, ...s3.blocks);

  // TNT hidden under the center deck
  blocks.push(crate(1250, GROUND_Y, 48, 'tnt'));
  monsters.push(monster(1060, GROUND_Y, 'acid'));
  monsters.push(monster(1440, GROUND_Y, 'acid'));

  // Upper sanctum squarely centered on s1 and s3 roofs
  const top1 = bay(1060, s1.topY, 150, 96, 'wood', 'wood');
  const top2 = bay(1440, s3.topY, 150, 96, 'wood', 'wood');
  blocks.push(...top1.blocks, ...top2.blocks);
  monsters.push(monster(1060, s1.topY, 'acid'));
  monsters.push(monster(1440, s3.topY, 'ice'));

  // Center crystal shrine on s2 roof
  const midTop = bay(1250, s2.topY, 155, 96, 'glass', 'wood');
  blocks.push(...midTop.blocks);
  blocks.push(crate(1250, midTop.topY, 42, 'glass'));

  return {
    id: 5,
    name: 'Toxic Swamp Sanctum',
    subtitle: 'Acid Monsters Rising',
    theme: 'swamp',
    launcher: 'cannon',
    worldWidth: 2150,
    ninjas: ['arin', 'golden-lloyd', 'arin', 'golden-lloyd'],
    blocks,
    monsters,
    starThresholds: [32000, 47000, 60000],
    tip: 'Aim low into the timber stilts or blast the center keg to sink the entire swamp deck!',
  };
}

// ---------- LEVEL 6: Domino Pagoda Row ----------
function buildLevel6(): LevelDef {
  const blocks: BlockSpec[] = [];
  const monsters: MonsterSpec[] = [];

  const xs = [1010, 1215, 1420, 1625];
  const types: MonsterType[] = ['fire', 'ice', 'acid', 'fire'];

  xs.forEach((cx, i) => {
    const f1 = bay(cx, GROUND_Y, 148, 110, 'wood', 'wood', 22, 20);
    const f2 = bay(cx, f1.topY, 130, 98, 'wood', 'wood', 20, 20);
    blocks.push(...f1.blocks, ...f2.blocks);
    monsters.push(monster(cx, GROUND_Y, types[i]));
    if (i === 1) {
      blocks.push(crate(cx, f1.topY, 44, 'tnt'));
      blocks.push(crate(cx, f2.topY, 40, 'glass'));
    } else if (i === 2) {
      monsters.push(monster(cx, f1.topY, 'acid'));
      blocks.push(beam(cx, f2.topY, 94, 'wood', 18));
    } else {
      const topCap = bay(cx, f2.topY, 102, 74, 'wood', 'wood', 18, 18);
      blocks.push(...topCap.blocks);
      blocks.push(crate(cx, f2.topY, 36, 'glass'));
    }
  });

  return {
    id: 6,
    name: 'Domino Pagoda Row',
    subtitle: 'Chain Reaction Mastery',
    theme: 'monastery',
    launcher: 'catapult',
    worldWidth: 2250,
    ninjas: ['arin', 'arin', 'golden-lloyd', 'arin'],
    blocks,
    monsters,
    starThresholds: [38000, 54000, 68000],
    tip: 'Topple the first tower cleanly to the right to start a giant pagoda domino cascade!',
  };
}

// ---------- LEVEL 7: Volcanic Rift Foundry ----------
function buildLevel7(): LevelDef {
  const blocks: BlockSpec[] = [];
  const monsters: MonsterSpec[] = [];

  const upperDeck: PlatformSpec = { x: 1480, y: 440, w: 340, h: 32, style: 'stone' };
  const deckTop = platformTop(upperDeck);

  // Lower magma bunker
  const low1 = bay(1090, GROUND_Y, 185, 118, 'stone', 'metal', 24, 22);
  blocks.push(...low1.blocks);
  monsters.push(monster(1090, GROUND_Y, 'earth'));
  blocks.push(crate(1090, low1.topY, 48, 'tnt'));

  // Lower bunker under platform
  const low2 = bay(1480, GROUND_Y, 210, 116, 'stone', 'wood', 24, 22);
  blocks.push(...low2.blocks);
  monsters.push(monster(1445, GROUND_Y, 'fire'));
  blocks.push(crate(1520, GROUND_Y, 46, 'tnt'));

  // Upper volcanic foundry on raised platform
  const hi1 = bay(1400, deckTop, 145, 102, 'wood', 'stone');
  const hi2 = bay(1560, deckTop, 145, 102, 'stone', 'stone');
  blocks.push(...hi1.blocks, ...hi2.blocks);
  monsters.push(monster(1400, deckTop, 'fire'));
  monsters.push(monster(1560, deckTop, 'earth'));
  blocks.push(beam(1480, hi1.topY, 220, 'metal', 20));

  return {
    id: 7,
    name: 'Volcanic Rift Foundry',
    subtitle: 'Molten Metal Defenses',
    theme: 'volcano',
    launcher: 'spinner',
    worldWidth: 2250,
    ninjas: ['golden-lloyd', 'arin', 'golden-lloyd', 'arin'],
    blocks,
    monsters,
    platforms: [upperDeck],
    starThresholds: [36000, 52000, 66000],
    tip: 'Metal girders resist direct hits—blast the Fire Kegs or dive Golden Lloyd beneath the overhang!',
  };
}

// ---------- LEVEL 8: Rise of the Mutation (First Boss!) ----------
function buildLevel8(): LevelDef {
  const blocks: BlockSpec[] = [];
  const monsters: MonsterSpec[] = [];

  // Flanking Acid guards
  const left = bay(1040, GROUND_Y, 160, 118, 'wood', 'stone');
  const right = bay(1560, GROUND_Y, 160, 118, 'wood', 'stone');
  blocks.push(...left.blocks, ...right.blocks);
  monsters.push(monster(1040, GROUND_Y, 'acid'));
  monsters.push(monster(1560, GROUND_Y, 'acid'));
  blocks.push(crate(1040, left.topY, 46, 'tnt'));

  // Central Mutation Boss Shrine
  const shrine = bay(1300, GROUND_Y, 240, 128, 'stone', 'stone', 26, 24);
  blocks.push(...shrine.blocks);
  monsters.push(monster(1300, GROUND_Y, 'earth'));

  // Boss throne room on top
  const throne = bay(1300, shrine.topY, 200, 124, 'wood', 'stone', 22, 22);
  blocks.push(...throne.blocks);
  monsters.push(monster(1300, shrine.topY, 'mutation'));
  blocks.push(crate(1560, right.topY, 46, 'tnt'));

  return {
    id: 8,
    name: 'Rise of the Mutation',
    subtitle: 'Corrupted Life Boss',
    theme: 'swamp',
    launcher: 'cannon',
    worldWidth: 2250,
    ninjas: ['golden-lloyd', 'arin', 'golden-lloyd', 'arin', 'golden-lloyd'],
    blocks,
    monsters,
    starThresholds: [42000, 60000, 76000],
    tip: 'The Mutation Monster Boss has huge HP! Unleash Golden Lloyd’s Spinjitzu Pulse right beside its throne!',
  };
}

// ---------- LEVEL 9: Dark Fortress Citadel ----------
function buildLevel9(): LevelDef {
  const blocks: BlockSpec[] = [];
  const monsters: MonsterSpec[] = [];

  const leftWing: PlatformSpec = { x: 1030, y: 470, w: 190, h: 28, style: 'stone' };
  const wingTop = platformTop(leftWing);

  // Left aerial sniper tower with boulder
  const wingBay = bay(1030, wingTop, 150, 96, 'glass', 'stone');
  blocks.push(...wingBay.blocks);
  monsters.push(monster(1030, wingTop, 'ice'));
  blocks.push(boulder(1030, wingBay.topY, 50));

  // Front gatehouse
  const gate = bay(1240, GROUND_Y, 170, 124, 'stone', 'metal', 24, 22);
  blocks.push(...gate.blocks);
  monsters.push(monster(1240, GROUND_Y, 'earth'));
  blocks.push(crate(1240, gate.topY, 46, 'tnt'));

  // Citadel Grand Keep
  const keep1 = bay(1480, GROUND_Y, 220, 128, 'stone', 'stone', 26, 24);
  const keep2 = bay(1710, GROUND_Y, 165, 128, 'stone', 'stone', 24, 24);
  blocks.push(...keep1.blocks, ...keep2.blocks);
  monsters.push(monster(1480, GROUND_Y, 'fire'));
  monsters.push(monster(1710, GROUND_Y, 'earth'));

  // Boss Keep Upper Tier
  const bossRoom = bay(1545, keep1.topY, 240, 126, 'wood', 'metal', 24, 22);
  blocks.push(...bossRoom.blocks);
  monsters.push(monster(1545, keep1.topY, 'mutation'));
  blocks.push(crate(1710, keep2.topY, 46, 'tnt'));

  return {
    id: 9,
    name: 'Dark Fortress Citadel',
    subtitle: 'Elemental Chaos Finale',
    theme: 'fortress',
    launcher: 'catapult',
    worldWidth: 2400,
    ninjas: ['golden-lloyd', 'arin', 'golden-lloyd', 'arin', 'golden-lloyd'],
    blocks,
    monsters,
    platforms: [leftWing],
    starThresholds: [50000, 70000, 88000],
    tip: 'Break the wing tower to drop the boulder, then storm the Citadel Keep with Golden Pulse!',
  };
}

// ---------- LEVEL 10: CHRISTMAS SPECIAL — Festive Monastery Siege ----------
function buildLevel10(): LevelDef {
  const blocks: BlockSpec[] = [];
  const monsters: MonsterSpec[] = [];

  // Snowy hillside ledge with a GIANT ROLLING SNOWBALL!
  const snowHill: PlatformSpec = { x: 980, y: 458, w: 185, h: 30, style: 'snow' };
  const hillTop = platformTop(snowHill);
  blocks.push(boulder(945, hillTop, 56)); // rendered as a Giant Snowball in Christmas theme!
  blocks.push(pillar(1025, hillTop, 64, 'iceblock', 18));

  // Candy Cane & Ice Brick Winter Lodge — Left Wing
  const wLeft = bay(1195, GROUND_Y, 175, 120, 'candy', 'wood', 22, 22);
  blocks.push(...wLeft.blocks);
  monsters.push(monster(1195, GROUND_Y, 'ice', true));
  // Explosive Wrapped Christmas Gift (TNT)!
  blocks.push(crate(1195, wLeft.topY, 48, 'tnt'));

  // Grand Festive Center Hall (Candy Cane pillars + Frosted Ice arches)
  const hall = bay(1415, GROUND_Y, 220, 126, 'candy', 'wood', 24, 24);
  blocks.push(...hall.blocks);
  monsters.push(monster(1375, GROUND_Y, 'fire', true));
  monsters.push(monster(1455, GROUND_Y, 'acid', true));

  // Right Gingerbread & Ice Annex
  const wRight = bay(1635, GROUND_Y, 175, 120, 'iceblock', 'candy', 22, 22);
  blocks.push(...wRight.blocks);
  monsters.push(monster(1635, GROUND_Y, 'earth', true));
  blocks.push(crate(1635, wRight.topY, 48, 'tnt'));

  // Second Story Christmas Tree Pagoda with Santa-Hatted Mutation Boss!
  const treeBase = bay(1415, hall.topY, 200, 124, 'candy', 'iceblock', 22, 22);
  blocks.push(...treeBase.blocks);
  monsters.push(monster(1415, hall.topY, 'mutation', true));

  // Festive tree steeple cap
  const steeple = bay(1415, treeBase.topY, 120, 74, 'iceblock', 'candy', 18, 18);
  blocks.push(...steeple.blocks);
  blocks.push(crate(1415, steeple.topY, 38, 'tnt'));

  return {
    id: 10,
    name: 'Monastery Christmas Siege',
    subtitle: 'Festive Holiday Special',
    theme: 'christmas',
    launcher: 'spinner',
    worldWidth: 2350,
    ninjas: ['golden-lloyd', 'arin', 'golden-lloyd', 'arin', 'golden-lloyd'],
    blocks,
    monsters,
    platforms: [snowHill],
    starThresholds: [54000, 74000, 94000],
    tip: 'Happy Holidays! Unleash the Giant Snowball & detonate the wrapped Gift Bombs to save Christmas!',
  };
}

export const LEVELS: LevelDef[] = [
  buildLevel1(),
  buildLevel2(),
  buildLevel3(),
  buildLevel4(),
  buildLevel5(),
  buildLevel6(),
  buildLevel7(),
  buildLevel8(),
  buildLevel9(),
  buildLevel10(),
];
