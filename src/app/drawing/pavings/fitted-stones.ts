/**
 * fitted-stones
 * Les deux pavages de pierres sans rang : grandes dalles irrégulières emboîtées comme un puzzle, et galets de rivière
 * serrés. Les pierres sont posées sur une grille dérangée ; une dalle occupe tout ce qui est plus proche d'elle que de
 * ses voisines.
 */
import { TAU } from '../../core/constants.js';
import { fadeColor } from '../plazas/plaza-colors.js';
import { pointBetween } from '../plazas/plaza-geometry.js';
import type { Point } from '../sea-waves/wave-brush.js';
import { type PavingArea, PavingPen, randomForStone } from './paving-pen.js';

/** Écart moyen entre deux pierres, désordre de leur grille (0 : régulière) et graine de leurs tirages. */
interface StoneLayout {
  spacing: number;
  disorder: number;
  seed: number;
}

const FLAGSTONES: StoneLayout = { spacing: 9.5, disorder: 0.85, seed: 11 };
const PEBBLES: StoneLayout = { spacing: 4, disorder: 0.62, seed: 66 };
/** Une dalle s'emboîte avec les pierres jusqu'à cette distance, en rangs et en colonnes. */
const NEIGHBOR_REACH = 2;
/** Largeur du joint entre deux dalles, en part de leur taille. */
const FLAGSTONE_JOINT_SHARE = 0.05;
/** Rayons d'un galet, long et court, et ce qu'un tirage leur ajoute. */
const PEBBLE_LENGTH = 2.1;
const PEBBLE_WIDTH = 1.75;
const PEBBLE_SPREAD = 0.35;

/** Milieu de la pierre (column, row) : une rangée sur deux est décalée, puis chaque pierre est un peu déplacée. */
function stoneCenter({ spacing, disorder, seed }: StoneLayout, column: number, row: number): Point {
  const random = randomForStone(column, row, seed);
  return [
    (column + (row & 1) * 0.5 + (random() - 0.5) * disorder) * spacing,
    (row + (random() - 0.5) * disorder) * spacing,
  ];
}

/** Appelle `visit` pour chaque pierre qui peut toucher la partie à dessiner. */
function forEachStone(area: PavingArea, spacing: number, visit: (column: number, row: number) => void) {
  for (let row = Math.floor(area.top / spacing) - 1; row <= area.bottom / spacing + 1; row++)
    for (let column = Math.floor(area.left / spacing) - 2; column <= area.right / spacing + 1; column++)
      visit(column, row);
}

/** Garde la partie du polygone plus proche de `center` que de `neighbor`. */
function keepNearestPart(polygon: Point[], center: Point, neighbor: Point): Point[] {
  const dx = neighbor[0] - center[0],
    dy = neighbor[1] - center[1],
    middle = pointBetween(center, neighbor, 0.5),
    distancePast = ([x, y]: Point) => (x - middle[0]) * dx + (y - middle[1]) * dy,
    kept: Point[] = [];
  polygon.forEach((from, i) => {
    const to = polygon[(i + 1) % polygon.length],
      fromPast = distancePast(from),
      toPast = distancePast(to);
    if (fromPast <= 0) kept.push(from);
    if (fromPast * toPast < 0) kept.push(pointBetween(from, to, fromPast / (fromPast - toPast)));
  });
  return kept;
}

/** Contour d'une dalle emboîtée entre ses voisines, joint compris. */
function flagstoneOutline(layout: StoneLayout, column: number, row: number): Point[] {
  const center = stoneCenter(layout, column, row),
    [x, y] = center,
    reach = layout.spacing * 2;
  let outline: Point[] = [
    [x - reach, y - reach],
    [x + reach, y - reach],
    [x + reach, y + reach],
    [x - reach, y + reach],
  ];
  for (let rowStep = -NEIGHBOR_REACH; rowStep <= NEIGHBOR_REACH; rowStep++)
    for (let columnStep = -NEIGHBOR_REACH; columnStep <= NEIGHBOR_REACH; columnStep++)
      if (rowStep || columnStep)
        outline = keepNearestPart(outline, center, stoneCenter(layout, column + columnStep, row + rowStep));
  return outline.map((point) => pointBetween(point, center, FLAGSTONE_JOINT_SHARE));
}

/** Grandes dalles irrégulières, emboîtées comme un puzzle. */
export function drawIrregularFlagstones(pen: PavingPen, area: PavingArea) {
  pen.fillBed(area, pen.shadeGround(-0.12));
  forEachStone(area, FLAGSTONES.spacing, (column, row) => {
    const outline = flagstoneOutline(FLAGSTONES, column, row),
      random = randomForStone(column, row, FLAGSTONES.seed + 1);
    if (outline.length > 2) pen.stone(outline, pen.stoneColor(random, 0.09, 0.3), random, 0.42);
  });
  pen.wear(area, 1.1, FLAGSTONES.seed);
}

/** Galets de rivière serrés dans la terre. */
export function drawRiverPebbles(pen: PavingPen, area: PavingArea) {
  pen.fillBed(area, pen.accentStone('#8a7758', 0.45, -0.24));
  const litColor = fadeColor(pen.shadeGround(0.4), 0.7);
  forEachStone(area, PEBBLES.spacing, (column, row) => {
    const [x, y] = stoneCenter(PEBBLES, column, row),
      random = randomForStone(column, row, PEBBLES.seed + 1),
      length = PEBBLE_LENGTH + random() * PEBBLE_SPREAD,
      width = PEBBLE_WIDTH + random() * PEBBLE_SPREAD;
    pen.fillEllipse(x, y, length, width, random() * TAU, pen.stoneColor(random, 0.13, 0.4));
    const shadow: Point[] = [
        [x + length * 0.95, y - 0.5],
        [x + length * 0.72, y + width * 0.72],
        [x - 0.5, y + width * 0.98],
      ],
      light: Point[] = [
        [x - length * 0.6, y],
        [x - length * 0.35, y - width * 0.5],
        [x + 0.2, y - width * 0.62],
      ];
    pen.curve(shadow, 0.42, pen.jointColor, 0.1);
    pen.curve(light, 0.32, litColor, 0.1);
  });
  pen.wear(area, 1.4, PEBBLES.seed);
}
