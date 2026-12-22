/**
 * black-ink-sacred
 * DnD encre : églises de bois à têtes de dragon ou de chaume, temples de pierre brute et de bardeaux.
 */
import {
  apse,
  block,
  brazier,
  buttresses,
  colonnade,
  columns,
  dragonHead,
  onBothSides,
  QUARTER_TURN,
  roof,
  roundPlatform,
  spire,
  standingStone,
  stoneCircle,
  templePlatform,
  transept,
} from '../sacred-builders.js';
import type { Covering, SacredModels, SacredPart } from '../sacred-parts.js';

const SHINGLES: Covering = { texture: 'shingles', color: '#c0a67c' };
const DARK_SHINGLES: Covering = { texture: 'shingles', color: '#b0936a' };
const THATCH: Covering = { texture: 'thatch', color: '#dcc591' };
const STONE: Covering = { texture: 'stoneSlabs', color: '#bdb6a8' };
const TILE: Covering = { texture: 'tiles', color: '#c08e68' };

/** Deux toits l'un sur l'autre, comme les vieilles églises de Norvège. */
const STAVE_CHURCH: SacredPart[] = [
  apse(26, 0, 7, 7, DARK_SHINGLES),
  roof(4.4, 0, 47.2, 17, DARK_SHINGLES, { gableStyle: 'crossedBeams' }),
  ...transept(12, 17, 17.8, 14, DARK_SHINGLES, 'crossedBeams'),
  roof(4, 0, 38, 10, SHINGLES, { rise: 2.4 }),
  ...transept(12, 10, 14.4, 9, SHINGLES),
  dragonHead(-15.4, 0, Math.PI),
  dragonHead(23.4, 0, 0),
  dragonHead(12, 14.6, QUARTER_TURN),
  dragonHead(12, -14.6, -QUARTER_TURN),
  spire(12, 0, 5.2, 4, DARK_SHINGLES, { rise: 2.6, tip: 1 }),
  spire(12, 0, 2.9, 4, SHINGLES, { rise: 2, crossSize: 2 }),
];

const THATCHED_CHURCH: SacredPart[] = [
  apse(25, 0, 7.4, 7, THATCH),
  roof(4.7, 0, 42, 16, THATCH),
  ...transept(12, 16, 18.6, 13, THATCH),
  block(-21.4, 0, 14.4, 14.4, { rise: 5, border: 1.4 }),
  spire(-21.4, 0, 5.2, 4, SHINGLES, { rise: 1.6, tip: 7, crossSize: 2.7 }),
];

const ROUND_TOWER_CHURCH: SacredPart[] = [
  apse(27, 0, 7, 3, TILE),
  buttresses(onBothSides([-8, -2, 4, 22], 8.3)),
  roof(5, 0, 44, 15, TILE, { gableStyle: 'crossedBeams' }),
  ...transept(12, 15, 15.9, 11, SHINGLES, 'crossedBeams'),
  roundPlatform(-21, 0, 7.5, 1, { rise: 5 }),
  spire(-21, 0, 5.7, 12, STONE, { rise: 1.6, tip: 7, crossSize: 2.7 }),
];

const STONE_CIRCLE: SacredPart[] = [
  roundPlatform(0, 0, 11.5, 2, { rise: 1 }),
  ...stoneCircle(12, 19.6, 13.6),
  standingStone(0, 0, 9, 5, 0.1, 2),
  brazier(-6.6, -4.6, 1.4),
  brazier(6.6, 4.6, 1.4),
];

const TIERED_TEMPLE: SacredPart[] = [
  templePlatform(2),
  columns(colonnade(39, 25, 6, 4), 1.1, true),
  roof(0, 0, 37, 24, DARK_SHINGLES, { start: 'hip', end: 'hip' }),
  roof(0, 0, 25, 15, SHINGLES, { start: 'hip', end: 'hip' }),
  roof(0, 0, 14, 7.6, DARK_SHINGLES, { gableStyle: 'crossedBeams' }),
  dragonHead(-7.6, 0, Math.PI),
  dragonHead(7.6, 0, 0),
];

const OPEN_AIR_TEMPLE: SacredPart[] = [
  templePlatform(),
  columns(colonnade(37, 23, 7, 4), 1.5),
  roof(0, -7.2, 33, 6.6, STONE),
  roof(0, 7.2, 33, 6.6, STONE),
  roof(13.4, 0, 21, 6.6, STONE, { angle: QUARTER_TURN }),
  roof(-13.4, 0, 21, 6.6, STONE, { angle: QUARTER_TURN }),
  brazier(0, 0, 2.2),
];

/** En bois debout, en chaume, à tour ronde ; cercle de pierres, toits étagés, à ciel ouvert. */
export const BLACK_INK_SACRED: SacredModels = {
  eglise: [STAVE_CHURCH, THATCHED_CHURCH, ROUND_TOWER_CHURCH],
  temple: [STONE_CIRCLE, TIERED_TEMPLE, OPEN_AIR_TEMPLE],
};
