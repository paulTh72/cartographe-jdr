/**
 * ink-serpents
 * Le serpent et le monstre à gueule ouverte du style « encre de Chine », au pinceau comme la baleine. Le corps est un
 * seul grand coup, repassé plus foncé sur le dos ; la crinière est faite au pinceau sec, la tête cache le bout du
 * cou. Tournés vers la droite, ligne d'eau en y = 8.
 */
import { drawAboveWater } from '../style-brush.js';
import { drawnOnce } from '../outline-brush.js';
import { InkTones, drawBrushSea, drawSplatter, inkTones } from './ink-brush.js';
import {
  drawBristleStroke,
  drawDryTouch,
  drawInkEye,
  drawInkStroke,
  drawLoadedStroke,
  flickInk,
} from './ink-bristle-brush.js';

/** De la queue à la nuque, en plongeant deux fois sous l'eau. */
const SERPENT_BODY = [
  -47, -10, -46, 1, -39, 13, -34, 3, -31, -4, -24, -8, -17, -4, -14, 3, -9, 15, 2, 17, 12, 8, 13, -6, 8, -18, 13, -29,
  24, -31,
];
const SERPENT_WIDTHS = [
  [0, 1.2],
  [0.18, 4.6],
  [0.4, 8],
  [0.7, 11.5],
  [0.86, 9],
  [1, 7],
];
const SERPENT_HEAD = [14, -29, 25, -33, 34, -31.5, 42, -28];
const SERPENT_HEAD_WIDTHS = [
  [0, 7],
  [0.3, 9],
  [0.7, 4.8],
  [0.92, 3.6],
  [1, 0.8],
];
const SERPENT_MANE = [
  [14, -32, 7, -34.6, 0, -34],
  [13, -29, 5.5, -29.6, -2, -27],
  [11, -25, 4.5, -23.6, -2, -19],
  [9, -20, 3.5, -17.1, -2, -11],
];
const SERPENT_TAIL_TUFTS = [
  [-47, -9, -50, -15, -47, -21],
  [-47, -9, -53, -12, -56, -16],
];
const SERPENT_TEETH_X = [31, 34.4, 37.6];

/** Serpent de mer à l'encre de Chine. */
export const drawInkSerpent = drawnOnce(
  'encre/serpent',
  (c, tones) => {
    const ink = inkTones(tones);
    drawBrushSea(c, ink, 42, 201);
    drawAboveWater(c, () => {
      const stroke = { points: SERPENT_BODY, widths: SERPENT_WIDTHS, tone: ink.middle, seed: 202, hairs: 22 },
        body = drawBristleStroke(c, ink, stroke);
      drawLoadedStroke(c, ink, body, { side: -0.55, from: 0.2, to: 0.42, width: 3, seed: 205 });
      drawLoadedStroke(c, ink, body, { side: -0.55, from: 0.62, to: 0.97, width: 3.6, seed: 206 });
    });
    SERPENT_MANE.forEach((lock, index) => drawDryTouch(c, ink, lock, { width: 2.6, hairs: 6, seed: 211 + index }));
    SERPENT_TAIL_TUFTS.forEach((tuft, index) =>
      drawDryTouch(c, ink, tuft, { width: 1.8, hairs: 5, seed: 218 + index }),
    );
    drawSerpentHead(c, ink);
    drawSplatter(c, ink, [14, 2], 14, 10, 220);
  },
  true,
);

/** Cornes, tête et mâchoire d'un coup chacune, œil, dents, longues moustaches. */
function drawSerpentHead(c: CanvasRenderingContext2D, ink: InkTones) {
  drawInkStroke(c, [18, -34, 13, -40, 14, -48], 1.7, ink.black, 0.3);
  drawInkStroke(c, [22, -34, 19, -41, 22, -49], 1.5, ink.dark, 0.3);
  drawBristleStroke(c, ink, {
    points: SERPENT_HEAD,
    widths: SERPENT_HEAD_WIDTHS,
    tone: ink.dark,
    seed: 215,
    hairs: 11,
    covers: true,
    roundStart: 0.22,
  });
  drawBristleStroke(c, ink, {
    points: [17, -28, 26, -25.6, 35, -24],
    widths: [
      [0, 4],
      [0.4, 4],
      [1, 0.5],
    ],
    tone: ink.middle,
    seed: 216,
    hairs: 5,
    roundStart: 0.2,
  });
  drawInkEye(c, ink, [26.6, -33], 0.9);
  flickInk(c, [41, -28.6, 34, -27.6, 27, -27.6, 23, -29], 0.9, ink.black);
  for (const x of SERPENT_TEETH_X) flickInk(c, [x, -27.8, x - 0.3, -25.4], 0.9, ink.black);
  flickInk(c, [41, -29, 48, -34, 47, -41, 52, -44], 0.7, ink.black);
  flickInk(c, [36, -24, 42, -20, 41, -14, 46, -11], 0.6, ink.dark);
}

const GAPING_TAIL = [-24, 14, -33, 6, -35, -5, -28, -11];
const GAPING_NECK = [-2, 16, -9, 4, -9, -9, -3, -20, 6, -26];
const GAPING_MANE = [
  [-10, -19, -19, -24.5, -25, -26],
  [-13, -13, -22.5, -17, -29, -17],
  [-15, -6, -24, -8.5, -30, -7],
  [-15, 1, -23.5, -0.5, -29, 2],
];
const GAPING_UPPER_JAW = [-9, -22, 2, -31.5, 15, -36, 26, -42, 34, -47];
const GAPING_UPPER_JAW_WIDTHS = [
  [0, 13],
  [0.3, 16],
  [0.6, 9.5],
  [0.88, 6.4],
  [1, 3],
];
/** Dents : racine, puis longueur (vers le haut si négative). */
const GAPING_TEETH = [
  [14, -29.2, 4],
  [19, -32.4, 4.4],
  [24, -36, 4],
  [29, -40.6, 5],
  [14, -17.8, -3.4],
  [20, -17.6, -4],
  [26.6, -18.6, -4.6],
];

/** Monstre à gueule ouverte à l'encre de Chine. */
export const drawInkGapingMonster = drawnOnce(
  'encre/monstre',
  (c, tones) => {
    const ink = inkTones(tones);
    drawBrushSea(c, ink, 38, 231);
    drawAboveWater(c, () => drawGapingBody(c, ink));
    drawGapingJaws(c, ink);
    c.save();
    c.translate(7, -32.6);
    c.rotate(-0.35);
    drawInkEye(c, ink, [0, 0], 1.15);
    c.restore();
    flickInk(c, [31.6, -46.6, 30, -45.6], 1.2, ink.black);
    drawInkStroke(c, [-1, -34, -8, -42, -7, -50], 2, ink.black, 0.3);
    drawSplatter(c, ink, [30, -30], 10, 7, 250);
  },
  true,
);

/** Queue, crinière, puis cou. */
function drawGapingBody(c: CanvasRenderingContext2D, ink: InkTones) {
  const tail = drawBristleStroke(c, ink, {
    points: GAPING_TAIL,
    widths: [
      [0, 7],
      [0.5, 5],
      [1, 0.8],
    ],
    tone: ink.middle,
    seed: 232,
    hairs: 8,
  });
  drawLoadedStroke(c, ink, tail, { side: 0.5, from: 0.1, to: 0.9, width: 2, seed: 233 });
  GAPING_MANE.forEach((lock, index) => drawDryTouch(c, ink, lock, { width: 4, hairs: 7, seed: 241 + index }));
  const neck = drawBristleStroke(c, ink, {
    points: GAPING_NECK,
    widths: [
      [0, 24],
      [0.5, 19],
      [1, 15],
    ],
    tone: ink.middle,
    seed: 234,
    hairs: 22,
  });
  drawLoadedStroke(c, ink, neck, { side: -0.6, from: 0.05, to: 0.95, width: 5.5, seed: 235 });
}

/** Mâchoires, lèvres d'un trait noir, dents et langue. */
function drawGapingJaws(c: CanvasRenderingContext2D, ink: InkTones) {
  drawBristleStroke(c, ink, {
    points: [2, -17, 12, -13, 23, -14, 33, -21],
    widths: [
      [0, 7],
      [0.35, 8],
      [0.8, 4],
      [1, 1],
    ],
    tone: ink.middle,
    seed: 236,
    hairs: 9,
    covers: true,
    roundStart: 0.2,
  });
  const upperJaw = drawBristleStroke(c, ink, {
    points: GAPING_UPPER_JAW,
    widths: GAPING_UPPER_JAW_WIDTHS,
    tone: ink.middle,
    seed: 237,
    hairs: 18,
    covers: true,
    roundStart: 0.22,
    roundEnd: 0.06,
  });
  drawLoadedStroke(c, ink, upperJaw, { side: -0.55, from: 0.08, to: 0.97, width: 3.8, seed: 238 });
  flickInk(c, [33, -45, 26, -37.6, 17, -31, 8, -26, 4, -21.6], 1.3, ink.black);
  flickInk(c, [33, -20.6, 23, -17.8, 13, -17.8, 5, -21.4], 1.1, ink.black);
  for (const [x, y, length] of GAPING_TEETH)
    flickInk(c, [x, y, x + 1.1, y + length * 0.6, x + 1, y + length], 1.5, ink.black);
  const tongue = [9, -21, 17, -23.6, 24, -23, 30, -29];
  drawBristleStroke(c, ink, {
    points: tongue,
    widths: [
      [0, 2],
      [0.5, 2.4],
      [1, 0.3],
    ],
    tone: ink.dark,
    seed: 239,
    hairs: 4,
  });
}
