/**
 * crab
 * Le crabe géant qui surgit de l'eau : une large carapace hérissée de bosses, deux yeux au bout de
 * leurs tiges, deux énormes pinces levées et des pattes pointues qui griffent l'eau.
 * Dessin vu de face, la ligne d'eau en y = 8, environ 70 unités de large.
 */
import type { Point } from '../sea-waves/wave-brush.js';
import type { WaveTones } from '../sea-waves/wave-tones.js';
import { drawRings, drawScales, drawSpines, drawTube, engraveShape } from './engraving-brush.js';
import type { Hatching } from './engraving-brush.js';
import { clipAboveWater, drawEntryWater, drawSplash, drawSwirlingWater } from './engraved-water.js';
import { drawEye, drawFrontMouth } from './moods.js';
import type { Mood } from './moods.js';

/** Ligne d'eau du dessin. */
const WATERLINE = 8;

/** Carapace large et bombée. */
const CARAPACE: Point[] = [
  [-15, 8],
  [-16, 1],
  [-11, -4.5],
  [0, -6.5],
  [11, -4.5],
  [16, 1],
  [15, 8],
];
const CARAPACE_SHADE: Hatching = {
  guide: [
    [-18, 10],
    [0, 11],
    [18, 10],
  ],
  step: [0, -0.7],
  count: 10,
};
const CARAPACE_CROSS_SHADE: Hatching = {
  guide: [
    [-16, 2],
    [-12, 9],
  ],
  step: [1.2, 0],
  count: 28,
};
/** Ligne du dos le long de laquelle poussent les bosses pointues. */
const CARAPACE_RIDGE: Point[] = [
  [-15.5, 2],
  [-10, -4],
  [0, -6],
  [10, -4],
  [15.5, 2],
];
/** Bras du côté gauche, de l'épaule jusqu'au poignet ; celui de droite en est le reflet. */
const ARM: Point[] = [
  [-13, 0],
  [-19, -4],
  [-22, -11],
  [-21, -16],
];
/** Pince gauche : la main, puis les deux doigts (le fixe et celui qui mord). */
const CLAW_HAND: Point[] = [
  [-24, -14.5],
  [-26.5, -19],
  [-24.5, -24],
  [-20.5, -25],
  [-16.5, -22],
  [-16.5, -17.5],
  [-19, -14.5],
];
const CLAW_FIXED_FINGER: Point[] = [
  [-23.5, -23],
  [-25, -28],
  [-22.5, -32.5],
];
const CLAW_BITING_FINGER: Point[] = [
  [-18.5, -23],
  [-17.5, -27.5],
  [-20, -31.5],
];
const CLAW_SHADE: Hatching = {
  guide: [
    [-27, -13],
    [-26, -25],
  ],
  step: [0.8, 0],
  count: 8,
};
/** Pattes du côté gauche, de la carapace jusqu'à la pointe dans l'eau. */
const LEGS: Point[][] = [
  [
    [-14, 4],
    [-21, 0],
    [-27, 4],
    [-29, 9],
  ],
  [
    [-13, 6],
    [-19, 4.5],
    [-24, 8],
    [-24.5, 10],
  ],
];
/** Tiges des yeux, de la carapace jusqu'à l'œil. */
const EYE_STALK: Point[] = [
  [-3, -5.5],
  [-3.5, -9],
  [-4, -12],
];

/** Les points d'une ligne, retournés de gauche à droite (le côté droit du crabe). */
function mirrored(points: Point[]): Point[] {
  return points.map(([x, y]): Point => [-x, y]);
}

/** Une pince : bras annelé, main gravée et deux doigts crochus. */
function drawClaw(c: CanvasRenderingContext2D, tones: WaveTones, side: 1 | -1) {
  const place = (points: Point[]) => (side === 1 ? points : mirrored(points));
  drawTube(c, tones, place(ARM), (t) => 5 - t * 1.5);
  drawRings(c, place(ARM), (t) => 5 - t * 1.5, 3, tones.hatch);
  drawTube(c, tones, place(CLAW_FIXED_FINGER), (t) => 3.4 * (1 - t) + 0.4);
  drawTube(c, tones, place(CLAW_BITING_FINGER), (t) => 3 * (1 - t) + 0.4);
  engraveShape(c, place(CLAW_HAND), tones, 0.7, {
    guide: place(CLAW_SHADE.guide),
    step: [CLAW_SHADE.step[0] * side, 0],
    count: CLAW_SHADE.count,
  });
}

/** Profondeur où le crabe est enfoncé : ses pattes et le bas de sa carapace restent sous l'eau. */
const SINK_DEPTH = 5;
/** Demi-largeur et hauteur de la partie du dessin qui dépasse de l'eau. */
const ABOVE_WATER_HALF_WIDTH = 40;
const ABOVE_WATER_HEIGHT = 45;

/** Crabe géant à moitié immergé : la carapace affleure, les pinces se lèvent, le bout des pattes perce l'eau. */
export function drawGiantCrab(c: CanvasRenderingContext2D, tones: WaveTones, mood: Mood) {
  clipAboveWater(c, WATERLINE, ABOVE_WATER_HALF_WIDTH, ABOVE_WATER_HEIGHT);
  c.translate(0, SINK_DEPTH);
  for (const leg of LEGS) for (const side of [leg, mirrored(leg)]) drawTube(c, tones, side, (t) => 2.8 * (1 - t) + 0.5);
  drawClaw(c, tones, 1);
  drawClaw(c, tones, -1);
  for (const stalk of [EYE_STALK, mirrored(EYE_STALK)]) drawTube(c, tones, stalk, () => 1.6);
  drawSpines(c, tones, CARAPACE_RIDGE, () => 1, 0.05, 0.95);
  engraveShape(c, CARAPACE, tones, 0.8, CARAPACE_SHADE, CARAPACE_CROSS_SHADE);
  drawScales(c, CARAPACE, [-17, -6], 18, 6, 2.2, tones.hatch);
  drawEye(c, -4, -13, 1.4, tones, mood, 1);
  drawEye(c, 4, -13, 1.4, tones, mood, -1);
  drawFrontMouth(c, tones, 0, -1.5, 3, mood);
  c.restore();
  for (const x of [-26, 26]) drawEntryWater(c, tones, x, WATERLINE, 6);
  drawSwirlingWater(c, tones, 22, WATERLINE);
  drawSplash(c, tones, -16, WATERLINE, 4, -1);
  drawSplash(c, tones, 16, WATERLINE, 4, 1);
}
