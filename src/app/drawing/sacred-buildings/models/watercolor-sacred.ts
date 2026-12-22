/**
 * watercolor-sacred
 * Aquarelle : églises d'ardoise bleue ou de tuiles, temples à l'antique.
 */
import { bush } from '../../city-houses/house-parts.js';
import { roundPoints } from '../../city-houses/house-pen.js';
import {
  apse,
  block,
  borrowed,
  brazier,
  buttresses,
  colonnade,
  columns,
  cross,
  dome,
  entranceStairs,
  onBothSides,
  pool,
  QUARTER_TURN,
  roof,
  roundPlatform,
  spire,
  statue,
  templePlatform,
  transept,
  transeptArm,
} from '../sacred-builders.js';
import type { Covering, SacredModels, SacredPart } from '../sacred-parts.js';

const SLATE: Covering = { texture: 'slates', color: '#8093a3' };
const TILE: Covering = { texture: 'tiles', color: '#c4694b' };
const PALE_TILE: Covering = { texture: 'tiles', color: '#cf8560' };
const STONE: Covering = { texture: 'stoneSlabs', color: '#a7a9a4' };
/** Cuivre verdi. */
const COPPER = '#7f9fa6';

const GOTHIC_CHURCH: SacredPart[] = [
  buttresses(onBothSides([-12, -6, 0], 7.6)),
  buttresses(onBothSides([25], 7.4)),
  buttresses(onBothSides([6.4, 17.6], 17.8)),
  apse(29, -4.8, 2.9, 5, SLATE, -0.7),
  apse(33, 0, 2.8, 5, SLATE),
  apse(29, 4.8, 2.9, 5, SLATE, 0.7),
  apse(27, 0, 7, 5, SLATE),
  roof(4, 0, 46, 14, SLATE),
  ...transept(12, 14, 17.6, 13, SLATE),
  spire(12, 0, 2.3, 8, STONE),
  block(-22, 0, 14, 14, { rise: 5, border: 1.3 }),
  spire(-22, 0, 5.2, 8, SLATE, { rise: 2, tip: 10, crossSize: 2.7 }),
];

const ROMANESQUE_CHURCH: SacredPart[] = [
  apse(15.4, -13, 3.3, 7, PALE_TILE),
  apse(15.4, 13, 3.3, 7, PALE_TILE),
  apse(27, 0, 7, 8, PALE_TILE),
  roof(-25.4, 0, 7, 7.6, PALE_TILE),
  roof(2.5, 0, 49, 15, TILE),
  ...transept(9.7, 15, 19, 11.4, TILE),
  block(9.7, 0, 11.4, 11.4, { rise: 4.5, border: 1.1 }),
  spire(9.7, 0, 4.3, 4, PALE_TILE, { rise: 1.5, tip: 6, crossSize: 2.4 }),
  cross(-20.4, 0, 1.7),
];

const AISLED_CHURCH: SacredPart[] = [
  apse(27, 0, 7.4, 6, PALE_TILE),
  buttresses(onBothSides([-10, -3, 4, 11, 18, 25], 8.4), 1.7, 1.8),
  roof(5, 0, 44, 16, PALE_TILE),
  transeptArm(12, -1, 15.8, 16.9, 11, PALE_TILE),
  roof(4, 0, 48, 8.6, TILE, { rise: 2 }),
  block(12, 13, 11.6, 11.6, { rise: 5, merlonStep: 2.7 }),
  spire(12, 13, 3.6, 4, SLATE, { rise: 1 }),
  roof(-23, 0, 14, 10, TILE, { angle: QUARTER_TURN }),
  cross(-23, 0, 2.5),
];

const COLONNADE_TEMPLE: SacredPart[] = [
  templePlatform(),
  columns(colonnade(36, 22.5, 8, 5), 1.4),
  roof(2.6, 0, 28, 20, TILE),
  roof(-13.6, 0, 6, 20, PALE_TILE, { rise: 2 }),
  brazier(-21.1, -6.6, 1.35),
  brazier(-21.1, 6.6, 1.35),
];

const DOMED_ROTUNDA: SacredPart[] = [
  entranceStairs(-20, 6, 13),
  block(-13.5, 0, 9, 16, { rise: 2 }),
  roundPlatform(4, 0, 16, 2),
  columns(roundPoints(4, 0, 12.6, 16, 0.2), 1.35),
  columns(onBothSides([-17], 6.6).concat(onBothSides([-17], 2.2)), 1.3),
  roof(-11, 0, 9.5, 13, TILE, { rise: 2 }),
  dome(4, 0, 9.6, COPPER, { drum: 1.2, ribs: 14 }),
];

const COURTYARD_TEMPLE: SacredPart[] = [
  block(0, 0, 46, 32, { rise: 2 }),
  pool(-2, 0, 17, 8),
  columns(colonnade(26, 15.4, 7, 4, -2), 1.15),
  roof(-1, -12.4, 43, 7, TILE, { rise: 2 }),
  roof(-1, 12.4, 43, 7, TILE, { rise: 2 }),
  roof(-19.5, 0, 18, 6.4, PALE_TILE, { angle: QUARTER_TURN }),
  borrowed(bush(-12.6, -5)),
  borrowed(bush(-12.6, 5)),
  roof(17, 0, 31, 11, SLATE, { angle: QUARTER_TURN }),
  statue(9, 0),
];

/** Gothique, romane, à bas-côtés ; colonnade, rotonde, cour et bassin. */
export const WATERCOLOR_SACRED: SacredModels = {
  eglise: [GOTHIC_CHURCH, ROMANESQUE_CHURCH, AISLED_CHURCH],
  temple: [COLONNADE_TEMPLE, DOMED_ROTUNDA, COURTYARD_TEMPLE],
};
