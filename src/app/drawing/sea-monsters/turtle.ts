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
import { clipAboveWater, drawSplash, drawSwirlingWater } from './engraved-water.js';
import { drawEye, drawMouthCorner } from './moods.js';
import type { Mood } from './moods.js';

/** Ligne d'eau du dessin. */
const WATERLINE = 8;

/** Carapace en dôme, posée sur l'eau. */
const SHELL: Point[] = [
  [-22, 9],
  [-20, 1],
  [-12, -6.5],
  [0, -9],
  [12, -6.5],
  [20, 1],
  [22, 9],
  [0, 10],
];
const SHELL_SHADE: Hatching = {
  guide: [
    [-24, 12],
    [0, 12.5],
    [24, 12],
  ],
  step: [0, -0.7],
  count: 13,
};
const SHELL_CROSS_SHADE: Hatching = {
  guide: [
    [18, -3],
    [25, 9],
  ],
  step: [-0.9, 0],
  count: 9,
};
/** Bordure de la carapace : bande découpée en petites écailles. */
const RIM: Point[] = [
  [-23, 9],
  [-21, 5],
  [0, 7],
  [21, 5],
  [23, 9],
  [22.5, 11],
  [0, 11.5],
  [-22.5, 11],
];
/** Lignes qui séparent les grandes écailles du dos : trois rangées, chacune entre deux courbes. */
const SHELL_ROWS: Point[][] = [
  [
    [-19, 4],
    [-10, 0.5],
    [0, -0.5],
    [10, 0.5],
    [19, 4],
  ],
  [
    [-14, -3.5],
    [-6, -5.5],
    [0, -6],
    [6, -5.5],
    [14, -3.5],
  ],
];
/** Séparations en travers des écailles, de haut en bas de chaque rangée. */
const SHELL_SEAMS: Point[][] = [
  [
    [-6, -5.6],
    [-7.5, -0.3],
  ],
  [
    [6, -5.6],
    [7.5, -0.3],
  ],
  [
    [-13, -3.8],
    [-15, 1.6],
  ],
  [
    [13, -3.8],
    [15, 1.6],
  ],
  [
    [-11.5, 0.8],
    [-12.5, 6],
  ],
  [
    [0, -0.5],
    [0, 6.6],
  ],
  [
    [11.5, 0.8],
    [12.5, 6],
  ],
  [
    [0, -9],
    [0, -6],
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
  [12, 13],
  [17, 6],
  [24, 0.5],
  [31, -2],
  [28, 3.5],
  [20, 10.5],
];
const BACK_FLIPPER: Point[] = [
  [-15, 13],
  [-23, 6.5],
  [-30, 3.5],
  [-28, 8],
  [-19, 14],
];
const FLIPPER_SHADE: Hatching = {
  guide: [
    [14, 12],
    [22, 6],
    [31, 1],
  ],
  step: [-0.5, -0.6],
  count: 6,
};

/** Demi-largeur et hauteur de la partie du dessin qui dépasse de l'eau. */
const ABOVE_WATER_HALF_WIDTH = 45;
const ABOVE_WATER_HEIGHT = 30;
/** Ombre de la patte de derrière et de la bordure de la carapace. */
const BACK_FLIPPER_SHADE: Hatching = {
  guide: [
    [-31, 9],
    [-17, 12],
  ],
  step: [0, -0.6],
  count: 5,
};
const RIM_SHADE: Hatching = {
  guide: [
    [-24, 12],
    [24, 12],
  ],
  step: [0, -0.7],
  count: 4,
};
/** Écart entre deux petites écailles de la bordure. */
const RIM_SCALE_SPACING = 4;

/** Tortue géante qui nage, à moitié dans l'eau : on voit sa carapace, sa tête et le bout de ses pattes. */
export function drawGiantTurtle(c: CanvasRenderingContext2D, tones: WaveTones, mood: Mood) {
  clipAboveWater(c, WATERLINE, ABOVE_WATER_HALF_WIDTH, ABOVE_WATER_HEIGHT);
  engraveShape(c, BACK_FLIPPER, tones, 0.6, BACK_FLIPPER_SHADE);
  drawTube(c, tones, NECK, () => 5.5);
  drawRings(c, NECK, () => 5.5, 2, tones.hatch);
  engraveShape(c, HEAD, tones, 0.7, HEAD_SHADE);
  thinLine(c, BEAK, 0.6, tones.ink);
  drawEye(c, 30, -1.5, 0.9, tones, mood);
  drawMouthCorner(c, tones, BEAK[2], 0, 1.2, mood);
  engraveShape(c, SHELL, tones, 0.8, SHELL_SHADE, SHELL_CROSS_SHADE);
  for (const row of SHELL_ROWS) penLine(c, row, 0.6, tones.ink);
  for (const seam of SHELL_SEAMS) penLine(c, seam, 0.5, tones.ink);
  engraveShape(c, RIM, tones, 0.6, RIM_SHADE);
  for (let x = -20; x <= 20; x += RIM_SCALE_SPACING)
    penLine(
      c,
      [
        [x, 7.3 - Math.abs(x) * 0.1],
        [x * 1.03, 11.3],
      ],
      0.4,
      tones.ink,
    );
  engraveShape(c, FRONT_FLIPPER, tones, 0.6, FLIPPER_SHADE);
  c.restore();
  drawSwirlingWater(c, tones, 34, WATERLINE);
  drawSplash(c, tones, 22, WATERLINE, 4, 1);
  drawSplash(c, tones, -24, WATERLINE, 3, -1);
}
