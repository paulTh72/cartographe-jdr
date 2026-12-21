/**
 * lindens
 * Les trois tilleuls de place : touffu avec son banc rond, très vieux dans son muret, et en fleur sur un carré
 * d'herbe entouré de bancs.
 */
import { TAU } from '../../core/constants.js';
import type { Point } from '../sea-waves/wave-brush.js';
import { drawLindenCrown } from './linden-crown.js';
import { vividOrPlain } from './plaza-colors.js';
import { polarPoint, rectangleAt } from './plaza-geometry.js';
import { PlazaPen } from './plaza-pen.js';

/** Grosses branches du vieux tilleul, vues dans les trouées de son feuillage. */
const OLD_BRANCHES = 9;
/** Carré du tilleul en fleur : côté de la bordure de pierre et côté de la pelouse. */
const LAWN_BORDER_SIZE = 33;
const LAWN_SIZE = 29;
const LAWN_TUFTS = 44;
/** Fleurs semées dans la couronne, et rayon où elles tombent. */
const BLOSSOMS = 46;
const BLOSSOM_AREA_RADIUS = 11.8;

/** Tilleul touffu, entouré d'un banc de bois rond. */
export function drawBenchLinden(pen: PlazaPen) {
  pen.drum(0, 0, 18, pen.tones.stone, 0.5, 1.4);
  pen.radialJoints({ inner: 15.6, outer: 18, count: 26 });
  pen.drum(0, 0, 15.4, pen.tones.wood, 0.45, 1);
  pen.ring(0, 0, 14.2, 0.26, pen.tones.hatch);
  pen.radialJoints({ inner: 12.6, outer: 15.4, count: 22, width: 0.34 });
  drawLindenCrown(pen, 13, 11);
}

/** Très vieux tilleul : terre nue dans un muret, branches visibles entre les bouquets. */
export function drawOldLinden(pen: PlazaPen) {
  const { stone, wall, wood, ink } = pen.tones;
  pen.drum(0, 0, 18.5, stone, 0.6, 1.8);
  pen.radialJoints({ inner: 15.6, outer: 18.5, count: 20, width: 0.34 });
  pen.drum(0, 0, 15.4, vividOrPlain(pen.tones, ['#b99b6e', '#a08258', '#6f5638'], wall), 0.4);
  for (let i = 0; i < OLD_BRANCHES; i++) {
    const angle = (i * TAU) / OLD_BRANCHES + pen.random() * 0.3,
      length = 11 + pen.random() * 3.4,
      branch: Point[] = [[0, 0], polarPoint(angle, length / 2), polarPoint(angle + 0.18, length)];
    pen.curve(branch, 2.5, ink, 0.35);
    pen.curve(branch, 1.6, wood[1], 0.3);
  }
  drawLindenCrown(pen, 14.5, 12, 3);
}

/** Tilleul en fleur dans un carré d'herbe, quatre bancs droits autour. */
export function drawBloomingLinden(pen: PlazaPen) {
  drawLawn(pen);
  for (let side = 0; side < 4; side++) pen.placed(0, 0, (side * TAU) / 4, () => drawBench(pen, 20));
  drawLindenCrown(pen, 13.2, 10);
  const blossomColor = vividOrPlain(pen.tones, '#f6ecb0', pen.tones.wall[0]);
  for (let i = 0; i < BLOSSOMS; i++) {
    const [x, y] = polarPoint(pen.random() * TAU, Math.sqrt(pen.random()) * BLOSSOM_AREA_RADIUS);
    for (let petal = 0; petal < 3; petal++) {
      const [petalX, petalY] = polarPoint((petal * TAU) / 3, 0.34, x, y);
      pen.fillDisc(petalX, petalY, 0.3, blossomColor);
    }
  }
}

/** Le carré d'herbe et sa bordure de pierre. */
function drawLawn(pen: PlazaPen) {
  const { stone, meadow, hatch } = pen.tones,
    edge = LAWN_BORDER_SIZE / 2,
    lawn = rectangleAt(0, 0, LAWN_SIZE, LAWN_SIZE);
  pen.block(rectangleAt(0, 0, LAWN_BORDER_SIZE, LAWN_BORDER_SIZE), stone, 0.55, 1.2, 0.3);
  for (let i = 1; i < 9; i++)
    for (const side of [-1, 1]) {
      const along = -edge + i * 3.7 + pen.random() * 0.6;
      pen.line([along, side * edge], [along, side * (edge - 1.9)], 0.26, hatch);
      pen.line([side * edge, along], [side * (edge - 1.9), along], 0.26, hatch);
    }
  pen.fillPolygon(lawn, meadow[1]);
  pen.outline(lawn, 0.38);
  for (let i = 0; i < LAWN_TUFTS; i++)
    pen.grassTuft(-13.4 + pen.random() * 26.8, -12.4 + pen.random() * 25.8, 1 + pen.random() * 0.4, 0.35);
}

/** Un banc droit de deux planches, à `distance` du tronc. */
function drawBench(pen: PlazaPen, distance: number) {
  pen.block(rectangleAt(0, distance, 12, 3), pen.tones.wood, 0.42, 1);
  for (const y of [distance - 0.5, distance + 0.5]) pen.line([-5.8, y], [5.8, y], 0.24, pen.tones.hatch);
}
