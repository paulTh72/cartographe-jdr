/**
 * horror-swimmers
 * Le monstre à gueule ouverte, le dauphin et la dorade du style « horrifique », des bêtes des abysses :
 * chair sombre aux côtes pâles, nageoires déchirées, crocs en aiguilles, yeux laiteux, bave. Pour chacun :
 * le corps, puis la tête et sa gueule, puis l'eau. Tournés vers la droite, ligne d'eau en y = 8.
 */
import { Point, fillClosedCurve, smoothCurve, taperedStroke, thinLine } from '../../../sea-waves/wave-brush.js';
import type { WaveTones } from '../../../sea-waves/wave-tones.js';
import { drawEntryWater, drawSplash, drawSwirlingWater } from '../../engraved-water.js';
import { penLine } from '../../engraving-brush.js';
import { DORADO_BODY, GAPING_NECK, GAPING_TAIL } from '../beast-poses.js';
import { WATERLINE, drawAboveWater, drawInside, fillDisc, fillPolygon, fixedSequence } from '../style-brush.js';
import { HorrorTones, drawDarkBody, drawDrool, drawMilkyEye, drawNeedleTeeth, horrorTones } from './horror-brush.js';
import {
  DOLPHIN_RAW_FLESH,
  DORADO_MOUTH_GAP,
  DORADO_RAW_FLESH,
  DORADO_TAIL_TIPS,
  GAPING_RAW_FLESH,
} from './horror-beast-shapes.js';

/** Tête du monstre : crâne bas et mâchoire du bas énorme, ouverts vers le ciel. */
const GAPING_SKULL: Point[] = [
  [-3, -13],
  [-3.5, -20],
  [0, -26],
  [6, -30],
  [12.5, -33],
  [13.5, -31],
  [8.5, -27],
  [5, -21],
  [3, -14],
];
const GAPING_JAW: Point[] = [
  [3, -11],
  [6, -16],
  [12, -20],
  [19, -23.5],
  [19.5, -21.5],
  [13, -15],
  [7, -10],
];
const GAPING_MAW: Point[] = [
  [13, -32],
  [8.5, -27],
  [5, -21],
  [4, -15],
  [8, -16],
  [13, -19.5],
  [19, -23],
];

/** Les yeux laiteux du monstre à gueule ouverte : centre et rayon, le plus gros d'abord. */
const GAPING_MILKY_EYES: [Point, number][] = [
  [[1.5, -22], 1.4],
  [[4.5, -26.5], 0.8],
  [[-0.8, -17.5], 0.7],
];
/** La bave qui pend de la gueule : départ et longueur de chaque filet. */
const GAPING_DROOLS: [Point, number][] = [
  [[12, -19.5], 5],
  [[16, -21.8], 7],
];

/** Monstre des abysses à la gueule béante, yeux en grappe. */
export function drawHorrorGapingMonster(c: CanvasRenderingContext2D, tones: WaveTones) {
  const horror = horrorTones(tones);
  drawAboveWater(c, () =>
    drawDarkBody(
      c,
      horror,
      GAPING_TAIL,
      (t) => 4.6 * (1 - t) + 0.6,
      (t) => (t < 0.8 ? 1.6 : 0),
      11,
    ),
  );
  drawAboveWater(c, () =>
    drawDarkBody(
      c,
      horror,
      GAPING_NECK,
      (t) => 9.5 - t * 2,
      (t) => (t > 0.15 ? 3 : 0),
      12,
    ),
  );
  fillPolygon(c, smoothCurve(GAPING_MAW, 3), horror.gore);
  drawNeedleTeeth(c, horror, [13, -32], [5, -20], 9, 3.2, 1, 13);
  drawNeedleTeeth(c, horror, [5, -15.5], [19, -23], 10, 3.4, -1, 14);
  fillClosedCurve(c, GAPING_JAW, horror.dark);
  penLine(c, GAPING_JAW.slice(2, 6), 0.6, horror.ink);
  fillClosedCurve(c, GAPING_SKULL, horror.dark);
  drawInside(c, GAPING_SKULL, () => fillClosedCurve(c, GAPING_RAW_FLESH, horror.flesh));
  penLine(c, GAPING_SKULL.slice(0, 6), 0.6, horror.ink);
  for (const [center, radius] of GAPING_MILKY_EYES) drawMilkyEye(c, horror, center, radius);
  for (const [start, length] of GAPING_DROOLS) drawDrool(c, horror, start, length);
  for (const x of [-30, -4]) drawEntryWater(c, tones, x, WATERLINE, 7);
  drawSwirlingWater(c, tones, 34, WATERLINE);
}

/** Dauphin pourrissant : la chair s'ouvre sur les côtes, sourire de crocs, œil aveugle, hameçons plantés. */
const DOLPHIN_SPINE: Point[] = [
  [-24, -12],
  [-25.5, -5],
  [-20, 1],
  [-11, -7],
  [0, -11],
  [10, -8],
  [16, -3],
];
const DOLPHIN_HEAD: Point[] = [
  [9, -8.5],
  [15, -10.5],
  [21, -7.5],
  [24, -2],
  [29.5, 3.5],
  [29, 5.5],
  [22, 6.5],
  [15, 6],
  [10, 3],
];
const DOLPHIN_GRIN: Point[] = [
  [29, 4.2],
  [23, 2.6],
  [18, 3],
  [16.5, 4.5],
  [22, 5.6],
];
const DOLPHIN_FLUKES: Point[] = [
  [-24, -12],
  [-30, -14],
  [-33.5, -19],
  [-29, -17.5],
  [-27.5, -20.5],
  [-24, -19],
  [-21, -23],
  [-21.5, -16],
];

/** Dauphin des abysses. */
export function drawHorrorDolphin(c: CanvasRenderingContext2D, tones: WaveTones) {
  const horror = horrorTones(tones);
  fillPolygon(c, DOLPHIN_FLUKES, horror.dark);
  drawDarkBody(
    c,
    horror,
    DOLPHIN_SPINE,
    (t) => 2.4 + 10 * t ** 1.2,
    (t) => (t > 0.45 && t < 0.75 ? 4 : 0),
    15,
  );
  fillClosedCurve(c, DOLPHIN_HEAD, horror.dark);
  drawInside(c, DOLPHIN_HEAD, () => fillClosedCurve(c, DOLPHIN_RAW_FLESH, horror.flesh));
  fillPolygon(c, DOLPHIN_GRIN, horror.gore);
  drawNeedleTeeth(c, horror, [28.5, 4.1], [18, 3.1], 10, 1.6, 1, 16);
  drawNeedleTeeth(c, horror, [17.5, 4.8], [27.5, 5.2], 8, 1.3, -1, 17);
  penLine(c, DOLPHIN_HEAD.slice(0, 6), 0.65, horror.ink);
  drawMilkyEye(c, horror, [18.5, -2], 1.2, false);
  drawFishHook(c, horror, [3, -14.5]);
  drawDrool(c, horror, [24, 6], 4);
  drawSwirlingWater(c, tones, 34, WATERLINE);
  drawSplash(c, tones, 27, WATERLINE, 4, 1);
}

/** Un hameçon rouillé planté dans le dos, sa ligne cassée qui pend. */
function drawFishHook(c: CanvasRenderingContext2D, horror: HorrorTones, [x, y]: Point) {
  penLine(
    c,
    [
      [x, y + 2],
      [x, y - 2.5],
      [x + 1.6, y - 3.4],
      [x + 2.4, y - 2],
    ],
    0.5,
    horror.bone,
  );
  thinLine(
    c,
    [
      [x, y - 2.5],
      [x - 3, y - 9],
      [x - 7, y - 12],
    ],
    0.18,
    horror.vein,
  );
}

/** Tête de poisson-vipère : crâne court, crocs si longs qu'ils sortent de la gueule. */
const VIPER_HEAD: Point[] = [
  [11, -11.5],
  [17, -14],
  [22.5, -12],
  [26, -7.5],
  [26.5, -4],
  [22, -1],
  [26, 3.5],
  [20, 4],
  [13, 3],
  [10.5, -2],
];
/** Les grands crocs : départ et pointe. */
const VIPER_FANGS: [Point, Point][] = [
  [
    [25.5, -4.5],
    [27.5, 3],
  ],
  [
    [22.5, -3],
    [23, 2.5],
  ],
  [
    [24, 3],
    [26, -6.5],
  ],
];
const DORADO_TAIL: Point[] = [
  [-19, 3.5],
  [-31, -7],
  [-28, -1],
  [-25, 0],
  [-26, 3.5],
  [-24, 6],
  [-29.5, 10],
  [-30, 14],
];
/** Points lumineux sous le ventre. */
const PHOTOPHORES = 9;

/** Dorade des abysses : poisson-vipère noir, ventre semé de points lumineux. */
export function drawHorrorDorado(c: CanvasRenderingContext2D, tones: WaveTones) {
  const horror = horrorTones(tones);
  fillPolygon(c, DORADO_TAIL, horror.dark);
  for (const tip of DORADO_TAIL_TIPS as Point[]) taperedStroke(c, [[-19, 3.5], tip], (s) => 0.6 * (1 - s), horror.bone);
  drawDarkBody(
    c,
    horror,
    DORADO_BODY,
    (t) => 2.5 + 9.5 * t ** 0.8,
    (t) => (t > 0.15 && t < 0.85 ? 3.5 : 0),
    18,
  );
  const lights = fixedSequence(19);
  for (let light = 0; light < PHOTOPHORES; light++) {
    const x = -14 + light * 3.4,
      y = -2.8 + Math.abs(x - 2) * 0.12 + lights() * 0.4;
    fillDisc(c, x, y, 0.8, horror.halo);
    fillDisc(c, x, y, 0.35, horror.glow);
  }
  fillClosedCurve(c, VIPER_HEAD, horror.dark);
  drawInside(c, VIPER_HEAD, () => fillClosedCurve(c, DORADO_RAW_FLESH, horror.flesh));
  fillPolygon(c, DORADO_MOUTH_GAP, horror.gore);
  for (const [root, tip] of VIPER_FANGS) taperedStroke(c, [root, tip], (s) => 0.8 * (1 - s) + 0.05, horror.bone);
  penLine(c, VIPER_HEAD.slice(0, 5), 0.6, horror.ink);
  drawMilkyEye(c, horror, [19, -7], 1.8);
  drawDrool(c, horror, [24.5, 3.6], 4.5);
  drawSwirlingWater(c, tones, 30, WATERLINE);
  drawSplash(c, tones, -24, WATERLINE, 4.5, -1);
}
