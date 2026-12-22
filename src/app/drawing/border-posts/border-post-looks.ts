/**
 * border-post-looks
 * Ce que chaque style de carte met dans ses postes-frontière : rayures, coiffe des poteaux, corps de garde, tour,
 * porte, tente et plantes.
 */
import { drawLeafyTree, drawPalm } from '../settlements/buildings/greenery.js';
import { drawHouse } from '../settlements/buildings/houses.js';
import { drawRoundTower } from '../settlements/buildings/round-towers.js';
import { drawSquareTower } from '../settlements/buildings/square-towers.js';
import { SETTLEMENT_COLORS } from '../settlements/tools/settlement-colors.js';
import type { SettlementDrawing, SettlementPen } from '../settlements/tools/settlement-pen.js';
import type { StripeColors } from './pieces/barrier.js';
import { drawPavilion, drawRidgeTent } from './pieces/camp-pieces.js';
import {
  drawDragonGate,
  drawGoldenDome,
  drawSpikedGatehouse,
  drawTwinTowerGate,
  drawWhaleboneGate,
  drawWhiteArch,
  drawWhiteWatchtower,
} from './pieces/gates.js';
import type { PostOrnament } from './pieces/post-ornaments.js';
import { drawLogTower, drawMastLookout } from './pieces/watchtowers.js';

/** Les choix d'un style. Le corps de garde, la tour et la tente ont le pied centré en (0, 0). */
export interface BorderPostLook {
  stripes: StripeColors;
  banner: string;
  hasSkullBanner?: boolean;
  /** Toit de la guérite. */
  roof: string;
  ornament: PostOrnament;
  drawGuardhouse: SettlementDrawing;
  drawWatchtower: SettlementDrawing;
  drawGate: SettlementDrawing;
  /** Porte sans battant : on voit la route continuer derrière. */
  isGateOpen?: boolean;
  drawTent: SettlementDrawing;
  drawPlant: (pen: SettlementPen, x: number, y: number) => void;
}

const { red, darkRed, slate, darkSlate, blue, teal, brown, thatch, white, cream, stone, hutWall, wood, parchment } =
  SETTLEMENT_COLORS;
const { blackFlag, gold } = SETTLEMENT_COLORS;
const PLANT_RADIUS = 5;
const PALM_HEIGHT = 25;
const PAVILION = { x: 0, y: 0, radius: 13, height: 31 };
const RIDGE_TENT = { x: -13, y: 2, width: 17, height: 19 };

const plantTree = (pen: SettlementPen, x: number, y: number) => drawLeafyTree(pen, x, y, PLANT_RADIUS);
const plantPalm = (pen: SettlementPen, x: number, y: number) => drawPalm(pen, x, y, PALM_HEIGHT, 5);

const WATERCOLOR: BorderPostLook = {
  stripes: [red, white],
  banner: blue,
  roof: slate,
  ornament: 'ball',
  drawGuardhouse: (pen) =>
    drawHouse(pen, [
      'gable',
      -10,
      0,
      14,
      13,
      11,
      { depth: 12, timber: true, wall: cream, roof: red, hasChimney: true },
    ]),
  drawWatchtower: (pen) => drawRoundTower(pen, 0, 0, 8, 36, { roof: red, roofHeight: 21, flag: blue, slits: 2 }),
  drawGate: drawTwinTowerGate,
  drawTent: (pen) => drawPavilion(pen, PAVILION, [red, white], blue),
  drawPlant: plantTree,
};

const BRIGANDINE: BorderPostLook = {
  stripes: [blackFlag, white],
  banner: darkRed,
  roof: darkSlate,
  ornament: 'spike',
  drawGuardhouse: (pen) =>
    drawHouse(pen, ['gable', -10, 0, 14, 15, 12, { depth: 12, stepped: true, wall: stone, roof: darkSlate }]),
  drawWatchtower: (pen) => drawSquareTower(pen, -9, 0, 14, 44, { depth: 9, windows: 3, flag: darkRed }),
  drawGate: drawSpikedGatehouse,
  drawTent: (pen) => drawPavilion(pen, PAVILION, [darkSlate, white], darkRed),
  drawPlant: plantTree,
};

const INK: BorderPostLook = {
  stripes: [blackFlag, cream],
  banner: darkRed,
  roof: brown,
  ornament: 'dragon',
  drawGuardhouse: (pen) => {
    drawHouse(pen, ['gable', -10, 0, 15, 8, 16, { depth: 13, wall: hutWall, roof: brown }]);
    for (const height of [2.6, 5.2, 7.8]) pen.segment([-9.4, -height], [4.4, -height + 0.2], 0.45, 0.6);
    for (const lean of [-1, 1]) pen.post([-2.5 - lean * 3, -21], [-2.5 + lean * 4, -31], 2.4, 1.3, wood);
  },
  drawWatchtower: (pen) => drawLogTower(pen, darkRed),
  drawGate: drawDragonGate,
  isGateOpen: true,
  drawTent: (pen) => drawRidgeTent(pen, RIDGE_TENT, parchment, false),
  drawPlant: plantTree,
};

const PAINTED: BorderPostLook = {
  stripes: [blue, gold],
  banner: blue,
  roof: teal,
  ornament: 'lantern',
  drawGuardhouse: (pen) => {
    drawHouse(pen, [
      'eave',
      -12,
      0,
      17,
      11,
      8,
      { wall: white, roof: teal, arched: true, lit: true, hasChimney: false },
    ]);
    drawRoundTower(pen, -15, 1, 5, 20, { wall: white, roof: gold, roofHeight: 1, slits: 1 });
    drawGoldenDome(pen, -15, -23, 6.6);
  },
  drawWatchtower: drawWhiteWatchtower,
  drawGate: drawWhiteArch,
  drawTent: (pen) => drawPavilion(pen, PAVILION, [blue, parchment], gold),
  drawPlant: plantTree,
};

const PIRATE: BorderPostLook = {
  stripes: [blackFlag, parchment],
  banner: blackFlag,
  hasSkullBanner: true,
  roof: thatch,
  ornament: 'skull',
  drawGuardhouse: (pen) => {
    const look = { depth: 11, wall: hutWall, roof: thatch, roofing: 'thatch', hasChimney: false } as const;
    drawHouse(pen, ['eave', -12, 0, 18, 10, 10, look]);
    for (const height of [2.6, 5.2, 7.6]) pen.segment([-11.4, -height], [5.6, -height + 0.2], 0.45, 0.6);
  },
  drawWatchtower: drawMastLookout,
  drawGate: drawWhaleboneGate,
  isGateOpen: true,
  drawTent: (pen) => drawRidgeTent(pen, RIDGE_TENT, white, true),
  drawPlant: plantPalm,
};

const LOOKS: Record<string, BorderPostLook> = {
  aquarelle: WATERCOLOR,
  brigandine: BRIGANDINE,
  dnd_encre: INK,
  dnd_atlas: PAINTED,
  pirate: PIRATE,
};

/** Les choix du style `styleId` ; un style inconnu prend ceux de l'aquarelle. */
export function borderPostLookOf(styleId: string): BorderPostLook {
  return LOOKS[styleId] || WATERCOLOR;
}
