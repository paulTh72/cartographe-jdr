/**
 * ink-whale
 * La baleine au lavis du style « encre de Chine ». Ordre du dessin : la mer, le dos en un immense coup de pinceau
 * à la tête arrondie, la queue levée en deux coups, le ventre laissé en réserve, la bouche et l'œil, la nageoire,
 * le souffle au pinceau sec. Tournée vers la droite, ligne d'eau en y = 8.
 */
import { Point, taperedStroke } from '../../../sea-waves/wave-brush.js';
import type { WaveTones } from '../../../sea-waves/wave-tones.js';
import { flickLine } from '../../engraving-brush.js';
import { drawAboveWater, fillDisc } from '../style-brush.js';
import { InkTones, drawBrushSea, drawSplatter, drawWashStroke, inkTones } from './ink-brush.js';

const BACK: Point[] = [
  [-30, -6],
  [-22, 2],
  [-10, -3],
  [5, -7.5],
  [20, -7.5],
  [32, -3],
];
/** Le second coup, plus chargé, le long de l'échine. */
const SPINE: Point[] = [
  [-24, 0],
  [-10, -6],
  [5, -10.5],
  [22, -12.5],
  [33, -9],
];
/** Point d'où part le souffle. */
const BLOWHOLE: Point = [22, -11.5];
const SPOUT_JETS = 4;

/** Coup de pinceau qui attaque déjà un peu plein et s'effile au bout. */
function strokeShape(width: number, start: number) {
  return (t: number) => width * Math.sin(Math.PI * Math.min(1, t * 0.9 + start)) ** 0.5;
}

/** Les deux lobes de la queue levée, et la nageoire du flanc. */
const TAIL_LOWER_LOBE: Point[] = [
  [-30, -6],
  [-36, -10],
  [-43, -10.5],
];
const TAIL_UPPER_LOBE: Point[] = [
  [-30, -6.5],
  [-32, -13],
  [-29, -19],
];
const FLIPPER: Point[] = [
  [9, 1],
  [6, 5],
  [3, 7.5],
];
/** Bouche d'un seul trait, lèvre du bas, et sourcil au-dessus de l'œil. */
const MOUTH_LINE: Point[] = [
  [33.5, -1.5],
  [27, 1],
  [18, 2.5],
  [9, 2.8],
];
const LOWER_LIP: Point[] = [
  [32.5, 0.5],
  [26, 4],
  [17, 5],
];
const BROW: Point[] = [
  [21, -5],
  [23.5, -5.8],
  [26, -5],
];

/** Baleine au lavis. */
export function drawInkWhale(c: CanvasRenderingContext2D, tones: WaveTones) {
  const ink = inkTones(tones);
  drawBrushSea(c, ink, 38, 99);
  drawAboveWater(c, () => {
    drawWashStroke(c, ink, BACK, 16, { tone: ink.middle, seed: 61, blunt: true });
    drawWashStroke(c, ink, SPINE, 6, { tone: ink.dark, seed: 62, blunt: true });
  });
  taperedStroke(c, TAIL_LOWER_LOBE, strokeShape(3.2, 0.15), ink.dark, 8);
  taperedStroke(c, TAIL_UPPER_LOBE, strokeShape(3, 0.15), ink.black, 8);
  drawFace(c, ink);
  taperedStroke(c, FLIPPER, strokeShape(2.4, 0.1), ink.dark, 8);
  drawSpout(c, ink);
}

/** Bouche d'un seul trait, gorge striée, œil d'une touche sous un sourcil. */
function drawFace(c: CanvasRenderingContext2D, ink: InkTones) {
  flickLine(c, MOUTH_LINE, 0.9, ink.black);
  flickLine(c, LOWER_LIP, 0.5, ink.dark);
  for (let groove = 0; groove < 4; groove++) {
    const throatGroove: Point[] = [
      [24 - groove * 3, 2.6 + groove * 0.2],
      [19 - groove * 3, 4.8 + groove * 0.3],
    ];
    flickLine(c, throatGroove, 0.3, ink.middle);
  }
  fillDisc(c, 23, -3.2, 0.7, ink.black);
  flickLine(c, BROW, 0.5, ink.black);
}

/** Souffle : pinceau sec qui jaillit, s'ouvre et retombe, puis des gouttes. */
function drawSpout(c: CanvasRenderingContext2D, ink: InkTones) {
  const [x, y] = BLOWHOLE;
  for (const side of [-1, 1])
    for (let jet = 0; jet < SPOUT_JETS; jet++) {
      const spread = 2.5 + jet * 2.4;
      flickLine(
        c,
        [
          [x + side * 0.4, y],
          [x + side * (0.8 + jet * 0.5), y - 9.5],
          [x + side * spread, y - 14.5 + jet],
          [x + side * (spread + 2.5), y - 10.5 + jet * 1.5],
        ],
        0.75 - jet * 0.12,
        jet % 2 ? ink.middle : ink.dark,
      );
    }
  drawSplatter(c, ink, [x, y - 13.5], 18, 8, 63);
}
