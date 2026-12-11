/**
 * octopus
 * La pieuvre géante : sa tête en forme d'œuf sort de l'eau entre six bras levés qui s'enroulent,
 * couverts de ventouses. Dessin tourné vers le lecteur, la ligne d'eau en y = 8, environ 75 unités de large.
 */
import { Point, smoothCurve, thinLine } from '../sea-waves/wave-brush.js';
import type { WaveTones } from '../sea-waves/wave-tones.js';
import { drawTube, engraveShape, tubeOutline } from './engraving-brush.js';
import type { Hatching } from './engraving-brush.js';
import { drawSplash, drawSwirlingWater } from './engraved-water.js';
import { drawEye, drawFrontMouth } from './moods.js';
import type { Mood } from './moods.js';

/** Ligne d'eau du dessin. */
const WATERLINE = 8;

/** Bras de la pieuvre, côté gauche ; ceux de droite sont leur reflet un peu déformé. */
const OCTOPUS_ARMS: Point[][] = [
  [
    [-11, 10],
    [-12, 0],
    [-14, -10],
    [-13, -19],
    [-16.5, -23],
    [-19.5, -20.5],
    [-17.5, -18],
  ],
  [
    [-19, 10],
    [-21, 1],
    [-25, -6],
    [-30, -8],
    [-32.5, -5],
    [-30.5, -3],
  ],
  [
    [-27, 10],
    [-31, 4],
    [-36, 2],
    [-39.5, 4],
    [-38, 7],
  ],
];
/** Tête de la pieuvre, en forme d'œuf qui sort de l'eau. */
const OCTOPUS_MANTLE: Point[] = [
  [-7.5, WATERLINE],
  [-9.5, -2],
  [-8.5, -12],
  [-4.5, -20],
  [0, -22.5],
  [4.5, -20],
  [8.5, -12],
  [9.5, -2],
  [7.5, WATERLINE],
];
/** Ombre de la tête, côté droit, puis contre-hachures au bas de la tête. */
const MANTLE_SHADE: Hatching = {
  guide: [
    [11, 9],
    [10, -6],
    [3, -26],
  ],
  step: [-0.7, 0],
  count: 12,
};
const MANTLE_CROSS_SHADE: Hatching = {
  guide: [
    [-12, 2],
    [12, 6],
  ],
  step: [0, 0.9],
  count: 7,
};
/** Écart entre deux ventouses, en points de la ligne centrale lissée. */
const SUCKER_SPACING = 4;

/** Largeur d'un bras : épais à la sortie de l'eau, fin au bout. */
function armWidth(t: number) {
  return 3.8 * (1 - t) + 0.4;
}

/** Pieuvre géante : la tête sort de l'eau, six bras levés qui s'enroulent. */
export function drawGiantOctopus(c: CanvasRenderingContext2D, tones: WaveTones, mood: Mood) {
  OCTOPUS_ARMS.forEach((arm, i) => {
    // Le reflet est un peu décalé pour que les deux côtés ne paraissent pas copiés.
    const mirrored = arm.map(
      ([x, y], point): Point => [-x + (point % 2) * (i + 1) * 0.5, y + (point > 1 ? i * 0.8 : 0)],
    );
    for (const side of [arm, mirrored]) {
      drawTube(c, tones, side, armWidth);
      drawSuckers(c, tones, side);
    }
  });
  engraveShape(c, OCTOPUS_MANTLE, tones, 0.7, MANTLE_SHADE, MANTLE_CROSS_SHADE);
  // Plis de la peau du haut de la tête.
  for (let fold = 0; fold < 4; fold++)
    thinLine(
      c,
      [
        [-5 + fold * 1.2, -18 + fold * 3],
        [-1 + fold * 0.4, -19 + fold * 3.4],
        [3 + fold * 0.3, -17 + fold * 3],
      ],
      0.3,
      tones.hatch,
    );
  // Les deux yeux regardent vers le milieu de la tête.
  drawEye(c, -4, 0, 1.5, tones, mood);
  drawEye(c, 4.5, 0, 1.5, tones, mood, -1);
  drawFrontMouth(c, tones, 0.3, 4.5, 2.5, mood);
  drawSwirlingWater(c, tones, 34, WATERLINE);
  drawSplash(c, tones, -8, WATERLINE, 4, -1);
  drawSplash(c, tones, 8, WATERLINE, 4, 1);
}

/** Ventouses le long du bord intérieur d'un bras, de plus en plus petites vers le bout. */
function drawSuckers(c: CanvasRenderingContext2D, tones: WaveTones, arm: Point[]) {
  const curve = smoothCurve(arm, 5),
    edge = tubeOutline(arm, (t) => armWidth(t) * 0.55)
      .slice(curve.length)
      .reverse();
  c.fillStyle = tones.engravedPaper;
  c.strokeStyle = tones.ink;
  c.lineWidth = 0.3;
  for (let i = SUCKER_SPACING; i < curve.length - SUCKER_SPACING; i += SUCKER_SPACING) {
    const radius = armWidth(i / (curve.length - 1)) * 0.2;
    c.beginPath();
    c.arc(edge[i][0], edge[i][1], radius, 0, Math.PI * 2);
    c.fill();
    c.stroke();
  }
}
