/**
 * ink-shells
 * La tortue et le crabe du style « encre de Chine », au pinceau comme la baleine. La carapace de la tortue est faite
 * d'arcs posés l'un sous l'autre ; celle du crabe, de trois coups, à la manière des peintres chinois. Ligne d'eau
 * en y = 8.
 */
import { drawAboveWater, fillDisc } from '../style-brush.js';
import { drawnOnce } from '../outline-brush.js';
import { InkTones, drawBrushSea, drawSplatter, inkTones } from './ink-brush.js';
import { drawBristleStroke, drawInkEye, drawInkStroke, drawLoadedStroke, flickInk } from './ink-bristle-brush.js';

const TURTLE_NECK = [14, 8, 24, 3, 32, -6, 41, -9];
const TURTLE_SHELL = [-25, 10, -20, -5, -2, -12.5, 15, -6, 22, 10];
/** Traits noirs qui séparent les écailles, puis petits traits du bord. */
const TURTLE_SCUTE_LINES = [
  [-13, -15, -11, -8, -15, -1],
  [-1, -19, -1, -11, -1, -3],
  [11, -14.6, 10, -8, 13.6, -1],
];
const TURTLE_RIM_LINES = [
  [-16, 3.4, -17, 8],
  [-9, 2, -9.6, 8],
  [-3.4, 0.6, -3.6, 8],
  [3, 0.6, 3.2, 8],
  [9, 2, 10, 8],
  [15, 3.6, 16.6, 8],
];

/** Tortue géante à l'encre de Chine. */
export const drawInkTurtle = drawnOnce(
  'encre/tortue',
  (c, tones) => {
    const ink = inkTones(tones);
    drawBrushSea(c, ink, 42, 291);
    drawAboveWater(c, () => {
      const backFlipper = [-20, 5, -31, 3, -42, 9],
        backWidths = [
          [0, 6],
          [0.5, 7],
          [1, 1],
        ],
        neckWidths = [
          [0, 10],
          [0.45, 8],
          [0.72, 10.6],
          [1, 9],
        ],
        neck = { points: TURTLE_NECK, widths: neckWidths, tone: ink.middle, seed: 293, hairs: 12, roundEnd: 0.12 };
      drawBristleStroke(c, ink, { points: backFlipper, widths: backWidths, tone: ink.middle, seed: 292, hairs: 8 });
      drawBristleStroke(c, ink, neck);
      drawTurtleShell(c, ink);
    });
    drawBristleStroke(c, ink, {
      points: [13, 4, 24, 6, 34, 13],
      widths: [
        [0, 6],
        [0.4, 8],
        [1, 0.8],
      ],
      tone: ink.dark,
      seed: 297,
      hairs: 9,
      covers: true,
      roundStart: 0.25,
    });
    drawInkEye(c, ink, [36.6, -10.6], 0.85);
    flickInk(c, [43, -7.6, 38, -6, 34, -6.4], 0.9, ink.black);
    for (const fold of [
      [28, -2, 30, 1.6],
      [25.4, 0.6, 27, 3.6],
    ])
      flickInk(c, fold, 0.6, ink.dark);
  },
  true,
);

/** Arc pâle du bord, grand arc du dos, puis les traits des écailles. */
function drawTurtleShell(c: CanvasRenderingContext2D, ink: InkTones) {
  drawBristleStroke(c, ink, {
    points: [-15, 10, -10, -1, 0, -4, 10, -1, 14, 10],
    widths: [
      [0, 11],
      [0.5, 14],
      [1, 11],
    ],
    tone: ink.pale,
    seed: 294,
    hairs: 10,
  });
  const back = drawBristleStroke(c, ink, {
    points: TURTLE_SHELL,
    widths: [
      [0, 8],
      [0.35, 14],
      [0.6, 14],
      [1, 7],
    ],
    tone: ink.middle,
    seed: 295,
    hairs: 24,
    covers: true,
  });
  drawLoadedStroke(c, ink, back, { side: -0.62, from: 0.06, to: 0.9, width: 5, seed: 296 });
  for (const line of TURTLE_SCUTE_LINES) drawInkStroke(c, line, 1.5, ink.black, 0.12);
  drawInkStroke(c, [-24, 2, -14, -1, -1, -2.6, 12, -1, 21, 2.4], 1.3, ink.black, 0.08);
  for (const line of TURTLE_RIM_LINES) drawInkStroke(c, line, 0.9, ink.dark, 0.1);
}

/** Un coup d'une patte ou d'une pince du côté droit ; le gauche en est le reflet. */
interface CrabStroke {
  points: number[];
  widths: number[][];
  tone: 'black' | 'dark' | 'middle';
  hairs: number;
}

const LEG_WIDTHS = [
  [0, 1.6],
  [0.3, 4.4],
  [0.85, 3.4],
  [1, 1],
];
const LEG_TIP_WIDTHS = [
  [0, 2.4],
  [0.3, 2.4],
  [1, 0.2],
];
/** Trois pattes : un segment au lavis, puis la pointe plus foncée. */
const CRAB_LEGS: CrabStroke[] = [
  { points: [15, -3, 24, -9, 32, -8], widths: LEG_WIDTHS, tone: 'middle', hairs: 5 },
  { points: [33, -7.4, 40, -3, 45, 9], widths: LEG_TIP_WIDTHS, tone: 'dark', hairs: 3 },
  { points: [15, 1, 23, -3, 30, -1], widths: LEG_WIDTHS, tone: 'middle', hairs: 5 },
  { points: [31, -0.4, 36, 4, 38, 11], widths: LEG_TIP_WIDTHS, tone: 'dark', hairs: 3 },
  { points: [13, 4, 19, 2, 24, 4], widths: LEG_WIDTHS, tone: 'middle', hairs: 5 },
  { points: [25, 4.6, 28, 8, 29, 12], widths: LEG_TIP_WIDTHS, tone: 'dark', hairs: 3 },
];
/** Bras, main, grand doigt et petit doigt de la pince. */
const CRAB_CLAW: CrabStroke[] = [
  {
    points: [12, -6, 22, -14.6, 31, -19],
    widths: [
      [0, 5],
      [0.5, 6.4],
      [1, 5.4],
    ],
    tone: 'middle',
    hairs: 7,
  },
  {
    points: [29.6, -17, 35, -24, 33, -32],
    widths: [
      [0, 5],
      [0.4, 11],
      [0.8, 9],
      [1, 5],
    ],
    tone: 'dark',
    hairs: 12,
  },
  {
    points: [35, -29, 37, -38, 29, -46],
    widths: [
      [0, 7],
      [0.4, 5.4],
      [1, 0.5],
    ],
    tone: 'black',
    hairs: 5,
  },
  {
    points: [30, -30, 26, -36, 27.6, -43],
    widths: [
      [0, 5],
      [0.5, 3.6],
      [1, 0.4],
    ],
    tone: 'black',
    hairs: 4,
  },
];

/** Les points d'un trait du côté droit (1) ou retournés à gauche (-1). */
const onSide = (points: number[], side: number) =>
  points.map((coordinate, i) => (i % 2 ? coordinate : coordinate * side));

/** Crabe géant à l'encre de Chine, vu de face. */
export const drawInkCrab = drawnOnce(
  'encre/crabe',
  (c, tones) => {
    const ink = inkTones(tones);
    drawBrushSea(c, ink, 44, 301);
    drawCrabLimbs(c, ink, -1, 311);
    drawCrabLimbs(c, ink, 1, 331);
    drawAboveWater(c, () => drawCarapace(c, ink));
    drawInkStroke(c, [-7, -11, -4.6, -15, 0, -16, 4.6, -15, 7, -11], 1.8, ink.black, 0.06);
    for (const side of [-1, 1]) drawInkStroke(c, onSide([8, -9, 9.4, -1, 7, 7], side), 1, ink.black, 0.08);
    drawSplatter(c, ink, [0, -2], 16, 16, 360);
  },
  true,
);

/** Pattes, pince et œil d'un côté. */
function drawCrabLimbs(c: CanvasRenderingContext2D, ink: InkTones, side: number, seed: number) {
  const drawLimb = ({ points, widths, tone, hairs }: CrabStroke, index: number) =>
    drawBristleStroke(c, ink, {
      points: onSide(points, side),
      widths,
      tone: ink[tone],
      seed: seed + index,
      hairs,
      covers: true,
      roundStart: 0.16,
    });
  drawAboveWater(c, () => CRAB_LEGS.forEach(drawLimb));
  CRAB_CLAW.forEach((stroke, index) => drawLimb(stroke, CRAB_LEGS.length + index));
  drawInkStroke(c, onSide([4, -13, 4.8, -16.6, 5.6, -19], side), 1.3, ink.black, 0.2);
  fillDisc(c, 5.8 * side, -19.6, 1.1, ink.black);
}

/** Carapace en trois coups : les deux flancs, puis le milieu par-dessus. */
function drawCarapace(c: CanvasRenderingContext2D, ink: InkTones) {
  for (const side of [-1, 1]) {
    const flank = drawBristleStroke(c, ink, {
      points: onSide([2, -6, 10, -7.4, 16, -3, 14, 4, 8, 12], side),
      widths: [
        [0, 15],
        [0.4, 17.5],
        [1, 17],
      ],
      tone: ink.middle,
      seed: 351 + side,
      hairs: 18,
      covers: true,
    });
    drawLoadedStroke(c, ink, flank, { side: -0.6 * side, from: 0.12, to: 0.7, width: 3.6, seed: 361 + side });
  }
  drawBristleStroke(c, ink, {
    points: [0, -16.4, 0, -4, 0, 12],
    widths: [
      [0, 11],
      [0.4, 16],
      [1, 13],
    ],
    tone: ink.middle,
    seed: 353,
    hairs: 18,
    covers: true,
    roundStart: 0.16,
  });
}
