/**
 * brigandine-spruce
 * L'épicéa de Brigandine, choisi sur planche : branches souples aux aiguilles claires, sur trois étages.
 */
import { leafTone } from '../../forest/trees/tree-pen.js';
import type { Point } from '../../sea-waves/wave-brush.js';
import { lightToward } from '../foliage/clump-layouts.js';
import { tones } from '../plant-palettes.js';
import { type PlantPen, pointAt, taperedBy } from '../plant-pen.js';
import { type Bough, createBoughs } from './boughs.js';

const NEEDLE_TONES = tones('#d2d2ce', '#a4a4a0', '#686865');
const HEART_COLOR = '#4a4a48';
const BOUGH_LENGTH = 9.3;
/** Étages, du bas vers la pointe : longueur des branches (en part de la plus longue) et leur nombre. */
const TIERS = [
  [1, 11],
  [0.66, 10],
  [0.36, 8],
];

/** Dessine l'épicéa. */
export function drawBrigandineSpruce(pen: PlantPen) {
  const { ink } = pen.palette,
    tiers = TIERS.map(([share, count]) =>
      createBoughs(pen, count, BOUGH_LENGTH * share, 0.07, false).map((bough) => ({
        ...bough,
        bend: (pen.random() - 0.5) * 0.35,
      })),
    );
  pen.castShadow(1.5, (context) => {
    for (const { angle, length } of tiers[0]) {
      context.beginPath();
      context.moveTo(0, 0);
      context.quadraticCurveTo(...pointAt(angle - 0.42, length * 0.8), ...pointAt(angle, length));
      context.quadraticCurveTo(...pointAt(angle + 0.42, length * 0.8), 0, 0);
      context.fill();
    }
  });
  pen.dab(0, 0, 3, 3, 0, HEART_COLOR);
  tiers.forEach((boughs, tier) => {
    boughs.sort((first, second) => lightToward(first.angle) - lightToward(second.angle));
    for (const bough of boughs) drawNeedledBough(pen, bough, lightToward(bough.angle) + tier * 0.12);
  });
  pen.dab(0, 0, 0.62, 0.62, 0, ink);
  pen.dab(-0.05, -0.05, 0.4, 0.4, 0, NEEDLE_TONES.light);
}

/** Une branche et ses aiguilles, cernées d'encre puis peintes une claire, une foncée. */
function drawNeedledBough(pen: PlantPen, { angle, length, bend }: Bough & { bend: number }, light: number) {
  const { ink } = pen.palette,
    along = (t: number) => pointAt(angle + bend * t * t, length * t),
    needles: Point[][] = [];
  for (let t = 0.16; t < 0.97; t += 0.5 / length + 0.012)
    for (const side of [-1, 1]) {
      const start = along(t),
        direction = angle + bend * t * 2 + side * (0.85 - t * 0.3),
        widest = length * 0.36 * (1.02 - t) * Math.min(1, 0.4 + t * 2) + 0.35,
        reach = widest * (0.85 + pen.random() * 0.3);
      needles.push([start, pointAt(direction, reach * 0.6, start), pointAt(direction - side * 0.22, reach, start)]);
    }
  const spine = [0, 0.35, 0.7, 1.02].map(along);
  for (const needle of needles) pen.ribbon(needle, taperedBy(0.62, 0.75), ink);
  pen.ribbon(spine, taperedBy(0.95, 0.8), ink);
  needles.forEach((needle, i) =>
    pen.ribbon(needle, taperedBy(0.34, 0.75), leafTone(NEEDLE_TONES, light + (i % 2 ? -0.16 : 0.14))),
  );
  pen.ribbon(spine, taperedBy(0.5, 0.8), leafTone(NEEDLE_TONES, light + 0.25));
}
