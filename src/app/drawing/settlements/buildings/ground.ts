/**
 * ground
 * Le sol sous un lieu habité : ombre portée, butte d'herbe ou de rocher, chemin, rivière, bassin et cascade.
 * Buttes, chemins et rivières s'effacent en fondu, sans bord net sur la carte.
 */
import { TAU } from '../../../core/constants.js';
import { smoothCurve } from '../../sea-waves/wave-brush.js';
import { boundsOf } from '../../ships/ship-pen.js';
import { interpolate, type Point, type PointList, pointsAround, readPoints } from '../../ships/ship-surfaces.js';
import { SETTLEMENT_COLORS } from '../tools/settlement-colors.js';
import type { SettlementPen } from '../tools/settlement-pen.js';
import { drawTuft } from './greenery.js';

/** Fondu du bas d'une butte, en part de sa hauteur depuis son pied. */
const MOUND_FADE_START = 0.42;
const MOUND_FADE_END = 0.14;
/** Arêtes d'un rocher. */
const ROCK_RIDGES = 9;
/** Largeur d'un chemin à son départ, en part de sa largeur à l'arrivée. */
const PATH_START_WIDTH = 0.45;
/** Écume et creux d'une cascade. */
const FALL_COLOR = '#a9dbe4';
const FOAM_COLOR = '#f4fdfd';
const FALL_SHADOW = 'rgba(60,130,160,.55)';
const FALL_STREAKS = 6;

/** Ombre portée douce sous un lieu, décalée vers la droite. */
export function drawGroundShadow(pen: SettlementPen, x: number, y: number, radius: number, halfHeight: number) {
  const { context } = pen,
    gradient = context.createRadialGradient(0, 0, radius * 0.35, 0, 0, radius);
  gradient.addColorStop(0, pen.shadeColor(0.85));
  gradient.addColorStop(0.6, pen.shadeColor(0.42));
  gradient.addColorStop(1, pen.shadeColor(0));
  context.save();
  context.translate(x + radius * 0.07, y);
  context.scale(1, halfHeight / radius);
  context.fillStyle = gradient;
  context.beginPath();
  context.arc(0, 0, radius, 0, TAU);
  context.fill();
  context.restore();
}

/** Butte d'herbe ou éperon rocheux, dont le bas se fond dans la carte. */
export function drawMound(
  pen: SettlementPen,
  points: PointList,
  hexColor: string,
  { tufts, isRocky = false }: { tufts: number; isRocky?: boolean },
) {
  const corners = readPoints(points),
    { top, bottom } = boundsOf(corners),
    height = bottom - top;
  const drawHill = () => {
    const outline = smoothCurve(corners, 8);
    pen.face(outline, hexColor, {
      shadeStart: 0.45,
      shade: 0.9,
      drawTexture: () => (isRocky ? drawRockFace(pen, outline, tufts * 2) : scatterTufts(pen, outline, tufts)),
    });
    pen.line(outline, 1.2, 1, 1);
  };
  pen.drawFaded(drawHill, {
    from: [0, bottom - height * MOUND_FADE_START],
    to: [0, bottom - height * MOUND_FADE_END],
    stops: [
      [0, 1],
      [1, 0],
    ],
  });
}

/** Touffes d'herbe sur une butte. */
function scatterTufts(pen: SettlementPen, outline: Point[], count: number) {
  const { left, right, top, bottom } = boundsOf(outline);
  for (let i = 0; i < count; i++)
    drawTuft(pen, pen.random(left, right), pen.random(interpolate(top, bottom, 0.15), bottom));
}

/** Arêtes, fissures et plaques d'un rocher. */
function drawRockFace(pen: SettlementPen, outline: Point[], cracks: number) {
  const { left, right, top, bottom } = boundsOf(outline);
  for (let i = 0; i < ROCK_RIDGES; i++) {
    const across = (i + pen.random(0.2, 0.8)) / ROCK_RIDGES;
    drawRockRidge(pen, interpolate(left + 8, right - 8, across), top + 6 + Math.abs(across - 0.5) * 60, across - 0.5);
  }
  for (let i = 0; i < cracks; i++) {
    const x = pen.random(left, right),
      y = pen.random(top, bottom),
      length = pen.random(4, 11),
      side = x < interpolate(left, right, 0.4) ? -1 : 1;
    if (side > 0 || i % 3 === 0) {
      const crack: Point[] = [
        [x, y],
        [x + side * length * 0.15, y + length * 0.5],
        [x + side * length * 0.1, y + length],
      ];
      pen.line(crack, pen.random(0.5, 1), 0.75, 4);
    }
    if (i % 4 === 0) {
      const plate: Point[] = [
        [x, y],
        [x + 3, y + 2],
        [x + 2, y + length],
        [x - 2, y + length * 0.8],
      ];
      pen.fill(plate, i % 8 ? pen.shadeColor(0.5) : pen.light(0.28));
    }
  }
}

/** Une arête : versant sombre à droite, clair à gauche, et de petites cassures. */
function drawRockRidge(pen: SettlementPen, x: number, y: number, lean: number) {
  const length = pen.random(16, 30),
    slant = lean * 9,
    ridge: Point[] = [
      [x, y],
      [x + slant * 0.3 + 1.5, y + length * 0.3],
      [x + slant * 0.5 - 1, y + length * 0.6],
      [x + slant, y + length],
    ];
  pen.fill([...ridge, [x + slant + 7, y + length * 0.9], [x + 5, y + length * 0.3]], pen.shadeColor(0.75));
  pen.fill([...ridge, [x + slant - 5, y + length * 0.8], [x - 3, y + length * 0.3]], pen.light(0.2));
  pen.line(ridge, 1.1, 0.9, 3);
  for (let i = 1; i < 5; i++)
    pen.line(pointsAround([x + (slant * i) / 6, y + (length * i) / 5], '1.5,0 3,2.5 3.4,5'), 0.5, 0.65, 3);
}

/** Chemin de terre qui s'élargit vers nous et s'efface au bout. */
export function drawPath(
  pen: SettlementPen,
  points: PointList,
  width: number,
  color: string = SETTLEMENT_COLORS.earth,
) {
  const stations = readPoints(points),
    startY = stations[0][1],
    endY = stations[stations.length - 1][1];
  pen.drawFaded(() => drawTrack(pen, smoothCurve(stations, 10), width, color), {
    from: [0, (startY + endY) / 2],
    to: [0, endY],
    stops: [
      [0, 1],
      [1, 0],
    ],
  });
}

/** Le ruban d'un chemin, ses deux bords et quelques cailloux. */
function drawTrack(pen: SettlementPen, curve: Point[], width: number, color: string) {
  const last = curve.length - 1,
    left: Point[] = [],
    right: Point[] = [];
  curve.forEach(([x, y], i) => {
    const before = curve[Math.max(0, i - 1)],
      after = curve[Math.min(last, i + 1)],
      dx = after[0] - before[0],
      dy = after[1] - before[1],
      reach = (width * interpolate(PATH_START_WIDTH, 1, i / last)) / 2 / (Math.hypot(dx, dy) || 1);
    left.push([x - dy * reach, y + dx * reach]);
    right.push([x + dy * reach, y - dx * reach]);
  });
  pen.fill([...left, ...right.slice().reverse()], pen.color(color));
  pen.line(left, 0.6, 0.7, 1);
  pen.line(right, 0.7, 0.7, 1);
  for (let i = 4; i < last; i += 7)
    pen.segment([curve[i][0] - 1, curve[i][1]], [curve[i][0] + 0.8, curve[i][1] + 0.4], 0.5, 0.5);
}

/** Rivière qui traverse le dessin de gauche à droite à hauteur `y`, et se perd aux deux bouts. */
export function drawRiver(pen: SettlementPen, y: number, halfWidth: number) {
  const shares = [-1, -0.5, 0, 0.5, 1],
    farBank = [2, -2, 1, -3, -1].map(
      (dy, i): Point => [shares[i] * halfWidth + (i === 0 ? -8 : i === 4 ? 8 : 0), y + dy],
    ),
    nearBank = farBank.map(([x, bankY]): Point => [x, bankY + 11]);
  const drawWater = () => {
    pen.fill([...smoothCurve(farBank, 6), ...smoothCurve(nearBank, 6).reverse()], pen.color(SETTLEMENT_COLORS.river));
    pen.line(farBank, 0.9);
    pen.line(nearBank, 0.8, 0.8);
    for (let i = 0; i < halfWidth * 0.45; i++)
      drawRipple(pen, pen.random(-halfWidth, halfWidth), y + pen.random(2, 8), 0.55);
  };
  pen.drawFaded(drawWater, {
    from: [-halfWidth, 0],
    to: [halfWidth, 0],
    stops: [
      [0, 0],
      [0.18, 1],
      [0.82, 1],
      [1, 0],
    ],
  });
}

/** Petite ride sur l'eau. */
export function drawRipple(pen: SettlementPen, x: number, y: number, width: number) {
  pen.line(pointsAround([x, y], '-4,0 -1.2,-0.8 1,0 4,-0.5'), width, 0.6, 4);
}

/** Bassin rond au pied d'une cascade. */
export function drawPool(pen: SettlementPen, y: number, radius: number) {
  const x = 2,
    bank = smoothCurve(
      [
        [x - radius, y],
        [x - radius * 0.4, y - 3.6],
        [x + radius * 0.5, y - 3.4],
        [x + radius, y],
        [x + radius * 0.4, y + 3.6],
        [x - radius * 0.5, y + 3.4],
        [x - radius, y],
      ],
      6,
    );
  pen.fill(bank, pen.color(SETTLEMENT_COLORS.pool));
  pen.line(bank, 1, 1, 1);
  for (const share of [-0.4, 0, 0.4]) pen.line(pointsAround([x + share * radius, y], '-2,0 0,-0.6 2,0'), 0.5, 0.6);
}

/** Chute d'eau de `height`, dont le bas est centré en (x, y). */
export function drawWaterfall(pen: SettlementPen, x: number, y: number, height: number, width: number) {
  const topLeft: Point = [x - width / 2, y - height],
    topRight: Point = [x + width / 2, y - height],
    bottomRight: Point = [x + width * 0.6, y],
    bottomLeft: Point = [x - width * 0.6, y];
  pen.fill([topLeft, topRight, bottomRight, bottomLeft], pen.color(FALL_COLOR));
  for (let i = 0; i < FALL_STREAKS; i++) {
    const streakX = topLeft[0] + (width * (i + 0.5)) / FALL_STREAKS,
      start: Point = [streakX, topLeft[1] + pen.random(0, 3)],
      end: Point = [streakX, y - pen.random(0, 3)];
    pen.taperedLine([start, [streakX + 0.2, y - height / 2], end], 0.8, i % 2 ? FOAM_COLOR : FALL_SHADOW, 0.3, 3);
  }
  pen.line([topLeft, bottomLeft], 0.9);
  pen.line([topRight, bottomRight], 1);
  for (let i = -2; i < 3; i++)
    pen.taperedLine(pointsAround([x + i * width * 0.22, y], '-1.4,0.6 0,-1.3 1.4,0.6'), 1.5, FOAM_COLOR, 0.3, 3);
}
