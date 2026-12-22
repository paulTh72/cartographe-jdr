/**
 * goods-wrapping
 * Ce qui accompagne les caisses : cordes tendues ou lovées, gros sacs et bâche.
 */
import { TAU } from '../../../core/constants.js';
import { type Point, roundPoints, shiftTone } from '../../city-houses/house-pen.js';
import type { SacredPen } from '../../sacred-buildings/sacred-pen.js';
import { movedPoints, pointAround, pointBetween, roughRound, strokeBar } from '../hand-shapes.js';
import type { TradeHouseScene } from '../trade-house-scene.js';

const ROPE_COLOR = '#cdb079';
const COIL_COLOR = '#c9ab72';
/** Écart entre deux torons d'une corde, et entre deux tours d'une corde lovée. */
const STRAND_STEP = 0.55;
const COIL_STEP = 0.52;
/** Contour d'un gros sac, son col vers la droite. */
const BIG_SACK: Point[] = [
  [-1.3, -0.35],
  [-1.05, -0.85],
  [-0.4, -1],
  [0.45, -0.82],
  [0.95, -0.42],
  [1.5, -0.62],
  [1.42, 0],
  [1.52, 0.55],
  [0.95, 0.38],
  [0.4, 0.85],
  [-0.4, 0.98],
  [-1.1, 0.75],
];
/** Où finissent les plis qui partent du col. */
const SACK_FOLDS: Point[] = [
  [-0.5, 0.1],
  [-0.1, 0.5],
  [-0.2, -0.5],
  [0.2, 0],
];
/** Auréoles de la bâche, une sur deux plus foncée. */
const TARP_STAINS = 7;

/** Une corde tendue entre deux points, avec ses torons. */
export function drawRope(pen: SacredPen, from: Point, to: Point, width: number, color?: string) {
  strokeBar(pen, from, to, width, color ?? shiftTone(pen.look.isGrey ? '#d6d6d1' : ROPE_COLOR, 0.1), 0.24);
  const length = Math.hypot(to[0] - from[0], to[1] - from[1]),
    alongX = (to[0] - from[0]) / length,
    alongY = (to[1] - from[1]) / length,
    across = width * 0.45;
  for (let reach = 0.4; reach < length - 0.2; reach += STRAND_STEP) {
    const [x, y] = pointBetween(from, to, reach / length),
      strandX = alongX * 0.13 + alongY * across,
      strandY = alongY * 0.13 - alongX * across;
    pen.stroke([x - strandX, y - strandY], [x + strandX, y + strandY], 0.12, pen.ink(0.6), 0);
  }
}

/** Ajoute une corde lovée, un bout qui traîne à droite. */
export function addRopeCoil(scene: TradeHouseScene, x: number, y: number, radius: number) {
  const { pen } = scene,
    color = shiftTone(pen.look.isGrey ? '#d2d2cd' : COIL_COLOR, 0.08);
  const draw = () => {
    pen.disc(x, y, radius, pen.ink(), 24);
    for (let turn = radius - 0.12; turn > 0.45; turn -= COIL_STEP) {
      pen.disc(x, y, turn, color, 24);
      for (let angle = 0; angle < TAU; angle += 0.62 / turn)
        pen.stroke(
          pointAround(x, y, angle, turn - 0.4),
          pointAround(x, y, angle + 0.22 / turn, turn - 0.05),
          0.12,
          pen.ink(0.6),
          0,
        );
      pen.disc(x, y, turn - 0.42, pen.ink(0.95), 22);
    }
    pen.disc(x, y, 0.42, pen.shade(0.6), 12);
    drawRope(pen, pointAround(x, y, 0.6, radius - 0.25), pointAround(x, y, 0.35, radius + 1.5), 0.36, color);
  };
  scene.add({ outlines: [roundPoints(x, y, radius, 20)], rise: 0.7, draw });
}

/** Ajoute un gros sac couché, fermé par un lien. */
export function addBigSack(scene: TradeHouseScene, x: number, y: number, angle: number, scale: number) {
  const { pen, look } = scene,
    scaled = ([dx, dy]: Point): Point => [dx * scale, dy * scale],
    sack = BIG_SACK.map(scaled);
  const draw = () =>
    pen.placed(x, y, angle, () => {
      pen.fill(sack, shiftTone(look.sailCloth, -0.1));
      pen.shadeAcross(sack, 0, 0, 3 * scale, 2 * scale, 1.1);
      pen.fill(
        roughRound(pen, -0.4 * scale, -0.2 * scale, 0.6 * scale, 0.45 * scale, 10, 0.1),
        shiftTone(look.sailCloth, 0.25),
      );
      pen.stroke(scaled([0.95, -0.44]), scaled([0.95, 0.4]), 0.34, pen.ink(), 0);
      for (const fold of SACK_FOLDS)
        pen.stroke(scaled([0.85, fold[1] * 0.35]), scaled(fold), 0.14, pen.ink(0.55), 0.12);
      pen.outline(sack, pen.look.outlineWidth * 0.52);
    });
  scene.add({ outlines: [movedPoints(sack, x, y, angle)], rise: 1, draw });
}

/** Ajoute une bâche ; `bumps` sont les contours de ce qu'elle cache, et qui la soulève. */
export function addTarp(scene: TradeHouseScene, outline: Point[], bumps: Point[][]) {
  const { pen, look } = scene,
    { tarp } = look.goods,
    xs = outline.map(([x]) => x),
    ys = outline.map(([, y]) => y),
    [left, right, top, bottom] = [Math.min(...xs), Math.max(...xs), Math.min(...ys), Math.max(...ys)],
    [x, y, width, height] = [(left + right) / 2, (top + bottom) / 2, right - left, bottom - top];
  const draw = () => {
    pen.fill(outline, tarp);
    pen.inside(outline, () => {
      for (let i = 0; i < TARP_STAINS; i++) {
        const stainX = x + pen.random(-0.5, 0.5) * width,
          stainY = y + pen.random(-0.5, 0.5) * height;
        pen.fill(
          roughRound(pen, stainX, stainY, pen.random(1, 2.4), pen.random(0.6, 1.4), 12, 0.15),
          i % 2 ? pen.shade(0.08) : 'rgba(255,248,225,.1)',
        );
      }
      for (const bump of bumps) drawTarpBump(pen, bump, tarp);
    });
    pen.shadeAcross(outline, x, y, width, height, 1);
    pen.outline(outline, pen.look.outlineWidth * 0.72);
  };
  scene.add({ outlines: [outline], rise: 2.2, draw });
}

/** Ce qui soulève la bâche : un dessus plus clair, et des plis qui descendent de ses angles. */
function drawTarpBump(pen: SacredPen, bump: Point[], color: string) {
  const [lightX, lightY] = pen.light,
    centerX = bump.reduce((sum, [x]) => sum + x, 0) / bump.length,
    centerY = bump.reduce((sum, [, y]) => sum + y, 0) / bump.length;
  pen.fill(
    bump.map(([x, y]): Point => [x - lightX * 0.7, y - lightY * 0.7]),
    pen.shade(0.15),
  );
  pen.fill(bump, shiftTone(color, 0.13));
  bump.forEach((corner, i) => {
    const [x, y] = corner,
      foot: Point = [x + (x - centerX) * 0.55, y + (y - centerY) * 0.55];
    pen.stroke(corner, bump[(i + 1) % bump.length], 0.2, pen.ink(0.42), 0.05);
    pen.stroke(corner, foot, 0.3, pen.ink(0.6), 0.12);
    pen.stroke([x + 0.3, y + 0.15], [foot[0] + 0.35, foot[1] + 0.1], 0.5, pen.shade(0.16), 0.12);
  });
}

/** Un œillet de métal au coin d'une bâche. */
export function drawEyelet(pen: SacredPen, x: number, y: number) {
  pen.disc(x, y, 0.36, pen.ink(), 9);
  pen.disc(x, y, 0.18, shiftTone(pen.look.stone, 0.3), 7);
}
