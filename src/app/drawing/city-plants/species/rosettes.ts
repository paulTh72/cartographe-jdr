/**
 * rosettes
 * Les buissons en rosette : l'agave pirate et la fougère de DnD encre.
 */
import { TAU } from '../../../core/constants.js';
import { leafTone } from '../../forest/trees/tree-pen.js';
import { fadeColor } from '../../plazas/plaza-colors.js';
import { createBoughs } from '../conifers/boughs.js';
import { lightToward } from '../foliage/clump-layouts.js';
import { tones } from '../plant-palettes.js';
import { type PlantPen, pointAt } from '../plant-pen.js';

const AGAVE_TONES = tones('#cfc084', '#a39655', '#6b5d2f');
const FERN_TONES = tones('#f1e8c4', '#d8cf9f', '#a59e70');
/** Couches de feuilles, du bord vers le dessus : longueur en part du rayon, et feuilles en moins. */
const LAYERS = [
  [1, 0],
  [0.72, 2],
  [0.45, 4],
];
/** Courbure des frondes de la fougère. */
const FERN_BEND = 0.35;

/** Une feuille de rosette, tournée vers `angle`. */
type DrawRosetteLeaf = (angle: number, length: number, color: string) => void;

/** Agave aux feuilles en pointe. */
export function drawAgave(pen: PlantPen) {
  const ink = pen.palette.ink;
  drawRosette(pen, 5.4, 11, AGAVE_TONES, (angle, length, color) => {
    pen.leaf([0, 0], angle, { length, widthShare: 0.3, color, ink, lineWidth: 0.3 });
    pen.stroke([[0, 0], pointAt(angle, length * 0.85)], 0.2, fadeColor(ink, 0.8));
  });
}

/** Fougère aux frondes courbées. */
export function drawFernBush(pen: PlantPen) {
  const ink = pen.palette.ink;
  drawRosette(pen, 5.8, 8, FERN_TONES, (angle, length, color) => {
    const along = (t: number) => pointAt(angle + FERN_BEND * t * t, length * t),
      spine = [0, 0.5, 1].map(along);
    pen.stroke(spine, length * 0.1, color, 0.1);
    for (let t = 0.2; t < 0.95; t += 0.17)
      for (const side of [-1, 1]) {
        const reach = length * 0.24 * Math.sin(Math.PI * Math.pow(t, 0.7)) + 0.15,
          look = { length: reach * 1.45, widthShare: 0.36, color, ink, lineWidth: 0.13 };
        pen.leaf(along(t), angle + FERN_BEND * t + side, look);
      }
    pen.stroke(spine, 0.24, ink, 0.3);
  });
}

function drawRosette(
  pen: PlantPen,
  reach: number,
  leafCount: number,
  leafTones: ReturnType<typeof tones>,
  drawLeaf: DrawRosetteLeaf,
) {
  pen.castShadow(1, (context) => {
    context.beginPath();
    context.arc(0, 0, reach * 0.72, 0, TAU);
    context.fill();
  });
  for (const [share, missing] of LAYERS)
    for (const { angle, length } of createBoughs(pen, leafCount - missing, reach * share, 0.1))
      drawLeaf(angle, length, leafTone(leafTones, lightToward(angle) + (1 - share) * 0.45));
}
