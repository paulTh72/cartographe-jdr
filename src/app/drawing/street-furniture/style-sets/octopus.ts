/**
 * octopus
 * Le poulpe sculpté de la fontaine en coquille, vu du dessus : quatre bras qui plongent vers l'eau, puis la tête.
 */
import { type Point, shiftTone } from '../../city-houses/house-pen.js';
import type { FurnitureScene } from '../furniture-scene.js';
import {
  drawRimmedDisc,
  drawVolume,
  mirrored,
  smoothClosed,
  smoothSpine,
  type TubePoint,
  tubeOutline,
} from '../shape-tools.js';

/** Bras de droite, du corps à la pointe ; ceux de gauche sont leur reflet. */
const OUTER_ARM: TubePoint[] = [
  [0.8, -5.4, 0.86],
  [3.9, -3.4, 0.74],
  [5, -0.4, 0.55],
  [3.4, 1, 0.35],
  [2.7, -0.1, 0.16],
];
const INNER_ARM: TubePoint[] = [
  [0.8, -4.6, 0.86],
  [1.6, -1.5, 0.7],
  [0.9, 1.4, 0.5],
  [1.7, 3.6, 0.31],
  [2.8, 3.2, 0.12],
];
const HEAD = smoothClosed(
  mirrored([
    [0, -10.4],
    [2.3, -9.3],
    [2.6, -7],
    [1.6, -5],
    [0, -4.5],
  ]),
  4,
);
/** Taches de la tête : place en x et en y. */
const HEAD_SPOTS: Point[] = [
  [-1.1, -8.9],
  [0.5, -9.3],
  [1.3, -8.2],
];
const EYE_X = 1.05;
const EYE_Y = -5.9;
/** Une ventouse tous les deux points d'un bras, tant qu'il est plus large que ceci. */
const THINNEST_SUCKER_ARM = 0.24;

/** Filets d'eau : un au bout de chaque bras du dehors, un sous la tête. */
export const OCTOPUS_SPOUTS: [from: Point, to: Point][] = [
  [
    [-2.7, -0.1],
    [-4.7, 3.6],
  ],
  [
    [2.7, -0.1],
    [4.7, 3.6],
  ],
  [
    [0, -4.2],
    [0, 6.7],
  ],
];

/** Dessine le poulpe, dans la matière sculptée du style. */
export function drawOctopus(scene: FurnitureScene) {
  const { pen, look } = scene,
    color = look.bronze;
  for (const arm of [OUTER_ARM, INNER_ARM]) for (const side of [-1, 1]) drawArm(scene, arm, side);
  drawVolume(pen, HEAD, shiftTone(color, 0.12), {
    rise: 1.2,
    outline: 0.8,
    details() {
      for (const [x, y] of HEAD_SPOTS) pen.disc(x, y, 0.27, shiftTone(color, -0.25), 8);
    },
  });
  for (const side of [-1, 1]) {
    drawRimmedDisc(pen, side * EYE_X, EYE_Y, 0.48, 0.2, shiftTone(pen.accents.gold, 0.3));
    pen.disc(side * EYE_X, EYE_Y + 0.12, 0.2, pen.ink(), 8);
  }
}

/** Un bras et ses ventouses. */
function drawArm({ pen, look }: FurnitureScene, rightArm: TubePoint[], side: number) {
  const arm = rightArm.map(([x, y, halfWidth]): TubePoint => [side * x, y, halfWidth]),
    outline = tubeOutline(arm);
  pen.castShadow(outline, 0.8);
  pen.fill(outline, shiftTone(look.bronze, 0.05));
  pen.inside(outline, () =>
    smoothSpine(arm).forEach(([x, y, halfWidth], i) => {
      if (i % 2 === 0 && halfWidth > THINNEST_SUCKER_ARM)
        pen.disc(x + halfWidth * 0.45, y + 0.1, halfWidth * 0.24, shiftTone(look.bronze, 0.5), 8);
    }),
  );
  pen.outline(outline, 0.3);
}
