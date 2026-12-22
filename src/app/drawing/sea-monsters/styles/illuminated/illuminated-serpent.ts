/**
 * illuminated-serpent
 * Le serpent du style « bestiaire enluminé ». Ordre du dessin : pour la queue, les deux anneaux et le cou, une
 * crête de flammes rouges et or puis le corps vert à écailles en écusson et ventre doré ; ensuite la queue en
 * feuille d'acanthe, l'eau en bandes, et la tête : gueule, langue en pointe de flèche, dents, mâchoire dorée,
 * crâne, arcade d'or, œil en amande, narine en volute, oreille en feuille et barbe.
 * Tourné vers la droite, ligne d'eau en y = 8.
 */
import { Point, fillClosedCurve, smoothCurve, spiralPoints, thinLine } from '../../../sea-waves/wave-brush.js';
import type { WaveTones } from '../../../sea-waves/wave-tones.js';
import { penLine } from '../../engraving-brush.js';
import { SERPENT_NECK } from '../monster-poses.js';
import {
  WidthAt,
  archCenterline,
  bodyBand,
  bodyOutline,
  drawAboveWater,
  drawInside,
  fillPolygon,
  offsetLine,
  offsetPoint,
  smoothCenterline,
  tangentAt,
} from '../style-brush.js';
import {
  IlluminatedTones,
  drawAcanthusTail,
  drawAlmondEye,
  drawGilded,
  drawIlluminatedWaves,
  drawWhiteHatching,
  illuminatedTones,
  outlineShape,
} from './illuminated-brush.js';

/** Queue plus courte que dans les autres styles : elle finit en feuille d'acanthe. */
const TAIL: Point[] = [
  [-36, 11],
  [-38, 3],
  [-35, -4],
  [-30, -6],
];
/** Les morceaux du corps : ligne centrale, largeur, et partie qui porte la crête. */
const BODY_PARTS: [Point[], WidthAt, number, number][] = [
  [TAIL, (t) => 4.6 * (1 - t) + 1, 0, 0.9],
  [archCenterline(-20, 8, 12), () => 7, 0.12, 0.88],
  [archCenterline(-1, 8.5, 15), () => 7.6, 0.12, 0.88],
  [SERPENT_NECK, (t) => 8.6 - t * 2, 0.1, 1],
];
/** Une flamme de la crête toutes les tant de positions ; sa hauteur au-dessus du dos. */
const FLAME_EVERY = 5;
const FLAME_HEIGHT = 6.5;

const SKULL: Point[] = [
  [20, -13],
  [21, -20.5],
  [25, -24.5],
  [31, -25.5],
  [37, -24.2],
  [42, -22.6],
  [45, -21],
  [44, -19.4],
  [37, -18.8],
  [30, -17.8],
  [25.5, -14],
  [23, -11.5],
];
const SKULL_SHADE: Point[] = [
  [20, -13],
  [23, -16],
  [30, -18.5],
  [44, -19.6],
  [44, -17],
  [24, -10],
];
const JAW: Point[] = [
  [24.5, -13],
  [30, -15.6],
  [37, -14.6],
  [42, -12],
  [40.5, -10.6],
  [33, -10],
  [26, -9.5],
  [23, -10.5],
];
const MOUTH: Point[] = [
  [44, -19.4],
  [37, -18.8],
  [30, -17.8],
  [27, -15],
  [30, -15.6],
  [37, -14.6],
  [42, -12],
];
const TONGUE: Point[] = [
  [31, -16.5],
  [38, -16],
  [44, -16.5],
  [48, -19],
  [50, -22],
];
const TONGUE_ARROW: Point[] = [
  [50, -22],
  [48.4, -21.6],
  [50.8, -24.8],
  [51.6, -21.2],
];
const BROW: Point[] = [
  [26, -23.6],
  [30, -25.8],
  [35, -25],
  [34.5, -24],
  [30, -24.6],
  [27, -22.8],
];
const EYE: Point[] = [
  [28.6, -21.6],
  [31, -23.1],
  [33.6, -21.7],
  [31, -20.5],
];
const EAR: Point[] = [
  [25, -24],
  [20, -30.5],
  [23, -29.5],
  [24, -32],
  [27.5, -26],
];
const TEETH = 7;
const BEARD_LOCKS = 3;

/** Serpent de bestiaire. */
export function drawIlluminatedSerpent(c: CanvasRenderingContext2D, waveTones: WaveTones) {
  const tones = illuminatedTones(waveTones, ['green']);
  for (const [points, widthAt, crestFrom, crestTo] of BODY_PARTS)
    drawAboveWater(c, () => {
      drawFlameCrest(c, tones, smoothCenterline(points, 8), widthAt, crestFrom, crestTo);
      drawScaledBody(c, tones, points, widthAt);
    });
  drawAcanthusTail(c, tones, [-30, -6], -0.3, 1.1);
  drawIlluminatedWaves(c, tones, 44);
  drawMouth(c, tones);
  drawSkull(c, tones);
  drawFace(c, tones);
}

/** Corps vert : écailles en écusson alternées clair et sombre sur le dos, ventre doré à plaques, rehauts. */
function drawScaledBody(c: CanvasRenderingContext2D, tones: IlluminatedTones, points: Point[], widthAt: WidthAt) {
  const curve = smoothCenterline(points, 8),
    shape = bodyOutline(curve, widthAt);
  fillClosedCurve(c, shape, tones.green);
  drawInside(c, shape, () => {
    for (let i = 2; i < curve.length - 1; i += 3) drawScaleRow(c, tones, curve, widthAt, i);
    fillClosedCurve(c, bodyBand(curve, widthAt, 0.3, 1.1), tones.gold);
    thinLine(c, offsetLine(curve, widthAt, 0.9), 0.5, tones.goldDark, 2);
    for (let i = 1; i < curve.length; i += 3)
      thinLine(c, [offsetPoint(curve, widthAt, i, 0.3), offsetPoint(curve, widthAt, i, 1.05)], 0.28, tones.redDark, 2);
    thinLine(c, offsetLine(curve, widthAt, 0.3), 0.35, tones.line, 2);
  });
  drawWhiteHatching(c, tones, curve, widthAt, { edge: -0.88, step: 2, length: 0.22 });
  outlineShape(c, tones, shape, 0.75);
}

/** Deux écailles en demi-cercle, en quinconce, au point `index` du dos. */
function drawScaleRow(
  c: CanvasRenderingContext2D,
  tones: IlluminatedTones,
  curve: Point[],
  widthAt: WidthAt,
  index: number,
) {
  const [tangentX, tangentY] = tangentAt(curve, index),
    width = widthAt(index / (curve.length - 1));
  for (const [edge, shift] of [
    [-0.7, 0],
    [-0.25, 1.5],
  ]) {
    const [x, y] = offsetPoint(curve, widthAt, Math.min(curve.length - 1, Math.round(index + shift)), edge);
    c.save();
    c.translate(x, y);
    c.rotate(Math.atan2(tangentY, tangentX));
    c.fillStyle = (index + shift * 2) % 2 ? tones.greenDark : tones.green;
    c.strokeStyle = tones.line;
    c.lineWidth = 0.18;
    c.beginPath();
    c.arc(0, 0, width * 0.2, Math.PI * 0.5, Math.PI * 1.5);
    c.fill();
    c.stroke();
    c.restore();
  }
}

/** Crête de flammes, une rouge, une dorée, couchées vers l'arrière, entre les fractions `from` et `to` du corps. */
function drawFlameCrest(
  c: CanvasRenderingContext2D,
  tones: IlluminatedTones,
  curve: Point[],
  widthAt: WidthAt,
  from: number,
  to: number,
) {
  const count = curve.length;
  for (let i = Math.ceil(from * count), flame = 0; i < to * count - 3; i += FLAME_EVERY, flame++) {
    const baseStart = offsetPoint(curve, widthAt, i, -0.85),
      baseEnd = offsetPoint(curve, widthAt, Math.min(count - 1, i + FLAME_EVERY), -0.85),
      tip = offsetPoint(curve, (t) => widthAt(t) + FLAME_HEIGHT, i + 1, -1),
      [tangentX, tangentY] = tangentAt(curve, i);
    const shape: Point[] = [
      baseStart,
      [tip[0] - tangentX * 2.2, tip[1] - tangentY * 2.2],
      [tip[0] + tangentX * 0.4, tip[1] + tangentY * 0.4 - 0.6],
      baseEnd,
    ];
    fillClosedCurve(c, shape, flame % 2 ? tones.gold : tones.red);
    const glint: Point = [(baseStart[0] + tip[0]) / 2 - tangentX * 0.6, (baseStart[1] + tip[1]) / 2 - tangentY * 0.6];
    thinLine(c, [baseStart, glint], 0.25, tones.white);
    thinLine(c, shape, 0.45, tones.line, 4);
  }
}

/** Fond de la gueule, langue en pointe de flèche à la manière des dragons des marges, dents. */
function drawMouth(c: CanvasRenderingContext2D, tones: IlluminatedTones) {
  fillPolygon(c, smoothCurve(MOUTH, 3), tones.redDark);
  penLine(c, TONGUE, 1, tones.red);
  thinLine(c, TONGUE, 0.2, tones.line);
  fillClosedCurve(c, TONGUE_ARROW, tones.red);
  outlineShape(c, tones, TONGUE_ARROW, 0.3);
  for (let i = 0; i < TEETH; i++) {
    const x = 42.5 - i * 1.9,
      y = -19.3 + i * 0.2,
      tooth: Point[] = [
        [x, y],
        [x - 0.6, y + 1.5],
        [x - 1.2, y + 0.1],
      ];
    fillPolygon(c, tooth, tones.white);
    thinLine(c, [...tooth, tooth[0]], 0.15, tones.line, 1);
  }
}

/** Mâchoire dorée et crâne vert, ombré dessous, rehaussé de blanc dessus. */
function drawSkull(c: CanvasRenderingContext2D, tones: IlluminatedTones) {
  fillClosedCurve(c, JAW, tones.gold);
  outlineShape(c, tones, JAW, 0.6);
  fillClosedCurve(c, SKULL, tones.green);
  drawInside(c, SKULL, () => {
    fillClosedCurve(c, SKULL_SHADE, tones.greenDark);
    for (let i = 0; i < 6; i++)
      thinLine(
        c,
        [
          [23.5 + i * 3, -24.5 + i * 0.3],
          [24.5 + i * 3, -23.2 + i * 0.3],
        ],
        0.28,
        tones.white,
      );
  });
  outlineShape(c, tones, SKULL, 0.75);
}

/** Arcade dorée, œil en amande, narine en volute, oreille en feuille rouge et barbe en trois mèches. */
function drawFace(c: CanvasRenderingContext2D, tones: IlluminatedTones) {
  drawGilded(c, tones, BROW, 5);
  drawAlmondEye(c, tones, EYE, [31.2, -21.8], [0.75, 0.4]);
  thinLine(c, spiralPoints(41.5, -22, 0.9, 0, 1.2, 1, 0.7, 12), 0.3, tones.line);
  fillClosedCurve(c, EAR, tones.red);
  outlineShape(c, tones, EAR, 0.5);
  thinLine(
    c,
    [
      [25.5, -24.5],
      [23, -29],
    ],
    0.35,
    tones.gold,
  );
  for (let lock = 0; lock < BEARD_LOCKS; lock++) {
    const beard: Point[] = [
      [33 + lock * 2, -10.2],
      [32 + lock * 2, -7],
      [33.5 + lock * 2, -5.5],
    ];
    penLine(c, beard, 0.9, tones.gold);
    thinLine(c, beard, 0.15, tones.line);
  }
}
