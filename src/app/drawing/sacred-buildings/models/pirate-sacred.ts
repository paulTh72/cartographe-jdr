/**
 * pirate-sacred
 * Pirate : chapelles de fortune en planches, en palmes ou sous une coque retournée, temples des îles et du dieu des mers.
 */
import { barrel, crate, patch, yard } from '../../city-houses/house-parts.js';
import { roundPoints } from '../../city-houses/house-pen.js';
import {
  apse,
  bell,
  block,
  borrowed,
  brazier,
  columns,
  cross,
  entranceStairs,
  hullRoof,
  onBothSides,
  pool,
  roof,
  roundPlatform,
  spire,
  totems,
  transept,
  transeptArm,
} from '../sacred-builders.js';
import type { Covering, SacredModels, SacredPart } from '../sacred-parts.js';

const PLANKS: Covering = { texture: 'planks', color: '#b3834f' };
const DARK_PLANKS: Covering = { texture: 'planks', color: '#a27042' };
const PALMS: Covering = { texture: 'palms', color: '#c9ab63' };
const TILE: Covering = { texture: 'tiles', color: '#b56c42' };

const HULL_CHAPEL: SacredPart[] = [
  borrowed(yard('deck', 12, 0, 15, 36)),
  borrowed(barrel(8, 14)),
  borrowed(barrel(10.6, 14.6, 0.95)),
  borrowed(crate(15.6, -13.6)),
  hullRoof(6, 0, 56, 17.6, PLANKS.color),
  spire(-14, 0, 3.7, 4, DARK_PLANKS, { rise: 4, crossSize: 2.4 }),
];

const BELL_GABLE_MISSION: SacredPart[] = [
  apse(26, 0, 7, 5, TILE),
  roof(5.5, 0, 42, 15.4, TILE),
  ...transept(12, 15.4, 18.6, 13, TILE),
  borrowed(patch(-4, -3.8)),
  borrowed(patch(22, 3.8, 3.6, -0.12)),
  block(-16.4, 0, 6, 17, { rise: 5, border: 0.9 }),
  bell(-16.4, -4.8, 1.4),
  bell(-16.4, 4.8, 1.4),
  cross(-16.4, 0, 2.4),
];

const PLANK_CHURCH: SacredPart[] = [
  borrowed(yard('deck', 12, 14.2, 14.6, 9)),
  roof(5, 0, 46, 16, PLANKS),
  transeptArm(12, -1, 15, 18.5, 13, DARK_PLANKS),
  borrowed(yard('awning', 13.4, 12.6, 10, 7)),
  borrowed(barrel(6.8, 15.6)),
  borrowed(patch(-6, 4.2)),
  borrowed(patch(20, -4.2, 4, -0.1)),
  borrowed(yard('deck', -22, 0, 13, 13)),
  spire(-22, 0, 5.4, 4, PALMS, { rise: 5, tip: 4, crossSize: 2.8 }),
  cross(12, 0, 2),
];

const STEP_PYRAMID: SacredPart[] = [
  block(0, 0, 46, 32),
  block(1.5, 0, 36, 25, { rise: 2.6 }),
  block(3, 0, 26, 18, { rise: 2.6 }),
  block(4.5, 0, 16, 11.4, { rise: 2.6, border: 1 }),
  entranceStairs(-13.2, 19.6, 7),
  brazier(4.5, 0, 2.7),
  ...totems(onBothSides([-19.4], 7.4)),
];

const TOTEM_HOUSE: SacredPart[] = [
  borrowed(yard('deck', 0, 0, 45, 31)),
  roof(2, 0, 34, 23, PALMS, { start: 'hip', end: 'hip' }),
  roof(2, 0, 18, 10, PALMS, { start: 'hip', end: 'hip' }),
  ...totems([...onBothSides([-19], 12), ...onBothSides([-19], 4.4)]),
  brazier(-19.4, 0, 1.5),
];

const SEA_GOD_ALTAR: SacredPart[] = [
  roundPlatform(0, 0, 15.8, 2),
  borrowed(yard('deck', -18, 0, 9, 8)),
  pool(0, 0, 21.2, 21.2, true),
  columns(roundPoints(0, 0, 12.2, 9), 1.2),
  spire(0, 0, 6.4, 12, PALMS, { rise: 3.4, tip: 2 }),
  ...totems(onBothSides([18.6, -18.6], 9.6)),
];

/** Coque retournée, mission à fronton, planches et palmes ; pyramide, case aux totems, autel du dieu des mers. */
export const PIRATE_SACRED: SacredModels = {
  eglise: [HULL_CHAPEL, BELL_GABLE_MISSION, PLANK_CHURCH],
  temple: [STEP_PYRAMID, TOTEM_HOUSE, SEA_GOD_ALTAR],
};
