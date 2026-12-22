/**
 * willow
 * Le saule de DnD encre : des rameaux souples couverts de feuilles étroites, à une ou deux têtes, ou penché.
 */
import { leafTone } from '../../forest/trees/tree-pen.js';
import type { Point } from '../../sea-waves/wave-brush.js';
import { lightToward } from '../foliage/clump-layouts.js';
import { tones } from '../plant-palettes.js';
import { type PlantPen, pointAt } from '../plant-pen.js';
import { createBoughs } from '../conifers/boughs.js';

const LEAF_TONES = tones('#f3ebc9', '#d6cc9d', '#a39c70');
/** Longueur des rameaux du bord. */
const STRAND_LENGTH = 8;

/** Une tête de saule : sa place et sa taille. */
interface WillowHead {
  center: Point;
  scale: number;
}

const SINGLE_HEAD: WillowHead[] = [{ center: [0, 0], scale: 1 }];
/** Modèles : rameaux du bord, rameaux du dessus, têtes, et penchant vers le bas à droite. */
const WILLOWS = [
  { outerStrands: 24, innerStrands: 12, heads: SINGLE_HEAD, lean: 0 },
  {
    outerStrands: 21,
    innerStrands: 10,
    heads: [
      { center: [-2.3, -1.9], scale: 0.76 },
      { center: [2.3, 2], scale: 0.76 },
    ] as WillowHead[],
    lean: 0,
  },
  { outerStrands: 27, innerStrands: 13, heads: SINGLE_HEAD, lean: 1.2 },
];

/** Dessine un saule. */
export function drawWillow(pen: PlantPen, variant: number) {
  const { outerStrands, innerStrands, heads, lean } = WILLOWS[variant];
  for (const { center, scale } of heads) {
    const [x, y] = center;
    pen.castShadow(1.5, (context) => {
      context.beginPath();
      context.arc(x + lean * 0.5, y + lean * 0.5, 6.7 * scale, 0, 2 * Math.PI);
      context.fill();
    });
    pen.dab(x, y, 4.4 * scale, 4.4 * scale, 0, LEAF_TONES.dark);
    pen.dab(x - 0.2, y - 0.2, 3.8 * scale, 3.8 * scale, 0, leafTone(LEAF_TONES, 0.4));
    for (const [reach, count] of [
      [1, outerStrands],
      [0.62, innerStrands],
    ])
      for (const { angle, length } of createBoughs(pen, count, STRAND_LENGTH * scale * reach, 0.07)) {
        const leaningLength = length * (1 + lean * (Math.cos(angle) + Math.sin(angle)) * 0.07);
        drawStrand(pen, center, angle, leaningLength, lightToward(angle) + (1 - reach) * 0.35);
      }
    pen.dab(x + 0.1, y + 0.1, 0.75, 0.7, 0, pen.palette.ink);
    pen.dab(x, y, 0.48, 0.45, 0, '#c9b48a');
  }
}

/** Un rameau et ses feuilles, d'un côté puis de l'autre. */
function drawStrand(pen: PlantPen, center: Point, angle: number, length: number, light: number) {
  const ink = pen.palette.ink,
    bend = (pen.random() < 0.5 ? -1 : 1) * (0.15 + pen.random() * 0.3),
    along = (t: number) => pointAt(angle + bend * t * t, length * t, center);
  let side = 1;
  for (let t = 0.3; t < 1.01; t += 0.72 / length) {
    pen.leaf(along(Math.min(1, t)), angle + bend * t * 2 + side * 0.5, {
      length: 1.75 + pen.random() * 0.4,
      widthShare: 0.3,
      color: leafTone(LEAF_TONES, light + 0.12 + (pen.random() - 0.5) * 0.35),
      ink,
      lineWidth: 0.13,
    });
    side = -side;
  }
  pen.stroke([along(0.05), along(0.4), along(0.72), along(1)], 0.17, ink, 0.3);
}
