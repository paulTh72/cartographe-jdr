/**
 * turtle
 * La tortue géante qui nage au ras de l'eau : une carapace en dôme gravée de grandes écailles, une
 * bordure découpée, la tête ridée tendue vers l'avant et une patte en rame qui fend l'eau.
 * Dessin tourné vers la droite, la ligne d'eau en y = 8, environ 70 unités de large.
 */
import { Point, thinLine } from '../sea-waves/wave-brush.js';
import type { WaveTones } from '../sea-waves/wave-tones.js';
import { drawRings, drawTube, engraveShape, penLine } from './engraving-brush.js';
import type { Hatching } from './engraving-brush.js';
import { drawSplash, drawSwirlingWater } from './engraved-water.js';
import { drawEye, drawMouthCorner } from './moods.js';
import type { Mood } from './moods.js';

/** Ligne d'eau du dessin. */
const WATERLINE = 8;

/** Carapace en dôme, posée sur l'eau. */
const SHELL: Point[] = [
  [-22, 6],
  [-20, -2],
  [-12, -9.5],
  [0, -12],
  [12, -9.5],
  [20, -2],
  [22, 6],
  [0, 7],
];
const SHELL_SHADE: Hatching = {
  guide: [
    [-24, 9],
    [0, 9.5],
    [24, 9],
  ],
  step: [0, -0.7],
  count: 13,
};
const SHELL_CROSS_SHADE: Hatching = {
  guide: [
    [18, -6],
    [25, 6],
  ],
  step: [-0.9, 0],
  count: 9,
};
/** Bordure de la carapace : bande découpée en petites écailles. */
const RIM: Point[] = [
  [-23, 6],
  [-21, 2],
  [0, 4],
  [21, 2],
  [23, 6],
  [22.5, 8],
  [0, 8.5],
  [-22.5, 8],
];
/** Lignes qui séparent les grandes écailles du dos : trois rangées, chacune entre deux courbes. */
const SHELL_ROWS: Point[][] = [
  [
    [-19, 1],
    [-10, -2.5],
    [0, -3.5],
    [10, -2.5],
    [19, 1],
  ],
  [
    [-14, -6.5],
    [-6, -8.5],
    [0, -9],
    [6, -8.5],
    [14, -6.5],
  ],
];
/** Séparations en travers des écailles, de haut en bas de chaque rangée. */
const SHELL_SEAMS: Point[][] = [
  [
    [-6, -8.6],
    [-7.5, -3.3],
  ],
  [
    [6, -8.6],
    [7.5, -3.3],
  ],
  [
    [-13, -6.8],
    [-15, -1.4],
  ],
  [
    [13, -6.8],
    [15, -1.4],
  ],
  [
    [-11.5, -2.2],
    [-12.5, 3],
  ],
  [
    [0, -3.5],
    [0, 3.6],
  ],
  [
    [11.5, -2.2],
    [12.5, 3],
  ],
  [
    [0, -12],
    [0, -9],
  ],
];
/** Cou tendu et tête au bec crochu, à droite. */
const NECK: Point[] = [
  [17, 4],
  [23, 1.5],
  [27, 0],
];
const HEAD: Point[] = [
  [25, -2.5],
  [29, -4.5],
  [33.5, -3.5],
  [35.5, -0.5],
  [34, 2.5],
  [29.5, 3.5],
  [25.5, 2.5],
];
const HEAD_SHADE: Hatching = {
  guide: [
    [24, 5],
    [36, 4],
  ],
  step: [0, -0.6],
  count: 5,
};
const BEAK: Point[] = [
  [35.5, -0.5],
  [32.5, 0.6],
  [29.5, 0.4],
];
/** Pattes en rame : celle de devant fend l'eau, celle de derrière dépasse à peine. */
const FRONT_FLIPPER: Point[] = [
  [10, 5],
  [16, 4],
  [24, 6],
  [31, 10],
  [22, 9.5],
  [13, 8.5],
];
const BACK_FLIPPER: Point[] = [
  [-17, 4],
  [-24, 2.5],
  [-31, 5],
  [-33, 8],
  [-24, 8.5],
];
const FLIPPER_SHADE: Hatching = {
  guide: [
    [12, 9],
    [22, 10],
    [32, 11],
  ],
  step: [0, -0.6],
  count: 7,
};

/** Tortue géante qui nage, carapace en dôme et tête tendue vers l'avant. */
export function drawGiantTurtle(c: CanvasRenderingContext2D, tones: WaveTones, mood: Mood) {
  drawSwirlingWater(c, tones, 34, WATERLINE);
  engraveShape(c, BACK_FLIPPER, tones, 0.6, {
    guide: [
      [-32, 9],
      [-18, 9],
    ],
    step: [0, -0.6],
    count: 4,
  });
  drawTube(c, tones, NECK, () => 5.5);
  drawRings(c, NECK, () => 5.5, 2, tones.hatch);
  engraveShape(c, HEAD, tones, 0.7, HEAD_SHADE);
  thinLine(c, BEAK, 0.6, tones.ink);
  drawEye(c, 30, -1.5, 0.9, tones, mood);
  drawMouthCorner(c, tones, BEAK[2], 0, 1.2, mood);
  engraveShape(c, SHELL, tones, 0.8, SHELL_SHADE, SHELL_CROSS_SHADE);
  for (const row of SHELL_ROWS) penLine(c, row, 0.6, tones.ink);
  for (const seam of SHELL_SEAMS) penLine(c, seam, 0.5, tones.ink);
  engraveShape(c, RIM, tones, 0.6, {
    guide: [
      [-24, 9],
      [24, 9],
    ],
    step: [0, -0.7],
    count: 4,
  });
  for (let x = -20; x <= 20; x += 4)
    penLine(
      c,
      [
        [x, 4.3 - Math.abs(x) * 0.1],
        [x * 1.03, 8.3],
      ],
      0.4,
      tones.ink,
    );
  engraveShape(c, FRONT_FLIPPER, tones, 0.6, FLIPPER_SHADE);
  drawSplash(c, tones, 31, WATERLINE + 1, 4, 1);
}
