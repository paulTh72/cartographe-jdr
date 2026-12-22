/**
 * patterned-stones
 * Les trois pavages à motif répété : petits pavés en éventail, briques en chevrons, et damier de losanges.
 */
import { TAU } from '../../core/constants.js';
import { blendColors, shadeColor } from '../plazas/plaza-colors.js';
import { polarPoint } from '../plazas/plaza-geometry.js';
import type { Point } from '../sea-waves/wave-brush.js';
import { type PavingArea, PavingPen, randomForStone } from './paving-pen.js';

/** Éventails : rayon, épaisseur d'un rang de pavés, longueur d'un pavé et jeu entre deux pavés. */
const FAN_RADIUS = 15;
const FAN_ROW_DEPTH = 2.9;
const FAN_STONE_DEPTH = 2.35;
const FAN_STONE_LENGTH = 3.7;
const FAN_STONE_GAP = 0.35;
/** Chaque rang d'éventails recouvre le précédent de la moitié de son rayon. */
const FAN_ROW_STEP = FAN_RADIUS / 2;
/** Éventails des rangs suivants qui recouvrent celui-ci : leur centre, par rapport au sien. */
const COVERING_FANS: Point[] = [
  [-FAN_RADIUS, FAN_ROW_STEP],
  [FAN_RADIUS, FAN_ROW_STEP],
  [0, FAN_ROW_STEP * 2],
];
const FAN_SEED = 22;
/** Briques : largeur (la longueur est le double) et jeu entre deux briques. */
const BRICK_WIDTH = 4.5;
const BRICK_GAP = 0.25;
const BRICK_SEED = 33;
/** Losanges : écart entre deux losanges de la même pierre, et demi-diagonale. */
const LOZENGE_STEP = 12.6;
const LOZENGE_RADIUS = 6.12;
const LOZENGE_SEED = 44;
/** Part des losanges qui ont une veine. */
const VEINED_SHARE = 0.35;

/** Petits pavés en éventail, « en queue de paon ». */
export function drawFanCobbles(pen: PavingPen, area: PavingArea) {
  pen.fillBed(area, pen.shadeGround(-0.1));
  const firstRow = Math.floor((area.top - FAN_RADIUS * 2) / FAN_ROW_STEP),
    firstColumn = Math.floor(area.left / (FAN_RADIUS * 2)) - 1;
  for (let row = firstRow; row * FAN_ROW_STEP < area.bottom; row++)
    for (let column = firstColumn; (column - 1) * FAN_RADIUS * 2 < area.right; column++) drawFan(pen, column, row);
  pen.wear(area, 0.5, FAN_SEED);
}

/** Un éventail : des rangs de pavés en arc, puis son bord. */
function drawFan(pen: PavingPen, column: number, row: number) {
  const random = randomForStone(column, row, FAN_SEED),
    x = column * FAN_RADIUS * 2 + (row & 1) * FAN_RADIUS,
    y = row * FAN_ROW_STEP + FAN_RADIUS;
  pen.fillEllipse(x, y, FAN_RADIUS, FAN_RADIUS, 0, pen.shadeGround(-0.1));
  for (let radius = FAN_RADIUS; radius > FAN_ROW_DEPTH / 2; radius -= FAN_ROW_DEPTH) {
    const count = Math.max(4, Math.round((TAU * radius) / FAN_STONE_LENGTH)),
      turn = random(),
      gap = FAN_STONE_GAP / radius;
    for (let i = 0; i < count; i++) {
      const from = ((i + turn) / count) * TAU + gap,
        to = ((i + 1 + turn) / count) * TAU - gap;
      const outer = radius - 0.25,
        inner = outer - FAN_STONE_DEPTH,
        corners = [
          polarPoint(from, outer, x, y),
          polarPoint(to, outer, x, y),
          polarPoint(to, inner, x, y),
          polarPoint(from, inner, x, y),
        ];
      if (isCoveredByNextFans(corners, x, y)) continue;
      pen.stone(corners, pen.stoneColor(random, 0.1, 0.12), random, 0.26);
    }
  }
  const rim = Array.from({ length: 9 }, (_, i) => polarPoint(Math.PI * (0.97 + (i / 8) * 1.06), FAN_RADIUS, x, y));
  pen.curve(rim, 0.55, pen.jointColor, 0.45);
}

/** Ce pavé de l'éventail centré sur (x, y) sera-t-il caché en entier par un éventail du dessus ? */
function isCoveredByNextFans(corners: Point[], x: number, y: number): boolean {
  return COVERING_FANS.some(([dx, dy]) =>
    corners.every(([cornerX, cornerY]) => Math.hypot(cornerX - x - dx, cornerY - y - dy) < FAN_RADIUS),
  );
}

/** Briques en chevrons (« arête de poisson »). */
export function drawHerringboneBricks(pen: PavingPen, area: PavingArea) {
  const { context: c } = pen,
    halfDiagonal = Math.hypot(area.right - area.left, area.bottom - area.top) / 2,
    centerX = (area.left + area.right) / 2,
    centerY = (area.top + area.bottom) / 2,
    // milieu de la partie à dessiner, dans le repère des briques, tourné d'un huitième de tour
    turnedX = (centerX + centerY) * Math.SQRT1_2,
    turnedY = (centerY - centerX) * Math.SQRT1_2,
    reach = Math.ceil(halfDiagonal / BRICK_WIDTH) + 2,
    middleColumn = Math.round(turnedX / BRICK_WIDTH),
    middleRow = Math.round(turnedY / BRICK_WIDTH);
  pen.fillBed(area, pen.shadeGround(0.06));
  c.save();
  c.rotate(TAU / 8);
  for (let row = middleRow - reach; row <= middleRow + reach; row++)
    for (let column = middleColumn - reach; column <= middleColumn + reach; column++) drawBrick(pen, column, row);
  c.restore();
  pen.wear(area, 0.5, BRICK_SEED);
}

/** La brique qui commence dans cette case du motif, couchée ou debout ; deux cases sur quatre n'en commencent pas. */
function drawBrick(pen: PavingPen, column: number, row: number) {
  const step = (column - row) & 3,
    isLying = step === 0;
  if (!isLying && step !== 3) return;
  const random = randomForStone(column, row, BRICK_SEED),
    left = column * BRICK_WIDTH + BRICK_GAP,
    top = row * BRICK_WIDTH + BRICK_GAP,
    right = (column + (isLying ? 2 : 1)) * BRICK_WIDTH - BRICK_GAP,
    bottom = (row + (isLying ? 1 : 2)) * BRICK_WIDTH - BRICK_GAP,
    corners: Point[] = [
      [left, top],
      [right, top],
      [right, bottom],
      [left, bottom],
    ];
  pen.stone(corners, brickColor(pen, random), random, 0.34);
}

/** Terre cuite plus ou moins rouge, ou un ton de pierre dans les styles sans couleurs vives. */
function brickColor(pen: PavingPen, random: () => number) {
  const { tile } = pen.tones,
    color = pen.isColored
      ? blendColors(pen.ground, tile[random() < 0.7 ? 1 : 0], 0.36 + random() * 0.16)
      : pen.shadeGround(-0.05 - random() * 0.13);
  return shadeColor(color, (random() - 0.5) * 0.1);
}

/** Damier de losanges, en deux pierres. */
export function drawLozengeCheckerboard(pen: PavingPen, area: PavingArea) {
  const darkStone = pen.accentStone('#7f8794', 0.42);
  pen.fillBed(area, pen.shadeGround(-0.12));
  for (let row = Math.floor(area.top / LOZENGE_STEP) - 1; row * LOZENGE_STEP < area.bottom + LOZENGE_STEP; row++)
    for (
      let column = Math.floor(area.left / LOZENGE_STEP) - 1;
      column * LOZENGE_STEP < area.right + LOZENGE_STEP;
      column++
    ) {
      const random = randomForStone(column, row, LOZENGE_SEED),
        x = column * LOZENGE_STEP,
        y = row * LOZENGE_STEP;
      drawLozenge(pen, x, y, pen.shadeGround(0.06 + (random() - 0.5) * 0.09), random);
      const darkColor = shadeColor(darkStone, (random() - 0.5) * 0.12);
      drawLozenge(pen, x + LOZENGE_STEP / 2, y + LOZENGE_STEP / 2, darkColor, random);
    }
  pen.wear(area, 0.6, LOZENGE_SEED);
}

/** Un losange, et parfois une veine dans sa pierre. */
function drawLozenge(pen: PavingPen, x: number, y: number, color: string, random: () => number) {
  const corners: Point[] = [
    [x, y - LOZENGE_RADIUS],
    [x + LOZENGE_RADIUS, y],
    [x, y + LOZENGE_RADIUS],
    [x - LOZENGE_RADIUS, y],
  ];
  pen.stone(corners, color, random, 0.4);
  if (random() >= VEINED_SHARE) return;
  pen.line([x - 2 + random() * 2, y - 1 + random()], [x + 1.5 + random() * 2, y + 0.6 + random() * 1.4], 0.2);
}
