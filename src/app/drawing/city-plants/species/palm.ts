/**
 * palm
 * Le palmier pirate vu du dessus, à une ou deux têtes : palmes dentelées pliées sur leur nervure, et noix de coco.
 */
import { leafTone } from '../../forest/trees/tree-pen.js';
import { fadeColor } from '../../plazas/plaza-colors.js';
import type { Point } from '../../sea-waves/wave-brush.js';
import { type Bough, createBoughs } from '../conifers/boughs.js';
import { lightToward } from '../foliage/clump-layouts.js';
import { drawFruit } from '../foliage/fruits-and-flowers.js';
import { tones } from '../plant-palettes.js';
import { type PlantPen, pointAt } from '../plant-pen.js';

const FROND_TONES = tones('#ccb970', '#9c8a48', '#665326');
const COCONUT_TONES = tones('#c99a5c', '#96673a', '#5c3a1c');
/** Angles où pendent les noix, autour du tronc. */
const COCONUT_ANGLES = [0.4, 2.4, 4.4];
const FROND_LENGTH = 9.4;
/** Dents de chaque côté d'une palme. */
const FROND_TEETH = 9;

/** Une tête de palmier : sa place et sa taille. */
interface PalmHead {
  center: Point;
  scale: number;
}

const SINGLE_HEAD: PalmHead[] = [{ center: [-0.5, -0.4], scale: 1 }];
/** Modèles : palmes par tête, et têtes. */
const PALMS = [
  { fronds: 9, heads: SINGLE_HEAD },
  {
    fronds: 8,
    heads: [
      { center: [-2.6, -1.7], scale: 0.74 },
      { center: [2.9, 2.2], scale: 0.72 },
    ] as PalmHead[],
  },
  { fronds: 11, heads: SINGLE_HEAD },
];

/** Une palme : une branche courbée de `bend`. */
type Frond = Bough & { bend: number };

/** Dessine un palmier. */
export function drawPalm(pen: PlantPen, variant: number) {
  const { fronds: count, heads } = PALMS[variant];
  for (const { center, scale } of heads) {
    const fronds: Frond[] = createBoughs(pen, count, FROND_LENGTH * scale, 0.1, false).map((bough) => ({
      ...bough,
      bend: (pen.random() < 0.5 ? -1 : 1) * (0.18 + pen.random() * 0.22),
    }));
    pen.castShadow(1.5, (context) => {
      for (const { angle, length, bend } of fronds) {
        const along = (turn: number, t: number) => pointAt(angle + turn + bend * t * t, length * t, center);
        context.beginPath();
        context.moveTo(...center);
        context.quadraticCurveTo(...along(-0.25, 0.6), ...along(0, 1));
        context.quadraticCurveTo(...along(0.25, 0.6), ...center);
        context.fill();
      }
    });
    fronds.sort((first, second) => lightToward(first.angle) - lightToward(second.angle));
    for (const frond of fronds) drawFrond(pen, center, frond);
    for (const angle of COCONUT_ANGLES)
      drawFruit(pen, pointAt(angle, 0.85 * scale, center), 0.72 * scale, COCONUT_TONES, true);
  }
}

/** Une palme dentelée, plus sombre d'un côté de sa nervure. */
function drawFrond(pen: PlantPen, center: Point, { angle, length, bend }: Frond) {
  const along = (t: number) => pointAt(angle + bend * t * t, length * t, center),
    left: Point[] = [],
    right: Point[] = [];
  for (let i = 0; i <= FROND_TEETH; i++) {
    const t = 0.1 + (i / FROND_TEETH) * 0.86,
      [x, y] = along(t),
      heading = angle + bend * t,
      width = length * 0.2 * Math.sin(Math.PI * Math.pow(t, 0.75)) + 0.12;
    for (const [side, edge] of [
      [1, left],
      [-1, right],
    ] as [number, Point[]][]) {
      const tooth = width * (1.1 - pen.random() * 0.25) * side,
        notch = width * 0.35 * side,
        forward = width * 0.75;
      edge.push(
        [x - Math.sin(heading) * notch, y + Math.cos(heading) * notch],
        [
          x + Math.cos(heading) * forward - Math.sin(heading) * tooth,
          y + Math.sin(heading) * forward + Math.cos(heading) * tooth,
        ],
      );
    }
  }
  const shadedEdge = Math.cos(angle) - Math.sin(angle) > 0 ? left : right,
    spine = [0, 0.35, 0.7, 1].map(along);
  pen.fillInkedShape(
    [center, ...left, along(1), ...right.slice().reverse()],
    leafTone(FROND_TONES, lightToward(angle)),
    0.46,
  );
  pen.fillShape([...spine, ...shadedEdge.slice().reverse()], fadeColor(FROND_TONES.dark, 0.35));
  pen.stroke(spine, 0.3, pen.palette.ink, 0.45);
}
