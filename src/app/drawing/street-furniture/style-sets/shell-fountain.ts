/**
 * shell-fountain
 * La grande fontaine de Pirate : une coquille Saint-Jacques pleine d'eau, et un poulpe sculpté sur sa charnière
 * (voir `octopus.ts`).
 */
import { type Point, shiftTone } from '../../city-houses/house-pen.js';
import type { SacredPen } from '../../sacred-buildings/sacred-pen.js';
import { pointAround, pointBetween } from '../../trade-houses/hand-shapes.js';
import { addPlacedPiece, type FurnitureScene } from '../furniture-scene.js';
import { addSpouts } from '../pieces/fountain-basins.js';
import { smoothClosed, strokeCurve } from '../shape-tools.js';
import { drawWater } from '../water.js';
import { drawOctopus, OCTOPUS_SPOUTS } from './octopus.js';

/** Charnière de la coquille, d'où partent ses côtes. */
const HINGE: Point = [0, -6.6];
/** Côtes de la coquille : nombre, longueur, bosse du bord entre deux côtes. */
const RIBS = 11;
const RIB_LENGTH = 19.5;
const RIB_BULGE = 1.25;
/** Demi-ouverture de l'éventail, en radians. */
const HALF_OPENING = 2.1;
/** Les côtes du bord sont plus courtes, de cette part ; plus la puissance est haute, moins les autres le sont. */
const SIDE_SHORTENING = 0.27;
const SIDE_SHORTENING_POWER = 2.2;
/** Points du bord par côte. */
const POINTS_PER_RIB = 5;
/** Le petit talon derrière la charnière. */
const HEEL: Point[] = [
  [-3.6, -9.8],
  [-1.6, -8.7],
  [1.6, -8.7],
  [3.6, -9.8],
];
/** Stries de croissance, en part de la longueur des côtes. */
const GROWTH_LINES = [0.93, 0.86];
/** Bord de l'eau : part de la longueur des côtes, décalage vers l'avant, points gardés, et devant de la charnière. */
const WATER_REACH = 0.76;
const WATER_SHIFT = 1.2;
const WATER_POINTS = 40;
const WATER_BACK: Point[] = [
  [-2.3, -5],
  [2.3, -5],
];

/** Point du bord de la coquille, de sa droite (0) à sa gauche (1). */
function shellRimAt(share: number): Point {
  const angle = Math.PI / 2 - HALF_OPENING + 2 * HALF_OPENING * share,
    bulge = Math.abs(Math.sin(share * RIBS * Math.PI)) * RIB_BULGE,
    shortening = SIDE_SHORTENING * Math.abs(2 * share - 1) ** SIDE_SHORTENING_POWER;
  return pointAround(...HINGE, angle, (RIB_LENGTH + bulge) * (1 - shortening));
}

const SHELL_OUTLINE: Point[] = [
  ...Array.from({ length: RIBS * POINTS_PER_RIB + 1 }, (_, i) => shellRimAt(i / (RIBS * POINTS_PER_RIB))),
  ...HEEL,
];
const SHELL_WATER: Point[] = smoothClosed(
  [
    ...Array.from({ length: WATER_POINTS - 3 }, (_, i): Point => {
      const [x, y] = pointBetween(HINGE, shellRimAt((i + 2) / WATER_POINTS), WATER_REACH);
      return [x, y + WATER_SHIFT];
    }),
    ...WATER_BACK,
  ],
  2,
);

/** Construit la fontaine en coquille et son poulpe. */
export function buildShellFountain(scene: FurnitureScene) {
  const { pen } = scene;
  addPlacedPiece(scene, {}, { outlines: [SHELL_OUTLINE], rise: 1.6, draw: () => drawShell(pen) });
  scene.addDetail(() => drawOctopus(scene));
  addSpouts(scene, OCTOPUS_SPOUTS, 0.7);
}

/** La coquille : côtes claires d'un côté et foncées de l'autre, stries, puis l'eau. */
function drawShell(pen: SacredPen) {
  const { stone, outlineWidth } = pen.look;
  pen.castShadow(SHELL_OUTLINE, 1.4);
  pen.fill(SHELL_OUTLINE, shiftTone(stone, 0.25));
  for (let rib = 0; rib < RIBS; rib++) {
    const middle = shellRimAt((rib + 0.5) / RIBS);
    pen.fill([HINGE, shellRimAt(rib / RIBS), middle], shiftTone(stone, 0.42));
    pen.fill([HINGE, middle, shellRimAt((rib + 1) / RIBS)], shiftTone(stone, -0.02));
  }
  for (const reach of GROWTH_LINES) drawGrowthLine(pen, reach);
  for (let rib = 1; rib < RIBS; rib++) pen.stroke(HINGE, shellRimAt(rib / RIBS), 0.32, pen.ink(0.9), 0.01, 0.8);
  pen.shadeAcross(SHELL_OUTLINE, 0, 0, 40, 36, 0.8);
  pen.outline(SHELL_OUTLINE, outlineWidth * 0.85);
  drawWater(pen, SHELL_WATER, 0, 1.6, 10);
}

/** Une strie qui suit le bord, côte après côte. */
function drawGrowthLine(pen: SacredPen, reach: number) {
  for (let rib = 0; rib < RIBS; rib++) {
    const line = [0, 0.25, 0.5, 0.75, 1].map((share) => pointBetween(HINGE, shellRimAt((rib + share) / RIBS), reach));
    strokeCurve(pen, line, 0.2, pen.ink(0.55));
  }
}
