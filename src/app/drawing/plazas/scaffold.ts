/**
 * scaffold
 * L'estrade du crieur et des exécutions : plancher surélevé, escalier, potence avec sa corde, billot et hache.
 */
import type { Point } from '../sea-waves/wave-brush.js';
import { blendColors } from './plaza-colors.js';
import { polygonShape, rectangleAt } from './plaza-geometry.js';
import { PlazaPen } from './plaza-pen.js';

const FLOOR_WIDTH = 30;
const FLOOR_HEIGHT = 22;
const PLANKS = 9;
/** Veines du bois dessinées sur chaque planche. */
const GRAIN_LINES = 4;
const STAIR_STEPS = 4;
/** Position du billot. */
const CHOPPING_BLOCK: Point = [-6, 2];

/** Estrade de bois, escalier à gauche, potence en haut à droite et billot. */
export function drawScaffold(pen: PlazaPen) {
  const { wood } = pen.tones,
    floor = rectangleAt(0, 0, FLOOR_WIDTH, FLOOR_HEIGHT),
    floorShape = polygonShape(floor);
  pen.castShadow(floorShape, 3.2);
  pen.fillShape(floorShape, wood[1]);
  for (let i = 0; i < PLANKS; i++) drawPlank(pen, i);
  pen.shade(floorShape, wood[2], 0.35);
  pen.outline(floor, 0.75);
  for (let i = 0; i < STAIR_STEPS; i++) {
    const step = rectangleAt(-FLOOR_WIDTH / 2 - 1.4 - i * 2.2, 5, 2.1, 7.6);
    pen.block(step, [wood[0], wood[i % 2], wood[2]], 0.42, 1);
  }
  drawGallows(pen);
  drawChoppingBlock(pen);
  for (const [x, y] of [
    [-14, -10],
    [14, 10],
    [-14, 10],
  ])
    pen.block(rectangleAt(x, y, 2.2, 2.2), wood, 0.45);
}

/** Une planche du sol : teinte, veines, coupe et clous. */
function drawPlank(pen: PlazaPen, index: number) {
  const { wood, hatch } = pen.tones,
    height = FLOOR_HEIGHT / PLANKS,
    left = -FLOOR_WIDTH / 2,
    top = -FLOOR_HEIGHT / 2 + index * height,
    tint = pen.random() < 0.5 ? wood[0] : wood[2];
  pen.fillPolygon(
    rectangleAt(0, top + height / 2, FLOOR_WIDTH, height - 0.1),
    blendColors(wood[1], tint, pen.random() * 0.4),
  );
  if (index) pen.line([left, top], [-left, top + pen.jitter(0.3)], 0.34, hatch, 0.003);
  for (let i = 0; i < GRAIN_LINES; i++) {
    const x = left + 2 + pen.random() * (FLOOR_WIDTH - 8),
      grain: Point[] = [
        [x, top + 0.9],
        [x + 2, top + 1.3],
        [x + 4.6, top + 1],
      ];
    pen.curve(grain, 0.22, hatch, 0.1);
  }
  const cut = left + 6 + pen.random() * (FLOOR_WIDTH - 12);
  pen.line([cut, top], [cut, top + height], 0.32);
  for (const side of [-0.7, 0.7]) pen.fillDisc(cut + side, top + height / 2, 0.2, pen.tones.ink);
}

/** La potence vue du dessus : une poutre, son poteau, et la corde qui pend. */
function drawGallows(pen: PlazaPen) {
  const { wood, wheat, hatch } = pen.tones;
  pen.block(rectangleAt(7.6, -7.4, 13, 2), [wood[0], wood[0], wood[2]], 0.5, 4);
  pen.line([2, -7.6], [13.4, -7.2], 0.24, hatch);
  pen.block(rectangleAt(13.4, -7.4, 3, 3), wood, 0.5);
  pen.curve(
    [
      [3.2, -7],
      [2.6, -5],
      [3.2, -3.4],
    ],
    0.55,
    wheat[2],
    0.7,
  );
  pen.ring(3.2, -2, 1.5, 0.6);
}

/** Le billot, ses cernes, et la hache plantée dedans. */
function drawChoppingBlock(pen: PlazaPen) {
  const { wood, stone, beam, hatch } = pen.tones,
    [x, y] = CHOPPING_BLOCK,
    axeHead: Point[] = [
      [x - 2.4, y - 0.2],
      [x - 0.6, y - 2.9],
      [x + 1, y - 1.2],
      [x - 0.4, y + 0.6],
    ];
  pen.drum(x, y, 2.7, wood, 0.5, 1.8);
  pen.ring(x, y, 1.7, 0.24, hatch);
  pen.ring(x, y, 0.8, 0.22, hatch);
  pen.line([x - 0.4, y - 0.4], [x + 6.2, y + 4], 0.75, beam);
  pen.fillPolygon(axeHead, stone[0]);
  pen.outline(axeHead, 0.42);
}
