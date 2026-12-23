/**
 * trail-marks
 * Les marques répétées le long du chemin du groupe : pas, tirets, fers à cheval, points de fil et cailloux.
 * Rien n'est tiré au hasard : tailles et angles suivent le rang de la marque.
 */
import { TAU } from '../../core/constants.js';
import type { QuayCourse } from '../quays/quay-course.js';
import { drawPenDash, penStroke } from '../sea-crossings/crossing-marks.js';
import type { CrossingTones } from '../sea-crossings/crossing-tones.js';
import { fillClosedCurve, type Point, smoothCurve } from '../sea-waves/wave-brush.js';
import { SETTLEMENT_COLORS } from '../settlements/tools/settlement-colors.js';
import type { SettlementPen } from '../settlements/tools/settlement-pen.js';
import { pointsAround, readPoints } from '../ships/ship-surfaces.js';

/** Ce que partagent les étapes du dessin. */
export interface TrailDrawing {
  c: CanvasRenderingContext2D;
  course: QuayCourse;
  tones: CrossingTones;
  pen: SettlementPen;
  /** Points des étapes : les marques s'arrêtent autour. */
  halts: Point[];
}

/** Distance entre deux marques de chaque tracé, en unités de carte. */
const FOOTPRINT_STEP = 4.3;
const DASH = { length: 5, width: 1.5, step: 8 };
const HOOF_STEP = 6;
const STITCH = { length: 4.2, step: 6.2 };
const PEBBLE_STEP = 4.4;
/** Écart des pas de part et d'autre du tracé. */
const FOOTPRINT_SIDE = 1.5;
const HOOF_SIDE = 1.2;
/** Place laissée libre autour du signe d'une étape. */
const HALT_CLEARANCE = 5.4;
const TENT_CLEARANCE = 8;

/** Dessine dans le repère d'une marque : le tracé va vers la droite. */
function atMark({ c, course }: TrailDrawing, along: number, across: number, draw: () => void) {
  const [x, y] = course.pointAt(along, across),
    [aheadX, aheadY] = course.pointAt(along + 0.6, across);
  c.save();
  c.translate(x, y);
  c.rotate(Math.atan2(aheadY - y, aheadX - x));
  draw();
  c.restore();
}

/** Positions régulières le long du tracé. */
const placesAlong = (length: number, step: number, margin = step * 0.6): number[] => {
  const count = Math.max(1, Math.round((length - margin * 2) / step));
  return Array.from({ length: count + 1 }, (_, rank) => margin + ((length - margin * 2) * rank) / count);
};

/** Une marque posée à `along` gênerait-elle le signe d'une étape ? */
const isNearHalt = ({ course, halts }: TrailDrawing, along: number, clearance = HALT_CLEARANCE) => {
  const [x, y] = course.pointAt(along, 0);
  return halts.some(([haltX, haltY]) => Math.hypot(haltX - x, haltY - y) < clearance);
};

/** Pastille ronde. */
function fillDot(c: CanvasRenderingContext2D, [x, y]: Point, radius: number, color: string) {
  c.fillStyle = color;
  c.beginPath();
  c.arc(x, y, radius, 0, TAU);
  c.fill();
}

/** Fer, semelle et talon, tournés vers la droite. */
const HORSESHOE = readPoints('-1.35,-0.72 -0.4,-1.3 0.8,-1.15 1.4,0 0.8,1.15 -0.4,1.3 -1.35,0.72');
const SOLE: Point[] = readPoints(
  '-0.35,-0.52 0.3,-0.72 1.1,-0.78 1.75,-0.4 1.85,0.12 1.4,0.6 0.6,0.62 -0.3,0.42 -0.35,-0.52',
);
const HEEL: Point[] = readPoints('-0.72,-0.46 -0.75,0.4 -1.3,0.46 -1.72,0.1 -1.66,-0.34 -1.2,-0.52 -0.72,-0.46');

/** Pas de bottes, un à gauche, un à droite. */
export function drawFootprints(drawing: TrailDrawing) {
  placesAlong(drawing.course.length, FOOTPRINT_STEP).forEach((along, rank) => {
    if (isNearHalt(drawing, along)) return;
    const side = rank % 2 ? 1 : -1,
      size = [1.15, 1.08, 1.2, 1.12][rank % 4];
    atMark(drawing, along, side * FOOTPRINT_SIDE, () => {
      drawing.c.rotate(side * [0.16, 0.1, 0.2][rank % 3]);
      drawing.c.scale(size, size * side);
      drawFootprint(drawing);
    });
  });
}

/** Une empreinte tournée vers la droite : voile, semelle, talon, creux et crans. */
function drawFootprint({ c, tones }: TrailDrawing) {
  c.fillStyle = tones.veil;
  c.beginPath();
  c.ellipse(0.05, 0, 2.4, 1.25, 0, 0, TAU);
  c.fill();
  for (const part of [SOLE, HEEL]) fillClosedCurve(c, part, tones.ink);
  penStroke(c, readPoints('0,0.36 0.8,0.46 1.5,0.24'), 0.3, tones.shade);
  penStroke(c, readPoints('-1.5,0.12 -1.15,0.3 -0.85,0.24'), 0.26, tones.shade);
  for (const x of [0.25, 0.75, 1.25]) penStroke(c, pointsAround([x, 0], '0,-0.5 0.1,-0.05 0,0.3'), 0.2, tones.light);
}

/** Tirets à la plume, les mêmes que ceux des traversées. */
export function drawPenDashes(drawing: TrailDrawing) {
  const { c, course, tones } = drawing;
  for (const [rank, along] of placesAlong(course.length - DASH.length, DASH.step, 1).entries())
    if (!isNearHalt(drawing, along + DASH.length / 2))
      drawPenDash(c, course, tones, { along, length: DASH.length, width: DASH.width, rank });
}

/** Fers à cheval, un à gauche, un à droite. */
export function drawHoofprints(drawing: TrailDrawing) {
  placesAlong(drawing.course.length, HOOF_STEP).forEach((along, rank) => {
    if (isNearHalt(drawing, along, TENT_CLEARANCE)) return;
    const side = rank % 2 ? 1 : -1;
    atMark(drawing, along, side * HOOF_SIDE, () => {
      drawing.c.rotate(side * [0.12, -0.06, 0.18][rank % 3]);
      drawHoofprint(drawing);
    });
  });
}

/** Un fer tourné vers la droite : voile, fer, creux, clous et fourchette. */
function drawHoofprint({ c, tones }: TrailDrawing) {
  fillDot(c, [0, 0], 2.05, tones.veil);
  penStroke(c, HORSESHOE, 0.8, tones.ink, 0.55);
  penStroke(c, HORSESHOE.slice(3), 0.35, tones.shade);
  for (const nail of readPoints('-0.45,-1.22 0.75,-1.02 1.3,0 0.75,1.02')) fillDot(c, nail, 0.17, tones.light);
  penStroke(c, readPoints('-0.7,0 -0.1,-0.1 0.4,0'), 0.35, tones.ink);
}

/** Fil cousu dans le parchemin : un point de fil tordu, un trou à chaque bout. */
export function drawStitches({ c, course, tones }: TrailDrawing) {
  placesAlong(course.length - STITCH.length, STITCH.step, 0.8).forEach((along, rank) => {
    const bend = [0.3, -0.25, 0.15][rank % 3],
      at = (share: number, across: number) =>
        course.pointAt(along + STITCH.length * share, across + bend * 4 * share * (1 - share)),
      stretch = (across: number, from = 0, to = 1): Point[] =>
        [from, (from + to) / 2, to].map((share) => at(share, across));
    for (const end of [-0.04, 1.04]) {
      fillDot(c, at(end, 0), 0.75, tones.darkWood);
    }
    penStroke(c, stretch(0.35, -0.06, 1.1), 2.1, tones.veil, 0.3);
    penStroke(c, stretch(0), 1.75, tones.shade, 0.6);
    penStroke(c, stretch(-0.1), 1.25, tones.ink, 0.6);
    for (const share of [0.15, 0.32, 0.49, 0.66, 0.83])
      penStroke(
        c,
        [at(share - 0.07, 0.6), at(share, 0), at(share + 0.07, -0.6)],
        0.3,
        share < 0.5 ? tones.light : tones.shade,
      );
  });
}

/** Trois formes de caillou. */
const PEBBLES = [
  '-1.3,0.2 -0.9,-0.8 0.2,-1 1.2,-0.4 1.2,0.5 0.2,0.95 -0.9,0.8',
  '-1,0.3 -0.8,-0.6 0,-0.85 0.95,-0.5 1,0.35 0.1,0.75',
  '-1.4,0.1 -0.6,-0.9 0.7,-0.8 1.3,0 0.8,0.8 -0.6,0.85',
];

/** Cailloux blancs, un de temps en temps de la couleur du chemin. */
export function drawPebbles(drawing: TrailDrawing) {
  const { course, pen, tones, c } = drawing;
  placesAlong(course.length, PEBBLE_STEP).forEach((along, rank) => {
    if (isNearHalt(drawing, along)) return;
    const [x, y] = course.pointAt(along, [0.5, -0.5, 0.1, -0.2][rank % 4]),
      size = [1.15, 0.92, 1.05, 1.2, 0.85][rank % 5];
    c.fillStyle = 'rgba(40,28,18,.28)';
    c.beginPath();
    c.ellipse(x + 0.5, y + 0.7, 1.6 * size, 1 * size, 0, 0, TAU);
    c.fill();
    const corners = pointsAround([x, y], PEBBLES[rank % 3], size),
      stone = smoothCurve([...corners, corners[0]], 4);
    pen.fill(stone, pen.color(rank % 5 === 3 ? tones.ink : SETTLEMENT_COLORS.white));
    penStroke(c, pointsAround([x, y], '0.9,-0.2 0.7,0.45 -0.2,0.6', size), 0.6, pen.shadeColor(1));
    pen.taperedLine([...stone], 0.42, tones.shade, 0.6, 1);
    penStroke(c, pointsAround([x, y], '-0.6,-0.1 -0.3,-0.5 0.2,-0.6', size), 0.28, pen.light(0.9));
  });
}
