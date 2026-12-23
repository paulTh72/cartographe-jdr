/**
 * rocks
 * La roche des grottes et des mines : parois à arêtes, blocs tombés, éboulis et bouches sombres.
 * La lumière vient d'en haut à gauche : chaque arête a un pan clair à sa gauche et un pan à l'ombre à sa droite.
 */
import { smoothCurve } from '../sea-waves/wave-brush.js';
import { drawTuft } from '../settlements/buildings/greenery.js';
import { SETTLEMENT_COLORS } from '../settlements/tools/settlement-colors.js';
import type { SettlementPen } from '../settlements/tools/settlement-pen.js';
import { boundsOf } from '../ships/ship-pen.js';
import {
  interpolate,
  type Point,
  pointBetween,
  type PointList,
  pointsAround,
  readPoints,
} from '../ships/ship-surfaces.js';

export const ROCK_COLOR = '#b0a594';
export const DARK_ROCK_COLOR = '#968b7c';
const TRODDEN_EARTH = '#b8986a';
const CAVE_DARKNESS = '#241d1b';
/** Encre ajoutée au fond d'une bouche, pour qu'elle reste sombre dans les styles à l'encre. */
const CAVE_INK = 0.5;

/** Une paroi : son contour, du pied gauche au pied droit, et ses arêtes, du haut vers le bas. */
export interface Crag {
  outline: PointList;
  ridges: PointList[];
  color?: string;
}

/** Cassures d'une silhouette : longueur sans cassure et profondeur ; écart entre deux points du pied. */
const BREAK_LENGTH = 5.5;
const BREAK_DEPTH = 1.05;
const FOOT_STEP = 7;
/** Largeur des pans d'une arête, en part de sa longueur. */
const SHADED_PLANE_WIDTH = 0.42;
const LIT_PLANE_WIDTH = 0.26;
/** Fissures et petites plaques d'une paroi, par unité de largeur. */
const CRACKS_PER_WIDTH = 0.34;
/** Hachures le long d'une arête, par unité de longueur, dans les styles qui hachurent. */
const HATCHES_PER_LENGTH = 0.5;
/** Épaisseur de roche visible sur le bord droit d'une bouche. */
const MOUTH_THICKNESS = 0.16;

/** Paroi de roche, avec ses arêtes, ses fissures et des touffes d'herbe au pied. */
export function drawCrag(pen: SettlementPen, { outline, ridges, color = ROCK_COLOR }: Crag, tufts = 4) {
  const silhouette = roughen(pen, readPoints(outline)),
    foot = footOf(pen, silhouette),
    { left, right, bottom } = boundsOf(silhouette);
  pen.face([...silhouette, ...foot], color, {
    shadeStart: 0.4,
    shade: 0.8,
    drawTexture: () => {
      for (const ridge of ridges) drawRidgePlanes(pen, readPoints(ridge));
      drawCracks(pen, silhouette);
    },
  });
  for (const ridge of ridges) drawRidgeLine(pen, readPoints(ridge));
  pen.line(silhouette, 1.5, 1, 1);
  pen.line(foot, 0.9, 0.8, 1);
  for (let i = 0; i < tufts; i++) drawTuft(pen, pen.random(left, right), bottom + pen.random(-0.5, 1.5));
}

/** Ajoute de petites cassures à une silhouette, sans déplacer ses angles. */
export function roughen(pen: SettlementPen, corners: Point[]): Point[] {
  return corners.flatMap((corner, i): Point[] => {
    const next = corners[i + 1];
    if (!next) return [corner];
    const length = Math.hypot(next[0] - corner[0], next[1] - corner[1]),
      breaks = Math.floor(length / BREAK_LENGTH),
      points = [corner];
    for (let k = 1; k <= breaks; k++) {
      const [x, y] = pointBetween(corner, next, (k + pen.random(-0.25, 0.25)) / (breaks + 1)),
        push = pen.random(-1, 1) * BREAK_DEPTH;
      points.push([x - ((next[1] - corner[1]) / length) * push, y + ((next[0] - corner[0]) / length) * push]);
    }
    return points;
  });
}

/** Pied d'une paroi, du bord droit au bord gauche : il ondule avec le terrain. */
export function footOf(pen: SettlementPen, silhouette: Point[]): Point[] {
  const start = silhouette[silhouette.length - 1],
    end = silhouette[0],
    count = Math.round((start[0] - end[0]) / FOOT_STEP);
  return Array.from({ length: count + 1 }, (_, i): Point => {
    const [x, y] = pointBetween(start, end, i / count);
    return i % count ? [x, y + pen.random(-0.4, 1.9)] : [x, y];
  });
}

/** Les deux pans d'une arête : clair à gauche, à l'ombre à droite. */
export function drawRidgePlanes(pen: SettlementPen, ridge: Point[]) {
  const start = ridge[0],
    end = ridge[ridge.length - 1],
    length = end[1] - start[1];
  const plane = (width: number): Point[] => {
    const outer = ridge.map(([x, y], i): Point => {
      const spread = Math.sin((Math.PI * (i + 0.6)) / ridge.length);
      return [x + width * spread, y + Math.abs(width) * 0.25];
    });
    return [...ridge, ...outer.reverse()];
  };
  pen.fill(plane(length * SHADED_PLANE_WIDTH), pen.shadeColor(0.75));
  pen.fill(plane(-length * LIT_PLANE_WIDTH), pen.light(0.26));
}

/** Le trait d'une arête, et ses hachures à l'ombre. */
export function drawRidgeLine(pen: SettlementPen, ridge: Point[]) {
  const start = ridge[0],
    end = ridge[ridge.length - 1],
    count = Math.round((end[1] - start[1]) * HATCHES_PER_LENGTH * (0.35 + pen.style.hatchDensity));
  pen.line(ridge, 1.05, 0.92, 2);
  for (const joint of ridge.slice(1, -1)) {
    const reach = pen.random(3, 6.5),
      side = pen.random() < 0.6 ? 1 : -1;
    pen.line(
      pointsAround(
        joint,
        [
          [0, 0],
          [side * 0.5, 0.3],
          [side * 0.75, 0.85],
        ],
        reach,
      ),
      0.7,
      0.8,
      2,
    );
  }
  for (let i = 0; i < count; i++) {
    const share = pen.random(0.08, 0.85) * (ridge.length - 1),
      segment = Math.floor(share),
      from = pointBetween(ridge[segment], ridge[segment + 1], share - segment),
      reach = pen.random(1.6, 4.4);
    pen.line(
      [from, [from[0] + reach * 0.55, from[1] + reach * 0.3], [from[0] + reach, from[1] + reach * 0.95]],
      0.5,
      0.65,
      3,
    );
  }
}

/** Fissures courtes et plaques plus claires ou plus sombres. */
export function drawCracks(pen: SettlementPen, corners: Point[]) {
  const { left, right, top, bottom } = boundsOf(corners),
    count = Math.round((right - left) * CRACKS_PER_WIDTH);
  for (let i = 0; i < count; i++) {
    const from: Point = [pen.random(left, right), pen.random(top + 4, bottom - 2)],
      length = pen.random(2, 6);
    pen.line(pointsAround(from, '0,0 0.18,0.45 -0.08,0.7 0.1,1', length), pen.random(0.4, 0.75), 0.7, 2);
    if (i % 3 === 0)
      pen.fill(
        pointsAround(from, '0,0 0.8,0.2 0.7,0.8 -0.2,0.7', length),
        i % 2 ? pen.light(0.22) : pen.shadeColor(0.45),
      );
  }
}

/** Bloc de pierre à facettes, son pied en (x, y). */
export function drawBoulder(pen: SettlementPen, x: number, y: number, size: number, color = ROCK_COLOR) {
  const at = (points: string) => pointsAround([x, y], points, size),
    outline = at('-1,0 -0.92,-0.5 -0.5,-0.98 0.2,-1.08 0.76,-0.66 1,-0.1 0.8,0.12 -0.6,0.14');
  pen.fill(outline, pen.color(color));
  pen.fill(at('-0.92,-0.5 -0.5,-0.98 0.2,-1.08 0,-0.62 -0.55,-0.42'), pen.light(0.4));
  pen.fill(at('0.2,-1.08 0.76,-0.66 1,-0.1 0.8,0.12 0.12,0.13 0,-0.62'), pen.shadeColor(0.95));
  pen.line(at('-0.92,-0.5 -0.55,-0.42 0,-0.62 0.2,-1.08'), 0.6, 0.75, 1);
  pen.line(at('0,-0.62 0.1,-0.25 0.12,0.1'), 0.6, 0.75, 2);
  pen.line(at('0.45,-0.55 0.55,-0.35 0.5,-0.15'), 0.45, 0.6, 2);
  pen.line([...outline, outline[0]], 1.05, 1, 1);
}

/** Éboulis de petites pierres, du fond vers l'avant. */
export function drawScree(pen: SettlementPen, x: number, y: number, halfWidth: number, count: number, color?: string) {
  for (let i = 0; i < count; i++) {
    const across = pen.random(-1, 1);
    drawBoulder(pen, x + across * halfWidth, y + (i / count) * 3, pen.random(1.1, 2.6), color);
  }
}

/** Bouche sombre dans la roche : épaisseur de la paroi à droite, sol qui s'éclaire vers nous. */
export function drawCaveMouth(pen: SettlementPen, points: PointList, stalactites = 0, steps = 2) {
  const mouth = smoothCurve(readPoints(points), steps),
    { left, right, top, bottom } = boundsOf(mouth),
    width = right - left,
    inner = mouth.map(([x, y]): Point => [interpolate(left, x, 1 - MOUTH_THICKNESS), interpolate(bottom, y, 0.94)]);
  pen.fill(mouth, pen.color(ROCK_COLOR));
  pen.fill(mouth, pen.shadeColor(1));
  pen.fill(inner, pen.color(CAVE_DARKNESS));
  pen.fill(inner, pen.ink(CAVE_INK));
  pen.clipTo(mouth, () => {
    pen.drawFaded(
      () =>
        pen.fill(
          pointsAround(
            [left, bottom],
            [
              [0, 1],
              [width * 0.2, -5],
              [width * 0.75, -6],
              [width, 1],
            ],
          ),
          pen.color(SETTLEMENT_COLORS.earth),
        ),
      {
        from: [0, bottom - 6],
        to: [0, bottom],
        stops: [
          [0, 0],
          [1, 0.75],
        ],
      },
    );
    for (let i = 0; i < stalactites; i++)
      drawStalactite(pen, interpolate(left, right, (i + 0.8) / (stalactites + 0.6)), top - 1, mouth);
  });
  pen.line(mouth, 1.5, 1, 1);
}

/** Terre battue devant une entrée, qui se perd dans l'herbe de tous les côtés. */
export function drawApron(pen: SettlementPen, x: number, y: number, halfWidth: number, length: number) {
  const { context } = pen,
    earth = context.createRadialGradient(0, 0, 0, 0, 0, 1),
    color = pen.color(TRODDEN_EARTH);
  earth.addColorStop(0, color);
  earth.addColorStop(0.6, color.replace(/[^,]+\)$/, '0.85)'));
  earth.addColorStop(1, color.replace(/[^,]+\)$/, '0)'));
  context.save();
  context.translate(x, y);
  context.scale(halfWidth * 1.45, length);
  context.fillStyle = earth;
  context.fillRect(-1, 0, 2, 1);
  context.restore();
  for (let i = 0; i < halfWidth * 0.7; i++) {
    const pebble: Point = [x + pen.random(-0.8, 0.8) * halfWidth, y + pen.random(0.1, 0.55) * length];
    pen.line(pointsAround(pebble, '-0.9,0.2 0,-0.4 1,0.2'), 0.5, 0.6, 3);
  }
}

/** Pointe de roche qui pend du plafond d'une bouche. */
function drawStalactite(pen: SettlementPen, x: number, highest: number, mouth: Point[]) {
  const ceiling = Math.max(
      highest,
      Math.min(...mouth.filter(([edgeX]) => Math.abs(edgeX - x) < 2.5).map(([, y]) => y)),
    ),
    length = pen.random(4, 8),
    half = pen.random(1, 1.7);
  const spike: Point[] = [
    [x - half, ceiling - 2],
    [x - half * 0.3, ceiling + length * 0.6],
    [x, ceiling + length],
    [x + half * 0.4, ceiling + length * 0.5],
    [x + half, ceiling - 2],
  ];
  pen.fill(spike, pen.color(DARK_ROCK_COLOR));
  pen.line(spike, 0.7, 1, 1);
}
