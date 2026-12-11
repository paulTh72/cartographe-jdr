/**
 * painted-waves
 * Grandes vagues peintes au pinceau : des crêtes pleines, toutes tournées vers la droite, qui
 * s'enroulent sur une houle ; la spirale de chaque crête est laissée claire, une langue d'écume la coiffe.
 * Deux variantes : un groupe de trois crêtes, et une grande crête suivie d'une petite.
 * Le dessin fait environ 70 à 90 unités de large.
 */
import { TAU } from '../../core/constants.js';
import { iconRandom } from '../watercolor.js';
import { Point, spiralPoints, taperedStroke, traceClosedCurve } from './wave-brush.js';
import type { WaveTones } from './wave-tones.js';

/** Contour d'une crête de taille 1 (environ 30 de large) : dos bombé, tête qui s'enroule sur elle-même. */
const CREST_OUTLINE: Point[] = [
  [-17, 9],
  [-15.5, 3],
  [-12.5, -3],
  [-7.5, -8],
  [-1.5, -10.6],
  [4.5, -10],
  [8.8, -6.8],
  [10.2, -2.2],
  [8.7, 1.8],
  [5.2, 3.2],
  [2.4, 1.6],
  [2.4, -1.4],
  [4.6, -2.3],
  [6.1, -0.3],
  [6.4, 3.6],
  [8.8, 7],
  [12.5, 9],
];
/** Haut et bas de la crête, pour le dégradé du clair au foncé. */
const CREST_TOP = -11;
const CREST_BOTTOM = 9;
/** Ombre sous la tête, là où l'eau retombe. */
const HEAD_SHADOW: Point[] = [
  [1, -0.5],
  [1.5, 3.5],
  [4, 6.5],
  [8, 8.5],
];
/** Lèvre claire qui longe le dessus de la crête. */
const CREST_LIP: Point[] = [
  [-12.5, -3.3],
  [-7.5, -8.2],
  [-1.5, -10.4],
  [4.3, -9.7],
  [8.4, -6.6],
];
/** Langue d'écume au sommet, et le fil clair qui la sépare de la crête. */
const FOAM_TONGUE: Point[] = [
  [-8, -9.8],
  [-2.5, -13.2],
  [4, -13.2],
  [9, -10.6],
  [11.6, -6.8],
  [11.2, -4],
];
const FOAM_TONGUE_EDGE: Point[] = [
  [-6, -10.9],
  [-1, -12.3],
  [5, -11.9],
  [9.5, -8.8],
];
/** Grain du lavis : nombre de petites taches dans une crête. */
const GRAIN_SPOTS = 160;

/** Largeur en fuseau : nulle aux bouts, `width` au milieu ; `roundness` < 1 arrondit les bouts. */
const spindle = (width: number, roundness: number) => (t: number) => width * Math.sin(Math.PI * t) ** roundness;

/** Un groupe de trois crêtes sur une houle. */
export function drawPaintedWaveGroup(c: CanvasRenderingContext2D, tones: WaveTones) {
  drawSwell(c, tones, -44, 44, 9);
  drawCrest(c, tones, -26, 3, 0.55);
  drawCrest(c, tones, 0, -1, 1);
  drawCrest(c, tones, 26, 4, 0.62);
}

/** Une grande crête précédée d'une petite, sur une houle. */
export function drawPaintedWave(c: CanvasRenderingContext2D, tones: WaveTones) {
  drawSwell(c, tones, -32, 30, 9);
  drawCrest(c, tones, -18, 4, 0.5);
  drawCrest(c, tones, 6, -1, 1.15);
}

/** Une crête de taille `size`, posée en (x, y). */
function drawCrest(c: CanvasRenderingContext2D, tones: WaveTones, x: number, y: number, size: number) {
  c.save();
  c.translate(x, y);
  c.scale(size, size);
  paintCrestBody(c, tones);
  c.save();
  traceClosedCurve(c, CREST_OUTLINE);
  c.clip();
  taperedStroke(c, HEAD_SHADOW, spindle(3.2, 0.6), tones.deep);
  c.restore();
  taperedStroke(c, CREST_LIP, spindle(2.8, 0.7), tones.light);
  // La spirale claire dessine l'enroulement de la tête.
  taperedStroke(
    c,
    spiralPoints(4, -2.3, 6.4, Math.PI, 1.08, 1, 0.82),
    (t) => 1.8 * Math.min(1, t * 6) * (1 - t * 0.55),
    tones.foam,
  );
  drawBackHighlights(c, tones);
  taperedStroke(c, FOAM_TONGUE, spindle(2.6, 0.6), tones.light);
  taperedStroke(c, FOAM_TONGUE_EDGE, spindle(0.6, 1), tones.foam);
  c.restore();
}

/** Masse de la crête : dégradé du clair au foncé, grain du lavis et bord un peu plus sombre. */
function paintCrestBody(c: CanvasRenderingContext2D, tones: WaveTones) {
  const gradient = c.createLinearGradient(0, CREST_TOP, 0, CREST_BOTTOM);
  gradient.addColorStop(0, tones.light);
  gradient.addColorStop(0.45, tones.wash);
  gradient.addColorStop(1, tones.deep);
  traceClosedCurve(c, CREST_OUTLINE);
  c.fillStyle = gradient;
  c.fill();
  c.save();
  c.clip();
  c.fillStyle = tones.deep;
  for (let i = 0; i < GRAIN_SPOTS; i++) {
    c.globalAlpha = 0.06 + iconRandom() * 0.12;
    c.beginPath();
    c.arc(
      -16 + iconRandom() * 32,
      CREST_TOP + iconRandom() * (CREST_BOTTOM - CREST_TOP),
      0.2 + iconRandom() * 0.7,
      0,
      TAU,
    );
    c.fill();
  }
  c.restore();
  // Bord plus foncé, comme l'eau du lavis qui sèche sur son bord.
  c.globalAlpha = 0.5;
  c.strokeStyle = tones.deep;
  c.lineWidth = 0.5;
  traceClosedCurve(c, CREST_OUTLINE);
  c.stroke();
  c.globalAlpha = 1;
}

/** Trois arcs clairs qui suivent le dos, de plus en plus courts vers le bas. */
function drawBackHighlights(c: CanvasRenderingContext2D, tones: WaveTones) {
  for (let arc = 0; arc < 3; arc++) {
    const offset = 3 + arc * 2.6;
    const points: Point[] = [
      [-14 + offset * 0.9, 4 - offset * 0.1],
      [-11 + offset * 0.8, -1.5 + offset * 0.45],
      [-6.5 + offset * 0.6, -5.5 + offset * 0.75],
      [-1 + offset * 0.3, -7.5 + offset * 0.9],
    ];
    taperedStroke(c, arc === 2 ? points.slice(0, 3) : points, spindle(1.1 - arc * 0.2, 0.6), tones.foam, 8);
  }
}

/** Traits d'écume posés au hasard sur la houle. */
const SWELL_FOAM_STREAKS = 6;

/** Houle allongée de `left` à `right` sous les crêtes, avec son ombre et des traits d'écume. */
function drawSwell(c: CanvasRenderingContext2D, tones: WaveTones, left: number, right: number, y: number) {
  const top: Point[] = [];
  for (let i = 0; i <= 12; i++) {
    const t = i / 12;
    top.push([left + (right - left) * t, y + Math.sin(t * 11 + 1) * 1.2]);
  }
  taperedStroke(c, top, spindle(7, 0.4), tones.wash);
  taperedStroke(
    c,
    top.map(([x, topY]): Point => [x, topY + 2.6]),
    spindle(3, 0.5),
    tones.deep,
  );
  for (let i = 0; i < SWELL_FOAM_STREAKS; i++) {
    const startX = left + 6 + iconRandom() * (right - left - 16),
      length = 6 + iconRandom() * 9,
      streakY = y - 1 + iconRandom() * 2.5;
    const streak: Point[] = [
      [startX, streakY],
      [startX + length * 0.5, streakY - 0.5],
      [startX + length, streakY + 0.3],
    ];
    taperedStroke(c, streak, spindle(0.9, 0.6), tones.foam, 6);
  }
}
