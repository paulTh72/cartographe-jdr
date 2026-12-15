/**
 * countryside-brush
 * Outils de dessin des petits lieux de la campagne (les fermes) : aplat d'une face (lavis ou aplat selon le style), trait de
 * plume effilé, contour, hachures dans une forme, ombre au sol. La lumière vient d'en haut à gauche.
 */
import { TAU } from '../../core/constants.js';
import { drawTaperedCurve } from '../tundra/tundra-brush.js';
import type { CountrysideTones } from './countryside-tones.js';

/** Un point du dessin. */
export type Point = [number, number];

/** Opacité d'un lavis d'aquarelle, et de son bord mouillé un peu plus foncé. */
const WASH_OPACITY = 0.92;
const WET_EDGE_OPACITY = 0.4;
const WET_EDGE_WIDTH = 0.45;
/** Courbure d'un trait de plume, en part de sa longueur : un trait parfaitement droit se repère. */
const PEN_BOW = 0.06;
/** Le contour est plus léger en aquarelle, où le lavis porte la forme. */
const WASH_OUTLINE_OPACITY = 0.75;

/** Trace le chemin fermé d'un polygone. */
export function tracePolygon(c: CanvasRenderingContext2D, points: Point[]) {
  c.beginPath();
  c.moveTo(points[0][0], points[0][1]);
  for (let i = 1; i < points.length; i++) c.lineTo(points[i][0], points[i][1]);
  c.closePath();
}

/** Aplat d'une face : lavis transparent à bord mouillé en aquarelle, aplat franc dans les autres styles. */
export function fillFace(c: CanvasRenderingContext2D, tones: CountrysideTones, points: Point[], color: string) {
  tracePolygon(c, points);
  c.fillStyle = color;
  if (tones.mode !== 'wash') {
    c.fill();
    return;
  }
  c.globalAlpha = WASH_OPACITY;
  c.fill();
  c.globalAlpha = WET_EDGE_OPACITY;
  c.strokeStyle = tones.ink;
  c.lineWidth = WET_EDGE_WIDTH;
  c.lineJoin = 'round';
  c.stroke();
  c.globalAlpha = 1;
}

/** Trait de plume de `from` à `to`, épais de `width` au milieu et fin aux bouts, à peine courbé de `bow`. */
export function penStroke(
  c: CanvasRenderingContext2D,
  from: Point,
  to: Point,
  width: number,
  color: string,
  bow = PEN_BOW,
) {
  const dx = to[0] - from[0],
    dy = to[1] - from[1];
  const controlX = (from[0] + to[0]) / 2 - dy * bow,
    controlY = (from[1] + to[1]) / 2 + dx * bow;
  drawTaperedCurve(c, [from[0], from[1], controlX, controlY, to[0], to[1]], width, color);
}

/** Contour à la plume d'une suite de points, un trait effilé par côté ; `closed` relie le dernier au premier. */
export function penOutline(
  c: CanvasRenderingContext2D,
  tones: CountrysideTones,
  points: Point[],
  width: number,
  closed = true,
) {
  c.globalAlpha = tones.mode === 'wash' ? WASH_OUTLINE_OPACITY : 1;
  const count = closed ? points.length : points.length - 1,
    centerX = points.reduce((sum, point) => sum + point[0], 0) / points.length,
    centerY = points.reduce((sum, point) => sum + point[1], 0) / points.length;
  for (let i = 0; i < count; i++) {
    const from = points[i],
      to = points[(i + 1) % points.length];
    // les côtés de droite et du bas sont à l'ombre : leur trait est plus appuyé
    const shaded = (from[0] + to[0]) / 2 > centerX + 0.01 || (from[1] + to[1]) / 2 > centerY + 0.01;
    penStroke(c, from, to, shaded ? width * 1.25 : width, tones.ink, i % 2 ? PEN_BOW : -PEN_BOW);
  }
  c.globalAlpha = 1;
}

/** Hachures : un trait effilé par segment [x1, y1, x2, y2]. */
export function drawHatches(c: CanvasRenderingContext2D, segments: number[][], width: number, color: string) {
  for (const [x1, y1, x2, y2] of segments) penStroke(c, [x1, y1], [x2, y2], width, color);
}

/** Dessine `work` en ne gardant que ce qui tombe dans le polygone (hachures, ombre d'une face). */
export function insidePolygon(c: CanvasRenderingContext2D, points: Point[], work: () => void) {
  c.save();
  tracePolygon(c, points);
  c.clip();
  work();
  c.restore();
}

/** Ombre douce au sol, décalée vers la droite. */
export function drawGroundShadow(
  c: CanvasRenderingContext2D,
  tones: CountrysideTones,
  x: number,
  y: number,
  radius: number,
) {
  c.fillStyle = tones.groundShadow;
  c.beginPath();
  c.ellipse(x + radius * 0.2, y + 0.3, radius, radius * 0.3, 0, 0, TAU);
  c.fill();
}

/** Ellipse pleine (moyeu, galet, tache d'eau). */
export function fillEllipse(
  c: CanvasRenderingContext2D,
  x: number,
  y: number,
  radiusX: number,
  radiusY: number,
  color: string,
) {
  c.fillStyle = color;
  c.beginPath();
  c.ellipse(x, y, radiusX, radiusY, 0, 0, TAU);
  c.fill();
}
