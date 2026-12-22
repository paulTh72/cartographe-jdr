/**
 * bridge-decay
 * L'usure d'un pont mal entretenu : tabliers de pierre rompus, parapets dont il manque des pierres, planches jetées
 * de travers sur le trou, pierres tombées à l'eau, mousse et herbes.
 */
import { boxPoints, type Point, shiftTone } from '../../city-houses/house-pen.js';
import type { SacredPen } from '../../sacred-buildings/sacred-pen.js';
import { movedPoints, roughRound } from '../../trade-houses/hand-shapes.js';
import type { TradeHouseScene } from '../../trade-houses/trade-house-scene.js';
import { drawCobbles } from './bridge-stonework.js';

const BROKEN_DECK_RISE = 2;
/** Bord rompu : écart entre deux dents, et ce dont elles avancent ou reculent. */
const BREAK_STEP = 1.5;
const BREAK_DEPTH = 1.3;
/** Au-delà de cette longueur, le bord d'un tablier se trace en plusieurs traits. */
const LONGEST_EDGE_STROKE = 15;
/** Fissures d'un morceau de tablier, et nombre de coudes de chacune. */
const CRACK_COUNT = 3;
const CRACK_BENDS = 5;
const CRACK_STEP = 1.1;
/** Pierre de parapet : largeur, et ce dont elle a bougé (distance, angle). */
const LOOSE_STONE_WIDTH = 1.45;
const LOOSE_STONE_SHIFT = 0.16;
const LOOSE_STONE_TURN = 0.07;
const LOOSE_STONE_RISE = 0.9;
/** Une planche de fortune : épaisseur de son ombre, et veines du bois. */
const MAKESHIFT_PLANK_RISE = 0.7;
const PLANK_GRAINS = 4;
const RUBBLE_POINTS = 14;
const MOSS_POINTS = 14;
const MOSS_DABS = 9;
const GRASS_BLADES = 9;

/** Un morceau de tablier, de son bout sur la rive (`bankX`) à sa cassure (`breakX`). */
export interface BrokenDeck {
  bankX: number;
  breakX: number;
  halfWidth: number;
}

/** Une planche clouée ou posée : son milieu, sa longueur, sa largeur, son angle et la clarté de son bois. */
export type MakeshiftPlank = [x: number, y: number, length: number, width: number, angle: number, tone: number];

/** Ajoute un morceau de tablier pavé, fissuré, au bord rompu. */
export function addBrokenDeck(scene: TradeHouseScene, { bankX, breakX, halfWidth }: BrokenDeck) {
  const { pen } = scene,
    breakLine: Point[] = [];
  for (let y = -halfWidth; y <= halfWidth; y += BREAK_STEP)
    breakLine.push([breakX + pen.random(-BREAK_DEPTH, BREAK_DEPTH), y]);
  const [upperEdge, lowerEdge] = [-1, 1].map((side) => longEdgePoints(bankX, breakX, side * halfWidth)),
    outline: Point[] = [[bankX, -halfWidth], ...upperEdge, ...breakLine, ...lowerEdge.reverse(), [bankX, halfWidth]],
    middle = (bankX + breakX) / 2,
    length = Math.abs(bankX - breakX) + 2 * BREAK_DEPTH;
  scene.add({
    outlines: [outline],
    rise: BROKEN_DECK_RISE,
    draw: () => {
      pen.inside(outline, () => {
        drawCobbles(pen, middle, length, halfWidth * 2);
        for (let i = 0; i < CRACK_COUNT; i++)
          drawCrack(pen, breakX, pen.random(-halfWidth, halfWidth) * 0.8, Math.sign(bankX - breakX));
      });
      pen.outline(outline, pen.look.outlineWidth * 0.75);
    },
  });
}

/** Points le long d'un grand bord : tracé d'un seul trait, il se courberait trop. Aucun à la longueur normale. */
function longEdgePoints(bankX: number, breakX: number, y: number): Point[] {
  const pieceCount = Math.ceil(Math.abs(breakX - bankX) / LONGEST_EDGE_STROKE);
  return Array.from(
    { length: pieceCount - 1 },
    (_, i): Point => [bankX + ((breakX - bankX) * (i + 1)) / pieceCount, y],
  );
}

/** Une fissure en zigzag, qui part de la cassure et s'affine vers la rive. */
function drawCrack(pen: SacredPen, startX: number, startY: number, direction: number) {
  let from: Point = [startX, startY];
  for (let i = 0; i < CRACK_BENDS; i++) {
    const to: Point = [from[0] + direction * CRACK_STEP * pen.random(0.6, 1.2), from[1] + pen.random(-0.9, 0.9)];
    pen.stroke(from, to, 0.42 * (1 - i / CRACK_BENDS) + 0.12, pen.ink(0.9), 0.05, 0.7);
    from = to;
  }
}

/** Ajoute ce qui reste d'un parapet : des pierres un peu déplacées, données par leur milieu et leur longueur. */
export function addLooseParapet(scene: TradeHouseScene, y: number, stones: [x: number, length: number][]) {
  const { pen } = scene;
  for (const [x, length] of stones) {
    const stoneY = y + pen.random(-LOOSE_STONE_SHIFT, LOOSE_STONE_SHIFT),
      angle = pen.random(-LOOSE_STONE_TURN, LOOSE_STONE_TURN),
      tone = pen.random(0.08, 0.36),
      stone = movedPoints(chippedStone(pen, length, LOOSE_STONE_WIDTH), x, stoneY, angle);
    scene.add({
      outlines: [stone],
      rise: LOOSE_STONE_RISE,
      draw: () => drawStone(pen, stone, x, stoneY, length, tone),
    });
  }
}

/** Un bloc rectangulaire dont un coin est ébréché. */
function chippedStone(pen: SacredPen, length: number, width: number): Point[] {
  const [topLeft, topRight, bottomRight, bottomLeft] = boxPoints(0, 0, length, width),
    chip = pen.random(0.2, 0.7);
  return [topLeft, [topRight[0] - chip, topRight[1]], [topRight[0], topRight[1] + chip], bottomRight, bottomLeft];
}

/** Un bloc : sa teinte, un éclat, une ombre douce et son contour. */
function drawStone(pen: SacredPen, outline: Point[], x: number, y: number, size: number, tone: number) {
  pen.fill(outline, shiftTone(pen.look.stone, tone));
  pen.shadeAcross(outline, x, y, size, size);
  pen.detail([x - size * 0.25, y - 0.2], [x + size * 0.15, y + 0.1], 0.8, 0.55, 0.2);
  pen.detail([x + size * 0.1, y + 0.35], [x + size * 0.3, y + 0.2], 0.7, 0.45, 0.2);
  pen.outline(outline, pen.look.outlineWidth * 0.6);
}

/** Ajoute des pierres tombées dans l'eau, au pied du pont. */
export function addRubble(scene: TradeHouseScene, places: [x: number, y: number, radius: number][]) {
  const { pen } = scene;
  for (const [x, y, radius] of places) {
    const stone = roughRound(pen, x, y, radius, radius * 0.8, RUBBLE_POINTS, 0.1),
      tone = pen.random(-0.08, 0.18);
    scene.add({
      outlines: [stone],
      rise: radius * 0.5,
      draw: () => drawStone(pen, stone, x, y, radius * 2, tone),
    });
  }
}

/** Ajoute des planches dépareillées, dans l'ordre où elles se recouvrent. */
export function addMakeshiftPlanks(scene: TradeHouseScene, planks: MakeshiftPlank[]) {
  const { pen } = scene;
  for (const [x, y, length, width, angle, tone] of planks) {
    const plank = splinteredPlank(pen, length, width);
    scene.add({
      outlines: [movedPoints(plank, x, y, angle)],
      rise: MAKESHIFT_PLANK_RISE,
      draw: () => pen.placed(x, y, angle, () => drawMakeshiftPlank(pen, plank, length, width, tone)),
    });
  }
}

/** Une planche dont un bout est cassé en échardes. */
function splinteredPlank(pen: SacredPen, length: number, width: number): Point[] {
  const half = length / 2;
  return [
    [-half, -width / 2],
    [half - pen.random(0, 0.8), -width / 2],
    [half - pen.random(0.5, 1.1), -width * 0.12],
    [half, width * 0.15],
    [half - pen.random(0.2, 0.7), width / 2],
    [-half, width / 2],
  ];
}

/** Veinage, clous et contour d'une planche, dans son repère. */
function drawMakeshiftPlank(pen: SacredPen, plank: Point[], length: number, width: number, tone: number) {
  pen.fill(plank, shiftTone(pen.look.wood, tone));
  pen.inside(plank, () => {
    for (let i = 0; i < PLANK_GRAINS; i++) {
      const grainX = pen.random(-length * 0.45, length * 0.2),
        grainY = width * ((i + 0.5) / PLANK_GRAINS - 0.5);
      pen.detail([grainX, grainY], [grainX + pen.random(1.2, 3), grainY + 0.05], 0.7, 0.55, 0.05);
    }
  });
  for (const side of [-1, 1]) pen.disc(side * (length / 2 - 1.3), 0, 0.2, pen.ink(0.9), 7);
  pen.outline(plank, pen.look.outlineWidth * 0.55);
}

/** Ajoute des plaques de mousse, avec une touffe d'herbe sur chacune. */
export function addMoss(scene: TradeHouseScene, places: [x: number, y: number, radius: number][]) {
  const { pen } = scene,
    { leaf } = pen.look;
  for (const [x, y, radius] of places)
    scene.addDetail(() => {
      pen.fill(roughRound(pen, x, y, radius, radius * 0.7, MOSS_POINTS, 0.24), shiftTone(leaf, -0.05));
      for (let i = 0; i < MOSS_DABS; i++) {
        const dabX = x + pen.random(-0.7, 0.7) * radius,
          dabY = y + pen.random(-0.45, 0.45) * radius;
        pen.disc(dabX, dabY, radius * pen.random(0.12, 0.24), shiftTone(leaf, pen.random(-0.2, 0.32)), 8);
      }
      for (let i = 0; i < GRASS_BLADES; i++) {
        const lean = (i / (GRASS_BLADES - 1) - 0.5) * 2;
        pen.stroke(
          [x + lean * 0.4, y + 0.3],
          [x + lean * radius * 0.95, y - radius * pen.random(0.6, 1.2)],
          0.28,
          i % 3 ? shiftTone(leaf, -0.42) : shiftTone(leaf, 0.3),
          0.15,
        );
      }
    });
}
