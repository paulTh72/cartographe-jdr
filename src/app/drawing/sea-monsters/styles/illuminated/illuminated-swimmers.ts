/**
 * illuminated-swimmers
 * Le monstre à gueule ouverte, le dauphin et la dorade du style « bestiaire enluminé », comme dans les marges
 * d'un manuscrit : aplats de couleurs, écailles en écusson, ventres d'or, nageoires dorées, rehauts blancs,
 * contours à l'encre. Pour chacun : nageoires de derrière, corps, tête, eau en bandes. Tournés vers la droite,
 * ligne d'eau en y = 8.
 */
import { Point, fillClosedCurve, smoothCurve, spiralPoints, thinLine } from '../../../sea-waves/wave-brush.js';
import type { WaveTones } from '../../../sea-waves/wave-tones.js';
import {
  DOLPHIN_BODY,
  DOLPHIN_HEAD,
  DORADO_BODY,
  DORADO_HEAD,
  GAPING_HEAD,
  GAPING_MOUTH,
  GAPING_NECK,
  GAPING_TAIL,
} from '../beast-poses.js';
import {
  WidthAt,
  bodyBand,
  bodyOutline,
  drawAboveWater,
  drawInside,
  fillDisc,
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
import {
  DOLPHIN_BELLY,
  DOLPHIN_DORSAL_FIN_TIPS,
  DOLPHIN_EYE,
  DOLPHIN_FLIPPER_TIPS,
  DOLPHIN_GOLDEN_BROW,
  DOLPHIN_MOUTH,
  DORADO_BELLY_FIN_TIPS,
  DORADO_EYE,
  DORADO_GILL_COVER,
  DORADO_GILL_EDGE,
  DORADO_MOUTH,
  DORADO_TAIL_FIN_TIPS,
  GAPING_BACK_FIN_TIPS,
  GAPING_BROW,
  GAPING_EYE,
  GAPING_GOLDEN_CREST,
  GAPING_HORN,
  GAPING_THROAT_SHADE,
} from './illuminated-beast-shapes.js';

/** Les couleurs d'un corps : aplat, écailles sombres, ventre. */
interface BodyColors {
  body: string;
  dark: string;
  belly: string;
}

/** Corps enluminé : aplat, écailles en écusson sur le dos, ventre d'une autre couleur rayé, rehauts, contour. */
function drawIlluminatedBody(
  c: CanvasRenderingContext2D,
  tones: IlluminatedTones,
  points: Point[],
  widthAt: WidthAt,
  colors: BodyColors,
) {
  const curve = smoothCenterline(points, 8),
    shape = bodyOutline(curve, widthAt);
  fillClosedCurve(c, shape, colors.body);
  drawInside(c, shape, () => {
    for (let i = 2; i < curve.length - 1; i += 2) {
      const [tangentX, tangentY] = tangentAt(curve, i),
        radius = Math.max(0.8, widthAt(i / (curve.length - 1)) * 0.12);
      for (let edge = -0.9 + ((i / 2) % 2) * 0.15; edge < 0.25; edge += 0.3) {
        const [x, y] = offsetPoint(curve, widthAt, i, edge);
        c.save();
        c.translate(x, y);
        c.rotate(Math.atan2(tangentY, tangentX));
        c.fillStyle = edge < -0.4 ? colors.dark : colors.body;
        c.strokeStyle = tones.line;
        c.lineWidth = 0.18;
        c.beginPath();
        c.arc(0, 0, radius, Math.PI * 0.5, Math.PI * 1.5);
        c.fill();
        c.stroke();
        c.restore();
      }
    }
    fillClosedCurve(c, bodyBand(curve, widthAt, 0.35, 1.1), colors.belly);
    for (let i = 1; i < curve.length; i += 3)
      thinLine(c, [offsetPoint(curve, widthAt, i, 0.4), offsetPoint(curve, widthAt, i, 1.05)], 0.3, tones.redDark, 2);
    thinLine(c, offsetLine(curve, widthAt, 0.35), 0.35, tones.line, 2);
  });
  drawWhiteHatching(c, tones, curve, widthAt, { edge: -0.88, step: 2, length: 0.2 });
  outlineShape(c, tones, shape, 0.75);
}

/** Nageoire dorée en éventail : or, rayons bruns, bouts perlés de blanc. */
function drawFanFin(c: CanvasRenderingContext2D, tones: IlluminatedTones, base: Point, tips: Point[], seed: number) {
  drawGilded(c, tones, smoothCurve([base, ...tips, base], 2), seed);
  for (const tip of tips) thinLine(c, [base, tip], 0.3, tones.goldDark);
  for (const [x, y] of tips) fillDisc(c, x, y, 0.35, tones.white);
}

/** Dents blanches cernées d'encre, de `from` à `to` ; `direction` 1 vers le bas. */
function drawWhiteTeeth(
  c: CanvasRenderingContext2D,
  tones: IlluminatedTones,
  from: Point,
  to: Point,
  count: number,
  direction: number,
) {
  for (let i = 0; i < count; i++) {
    const t0 = i / count,
      t1 = (i + 1) / count,
      start: Point = [from[0] + (to[0] - from[0]) * t0, from[1] + (to[1] - from[1]) * t0],
      end: Point = [from[0] + (to[0] - from[0]) * t1, from[1] + (to[1] - from[1]) * t1],
      tooth: Point[] = [start, [(start[0] + end[0]) / 2, (start[1] + end[1]) / 2 + direction * 1.5], end];
    fillPolygon(c, tooth, tones.white);
    thinLine(c, [...tooth, tooth[0]], 0.15, tones.line, 1);
  }
}

/** Le cou et la queue rouges du monstre à gueule ouverte, la queue finie en feuille d'acanthe. */
function drawGapingBody(c: CanvasRenderingContext2D, tones: IlluminatedTones) {
  drawAboveWater(c, () =>
    drawIlluminatedBody(c, tones, GAPING_NECK, (t) => 9.5 - t * 2, {
      body: tones.red,
      dark: tones.redDark,
      belly: tones.gold,
    }),
  );
  drawAboveWater(c, () =>
    drawIlluminatedBody(c, tones, GAPING_TAIL, (t) => 4.6 * (1 - t) + 1, {
      body: tones.red,
      dark: tones.redDark,
      belly: tones.gold,
    }),
  );
  drawAcanthusTail(c, tones, [-22.5, -1.5], 2.2, 0.9);
}

/** Monstre à gueule ouverte de bestiaire : cou rouge à ventre d'or, queue en acanthe, gueule rouge. */
export function drawIlluminatedGapingMonster(c: CanvasRenderingContext2D, waveTones: WaveTones) {
  const tones = illuminatedTones(waveTones, ['red']);
  drawFanFin(c, tones, [-1, -19], GAPING_BACK_FIN_TIPS, 31);
  drawGapingBody(c, tones);
  fillClosedCurve(c, GAPING_HEAD, tones.red);
  drawInside(c, GAPING_HEAD, () => fillClosedCurve(c, GAPING_THROAT_SHADE, tones.redDark));
  outlineShape(c, tones, GAPING_HEAD, 0.75);
  const [upper, corner, lower] = GAPING_MOUTH;
  fillPolygon(c, GAPING_MOUTH, tones.redDark);
  drawWhiteTeeth(c, tones, upper, corner, 5, 1);
  drawWhiteTeeth(c, tones, corner, lower, 4, -1);
  thinLine(c, GAPING_BROW, 0.6, tones.rose);
  drawGilded(c, tones, GAPING_GOLDEN_CREST, 32);
  drawAlmondEye(c, tones, GAPING_EYE, [5.2, -22.8], [0.75, 0.4]);
  fillClosedCurve(c, GAPING_HORN, tones.green);
  outlineShape(c, tones, GAPING_HORN, 0.45);
  for (let i = 0; i < 4; i++)
    thinLine(
      c,
      [
        [-1 + i * 2.4, -15.5 + i * 0.4],
        [0 + i * 2.4, -13.8 + i * 0.4],
      ],
      0.3,
      tones.white,
    );
  drawIlluminatedWaves(c, tones, 38);
}

/** Queue du dauphin en deux lobes dorés, nageoire du dos et du flanc. */
const DOLPHIN_TAIL_TIPS: Point[] = [
  [-31, -15],
  [-30, -20],
  [-25, -22],
  [-20.5, -20.5],
];

/** Dauphin de bestiaire : corps azur à écailles, ventre blanc, nageoires d'or, museau retroussé. */
export function drawIlluminatedDolphin(c: CanvasRenderingContext2D, waveTones: WaveTones) {
  const tones = illuminatedTones(waveTones, ['azure']);
  drawFanFin(c, tones, [-24, -13], DOLPHIN_TAIL_TIPS, 33);
  drawFanFin(c, tones, [1, -15], DOLPHIN_DORSAL_FIN_TIPS, 34);
  drawIlluminatedBody(c, tones, DOLPHIN_BODY, (t) => 2 + 10 * t ** 1.3, {
    body: tones.azure,
    dark: tones.azureDark,
    belly: tones.white,
  });
  fillClosedCurve(c, DOLPHIN_HEAD, tones.azure);
  drawInside(c, DOLPHIN_HEAD, () => {
    fillClosedCurve(c, DOLPHIN_BELLY, tones.white);
    for (let i = 0; i < 5; i++)
      thinLine(
        c,
        [
          [11 + i * 2.4, -8.8 + i * 0.2],
          [11.8 + i * 2.4, -7.6 + i * 0.2],
        ],
        0.3,
        tones.white,
      );
  });
  outlineShape(c, tones, DOLPHIN_HEAD, 0.8);
  thinLine(c, DOLPHIN_MOUTH, 0.45, tones.line);
  thinLine(c, spiralPoints(26.5, 1, 1, 0, 1.2, 1, 0.7, 12), 0.3, tones.line);
  drawGilded(c, tones, DOLPHIN_GOLDEN_BROW, 35);
  drawAlmondEye(c, tones, DOLPHIN_EYE, [18.2, -2], [0.7, 0.38]);
  drawFanFin(c, tones, [12, 3], DOLPHIN_FLIPPER_TIPS, 36);
  drawIlluminatedWaves(c, tones, 38);
}

/** Dorade de bestiaire : corps d'or, nageoires rouges, ventre blanc, opercule azur. */
export function drawIlluminatedDorado(c: CanvasRenderingContext2D, waveTones: WaveTones) {
  const tones = illuminatedTones(waveTones, ['gold']),
    widthAt = (t: number) => 2.5 + 9.5 * t ** 0.8,
    curve = smoothCenterline(DORADO_BODY, 8);
  drawRedFin(c, tones, [-19, 3.5], DORADO_TAIL_FIN_TIPS);
  for (let i = 4; i < curve.length - 4; i += 4) {
    const base = offsetPoint(curve, widthAt, i, -0.9),
      tip = offsetPoint(curve, (t) => widthAt(t) + 9, i - 2, -1),
      next = offsetPoint(curve, widthAt, i + 4, -0.9);
    fillClosedCurve(c, [base, tip, next], tones.red);
    thinLine(c, [base, tip, next], 0.35, tones.line);
  }
  drawIlluminatedBody(c, tones, DORADO_BODY, widthAt, { body: tones.gold, dark: tones.goldDark, belly: tones.white });
  fillClosedCurve(c, DORADO_HEAD, tones.gold);
  drawInside(c, DORADO_HEAD, () => fillClosedCurve(c, DORADO_GILL_COVER, tones.azure));
  outlineShape(c, tones, DORADO_HEAD, 0.8);
  thinLine(c, DORADO_GILL_EDGE, 0.45, tones.line);
  thinLine(c, DORADO_MOUTH, 0.45, tones.line);
  fillDisc(c, 20, -6, 2, tones.azure);
  drawAlmondEye(c, tones, DORADO_EYE, [20.1, -6.1], [0.65, 0.35]);
  drawRedFin(c, tones, [5, -5.5], DORADO_BELLY_FIN_TIPS);
  drawIlluminatedWaves(c, tones, 34);
}

/** Nageoire rouge à rayons d'or. */
function drawRedFin(c: CanvasRenderingContext2D, tones: IlluminatedTones, base: Point, tips: Point[]) {
  const shape = smoothCurve([base, ...tips, base], 2);
  fillClosedCurve(c, shape, tones.red);
  for (const tip of tips) thinLine(c, [base, tip], 0.35, tones.gold);
  outlineShape(c, tones, shape, 0.45);
}
