/**
 * horror-octopus
 * La pieuvre du style « horrifique ». Ordre du dessin : un mât brisé pris dans un bras, les six bras sombres
 * hérissés de crochets d'os, la tête aux veines pâles, une grappe d'yeux laiteux, la bouche ronde de lamproie
 * aux deux rangées de dents, puis l'eau qui bouillonne. Ligne d'eau en y = 8.
 */
import { Point, fillClosedCurve, taperedStroke, thinLine } from '../../../sea-waves/wave-brush.js';
import type { WaveTones } from '../../../sea-waves/wave-tones.js';
import { drawSplash, drawSwirlingWater } from '../../engraved-water.js';
import { penLine } from '../../engraving-brush.js';
import { OCTOPUS_ARMS } from '../monster-poses.js';
import {
  WATERLINE,
  bodyBand,
  bodyOutline,
  drawInside,
  fillDisc,
  fillPolygon,
  fixedSequence,
  mirroredLimb,
  offsetLine,
  offsetPoint,
  shiftPoints,
  smoothCenterline,
  tangentAt,
} from '../style-brush.js';
import { HorrorTones, drawMilkyEye, horrorTones } from './horror-brush.js';

const MANTLE: Point[] = [
  [-9, WATERLINE],
  [-11, -2],
  [-10, -13],
  [-5.5, -22],
  [0, -25],
  [5.5, -22],
  [10, -13],
  [11, -2],
  [9, WATERLINE],
];
/** Le côté gauche de la tête, plus clair. */
const MANTLE_LIGHT: Point[] = [
  [-9, -12],
  [-5, -21],
  [0, -24],
  [2, -16],
  [-1, -5],
  [-6, 4],
];
/** La grappe d'yeux : centre et rayon. */
const EYES: [Point, number][] = [
  [[-4.5, -9], 1.6],
  [[4.8, -9.5], 1.5],
  [[0.2, -13.5], 1.2],
  [[-6.5, -14], 0.7],
  [[6.2, -14.8], 0.8],
  [[-2.3, -17.5], 0.6],
  [[3, -18.5], 0.55],
  [[-0.5, -6.5], 0.6],
];
/** Centre de la bouche ronde, et ses rangées de dents : rayon, nombre de dents, longueur. */
const MOUTH: Point = [0, 0.5];
const TEETH_RINGS: [number, number, number][] = [
  [3.8, 16, 1.2],
  [2.6, 12, 0.9],
];
const PALE_VEINS = 6;
/** Un crochet d'os tous les tant de points le long du bras. */
const HOOK_EVERY = 4;

/** Pieuvre des abysses. */
export function drawHorrorOctopus(c: CanvasRenderingContext2D, tones: WaveTones) {
  const horror = horrorTones(tones);
  drawBrokenMast(c, horror, [20, -18]);
  OCTOPUS_ARMS.forEach((arm, i) => {
    drawHookedArm(c, horror, arm, 1);
    drawHookedArm(c, horror, mirroredLimb(arm, i), -1);
  });
  drawMantle(c, horror);
  for (const [center, radius] of EYES) drawMilkyEye(c, horror, center, radius);
  drawLampreyMouth(c, horror);
  drawSwirlingWater(c, tones, 36, WATERLINE);
  drawSplash(c, tones, -10, WATERLINE, 4.5, -1);
  drawSplash(c, tones, 10, WATERLINE, 4.5, 1);
}

/** Largeur d'un bras, de la base à la pointe. */
function armWidth(t: number) {
  return 4.6 * (1 - t) + 0.35;
}

/** Un bras sombre, plus clair côté dos, avec des crochets d'os à la place des ventouses. */
function drawHookedArm(c: CanvasRenderingContext2D, horror: HorrorTones, points: Point[], side: 1 | -1) {
  const curve = smoothCenterline(points, 8),
    outline = bodyOutline(curve, armWidth);
  fillClosedCurve(c, outline, horror.dark);
  drawInside(c, outline, () => fillClosedCurve(c, bodyBand(curve, armWidth, -side, -side * 0.1), horror.flesh));
  penLine(c, offsetLine(curve, armWidth, side), 0.6, horror.ink);
  for (let p = 5; p < curve.length - 4; p += HOOK_EVERY) {
    const width = armWidth(p / (curve.length - 1)),
      [x, y] = offsetPoint(curve, armWidth, p, side * 0.95),
      [tangentX, tangentY] = tangentAt(curve, p),
      normalX = -tangentY * side,
      normalY = tangentX * side;
    const hook: Point[] = [
      [x, y],
      [x + normalX * width * 0.35, y + normalY * width * 0.35],
      [x + normalX * width * 0.4 - tangentX * width * 0.3, y + normalY * width * 0.4 - tangentY * width * 0.3],
    ];
    taperedStroke(c, hook, (s) => 0.5 * (1 - s) + 0.05, horror.bone);
  }
}

/** La tête, avec des veines pâles qui se ramifient. */
function drawMantle(c: CanvasRenderingContext2D, horror: HorrorTones) {
  fillClosedCurve(c, MANTLE, horror.dark);
  drawInside(c, MANTLE, () => {
    fillClosedCurve(c, MANTLE_LIGHT, horror.flesh);
    const random = fixedSequence(71);
    for (let vein = 0; vein < PALE_VEINS; vein++) {
      let x = -7 + random() * 14,
        y = -22 + random() * 4;
      const points: Point[] = [[x, y]];
      for (let step = 0; step < 4; step++) {
        x += (random() - 0.5) * 4;
        y += 2.5 + random() * 2;
        points.push([x, y]);
      }
      penLine(c, points, 0.35, horror.vein);
    }
  });
  penLine(c, MANTLE, 0.7, horror.ink);
}

/** Bouche ronde de lamproie : deux cercles de dents pointées vers le centre. */
function drawLampreyMouth(c: CanvasRenderingContext2D, horror: HorrorTones) {
  const [centerX, centerY] = MOUTH;
  fillDisc(c, centerX, centerY, 4.6, horror.dark);
  fillDisc(c, centerX, centerY, 3.8, horror.gore);
  fillDisc(c, centerX, centerY, 1.6, horror.dark);
  for (const [ringRadius, teeth, length] of TEETH_RINGS)
    for (let tooth = 0; tooth < teeth; tooth++) {
      // Le rayon décale aussi l'angle de départ : les deux rangées ne sont pas alignées.
      const angle = (tooth / teeth) * Math.PI * 2 + ringRadius,
        x = centerX + Math.cos(angle) * ringRadius,
        y = centerY + Math.sin(angle) * ringRadius,
        shrink = 1 - length / ringRadius;
      taperedStroke(
        c,
        [
          [x, y],
          [centerX + (x - centerX) * shrink, centerY + (y - centerY) * shrink],
        ],
        (s) => 0.55 * (1 - s) + 0.03,
        horror.bone,
      );
    }
}

/** Le mât brisé, sa vergue, son bout cassé en éclats et sa voile en lambeaux, autour de leur point d'attache. */
const MAST: Point[] = [
  [-3, 26],
  [-1, 8],
  [1, -6],
];
const YARD: Point[] = [
  [-6, 2],
  [0, 1],
  [6, 0.5],
];
const MAST_SPLINTERS: Point[] = [
  [0.2, -6],
  [0.8, -8.5],
  [1.4, -6.5],
  [1.9, -8],
  [1.9, -5.6],
];
const SAIL: Point[] = [
  [-5.5, 2.5],
  [5.5, 1.2],
  [4.8, 7],
  [3.2, 5.5],
  [2, 9.5],
  [-0.5, 6.5],
  [-2.5, 10.5],
  [-4.5, 7],
];

/** Un bout de mât brisé, sa vergue et sa voile en lambeaux, encore pris dans un bras. */
function drawBrokenMast(c: CanvasRenderingContext2D, horror: HorrorTones, [x, y]: Point) {
  const wood = horror.waves.engravedPaper,
    mast = shiftPoints(MAST, x, y),
    yard = shiftPoints(YARD, x, y);
  taperedStroke(c, mast, () => 1.6, wood);
  penLine(c, mast, 0.3, horror.ink);
  fillPolygon(c, shiftPoints(MAST_SPLINTERS, x, y), wood);
  taperedStroke(c, yard, () => 0.9, wood);
  penLine(c, yard, 0.25, horror.ink);
  const sail = shiftPoints(SAIL, x, y);
  fillPolygon(c, sail, horror.waves.engravedPaper);
  thinLine(c, [...sail, sail[0]], 0.25, horror.ink, 1);
  for (let seam = 0; seam < 4; seam++) {
    const sailSeam: Point[] = [
      [x - 4 + seam * 2.4, y + 2.4],
      [x - 3.6 + seam * 2.4, y + 6],
    ];
    thinLine(c, sailSeam, 0.15, horror.waves.hatch);
  }
}
