/**
 * serpents
 * Les bêtes au corps souple : le serpent de mer dont les anneaux sortent de l'eau, le dauphin des
 * cartes anciennes (grosse tête, corps arqué, queue enroulée) et la pieuvre géante qui lève ses bras.
 * Dessins tournés vers la droite, la ligne d'eau en y = 8, environ 70 unités de large.
 */
import { Point, smoothCurve, thinLine } from '../sea-waves/wave-brush.js';
import type { WaveTones } from '../sea-waves/wave-tones.js';
import { drawEye, drawFin, drawScales, engraveShape, shadeTube, tubeOutline } from './engraving-brush.js';
import { drawOpenMouth } from './whales.js';
import { drawSplash, drawSwirlingWater } from './engraved-water.js';

/** Ligne d'eau des dessins. */
const WATERLINE = 8;
/** Écart entre deux épines du dos, en points de la ligne centrale lissée, et longueur d'une épine. */
const SPINE_SPACING = 3;
const SPINE_LENGTH = 1.8;
/** Points d'une arche du serpent, entre ses deux pieds. */
const ARCH_STEPS = 8;
/** Un corps allongé gravé : fond de papier, contour, puis des traits qui suivent sa longueur côté ombre. */
function drawTube(c: CanvasRenderingContext2D, tones: WaveTones, centerline: Point[], widthAt: (t: number) => number) {
  engraveShape(c, tubeOutline(centerline, widthAt), tones, 0.6);
  shadeTube(c, centerline, widthAt, 1, tones.hatch);
}

/** Épines du dos, en petits triangles noirs sur le côté extérieur du corps, entre `from` et `to` (0 à 1). */
function drawSpines(c: CanvasRenderingContext2D, tones: WaveTones, centerline: Point[], widthAt: (t: number) => number, from: number, to: number) {
  const curve = smoothCurve(centerline, 5),
    edge = tubeOutline(centerline, (t) => widthAt(t) * 1.02).slice(curve.length);
  c.fillStyle = tones.ink;
  // Le contour revient en sens inverse : le point i du bord extérieur est le point (n - 1 - i) de la ligne centrale.
  for (let i = Math.ceil(from * (curve.length - 1)); i <= to * (curve.length - 1); i += SPINE_SPACING) {
    const [x, y] = edge[curve.length - 1 - i],
      [centerX, centerY] = curve[i],
      outX = x - centerX,
      outY = y - centerY,
      length = Math.hypot(outX, outY) || 1;
    c.beginPath();
    c.moveTo(x - (outY / length) * 0.8, y + (outX / length) * 0.8);
    c.lineTo(x + (outX / length) * SPINE_LENGTH, y + (outY / length) * SPINE_LENGTH);
    c.lineTo(x + (outY / length) * 0.8, y - (outX / length) * 0.8);
    c.fill();
  }
}

/** Petits remous là où un corps entre dans l'eau. */
function drawEntryWater(c: CanvasRenderingContext2D, tones: WaveTones, x: number, halfWidth: number) {
  c.save();
  c.translate(x, 0);
  drawSwirlingWater(c, tones, halfWidth, WATERLINE);
  c.restore();
}

/** Anneaux du serpent : ligne centrale de chaque arche et sa largeur. */
const SERPENT_COILS: [Point[], number][] = [
  [archCenterline(-18, 6, 13), 4.2],
  [archCenterline(-2, 7, 17), 5.2],
];
const SERPENT_TAIL: Point[] = [[-33, 10], [-33.5, 0], [-31, -7], [-27, -9], [-25, -6.5], [-27, -4.5]];
const SERPENT_NECK: Point[] = [[11, 10], [12.5, -1], [16, -11], [21, -17]];
const SERPENT_HEAD: Point[] = [
  [16.5, -13.5],
  [17, -19.5],
  [22, -22.5],
  [28, -22],
  [31.5, -19.8],
  [23, -17.2],
  [30.5, -14.6],
  [25, -12.2],
  [19, -11.5],
];
const SERPENT_MOUTH: Point[] = [
  [31.1, -19.6],
  [22.6, -17.2],
  [30, -14.7],
];

/** Points de la ligne centrale d'un anneau en arche, centré en `centerX`, de demi-largeur `radius` et haut de `height`. */
function archCenterline(centerX: number, radius: number, height: number): Point[] {
  const points: Point[] = [[centerX - radius, WATERLINE + 2]];
  for (let step = 0; step <= ARCH_STEPS; step++) {
    const angle = Math.PI * (1 - step / ARCH_STEPS);
    points.push([centerX + Math.cos(angle) * radius, WATERLINE - Math.sin(angle) * height]);
  }
  points.push([centerX + radius, WATERLINE + 2]);
  return points;
}

/** Serpent de mer : la queue, deux anneaux puis le cou et la tête, gueule ouverte. */
export function drawSeaSerpentCoils(c: CanvasRenderingContext2D, tones: WaveTones) {
  drawTube(c, tones, SERPENT_TAIL, (t) => 3.2 * (1 - t) + 0.4);
  for (const [coil, width] of SERPENT_COILS) {
    drawTube(c, tones, coil, () => width);
    drawSpines(c, tones, coil, () => width, 0.25, 0.75);
  }
  drawFin(c, [17, -15], [[11, -21], [12, -24], [15.5, -25], [19, -23]], tones);
  drawTube(c, tones, SERPENT_NECK, (t) => 6.5 - t * 2);
  engraveShape(c, SERPENT_HEAD, tones, 0.7, { guide: [[16, -10], [24, -11], [32, -13]], step: [0, -0.6], count: 7 });
  drawScales(c, SERPENT_HEAD, [16, -22], 8, 6, 1.8, tones.hatch);
  drawOpenMouth(c, tones, SERPENT_MOUTH, 5, 1.8);
  drawEye(c, 22.5, -19.5, 1.1, tones);
  for (const x of [-33, -18, -2, 13]) drawEntryWater(c, tones, x, 9);
  drawSplash(c, tones, 16, WATERLINE, 4, 1);
}

/** Dauphin des cartes : ligne centrale du corps, de la queue à la nuque. */
const DOLPHIN_BODY: Point[] = [[-24, -13], [-25.5, -5], [-20, 1], [-11, -7], [0, -11], [10, -8], [15, -2]];
const DOLPHIN_HEAD: Point[] = [
  [9, -8],
  [15, -9.5],
  [20.5, -6],
  [23.5, -0.5],
  [28.5, 5],
  [22, 6.5],
  [16, 6.5],
  [10.5, 3],
];

/** Dauphin à grosse tête qui plonge, corps arqué et queue relevée en éventail. */
export function drawHeraldicDolphin(c: CanvasRenderingContext2D, tones: WaveTones) {
  const widthAt = (t: number) => 2 + 10 * t ** 1.3,
    body = tubeOutline(DOLPHIN_BODY, widthAt);
  drawFin(c, [-24, -13], [[-31, -15], [-29.5, -19.5], [-25, -21.5], [-21, -20]], tones);
  drawFin(c, [1, -15], [[-3, -22], [-6.5, -20.5], [-9, -15.5]], tones);
  engraveShape(c, body, tones, 0.7, { guide: [[-30, 6], [-11, -1], [2, -4], [16, 4]], step: [0, -0.65], count: 10 });
  drawScales(c, body, [-26, -16], 22, 10, 2.1, tones.hatch);
  engraveShape(c, DOLPHIN_HEAD, tones, 0.7, { guide: [[8, 7], [18, 9], [29, 6.5]], step: [0, -0.6], count: 10 });
  thinLine(c, [[27.5, 4.6], [22, 3.2], [17.5, 3.6]], 0.6, tones.ink);
  thinLine(c, [[13, -6.5], [11.5, -1], [13, 4]], 0.6, tones.ink);
  drawFin(c, [12, 3], [[8, 10], [11, 11], [14, 9.5]], tones);
  drawEye(c, 17, -2.5, 1.3, tones);
  drawEntryWater(c, tones, 14, 18);
}

/** Bras de la pieuvre, côté gauche ; ceux de droite sont leur reflet un peu déformé. */
const OCTOPUS_ARMS: Point[][] = [
  [[-11, 10], [-12, 0], [-14, -10], [-13, -19], [-16.5, -23], [-19.5, -20.5], [-17.5, -18]],
  [[-19, 10], [-21, 1], [-25, -6], [-30, -8], [-32.5, -5], [-30.5, -3]],
  [[-27, 10], [-31, 4], [-36, 2], [-39.5, 4], [-38, 7]],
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

/** Pieuvre géante : la tête sort de l'eau, six bras levés qui s'enroulent. */
export function drawGiantOctopus(c: CanvasRenderingContext2D, tones: WaveTones) {
  const armWidth = (t: number) => 3.8 * (1 - t) + 0.4;
  OCTOPUS_ARMS.forEach((arm, i) => {
    const mirrored = arm.map(([x, y], point): Point => [-x + (point % 2) * (i + 1) * 0.5, y + (point > 1 ? i * 0.8 : 0)]);
    for (const side of [arm, mirrored]) {
      drawTube(c, tones, side, armWidth);
      drawSuckers(c, tones, side, armWidth);
    }
  });
  engraveShape(
    c,
    OCTOPUS_MANTLE,
    tones,
    0.7,
    { guide: [[11, 9], [10, -6], [3, -26]], step: [-0.7, 0], count: 12 },
    { guide: [[-12, 2], [12, 6]], step: [0, 0.9], count: 7 },
  );
  // Plis et taches de la peau.
  for (let fold = 0; fold < 4; fold++)
    thinLine(c, [[-5 + fold * 1.2, -18 + fold * 3], [-1 + fold * 0.4, -19 + fold * 3.4], [3 + fold * 0.3, -17 + fold * 3]], 0.3, tones.hatch);
  drawEye(c, -4, 0, 1.5, tones);
  drawEye(c, 4.5, 0, 1.5, tones);
  drawSwirlingWater(c, tones, 34, WATERLINE);
  drawSplash(c, tones, -8, WATERLINE, 4, -1);
  drawSplash(c, tones, 8, WATERLINE, 4, 1);
}

/** Écart entre deux ventouses, en points de la ligne centrale lissée. */
const SUCKER_SPACING = 4;

/** Ventouses le long du bord intérieur d'un bras, de plus en plus petites vers le bout. */
function drawSuckers(c: CanvasRenderingContext2D, tones: WaveTones, arm: Point[], widthAt: (t: number) => number) {
  const curve = smoothCurve(arm, 5),
    edge = tubeOutline(arm, (t) => widthAt(t) * 0.55).slice(curve.length).reverse();
  c.fillStyle = tones.engravedPaper;
  c.strokeStyle = tones.ink;
  c.lineWidth = 0.3;
  for (let i = SUCKER_SPACING; i < curve.length - SUCKER_SPACING; i += SUCKER_SPACING) {
    const radius = widthAt(i / (curve.length - 1)) * 0.2;
    c.beginPath();
    c.arc(edge[i][0], edge[i][1], radius, 0, Math.PI * 2);
    c.fill();
    c.stroke();
  }
}
