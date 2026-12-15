/**
 * detailed-octopus
 * La pieuvre du style « détaillé », d'après nature : six bras épais qui partent d'une palmure et se tordent, puis
 * le sac du corps penché en arrière (hachures, contre-hachures, peau grenue et verrues), ses plis, les deux yeux
 * saillants à pupille en barre et le siphon. Ligne d'eau en y = 8.
 */
import { Point, fillClosedCurve, taperedStroke } from '../../../sea-waves/wave-brush.js';
import type { WaveTones } from '../../../sea-waves/wave-tones.js';
import { engraveShape, penLine } from '../../engraving-brush.js';
import { drawSplash } from '../../engraved-water.js';
import { WATERLINE, drawAboveWater, drawInside, fillDisc, fixedSequence } from '../style-brush.js';
import {
  DetailedTones,
  crossHatch,
  detailedTones,
  drawDetailedEye,
  drawDetailedWater,
  drawDrops,
  hatchInside,
} from './detailed-brush.js';
import { drawDetailedArm } from './detailed-body.js';

/** Le sac du corps et la tête, d'un seul contour. */
const BODY: Point[] = [
  [-9, 6],
  [-10, 0],
  [-9, -5],
  [-11.5, -10],
  [-13, -17],
  [-11, -23.5],
  [-6, -27],
  [0, -26.5],
  [4, -22.5],
  [5.5, -16],
  [5, -9.5],
  [6.8, -4],
  [7.2, 2],
  [6.5, 6],
];
/** Les six bras, de leur base vers leur bout. */
const ARMS: Point[][] = [
  [
    [-7, 6],
    [-12, 2],
    [-17, -6],
    [-17, -15],
    [-21, -19],
    [-24, -16],
    [-22, -13.5],
  ],
  [
    [-8, 8],
    [-16, 6],
    [-24, 0],
    [-30, -1],
    [-33, 3],
    [-30.5, 5],
  ],
  [
    [-5, 9],
    [-14, 10.5],
    [-26, 9],
    [-36, 6],
  ],
  [
    [3, 6],
    [8, 1],
    [11, -8],
    [16, -14],
    [21, -13.5],
    [22, -9.5],
    [19.5, -8.5],
  ],
  [
    [5, 8],
    [13, 6],
    [20, 0],
    [27, -2.5],
    [31, 1],
    [28.5, 3.5],
  ],
  [
    [4, 9],
    [14, 11],
    [26, 9.5],
    [35, 6.5],
  ],
];
const WEB: Point[] = [
  [-10, 7],
  [-9, 2],
  [-4, 5],
  [0, 2.5],
  [4, 5],
  [8, 2],
  [9, 7],
];
const SIPHON: Point[] = [
  [5.5, -0.5],
  [9, -2],
  [10, 0.4],
  [6.5, 2.2],
];
/** Grains de la peau, puis verrues. */
const SKIN_GRAINS = 120;
const WARTS = 9;

/** Largeur d'un bras : épais à la base, fin au bout. */
function armWidth(t: number) {
  return 5 * (1 - t) ** 0.9 + 0.4;
}

/** Pieuvre gravée en détail. */
export function drawDetailedOctopus(c: CanvasRenderingContext2D, waveTones: WaveTones) {
  const tones = detailedTones(waveTones);
  ARMS.forEach((arm, i) => drawAboveWater(c, () => drawDetailedArm(c, tones, arm, armWidth, 10 + i)));
  engraveShape(c, WEB, tones, 0.4);
  hatchInside(
    c,
    WEB,
    [
      [-11, 8],
      [10, 8],
    ],
    [0, -0.5],
    6,
    tones.shade,
    0.3,
    0.1,
  );
  drawBody(c, tones);
  for (let fold = 0; fold < 3; fold++)
    penLine(
      c,
      [
        [-9.5 + fold * 0.6, -7.5 - fold * 1.1],
        [-3, -8 - fold * 1.3],
        [4.5 - fold * 0.5, -8.5 - fold * 1.1],
      ],
      0.3,
      tones.hatch,
    );
  drawEyes(c, tones);
  engraveShape(c, SIPHON, tones, 0.45);
  drawDetailedWater(c, tones, 38);
  drawSplash(c, tones, -10, WATERLINE, 4.5, -1);
  drawSplash(c, tones, 9, WATERLINE, 4.5, 1);
  drawDrops(c, tones, [-11, WATERLINE - 3], 6, 6, 11);
  drawDrops(c, tones, [10, WATERLINE - 3], 6, 6, 12);
}

/** Le corps : fond, hachures côté ombre, contre-hachures, peau grenue, contour fin à gauche et épais à droite. */
function drawBody(c: CanvasRenderingContext2D, tones: DetailedTones) {
  fillClosedCurve(c, BODY, tones.engravedPaper);
  hatchInside(
    c,
    BODY,
    [
      [7, 8],
      [7, -10],
      [2, -28],
    ],
    [-0.55, 0],
    16,
    tones.shade,
    0.4,
    0.08,
  );
  crossHatch(
    c,
    BODY,
    [
      [0, -28],
      [8, -20],
      [8, 8],
      [0, 8],
      [2, -10],
    ],
    0.9,
    0.55,
    tones.deepShade,
    0.16,
  );
  drawInside(c, BODY, () => drawSkin(c, tones));
  const half = Math.ceil(BODY.length / 2);
  penLine(c, BODY.slice(0, half + 1), 0.55, tones.ink);
  penLine(c, BODY.slice(half), 0.9, tones.ink);
}

/** Peau grenue, plus serrée à l'ombre, et quelques verrues claires ombrées dessous. */
function drawSkin(c: CanvasRenderingContext2D, tones: DetailedTones) {
  const next = fixedSequence(BODY.length * 13);
  for (let grain = 0; grain < SKIN_GRAINS; grain++) {
    const x = -13 + next() * 20,
      y = -27 + next() * 33;
    if (next() < 0.3 + (x + 13) / 28) fillDisc(c, x, y, 0.15 + next() * 0.15, tones.hatch);
  }
  for (let wart = 0; wart < WARTS; wart++) {
    const x = -11 + next() * 15,
      y = -25 + next() * 28,
      radius = 0.4 + next() * 0.5;
    fillDisc(c, x, y, radius, tones.engravedPaper);
    c.strokeStyle = tones.ink;
    c.lineWidth = 0.22;
    c.beginPath();
    c.arc(x, y, radius, 0.2, Math.PI - 0.2);
    c.stroke();
  }
}

/** Deux yeux saillants : ombre dessous, œil à pupille en barre, paupière lourde. */
function drawEyes(c: CanvasRenderingContext2D, tones: DetailedTones) {
  for (const [x, y, facing] of [
    [-6.5, -3, 1],
    [4, -3.2, -1],
  ]) {
    taperedStroke(
      c,
      [
        [x - 2.2, y + 0.4],
        [x, y + 1.8],
        [x + 2.2, y + 0.4],
      ],
      (t) => 0.9 * Math.sin(Math.PI * t),
      tones.shade,
    );
    drawDetailedEye(c, tones, [x, y - 0.4], 1.2, true);
    penLine(
      c,
      [
        [x - 2.1 * facing, y - 1.3],
        [x, y - 2.3],
        [x + 2.1 * facing, y - 1.4],
      ],
      0.6,
      tones.ink,
    );
  }
}
