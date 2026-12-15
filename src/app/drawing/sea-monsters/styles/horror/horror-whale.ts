/**
 * horror-whale
 * La baleine du style « horrifique », une carcasse qui nage encore. Ordre du dessin : la queue, le souffle comme
 * une brume sombre, le corps dont l'arrière pourrit et s'ouvre sur les côtes, les cicatrices, deux harpons plantés
 * avec leurs cordes, puis la gueule hérissée de crocs, la tête piquée de pustules, l'œil aveugle et la bave.
 * Tournée vers la droite, ligne d'eau en y = 8.
 */
import { Point, fillClosedCurve, smoothCurve, taperedStroke } from '../../../sea-waves/wave-brush.js';
import type { WaveTones } from '../../../sea-waves/wave-tones.js';
import { drawSwirlingWater } from '../../engraved-water.js';
import { flickLine, penLine } from '../../engraving-brush.js';
import { WHALE_HEAD, WHALE_SPINE, whaleWidth } from '../monster-poses.js';
import {
  WATERLINE,
  bodyBand,
  bodyOutline,
  colorChannels,
  drawInside,
  fillDisc,
  fillPolygon,
  fixedSequence,
  mixColors,
  offsetLine,
  offsetPoint,
  rgbaColor,
  smoothCenterline,
} from '../style-brush.js';
import { HorrorTones, drawDrool, drawMilkyEye, drawNeedleTeeth, horrorTones } from './horror-brush.js';

/** Queue aux lobes déchirés. */
const FLUKES: Point[] = [
  [-34, -10.5],
  [-38.5, -11.5],
  [-44.5, -14.5],
  [-41, -15.5],
  [-42, -17],
  [-37, -15],
  [-35, -14.8],
  [-31.5, -18],
  [-26.5, -20.5],
  [-28, -18],
  [-29.5, -15],
  [-32.5, -11.5],
];
/** Mâchoire du bas, plus basse que d'habitude : la gueule reste béante. */
const JAW: Point[] = [
  [14, 4],
  [22, 5],
  [30.5, 7.5],
  [31.5, 9.6],
  [22, 10.5],
  [13, 8.2],
];
/** Le fond rouge de la gueule béante. */
const MOUTH: Point[] = [
  [32.5, 1.5],
  [16, 3.4],
  [31, 7.6],
];
const HEAD_LIGHT: Point[] = [
  [11, -11],
  [19, -13.5],
  [27, -13],
  [32.5, -9.5],
  [25, -7.5],
  [15, -6],
];
/** Partie du corps qui pourrit, entre ces deux fractions de l'échine. */
const ROT_FROM = 0.3;
const ROT_TO = 0.62;
/** Harpons : position le long de l'échine, inclinaison, côté où pend la corde. */
const HARPOONS: [number, number, 1 | -1][] = [
  [0.72, -0.5, 1],
  [0.85, 0.3, -1],
];
const SCARS = 8;
const PUSTULES = 12;
const SPOUT_STREAKS = 14;

/** Baleine pourrissante. */
export function drawHorrorWhale(c: CanvasRenderingContext2D, tones: WaveTones) {
  const horror = horrorTones(tones),
    curve = smoothCenterline(WHALE_SPINE, 8);
  fillPolygon(c, smoothCurve(FLUKES, 4), horror.dark);
  drawDarkSpout(c, horror);
  drawRottingBody(c, horror, curve);
  penLine(c, offsetLine(curve, whaleWidth, -1), 0.6, horror.ink);
  for (const harpoon of HARPOONS) drawHarpoon(c, horror, curve, harpoon);
  drawHead(c, horror);
  drawSwirlingWater(c, tones, 34, WATERLINE);
  drawDrool(c, horror, [26, 9.5], 4);
}

/** Souffle sombre, comme une brume. */
function drawDarkSpout(c: CanvasRenderingContext2D, horror: HorrorTones) {
  for (let streak = 0; streak < SPOUT_STREAKS; streak++) {
    const angle = -Math.PI / 2 + (streak / (SPOUT_STREAKS - 1) - 0.5) * 1.6;
    flickLine(
      c,
      [
        [19, -13.5],
        [19 + Math.cos(angle) * 9, -13.5 + Math.sin(angle) * 12],
        [19 + Math.cos(angle) * 14, -13.5 + Math.sin(angle) * 15 + 4],
      ],
      0.4,
      horror.flesh,
    );
  }
}

/** Le corps : l'arrière s'ouvre sur les côtes, l'avant est couvert de cicatrices pâles. */
function drawRottingBody(c: CanvasRenderingContext2D, horror: HorrorTones, curve: Point[]) {
  const outline = bodyOutline(curve, whaleWidth),
    count = curve.length,
    from = Math.floor(count * ROT_FROM),
    to = Math.floor(count * ROT_TO),
    rot = rgbaColor(mixColors(colorChannels(horror.gore), colorChannels(horror.dark), 0.45), 0.95);
  fillClosedCurve(c, outline, horror.dark);
  drawInside(c, outline, () => {
    fillClosedCurve(c, bodyBand(curve, whaleWidth, -0.8, 0), horror.flesh);
    const rotBack = offsetLine(curve, whaleWidth, -0.55).slice(from, to),
      rotBelly = offsetLine(curve, whaleWidth, 0.85).slice(from, to);
    fillPolygon(c, [...rotBack, ...rotBelly.reverse()], rot);
    for (let i = from + 2; i < to - 1; i += 3) {
      const rib = [
        offsetPoint(curve, whaleWidth, i, -0.6),
        offsetPoint(curve, whaleWidth, i + 2, 0.1),
        offsetPoint(curve, whaleWidth, i, 0.9),
      ];
      taperedStroke(c, rib, (s) => 0.75 * (1 - s * 0.8), horror.vein);
    }
    const random = fixedSequence(91);
    for (let scar = 0; scar < SCARS; scar++) {
      const i = Math.floor(count * (0.62 + random() * 0.35)),
        [x, y] = offsetPoint(curve, whaleWidth, i, -0.7 + random() * 1.2);
      penLine(
        c,
        [
          [x - 2, y - 0.6],
          [x, y],
          [x + 2.2, y + 0.4],
        ],
        0.3,
        horror.vein,
      );
    }
  });
}

/** Harpon planté dans le dos, sa corde qui traîne jusque dans l'eau. */
function drawHarpoon(
  c: CanvasRenderingContext2D,
  horror: HorrorTones,
  curve: Point[],
  [along, lean, ropeSide]: [number, number, 1 | -1],
) {
  const [x, y] = offsetPoint(curve, whaleWidth, Math.floor(curve.length * along), -0.75),
    top: Point = [x + lean * 5, y - 12];
  taperedStroke(c, [[x, y], top], () => 0.6, horror.waves.engravedPaper);
  penLine(c, [[x, y], top], 0.2, horror.ink);
  const rope: Point[] = [
    top,
    [top[0] - ropeSide * 5, top[1] + 4],
    [top[0] - ropeSide * 9, top[1] + 12],
    [top[0] - ropeSide * 12, WATERLINE + 1],
  ];
  penLine(c, rope, 0.3, horror.ink);
}

/** La gueule béante, la mâchoire, la tête piquée de pustules et l'œil aveugle. */
function drawHead(c: CanvasRenderingContext2D, horror: HorrorTones) {
  fillPolygon(c, MOUTH, horror.gore);
  drawNeedleTeeth(c, horror, [32, 1.6], [17, 3.4], 12, 2.2, 1, 93);
  drawNeedleTeeth(c, horror, [17, 4.2], [31, 7.6], 11, 2, -1, 94);
  fillClosedCurve(c, JAW, horror.dark);
  penLine(c, JAW.slice(2), 0.6, horror.ink);
  fillClosedCurve(c, WHALE_HEAD, horror.dark);
  drawInside(c, WHALE_HEAD, () => {
    fillClosedCurve(c, HEAD_LIGHT, horror.flesh);
    const random = fixedSequence(95);
    for (let pustule = 0; pustule < PUSTULES; pustule++) {
      const x = 14 + random() * 18,
        y = -11 + random() * 9,
        size = 0.4 + random() * 0.5;
      fillDisc(c, x, y, size, horror.vein);
      fillDisc(c, x, y, size * 0.4, horror.dark);
    }
  });
  penLine(c, WHALE_HEAD.slice(0, 6), 0.7, horror.ink);
  drawMilkyEye(c, horror, [19.5, -3], 1.3, false);
}
