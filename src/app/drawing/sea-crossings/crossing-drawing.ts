/**
 * crossing-drawing
 * Dessin d'une traversée en bateau, selon son modèle : les marques le long du tracé, puis ses deux bouts.
 * L'épaisseur du tracé agrandit tout le dessin (marques, pontons, barque), pas seulement le trait.
 */
import type { MapPath } from '../../models/map.model.js';
import type { CrossingKind } from '../../models/sea-crossing.model.js';
import { QuayCourse } from '../quays/quay-course.js';
import { SHIP_ASSETS } from '../ship-assets.js';
import { drawAnchorLanding, drawJettyLanding, drawRingLanding } from './crossing-landings.js';
import { drawInkDot, drawPenDash, drawRipple } from './crossing-marks.js';
import { crossingTones, type CrossingTones } from './crossing-tones.js';

/** Tirets : longueur, largeur, et distance entre deux débuts de tiret. */
const DASH = { length: 5.2, width: 1.5, step: 8.2 };
const BOAT_DASH = { length: 4.8, width: 1.35, step: 7.6 };
/** Vaguelettes : longueur, largeur et distance entre deux milieux. */
const RIPPLE = { length: 6.8, width: 1.15, step: 9.2 };
/** Distance entre deux points d'encre. */
const DOT_STEP = 4.6;
/** Place laissée libre à chaque bout pour l'anneau, l'ancre, le ponton (tirets) ou le ponton (vaguelettes). */
const RING_MARGIN = 5.4;
const ANCHOR_MARGIN = 8;
const JETTY_MARGIN = 8;
const RIPPLE_MARGIN = 11;
/** En dessous de cette longueur, la barque ne tient pas : la traversée reste en tirets. */
const SHORTEST_CROSSING_WITH_BOAT = 55;
/** Demi-largeur laissée libre autour de la barque, et taille de la barque par rapport à celle qu'on pose à la main. */
const BOAT_GAP = 11.5;
const BOAT_SCALE = 0.62;
/** Point qui fixe le sens de la barque : elle regarde toujours du même côté, même quand on remodèle le tracé. */
const BOAT_SEED = { x: 7, y: 3 };
/** Distance entre les deux points qui donnent la direction du tracé à un bout. */
const DIRECTION_REACH = 3;

/** Agrandissement de tout le dessin pour une épaisseur normale : plus petit, il se perd sur la mer d'une carte entière. */
const CROSSING_SCALE = 1.35;

/** Ce que partagent les étapes du dessin d'une traversée. */
interface CrossingDrawing {
  c: CanvasRenderingContext2D;
  course: QuayCourse;
  tones: CrossingTones;
}

const DRAW_BY_KIND: Record<CrossingKind, (drawing: CrossingDrawing) => void> = {
  dashes: drawDashedCrossing,
  dots: drawDottedCrossing,
  boat: drawBoatCrossing,
  ripples: drawRippledCrossing,
};

/** Dessine une traversée en bateau dans le modèle demandé. */
export function drawSeaCrossing(c: CanvasRenderingContext2D, path: Pick<MapPath, 'pts' | 'w'>, kind: CrossingKind) {
  const scale = (path.w || 1) * CROSSING_SCALE,
    course = new QuayCourse(path.pts.map(([x, y]) => [x / scale, y / scale]));
  // un geste sans mouvement n'a pas de direction
  if (!course.length) return;
  c.save();
  c.setLineDash([]);
  c.scale(scale, scale);
  DRAW_BY_KIND[kind]({ c, course, tones: crossingTones() });
  c.restore();
}

function drawDashedCrossing(drawing: CrossingDrawing) {
  const { c, course, tones } = drawing;
  drawDashesBetween(drawing, RING_MARGIN, course.length - RING_MARGIN, DASH);
  for (const along of [0, course.length]) drawRingLanding(c, course.pointAt(along, 0), tones);
}

function drawDottedCrossing({ c, course, tones }: CrossingDrawing) {
  marksBetween(ANCHOR_MARGIN, course.length - ANCHOR_MARGIN, DOT_STEP).forEach((along, rank) =>
    drawInkDot(c, course.pointAt(along, 0), tones, rank),
  );
  for (const along of [0, course.length]) drawAnchorLanding(c, course.pointAt(along, 0), tones);
}

function drawBoatCrossing(drawing: CrossingDrawing) {
  const { course } = drawing,
    middle = course.length / 2,
    end = course.length - JETTY_MARGIN;
  if (course.length < SHORTEST_CROSSING_WITH_BOAT) drawDashesBetween(drawing, JETTY_MARGIN, end, BOAT_DASH);
  else {
    drawDashesBetween(drawing, JETTY_MARGIN, middle - BOAT_GAP, BOAT_DASH);
    drawDashesBetween(drawing, middle + BOAT_GAP, end, BOAT_DASH);
    drawBoatAt(drawing, middle);
  }
  drawJetties(drawing);
}

function drawRippledCrossing(drawing: CrossingDrawing) {
  const { c, course, tones } = drawing;
  marksBetween(RIPPLE_MARGIN, course.length - RIPPLE_MARGIN, RIPPLE.step).forEach((along, rank) =>
    drawRipple(c, course, tones, { along, length: RIPPLE.length, width: RIPPLE.width, rank }),
  );
  drawJetties(drawing);
}

/** Tirets répartis d'un point à l'autre du tracé ; aucun si la place manque. */
function drawDashesBetween({ c, course, tones }: CrossingDrawing, from: number, to: number, dash: typeof DASH) {
  marksBetween(from, to - dash.length, dash.step).forEach((along, rank) =>
    drawPenDash(c, course, tones, { along, length: dash.length, width: dash.width, rank }),
  );
}

/** Positions régulières de `from` à `to`, espacées d'environ `step` : le pas s'ajuste pour tomber juste aux deux bouts. */
function marksBetween(from: number, to: number, step: number): number[] {
  if (to < from) return [];
  const gapCount = Math.round((to - from) / step);
  if (!gapCount) return [(from + to) / 2];
  return Array.from({ length: gapCount + 1 }, (_, rank) => from + ((to - from) * rank) / gapCount);
}

/** Une barque de pêche en route, la même que celle qu'on pose à la main, en plus petit. */
function drawBoatAt({ c, course }: CrossingDrawing, along: number) {
  const [x, y] = course.pointAt(along, 0);
  c.save();
  c.translate(x, y + 1.5);
  c.scale(BOAT_SCALE, BOAT_SCALE);
  SHIP_ASSETS.barque.d(c, BOAT_SEED);
  c.restore();
}

/** Un ponton à chaque bout, tourné vers le large. */
function drawJetties({ c, course, tones }: CrossingDrawing) {
  const reach = Math.min(DIRECTION_REACH, course.length);
  for (const [end, seaSide] of [
    [0, reach],
    [course.length, course.length - reach],
  ]) {
    const landing = course.pointAt(end, 0),
      toward = course.pointAt(seaSide, 0);
    drawJettyLanding(c, landing, tones, Math.atan2(toward[1] - landing[1], toward[0] - landing[0]));
  }
}
