/**
 * detailed-swimmers
 * Le monstre à gueule ouverte, le dauphin et la dorade du style « détaillé », gravés comme des planches
 * d'histoire naturelle : corps hachurés en long, ventre clair, écailles, nageoires à rayons, œil gravé,
 * reflets mouillés et gouttes. Ordre du dessin pour chacun : nageoires de derrière, corps, tête, nageoires
 * de devant, eau. Tournés vers la droite, ligne d'eau en y = 8.
 */
import { Point, fillClosedCurve, smoothCurve, thinLine } from '../../../sea-waves/wave-brush.js';
import type { WaveTones } from '../../../sea-waves/wave-tones.js';
import { drawSplash } from '../../engraved-water.js';
import { drawFin, drawOpenMouth, drawScales, engraveShape, penLine } from '../../engraving-brush.js';
import {
  DOLPHIN_BODY,
  DORADO_BODY,
  DORADO_HEAD,
  GAPING_HEAD,
  GAPING_MOUTH,
  GAPING_NECK,
  GAPING_TAIL,
} from '../beast-poses.js';
import {
  WATERLINE,
  WidthAt,
  bodyOutline,
  drawAboveWater,
  drawInside,
  offsetLine,
  offsetPoint,
} from '../style-brush.js';
import { drawScaledBody } from './detailed-body.js';
import {
  DetailedTones,
  crossHatch,
  detailedTones,
  drawBodyEdges,
  drawDetailedEye,
  drawDetailedWater,
  drawDrops,
  drawWetGlints,
  hatchInside,
  resampleCurve,
} from './detailed-brush.js';
import {
  DOLPHIN_BLOWHOLE,
  DOLPHIN_DORSAL_HATCH_GUIDE,
  DOLPHIN_FLIPPER_HATCH_GUIDE,
  DOLPHIN_HEAD_GLINT,
  DOLPHIN_HEAD_HATCH_GUIDE,
  DOLPHIN_JAW_SHADOW,
  DORADO_BELLY_FIN_TIPS,
  DORADO_HEAD_GLINT,
  DORADO_HEAD_HATCH_GUIDE,
  DORADO_JAW_SHADOW,
  DORADO_MOUTH,
} from './detailed-beast-shapes.js';

/** Pas entre deux points d'un corps repris à intervalle régulier. */
const BODY_STEP = 0.6;

/** Monstre à gueule ouverte : queue et cou écailleux à crête, tête hachurée qui hurle vers le ciel. */
export function drawDetailedGapingMonster(c: CanvasRenderingContext2D, waveTones: WaveTones) {
  const tones = detailedTones(waveTones);
  drawAboveWater(c, () =>
    drawScaledBody(
      c,
      tones,
      GAPING_TAIL,
      (t) => 4.6 * (1 - t) + 0.8,
      (t) => (t < 0.8 ? 1.4 : 0),
    ),
  );
  drawFin(c, [-1, -19], FRILL_TIPS, tones);
  drawAboveWater(c, () =>
    drawScaledBody(
      c,
      tones,
      GAPING_NECK,
      (t) => 9.5 - t * 2,
      (t) => (t > 0.15 ? 2 : 0),
    ),
  );
  drawGapingHead(c, tones);
  drawFin(c, [-0.5, 0], CHEST_FIN_TIPS, tones);
  drawDetailedWater(c, tones, 36);
  drawSplash(c, tones, -9, WATERLINE, 4, -1);
  drawSplash(c, tones, 2, WATERLINE, 4, 1);
  drawDrops(c, tones, [12, -36], 6, 6, 51);
}

/** Collerette derrière la mâchoire, nageoire de poitrine et oreille : bouts des rayons. */
const FRILL_TIPS: Point[] = [
  [-10, -25],
  [-11.5, -20],
  [-10.5, -14.5],
  [-6.5, -10.5],
];
const CHEST_FIN_TIPS: Point[] = [
  [6, 5],
  [7.5, 0.5],
  [6.5, -4],
];
const EAR_TIPS: Point[] = [
  [-4, -32],
  [-0.5, -35],
  [3.5, -32.5],
];
const GAPING_HEAD_HATCH: Point[] = [
  [-3, -12],
  [4, -10],
  [16, -16],
];
const GAPING_HEAD_SHADOW: Point[] = [
  [-3, -16],
  [16, -20],
  [16, -10],
  [-3, -8],
];
const GAPING_TONGUE: Point[] = [
  [7.5, -21.5],
  [10, -24],
  [12.5, -25],
];

/** La tête : hachures, écailles du crâne, gueule à crocs et langue, œil, oreille, plis des ouïes. */
function drawGapingHead(c: CanvasRenderingContext2D, tones: DetailedTones) {
  engraveShape(c, GAPING_HEAD, tones, 0.75);
  drawScales(c, GAPING_HEAD, [-3, -29], 7, 8, 1.6, tones.hatch);
  hatchInside(c, GAPING_HEAD, GAPING_HEAD_HATCH, [0.15, -0.55], 9, tones.shade, 0.35, 0.1);
  crossHatch(c, GAPING_HEAD, GAPING_HEAD_SHADOW, 0.5, 0.6, tones.deepShade, 0.14);
  drawOpenMouth(c, tones, GAPING_MOUTH, 6, 1.6);
  penLine(c, GAPING_TONGUE, 0.9, tones.shade);
  drawDetailedEye(c, tones, [5, -23.5], 1.4, true);
  drawFin(c, [1, -25], EAR_TIPS, tones);
  for (let fold = 0; fold < 3; fold++) {
    const gillFold: Point[] = [
      [-0.5 + fold * 1.4, -20 + fold * 0.4],
      [0.5 + fold * 1.6, -16.5 + fold * 0.6],
      [2 + fold * 1.6, -13 + fold * 0.5],
    ];
    penLine(c, gillFold, 0.35, tones.ink);
  }
}

/** Le dauphin : bec, melon arrondi ; nageoire du dos en faux, queue en croissant. */
const DOLPHIN_HEAD: Point[] = [
  [9, -8],
  [15, -10],
  [20.5, -7.5],
  [23.5, -3.5],
  [25, -0.5],
  [30, 3],
  [30, 4.6],
  [25, 4.8],
  [19, 6.5],
  [11, 3.5],
];
const DOLPHIN_FLUKES: Point[] = [
  [-24, -12],
  [-29.5, -14.5],
  [-33, -19],
  [-27, -17],
  [-24, -19],
  [-20, -23],
  [-20.5, -17],
];
const DOLPHIN_DORSAL: Point[] = [
  [-8, -12],
  [-5, -19],
  [-8.5, -24.5],
  [1.5, -18],
  [4, -12],
];
const DOLPHIN_FLIPPER: Point[] = [
  [12, 3],
  [9.5, 8],
  [7.5, 11],
  [11, 9],
  [15, 4.5],
];
const DOLPHIN_MOUTH: Point[] = [
  [29.5, 4],
  [24, 3.2],
  [20.5, 3.6],
];
const DOLPHIN_FLUKE_HATCH: Point[] = [
  [-33, -18],
  [-26, -14],
  [-20, -22],
];

/** Largeur du dauphin : fin à la queue, plein à la nuque. */
function dolphinWidth(t: number) {
  return 2.4 + 10 * t ** 1.2;
}

/** Dauphin gravé, dos sombre et ventre clair, qui plonge. */
export function drawDetailedDolphin(c: CanvasRenderingContext2D, waveTones: WaveTones) {
  const tones = detailedTones(waveTones),
    curve = resampleCurve(smoothCurve(DOLPHIN_BODY, 8), BODY_STEP);
  engraveShape(c, DOLPHIN_FLUKES, tones, 0.6);
  hatchInside(c, DOLPHIN_FLUKES, DOLPHIN_FLUKE_HATCH, [0.2, 0.5], 8, tones.shade, 0.3, 0.1);
  engraveShape(c, DOLPHIN_DORSAL, tones, 0.6);
  hatchInside(c, DOLPHIN_DORSAL, DOLPHIN_DORSAL_HATCH_GUIDE, [0.7, 0], 12, tones.shade, 0.35, 0.1);
  drawSmoothBody(c, tones, curve, dolphinWidth);
  drawDolphinHead(c, tones);
  engraveShape(c, DOLPHIN_FLIPPER, tones, 0.55);
  hatchInside(c, DOLPHIN_FLIPPER, DOLPHIN_FLIPPER_HATCH_GUIDE, [0.4, 0.3], 5, tones.shade, 0.3, 0.1);
  drawDetailedWater(c, tones, 36);
  drawSplash(c, tones, 26, WATERLINE, 4.5, 1);
  drawSplash(c, tones, 16, WATERLINE, 3.5, -1);
  drawDrops(c, tones, [30, WATERLINE - 5], 7, 6, 52);
}

/** Corps lisse : dos sombre en traits serrés qui s'éclaircissent vers le ventre, contre-hachures dessous. */
function drawSmoothBody(c: CanvasRenderingContext2D, tones: DetailedTones, curve: Point[], widthAt: WidthAt) {
  const outline = bodyOutline(curve, widthAt);
  fillClosedCurve(c, outline, tones.engravedPaper);
  drawInside(c, outline, () => {
    for (let line = 0; line < 9; line++) {
      const fraction = -0.95 + line * 0.13,
        dark = line < 5;
      thinLine(
        c,
        offsetLine(curve, widthAt, fraction),
        dark ? 0.32 - line * 0.03 : 0.12,
        dark ? tones.shade : tones.hatch,
      );
    }
  });
  crossHatch(
    c,
    outline,
    offsetLine(curve, widthAt, 0.55).concat(offsetLine(curve, widthAt, 1.2).reverse()),
    0.7,
    0.6,
    tones.deepShade,
    0.13,
  );
  drawBodyEdges(c, tones, curve, widthAt);
  drawWetGlints(c, tones, offsetLine(curve, widthAt, -0.6));
}

/** Tête du dauphin : melon hachuré, bec, bouche souriante, œil, évent. */
function drawDolphinHead(c: CanvasRenderingContext2D, tones: DetailedTones) {
  engraveShape(c, DOLPHIN_HEAD, tones, 0.75);
  hatchInside(c, DOLPHIN_HEAD, DOLPHIN_HEAD_HATCH_GUIDE, [0, 0.55], 6, tones.shade, 0.32, 0.1);
  crossHatch(c, DOLPHIN_HEAD, DOLPHIN_JAW_SHADOW, 0.6, 0.6, tones.deepShade, 0.13);
  penLine(c, DOLPHIN_MOUTH, 0.5, tones.ink);
  drawDetailedEye(c, tones, [19, -1.2], 0.8, false);
  penLine(c, DOLPHIN_BLOWHOLE, 0.4, tones.ink);
  drawWetGlints(c, tones, DOLPHIN_HEAD_GLINT);
}

/** Largeur de la dorade : fine à la queue, pleine à la nuque. */
function doradoWidth(t: number) {
  return 2.5 + 9.5 * t ** 0.8;
}

/** Queue fourchue, nageoire du dos dressée, nageoire du ventre. */
const DORADO_TAIL: Point[] = [
  [-19, 3.5],
  [-32, -7],
  [-27, 0],
  [-24.5, 4],
  [-27, 8.5],
  [-31, 14],
];
const DORADO_GILL: Point[] = [
  [15.5, -9],
  [13.5, -4],
  [15, 1.5],
];

/** Dorade gravée qui bondit : écailles, ligne latérale, nageoires à rayons, opercule et œil rond. */
export function drawDetailedDorado(c: CanvasRenderingContext2D, waveTones: WaveTones) {
  const tones = detailedTones(waveTones),
    curve = resampleCurve(smoothCurve(DORADO_BODY, 8), BODY_STEP);
  drawRayedFin(c, tones, DORADO_TAIL[0], DORADO_TAIL.slice(1));
  drawDorsalFin(c, tones, curve);
  const outline = bodyOutline(curve, doradoWidth);
  engraveShape(c, outline, tones, 0.6);
  drawScales(c, outline, [-24, -16], 26, 16, 1.5, tones.hatch);
  drawInside(c, outline, () =>
    hatchInside(c, outline, offsetLine(curve, doradoWidth, 0.25), [0, 0.5], 8, tones.shade, 0.3, 0.08),
  );
  penLine(c, offsetLine(curve, doradoWidth, -0.15), 0.35, tones.ink);
  drawBodyEdges(c, tones, curve, doradoWidth);
  drawDoradoHead(c, tones);
  drawRayedFin(c, tones, [5, -5.5], DORADO_BELLY_FIN_TIPS);
  drawDetailedWater(c, tones, 32);
  drawSplash(c, tones, -24, WATERLINE, 4.5, -1);
  drawDrops(c, tones, [-20, WATERLINE - 6], 8, 7, 53);
}

/** Nageoire du dos dressée sur toute la longueur : rayons serrés et membrane. */
function drawDorsalFin(c: CanvasRenderingContext2D, tones: DetailedTones, curve: Point[]) {
  const from = Math.floor(curve.length * 0.1),
    to = Math.floor(curve.length * 0.85);
  for (let i = from; i < to; i += 3) {
    const height = 3.5 + 2 * Math.sin((Math.PI * (i - from)) / (to - from)),
      base = offsetPoint(curve, doradoWidth, i, -0.85),
      tip = offsetPoint(curve, (t) => doradoWidth(t) + height * 2, i - 1, -1),
      next = offsetPoint(curve, (t) => doradoWidth(t) + height * 1.4, i + 2, -1),
      nextBase = offsetPoint(curve, doradoWidth, Math.min(curve.length - 1, i + 3), -0.85);
    fillClosedCurve(c, [base, tip, next, nextBase], tones.engravedPaper);
    thinLine(c, [base, tip], 0.3, tones.ink);
    thinLine(c, [tip, next], 0.3, tones.ink);
  }
}

/** Nageoire à rayons : un rayon par pointe, la membrane entre deux, ombrée près de la base. */
function drawRayedFin(c: CanvasRenderingContext2D, tones: DetailedTones, base: Point, tips: Point[]) {
  drawFin(c, base, tips, tones);
  for (let i = 1; i < tips.length; i++)
    for (let ray = 1; ray < 4; ray++) {
      const t = ray / 4,
        tip: Point = [
          tips[i - 1][0] + (tips[i][0] - tips[i - 1][0]) * t,
          tips[i - 1][1] + (tips[i][1] - tips[i - 1][1]) * t,
        ];
      thinLine(
        c,
        [base, [base[0] + (tip[0] - base[0]) * 0.85, base[1] + (tip[1] - base[1]) * 0.85]],
        0.15,
        tones.hatch,
      );
    }
}

/** Tête de la dorade : front bombé hachuré, opercule, bouche, gros œil. */
function drawDoradoHead(c: CanvasRenderingContext2D, tones: DetailedTones) {
  engraveShape(c, DORADO_HEAD, tones, 0.75);
  hatchInside(c, DORADO_HEAD, DORADO_HEAD_HATCH_GUIDE, [0, -0.55], 7, tones.shade, 0.32, 0.1);
  crossHatch(c, DORADO_HEAD, DORADO_JAW_SHADOW, 0.6, 0.6, tones.deepShade, 0.13);
  penLine(c, DORADO_GILL, 0.55, tones.ink);
  penLine(
    c,
    DORADO_GILL.map(([x, y]): Point => [x + 1.4, y]),
    0.3,
    tones.hatch,
  );
  penLine(c, DORADO_MOUTH, 0.5, tones.ink);
  drawDetailedEye(c, tones, [20, -6], 1.5, false);
  drawWetGlints(c, tones, DORADO_HEAD_GLINT);
}
