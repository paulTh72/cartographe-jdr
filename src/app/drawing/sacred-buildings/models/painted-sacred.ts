/**
 * painted-sacred
 * DnD peint : toits vifs, coupoles dorées et grands feux sacrés.
 */
import { roundPoints } from '../../city-houses/house-pen.js';
import {
  apse,
  block,
  brazier,
  buttresses,
  colonnade,
  columns,
  cross,
  dome,
  entranceStairs,
  onBothSides,
  roof,
  roundPlatform,
  spire,
  templePlatform,
  transept,
} from '../sacred-builders.js';
import type { Covering, SacredModels, SacredPart } from '../sacred-parts.js';

const BLUE: Covering = { texture: 'paintedTiles', color: '#4d6fa6' };
const RED: Covering = { texture: 'paintedTiles', color: '#c44b42' };
const TEAL: Covering = { texture: 'paintedTiles', color: '#3f8f95' };
const GOLD: Covering = { texture: 'paintedTiles', color: '#dd9a3c' };

const BLUE_CATHEDRAL: SacredPart[] = [
  apse(29, -4.8, 2.9, 5, GOLD, -0.7),
  apse(33, 0, 2.8, 5, GOLD),
  apse(29, 4.8, 2.9, 5, GOLD, 0.7),
  apse(27, 0, 7, 5, BLUE),
  buttresses(onBothSides([-11, -5, 1, 24], 8)),
  roof(4, 0, 46, 14, BLUE),
  ...transept(12, 14, 18.6, 13.6, BLUE),
  ...[-3.8, 3.8].flatMap((y) => [
    block(-22, y, 8.6, 7.4, { rise: 5, border: 0.9 }),
    spire(-22, y, 3, 8, GOLD, { rise: 1.4, tip: 7 }),
  ]),
  spire(12, 0, 4.2, 8, GOLD, { tip: 7, crossSize: 2.4 }),
  cross(-9, 0, 2),
];

const DOMED_CHURCH: SacredPart[] = [
  apse(27, 0, 7.2, 7, RED),
  roof(3.8, 0, 46.4, 16, RED),
  ...transept(12, 16, 19, 15, RED),
  dome(12, -13, 3.6, GOLD.color, { drum: 0.8 }),
  dome(12, 13, 3.6, GOLD.color, { drum: 0.8 }),
  dome(12, 0, 6.4, TEAL.color, { drum: 1.2, ribs: 12, hasGoldRibs: true, crossSize: 2.2 }),
  dome(-21, 0, 5, GOLD.color, { drum: 1.4, ribs: 10, rise: 5 }),
];

const TALL_TOWER_CHURCH: SacredPart[] = [
  apse(27, 0, 7.4, 5, TEAL),
  buttresses(onBothSides([-9, -2, 5, 22], 8.2)),
  roof(4, 0, 46, 15, TEAL),
  ...transept(12, 15.2, 16.4, 11, GOLD),
  block(-21, 0, 14.6, 14.6, { rise: 6, merlonStep: 2.7 }),
  spire(-21, 0, 5.4, 8, RED, { rise: 1.8, tip: 9, crossSize: 2.8 }),
  cross(12, 0, 2.3),
];

const GOLDEN_DOME_TEMPLE: SacredPart[] = [
  templePlatform(2),
  block(0, 0, 36, 24, { border: 1.3 }),
  ...onBothSides([-16, 16], 10).map(([x, y]) => dome(x, y, 3.5, BLUE.color, { drum: 0.7 })),
  dome(0, 0, 9.6, GOLD.color, { drum: 1.3, ribs: 14 }),
  entranceStairs(-20, 5.6, 9),
];

const TWO_ROOF_TEMPLE: SacredPart[] = [
  templePlatform(),
  columns(colonnade(36.6, 22.6, 8, 5), 1.45),
  roof(0, 0, 33, 19.8, BLUE, { start: 'hip', end: 'hip' }),
  roof(0, 0, 18, 9, RED, { start: 'hip', end: 'hip', rise: 2.6 }),
  dome(0, 0, 2.7, GOLD.color, { drum: 0.6, rise: 2 }),
  brazier(-21.1, -6.6, 1.4),
  brazier(-21.1, 6.6, 1.4),
];

const FLAME_TEMPLE: SacredPart[] = [
  block(0, 0, 46, 32, { rise: 2, border: 1.2 }),
  ...onBothSides([-17.4, 17.4], 10.4).map(([x, y]) => spire(x, y, 4, 8, RED)),
  roundPlatform(0, 0, 13.4, 3, { rise: 2 }),
  columns(roundPoints(0, 0, 8.4, 10, 0.3), 1.3),
  brazier(0, 0, 3.8),
];

/** Cathédrale bleue, à coupoles, à grand clocher ; dôme d'or, deux toits, temple de la flamme. */
export const PAINTED_SACRED: SacredModels = {
  eglise: [BLUE_CATHEDRAL, DOMED_CHURCH, TALL_TOWER_CHURCH],
  temple: [GOLDEN_DOME_TEMPLE, TWO_ROOF_TEMPLE, FLAME_TEMPLE],
};
