/**
 * market-stall
 * Le stand de marché commun à tous les marchands : un comptoir de bois devant, un auvent de toile derrière. Les
 * marchandises (voir `stall-goods.ts`) se posent sur le comptoir.
 */
import type { Point } from '../sea-waves/wave-brush.js';
import { blendColors, shadeColor, vividOrPlain } from './plaza-colors.js';
import { polygonShape, rectangleAt } from './plaza-geometry.js';
import { PlazaPen } from './plaza-pen.js';

const STALL_WIDTH = 20;
/** Bord arrière et bord avant de l'auvent. */
const AWNING_BACK = -9;
const AWNING_FRONT = 1.4;
/** L'auvent s'évase vers l'avant, en part de sa largeur. */
const AWNING_FLARE = 0.05;
/** Nombre de bandes : toile rayée, ou grands lés d'une toile unie. */
const STRIPES = 9;
const PLAIN_PANELS = 5;
/** Profondeur des festons, et des pointes, au bord avant. */
const SCALLOP_DEPTH = 1.35;
const PENNANT_DEPTH = 2;

/** Bord avant de l'auvent : festons ronds, pointes, ou festons sur une toile unie rapiécée. */
export type AwningStyle = 'scalloped' | 'pointed' | 'patched';

/** Ce qui distingue un stand d'un autre. */
export interface StallModel {
  awning: AwningStyle;
  /** Les deux couleurs de la toile. */
  cloth: [string, string];
  drawGoods: (pen: PlazaPen) => void;
}

/** Dessine un stand : comptoir, marchandises, puis auvent. */
export function drawMarketStall(pen: PlazaPen, { awning, cloth, drawGoods }: StallModel) {
  const { wood, wall, thatch, hatch } = pen.tones,
    right = STALL_WIDTH / 2 - 0.6;
  pen.block(rectangleAt(0, 5, STALL_WIDTH - 0.6, 7), wood, 0.5, 1.8);
  for (const y of [3.6, 5.8]) pen.line([-right, y], [right, y + 0.1], 0.24, hatch);
  drawGoods(pen);
  drawAwning(pen, awning, vividOrPlain(pen.tones, cloth, [wall[0], thatch[2]]));
}

/** Abscisse du bord de la bande `stripe`, à la hauteur `y` de l'auvent. */
function stripeEdge(stripe: number, count: number, y: number) {
  const flare = 1 + ((y - AWNING_BACK) / (AWNING_FRONT - AWNING_BACK)) * AWNING_FLARE;
  return (-STALL_WIDTH / 2 + (stripe * STALL_WIDTH) / count) * flare;
}

/** La toile, ses bandes, son bord découpé et ses deux piquets. */
function drawAwning(pen: PlazaPen, awning: AwningStyle, cloth: [string, string]) {
  const { ink, hatch, wood } = pen.tones,
    count = awning === 'patched' ? PLAIN_PANELS : STRIPES,
    back = STALL_WIDTH / 2,
    front = stripeEdge(count, count, AWNING_FRONT),
    corners: Point[] = [
      [-back, AWNING_BACK],
      [back, AWNING_BACK],
      [front, AWNING_FRONT],
      [-front, AWNING_FRONT],
    ],
    shape = polygonShape(corners);
  pen.castShadow(shape, 2.4);
  for (let i = 0; i < count; i++) {
    const color = awning === 'patched' ? shadeColor(cloth[1], pen.jitter(0.06)) : cloth[i % 2];
    drawStripe(pen, i, count, color, awning);
  }
  pen.shade(shape, ink, 0.2);
  pen.curve(
    [
      [-back, -5.6],
      [0, -5.1],
      [back, -5.6],
    ],
    0.34,
    hatch,
  );
  if (awning === 'patched')
    for (const [x, y] of [
      [-6, -3],
      [4, -6.4],
    ])
      drawPatch(pen, x, y, cloth);
  pen.line(corners[0], corners[1], 0.52, ink, 0.006);
  pen.line(corners[1], corners[2], 0.6, ink, 0.01);
  pen.line(corners[3], corners[0], 0.5, ink, 0.01);
  for (const x of [-back, back]) pen.drum(x, AWNING_BACK, 0.8, wood, 0.32);
}

/** Une bande de toile et son feston, ou sa pointe. */
function drawStripe(pen: PlazaPen, stripe: number, count: number, color: string, awning: AwningStyle) {
  const backLeft: Point = [stripeEdge(stripe, count, AWNING_BACK), AWNING_BACK],
    backRight: Point = [stripeEdge(stripe + 1, count, AWNING_BACK) + 0.05, AWNING_BACK],
    frontLeft: Point = [stripeEdge(stripe, count, AWNING_FRONT), AWNING_FRONT],
    frontRight: Point = [stripeEdge(stripe + 1, count, AWNING_FRONT), AWNING_FRONT],
    middle = (frontLeft[0] + frontRight[0]) / 2;
  pen.fillPolygon([backLeft, backRight, frontRight, frontLeft], color);
  if (awning === 'pointed') {
    const tip: Point = [middle, AWNING_FRONT + PENNANT_DEPTH];
    pen.fillPolygon([frontLeft, tip, frontRight], color);
    pen.line(frontLeft, tip, 0.36);
    pen.line(tip, frontRight, 0.42);
  } else {
    const shoulder = (middle - frontLeft[0]) * 0.6,
      shoulderY = AWNING_FRONT + SCALLOP_DEPTH * 0.78,
      scallop: Point[] = [
        frontLeft,
        [middle - shoulder, shoulderY],
        [middle, AWNING_FRONT + SCALLOP_DEPTH],
        [middle + shoulder, shoulderY],
        frontRight,
      ];
    pen.fillSmooth(scallop, color);
    pen.curve(scallop, 0.42, pen.tones.ink, 0.4);
  }
  if (stripe) pen.line(backLeft, frontLeft, 0.26, pen.tones.hatch, 0.01);
}

/** Une pièce cousue sur une toile unie. */
function drawPatch(pen: PlazaPen, x: number, y: number, cloth: [string, string]) {
  const patch = rectangleAt(x, y, 3.6, 2.8);
  pen.fillPolygon(patch, blendColors(cloth[1], cloth[0], 0.4));
  for (const corner of patch) pen.line(corner, [corner[0] * 0.95 + x * 0.05, corner[1] + 0.5], 0.3);
  pen.outline(patch, 0.24);
}
