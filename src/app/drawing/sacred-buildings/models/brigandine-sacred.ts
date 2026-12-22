/**
 * brigandine-sacred
 * Brigandine : églises fortes aux pignons à redents, temples gris et massifs.
 */
import { roundPoints } from '../../city-houses/house-pen.js';
import {
  apse,
  bell,
  block,
  brazier,
  buttresses,
  colonnade,
  columns,
  cross,
  dome,
  entranceStairs,
  flyingButtresses,
  onBothSides,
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

const SLATE: Covering = { texture: 'slates', color: '#8c8c89' };
const DARK_SLATE: Covering = { texture: 'slates', color: '#777775' };
const STONE: Covering = { texture: 'stoneSlabs', color: '#b4b4b0' };

const TWIN_TOWER_CHURCH: SacredPart[] = [
  apse(27, 0, 7.2, 5, SLATE),
  roof(4, 0, 46, 13, DARK_SLATE),
  ...flyingButtresses([-11, -5, 1, 23], 4.4, 8),
  roof(4, 0, 46, 8.6, SLATE, { rise: 2 }),
  ...transept(12, 8.6, 19, 13, SLATE, 'stepped'),
  ...[-3.7, 3.7].flatMap((y) => [
    block(-22, y, 8.6, 7.2, { rise: 5, merlonStep: 2.6 }),
    spire(-22, y, 2.2, 4, DARK_SLATE, { rise: 1, tip: 6 }),
  ]),
  spire(12, 0, 2.9, 8, DARK_SLATE, { tip: 6, crossSize: 2.3 }),
];

const FORTIFIED_CHURCH: SacredPart[] = [
  ...onBothSides([6.2, 17.8], 16.4).map(([x, y]) => spire(x, y, 2.5, 8, DARK_SLATE, { tip: 2 })),
  buttresses(onBothSides([-10, -3], 8), 2.4),
  block(28.6, 0, 12, 15, { merlonStep: 2.5 }),
  roof(2, 0, 42, 14.4, STONE),
  ...transept(12, 14.4, 17.6, 11.4, STONE, 'stepped'),
  block(-21, 0, 14.4, 14.4, { rise: 6, merlonStep: 2.6 }),
  spire(-21, 0, 4.4, 4, SLATE, { rise: 1.5, crossSize: 2.6 }),
];

const STEPPED_CHAPEL: SacredPart[] = [
  apse(26, 0, 7, 3, SLATE),
  buttresses(onBothSides([-14, -7, 0, 20], 8.2), 1.9),
  roof(3, 0, 46, 15, SLATE, { gableStyle: 'stepped' }),
  transeptArm(12, 1, 14.8, 15.4, 10, DARK_SLATE, 'stepped'),
  spire(12, -11.6, 5.8, 8, DARK_SLATE, { rise: 5, tip: 6 }),
  block(-22.6, 0, 4.6, 10, { rise: 5 }),
  bell(-22.6, -2.3),
  bell(-22.6, 2.3),
  cross(3, 0, 2.5),
];

const COLONNADE_TEMPLE: SacredPart[] = [
  templePlatform(3, 1.1),
  columns(colonnade(36.5, 22.6, 7, 4), 1.7),
  roof(0, 0, 33, 19.6, SLATE, { gableStyle: 'stepped' }),
  brazier(-21.2, -5.6, 1.4),
  brazier(-21.2, 5.6, 1.4),
];

const OCTAGONAL_TEMPLE: SacredPart[] = [
  entranceStairs(-17, 8.6, 9),
  roundPlatform(2, 0, 16.6, 3, { sides: 8 }),
  columns(roundPoints(2, 0, 13.4, 8, Math.PI / 8), 1.8),
  spire(2, 0, 11.6, 8, STONE, { tip: 2 }),
  dome(2, 0, 5, SLATE.color, { rise: 3 }),
  brazier(-17, -8, 1.6),
  brazier(-17, 8, 1.6),
];

const STATUE_SANCTUARY: SacredPart[] = [
  block(0, 0, 46, 32, { merlonStep: 3.1 }),
  columns(onBothSides([-14, -9.4, -4.8, -0.2, 4.4], 6.4), 1.5),
  roof(-1, -12, 38, 5.6, SLATE, { rise: 2 }),
  roof(-1, 12, 38, 5.6, SLATE, { rise: 2 }),
  roof(14.5, 0, 27, 11, DARK_SLATE, { angle: QUARTER_TURN, gableStyle: 'stepped', rise: 4 }),
  statue(2, 0),
  brazier(-8, 0, 1.7),
  entranceStairs(-20.6, 4.6, 8, false),
];

/** Aux deux tours, fortifiée, chapelle à redents ; colonnade, octogone, sanctuaire à la statue. */
export const BRIGANDINE_SACRED: SacredModels = {
  eglise: [TWIN_TOWER_CHURCH, FORTIFIED_CHURCH, STEPPED_CHAPEL],
  temple: [COLONNADE_TEMPLE, OCTAGONAL_TEMPLE, STATUE_SANCTUARY],
};
