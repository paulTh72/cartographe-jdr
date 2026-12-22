/**
 * painted-conifer
 * Le sapin de DnD peint : quatre jupes de branches pointues posées l'une sur l'autre.
 */
import { TAU } from '../../../core/constants.js';
import { leafTone } from '../../forest/trees/tree-pen.js';
import { fadeColor } from '../../plazas/plaza-colors.js';
import type { Point } from '../../sea-waves/wave-brush.js';
import { lightToward } from '../foliage/clump-layouts.js';
import { tones } from '../plant-palettes.js';
import { type PlantPen, pointAt } from '../plant-pen.js';
import { type Bough, createBoughs } from './boughs.js';

const SKIRT_TONES = tones('#4f9f80', '#256e5e', '#124542');
/** Jupes, de la plus large à la pointe : longueur des branches et leur nombre dans le modèle du milieu. */
const SKIRTS = [
  [9.6, 13],
  [7.5, 11],
  [5.4, 9],
  [3.3, 7],
];
/** Où se trouve la pointe de chaque modèle. */
const TOPS: Point[] = [
  [-0.3, -0.3],
  [0.4, -0.2],
  [-0.2, 0.3],
];
/** Décalage de l'ombre d'une jupe sur celle du dessous. */
const SKIRT_SHADOW_SHIFT = 0.55;

/** Dessine un sapin. */
export function drawPaintedConifer(pen: PlantPen, variant: number) {
  const [topX, topY] = TOPS[variant];
  pen.castShadow(1.5, (context) => {
    context.beginPath();
    context.arc(0, 0, 8.1, 0, TAU);
    context.fill();
  });
  SKIRTS.forEach(([length, count], tier) => {
    const rise = tier / 3.4,
      boughs = createBoughs(pen, count + variant - 1, length, 0.07, false);
    drawSkirt(pen, boughs, [topX * rise, topY * rise], length, tier);
  });
  pen.dab(topX, topY, 0.5, 0.45, 0, SKIRT_TONES.light);
}

/** Une jupe : son ombre sur celle du dessous, son aplat dégradé et les touches de ses branches. */
function drawSkirt(pen: PlantPen, boughs: Bough[], center: Point, length: number, tier: number) {
  const border = traceSkirtBorder(boughs, center, length);
  if (tier)
    pen.fillShape(
      border.map(([x, y]) => [x + SKIRT_SHADOW_SHIFT, y + SKIRT_SHADOW_SHIFT]),
      fadeColor(SKIRT_TONES.dark, 0.6),
    );
  pen.traceOutline(border);
  pen.fillGradient(
    [-length * 0.8, -length * 0.8],
    [length * 0.8, length * 0.8],
    [
      [0, leafTone(SKIRT_TONES, 0.62 + tier * 0.1)],
      [0.5, leafTone(SKIRT_TONES, 0.36 + tier * 0.08)],
      [1, leafTone(SKIRT_TONES, 0.08 + tier * 0.06)],
    ],
  );
  for (const { angle, length: reach } of boughs) {
    for (let i = 0; i < 4; i++) {
      const turned = angle + (pen.random() - 0.5) * 0.26,
        start = pointAt(turned, reach * (0.55 + pen.random() * 0.12), center),
        end = pointAt(angle + (turned - angle) * 0.6, reach * (0.8 + pen.random() * 0.12), center),
        light = lightToward(angle) + 0.12 + tier * 0.06 + (pen.random() - 0.5) * 0.35;
      pen.stroke([start, end], 0.42, leafTone(SKIRT_TONES, light), 0.2);
    }
    const fold = [pointAt(angle, length * 0.35, center), pointAt(angle + 0.03, reach * 0.93, center)];
    pen.stroke(fold, 0.22, fadeColor(SKIRT_TONES.dark, 0.6));
  }
}

/** Le bord d'une jupe : une pointe par branche, avec un cran de chaque côté. */
function traceSkirtBorder(boughs: Bough[], center: Point, length: number): Point[] {
  return boughs.flatMap(({ angle, length: reach }, i) => {
    const next = boughs[(i + 1) % boughs.length],
      nextAngle = next.angle + (i === boughs.length - 1 ? TAU : 0),
      middle = (angle + nextAngle) / 2,
      border: [number, number][] = [
        [angle, reach],
        [angle + (middle - angle) * 0.45, reach * 0.88],
        [angle + (middle - angle) * 0.5, reach * 0.8],
        [middle, length * 0.72],
        [middle + (nextAngle - middle) * 0.5, next.length * 0.8],
        [middle + (nextAngle - middle) * 0.55, next.length * 0.88],
      ];
    return border.map(([direction, distance]) => pointAt(direction, distance, center));
  });
}
