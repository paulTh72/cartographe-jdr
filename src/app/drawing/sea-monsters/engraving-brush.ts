/**
 * engraving-brush
 * Outils de gravure des monstres marins : hachures qui suivent une courbe, écailles, crocs, œil, contour
 * à la plume. Tout se dessine avec les tons d'une vague (encre, hachures, papier) pris à la mer en dessous.
 */
import { TAU } from '../../core/constants.js';
import {
  Point,
  fillClosedCurve,
  smoothCurve,
  taperedStroke,
  thinLine,
  traceClosedCurve,
} from '../sea-waves/wave-brush.js';
import type { WaveTones } from '../sea-waves/wave-tones.js';

/** Écart entre deux épines du dos, en points de la ligne centrale lissée, et longueur d'une épine. */
const SPINE_SPACING = 3;
const SPINE_LENGTH = 1.8;
/** Part de l'écart vers la base dont se creuse la membrane entre deux pointes de nageoire. */
const FIN_NOTCH = 0.12;
/** Le trait à la plume garde au moins cette part de sa largeur à ses bouts. */
const PEN_MINIMUM = 0.3;

/** Décale tous les points d'une courbe. */
function shiftPoints(points: Point[], dx: number, dy: number): Point[] {
  return points.map(([x, y]): Point => [x + dx, y + dy]);
}

/** Trait à la plume : fin aux deux bouts, plein au milieu. */
export function penLine(c: CanvasRenderingContext2D, points: Point[], width: number, color: string) {
  taperedStroke(c, points, (t) => width * (PEN_MINIMUM + (1 - PEN_MINIMUM) * Math.sin(Math.PI * t)), color);
}

/** Trait qui part plein et s'effile jusqu'à rien, comme un coup de plume levé. */
export function flickLine(c: CanvasRenderingContext2D, points: Point[], width: number, color: string) {
  taperedStroke(c, points, (t) => width * (1 - t) ** 0.8, color);
}

/** Hachures d'une forme : la courbe `guide` recopiée `count` fois, décalée de `step` à chaque fois. */
export interface Hatching {
  guide: Point[];
  step: Point;
  count: number;
}

/** Largeur des hachures : la première, au plus sombre, puis la dernière, qui s'éteint dans la lumière. */
const HATCH_DARK_WIDTH = 0.42;
const HATCH_LIGHT_WIDTH = 0.12;

/** Hachures qui s'éclaircissent d'une ligne à l'autre, sans sortir de `shape`. */
function hatchAlong(c: CanvasRenderingContext2D, shape: Point[], hatching: Hatching, color: string) {
  const { guide, step, count } = hatching;
  c.save();
  traceClosedCurve(c, shape);
  c.clip();
  for (let line = 0; line < count; line++) {
    const width = HATCH_DARK_WIDTH + ((HATCH_LIGHT_WIDTH - HATCH_DARK_WIDTH) * line) / Math.max(1, count - 1);
    thinLine(c, shiftPoints(guide, step[0] * line, step[1] * line), width, color);
  }
  c.restore();
}

/** Une forme gravée : fond de papier, hachures d'ombre (et contre-hachures au plus sombre), puis contour à l'encre. */
export function engraveShape(
  c: CanvasRenderingContext2D,
  shape: Point[],
  tones: WaveTones,
  outlineWidth: number,
  shade?: Hatching,
  crossShade?: Hatching,
) {
  fillClosedCurve(c, shape, tones.engravedPaper);
  if (shade) hatchAlong(c, shape, shade, tones.hatch);
  if (crossShade) hatchAlong(c, shape, crossShade, tones.hatch);
  traceClosedCurve(c, shape);
  c.strokeStyle = tones.ink;
  c.lineWidth = outlineWidth;
  c.lineJoin = 'round';
  c.stroke();
}

/** Écailles en rangées de petits arcs décalés, sans sortir de `shape`. */
export function drawScales(
  c: CanvasRenderingContext2D,
  shape: Point[],
  corner: Point,
  columns: number,
  rows: number,
  size: number,
  color: string,
) {
  c.save();
  traceClosedCurve(c, shape);
  c.clip();
  c.strokeStyle = color;
  c.lineWidth = 0.3;
  c.beginPath();
  for (let row = 0; row < rows; row++)
    for (let column = 0; column < columns; column++) {
      const x = corner[0] + (column + (row % 2) * 0.5) * size,
        y = corner[1] + row * size * 0.7;
      c.moveTo(x + size / 2, y);
      c.arc(x, y, size / 2, 0, Math.PI);
    }
  c.stroke();
  c.restore();
}

/** Crocs pointus le long d'une mâchoire, de `from` à `to` ; `direction` 1 les pointe vers le bas, -1 vers le haut. */
export function drawFangs(
  c: CanvasRenderingContext2D,
  from: Point,
  to: Point,
  count: number,
  length: number,
  direction: 1 | -1,
  tones: WaveTones,
) {
  c.fillStyle = tones.engravedPaper;
  c.strokeStyle = tones.ink;
  c.lineWidth = 0.35;
  for (let i = 0; i < count; i++) {
    const t0 = i / count,
      t1 = (i + 1) / count,
      at = (t: number): Point => [from[0] + (to[0] - from[0]) * t, from[1] + (to[1] - from[1]) * t],
      [x0, y0] = at(t0),
      [x1, y1] = at(t1),
      // Les crocs du milieu sont plus longs que ceux des coins de la gueule.
      toothLength = length * (0.55 + 0.45 * Math.sin(Math.PI * (t0 + t1) * 0.5));
    c.beginPath();
    c.moveTo(x0, y0);
    c.lineTo((x0 + x1) / 2 + (x1 - x0) * 0.15, (y0 + y1) / 2 + direction * toothLength);
    c.lineTo(x1, y1);
    c.closePath();
    c.fill();
    c.stroke();
  }
}

/** Gueule ouverte : fond noir et crocs en haut et en bas ; `mouth` = bout du haut, coin, bout du bas. */
export function drawOpenMouth(
  c: CanvasRenderingContext2D,
  tones: WaveTones,
  mouth: Point[],
  fangs: number,
  fangLength: number,
) {
  const [upper, corner, lower] = mouth;
  c.fillStyle = tones.ink;
  c.beginPath();
  c.moveTo(...upper);
  c.lineTo(...corner);
  c.lineTo(...lower);
  c.closePath();
  c.fill();
  drawFangs(c, upper, corner, fangs, fangLength, 1, tones);
  drawFangs(c, corner, lower, fangs - 1, fangLength * 0.8, -1, tones);
}

/** Œil rond et furieux : globe clair, pupille noire et sourcil en coup de plume. */
export function drawEye(c: CanvasRenderingContext2D, x: number, y: number, radius: number, tones: WaveTones) {
  c.fillStyle = tones.engravedPaper;
  c.strokeStyle = tones.ink;
  c.lineWidth = radius * 0.3;
  c.beginPath();
  c.arc(x, y, radius, 0, TAU);
  c.fill();
  c.stroke();
  c.fillStyle = tones.ink;
  c.beginPath();
  c.arc(x + radius * 0.25, y, radius * 0.5, 0, TAU);
  c.fill();
  flickLine(
    c,
    [
      [x - radius * 1.6, y - radius * 1.1],
      [x, y - radius * 1.9],
      [x + radius * 1.8, y - radius * 1.3],
    ],
    radius * 0.7,
    tones.ink,
  );
}

/** Nageoire en éventail : des rayons qui partent de la base et finissent en pointes, reliés par une membrane. */
export function drawFin(c: CanvasRenderingContext2D, base: Point, tips: Point[], tones: WaveTones) {
  const outline: Point[] = [
    base,
    ...tips.flatMap((tip, i) => (i ? [midpointToward(tips[i - 1], tip, base), tip] : [tip])),
  ];
  fillClosedCurve(c, outline, tones.engravedPaper);
  for (const tip of tips) penLine(c, [base, tip], 0.5, tones.hatch);
  c.strokeStyle = tones.ink;
  c.lineWidth = 0.6;
  c.lineJoin = 'round';
  c.beginPath();
  for (const [x, y] of smoothCurve([base, ...outline.slice(1), base], 4)) c.lineTo(x, y);
  c.stroke();
}

/** Point entre deux pointes de nageoire, un peu creusé vers la base. */
function midpointToward(a: Point, b: Point, base: Point): Point {
  const middleX = (a[0] + b[0]) / 2,
    middleY = (a[1] + b[1]) / 2;
  return [middleX + (base[0] - middleX) * FIN_NOTCH, middleY + (base[1] - middleY) * FIN_NOTCH];
}

/** La ligne centrale lissée décalée sur le côté, de `fraction` fois la demi-largeur (1 à gauche, -1 à droite). */
function offsetCurve(curve: Point[], widthAt: (t: number) => number, fraction: number): Point[] {
  return curve.map((point, i): Point => {
    const previous = curve[Math.max(0, i - 1)],
      next = curve[Math.min(curve.length - 1, i + 1)],
      length = Math.hypot(next[0] - previous[0], next[1] - previous[1]) || 1,
      offset = (widthAt(i / (curve.length - 1)) / 2) * fraction;
    return [
      point[0] - ((next[1] - previous[1]) / length) * offset,
      point[1] + ((next[0] - previous[0]) / length) * offset,
    ];
  });
}

/** Contour fermé d'un corps allongé (serpent, tentacule) autour de sa ligne centrale ; `widthAt` reçoit 0 au début, 1 à la fin. */
export function tubeOutline(centerline: Point[], widthAt: (t: number) => number): Point[] {
  const curve = smoothCurve(centerline, 5);
  return [...offsetCurve(curve, widthAt, 1), ...offsetCurve(curve, widthAt, -1).reverse()];
}

/** Part de la demi-largeur où passent les hachures qui suivent un corps allongé, du bord vers le milieu. */
const TUBE_SHADE_FRACTIONS = [0.85, 0.65, 0.45, 0.25];

/** Ombre d'un corps allongé : des traits qui suivent sa longueur, serrés sur le côté `side` (1 ou -1). */
export function shadeTube(
  c: CanvasRenderingContext2D,
  centerline: Point[],
  widthAt: (t: number) => number,
  side: 1 | -1,
  color: string,
) {
  const curve = smoothCurve(centerline, 5);
  TUBE_SHADE_FRACTIONS.forEach((fraction, i) =>
    penLine(c, offsetCurve(curve, widthAt, fraction * side), 0.42 - i * 0.08, color),
  );
}

/** Un corps allongé gravé : fond de papier, contour, puis des traits qui suivent sa longueur côté ombre. */
export function drawTube(
  c: CanvasRenderingContext2D,
  tones: WaveTones,
  centerline: Point[],
  widthAt: (t: number) => number,
) {
  engraveShape(c, tubeOutline(centerline, widthAt), tones, 0.6);
  shadeTube(c, centerline, widthAt, 1, tones.hatch);
}

/** Épines du dos, en petits triangles noirs sur le côté extérieur du corps, entre `from` et `to` (0 à 1). */
export function drawSpines(
  c: CanvasRenderingContext2D,
  tones: WaveTones,
  centerline: Point[],
  widthAt: (t: number) => number,
  from: number,
  to: number,
) {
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

/** Nombre de festons de la crête du dos, sur toute la longueur du corps. */
const CREST_SCALLOPS = 14;

/**
 * Crête du dos : une membrane festonnée tendue sur des rayons, posée sur le côté gauche de la ligne
 * centrale (le dos, pour un corps qui va vers la droite). `heightAt` vaut 0 là où il n'y a pas de crête.
 */
export function drawBackCrest(
  c: CanvasRenderingContext2D,
  tones: WaveTones,
  centerline: Point[],
  widthAt: (t: number) => number,
  heightAt: (t: number) => number,
) {
  const curve = smoothCurve(centerline, 5),
    scalloped = (t: number) => heightAt(t) * (0.7 + 0.3 * Math.abs(Math.sin(t * CREST_SCALLOPS * Math.PI))),
    base = offsetCurve(curve, widthAt, -0.85),
    tip = offsetCurve(curve, (t) => widthAt(t) + 2 * scalloped(t), -1);
  engraveShape(c, [...base, ...tip.slice().reverse()], tones, 0.45);
  for (let i = 0; i < curve.length; i += 2)
    if (heightAt(i / (curve.length - 1)) > 0) penLine(c, [base[i], tip[i]], 0.4, tones.hatch);
}
