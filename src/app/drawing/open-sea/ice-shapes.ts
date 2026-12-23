/**
 * ice-shapes
 * La glace du grand large : plaque flottante avec son épaisseur, bloc dressé, neige posée sur un sommet et masse de
 * glace devinée sous l'eau. La lumière vient d'en haut à gauche.
 */
import type { SettlementPen } from '../settlements/tools/settlement-pen.js';
import { boundsOf } from '../ships/ship-pen.js';
import { interpolate, type Point, type PointList, pointsAround, readPoints } from '../ships/ship-surfaces.js';
import { cssColor, rgbOf } from '../ships/ship-tones.js';
import { roughen } from '../wild-places/rocks.js';

export const SNOW_COLOR = '#f7fbfc';
export const ICE_COLOR = '#dcebf2';
export const DEEP_ICE_COLOR = '#8fc0d4';
/** Glace sous la surface : plus verte que la glace à l'air. */
const SUNKEN_ICE_COLOR = '#a5dde0';
/** Glace sous l'eau visible autour d'une plaque : décalage vers le bas et opacité. */
const SUNKEN_DROP = 2.6;
const SUNKEN_ALPHA = 0.55;
/** Rides de neige et cannelures d'une plaque, par unité de largeur. */
const DRIFTS_PER_WIDTH = 0.32;
const FLUTES_PER_WIDTH = 0.42;

/** Réglages d'une plaque : son épaisseur, et ses fissures. */
export interface FloeLook {
  thickness?: number;
  cracks?: PointList[];
}

/** Contour irrégulier d'une plaque, parcouru dans le sens des aiguilles d'une montre depuis la gauche. */
export function floeOutline(pen: SettlementPen, [x, y]: Point, halfWidth: number, halfHeight: number, corners = 7) {
  return Array.from({ length: corners }, (_, i): Point => {
    const angle = Math.PI + ((i + pen.random(-0.28, 0.28)) / corners) * Math.PI * 2,
      reach = pen.random(0.82, 1.08);
    return [x + Math.cos(angle) * halfWidth * reach, y + Math.sin(angle) * halfHeight * reach];
  });
}

/** Plaque de glace flottante : glace sous l'eau, tranche bleutée, dessus enneigé, fissures et contour. */
export function drawFloe(pen: SettlementPen, points: PointList, { thickness = 2.4, cracks = [] }: FloeLook = {}) {
  const corners = readPoints(points),
    top = roughen(pen, [...corners, corners[0]]).slice(0, -1),
    { left, right } = boundsOf(top);
  drawSunkenRim(pen, top, thickness);
  drawFloeEdge(pen, top, thickness);
  pen.face(top, SNOW_COLOR, {
    shadeStart: 0.45,
    shade: 0.42,
    drawTexture: () => {
      drawSnowDrifts(pen, top);
      for (const crack of cracks) drawIceCrack(pen, crack, 1);
    },
  });
  pen.outline(top, Math.min(1.25, 0.6 + (right - left) * 0.013));
}

/** Reflet de la glace immergée, et liseré sombre au pied de la plaque. */
function drawSunkenRim(pen: SettlementPen, top: Point[], thickness: number) {
  const { context } = pen;
  context.save();
  context.globalAlpha = 0.5;
  pen.fill(pointsAround([1.2, thickness + SUNKEN_DROP + 1.2], top), pen.style.water);
  context.globalAlpha = SUNKEN_ALPHA;
  pen.fill(pointsAround([0.3, thickness + SUNKEN_DROP * 0.6], top), pen.color(SUNKEN_ICE_COLOR));
  context.restore();
}

/** Tranche visible sous les bords tournés vers nous, avec ses cannelures. */
function drawFloeEdge(pen: SettlementPen, top: Point[], thickness: number) {
  top.forEach((corner, i) => {
    const next = top[(i + 1) % top.length];
    if (next[0] >= corner[0]) return;
    const [[startX, startY], [endX, endY]] = [corner, next],
      side: Point[] = [corner, next, [endX, endY + thickness], [startX, startY + thickness]];
    pen.fill(side, pen.color(DEEP_ICE_COLOR));
    pen.fill(side, pen.shadeColor(endY > startY ? 0.95 : 0.35));
    for (let flute = 0; flute < (startX - endX) * FLUTES_PER_WIDTH; flute++) {
      const share = pen.random(),
        x = interpolate(startX, endX, share),
        y = interpolate(startY, endY, share);
      pen.segment([x, y + 0.2], [x + 0.2, y + thickness * pen.random(0.5, 0.95)], 0.4, 0.6);
    }
    pen.taperedLine([side[3], side[2]], 0.75 * pen.inkWidth, pen.style.ink, 0.75, 1);
  });
}

/** Congères basses, couchées par le vent, par groupes. */
function drawSnowDrifts(pen: SettlementPen, top: Point[]) {
  const { left, right, top: highest, bottom } = boundsOf(top);
  for (let i = 0; i < (right - left) * DRIFTS_PER_WIDTH; i++) {
    const x = pen.random(left, right),
      y = pen.random(highest, bottom),
      length = pen.random(1.4, 3.6);
    pen.taperedLine(pointsAround([x, y + 0.6], '-1,0.1 0,-0.14 1,0.08', length), 0.9, pen.shadeColor(0.5), 0.1, 4);
    pen.line(pointsAround([x, y], '-1,0.12 -0.1,-0.2 1,0.05', length), 0.42, 0.4, 4);
  }
}

/** Fissure ouverte : trait bleu profond, liseré de neige en dessous. */
export function drawIceCrack(pen: SettlementPen, points: PointList, width: number) {
  const crack = roughen(pen, readPoints(points));
  pen.taperedLine(pointsAround([0.35, 0.6], crack), width * 1.1, pen.light(0.9), 0.2, 1);
  pen.taperedLine(crack, width * 1.2, pen.color(DEEP_ICE_COLOR), 0.35, 1);
  pen.line(crack, width * 0.75, 0.95, 1);
}

/** Bloc de glace à facettes, son pied en (x, y) : dessus clair, flanc droit bleuté, stries. */
export function drawIceBlock(pen: SettlementPen, x: number, y: number, size: number, isTall = false) {
  const height = isTall ? 1.5 : 1,
    at = (points: string) => readPoints(points).map(([dx, dy]): Point => [x + dx * size, y + dy * size * height]),
    outline = at('-1,0.05 -0.9,-0.55 -0.35,-1.12 0.3,-0.95 0.85,-0.6 1.02,0 0.3,0.22 -0.5,0.2');
  pen.fill(outline, pen.color(ICE_COLOR));
  pen.fill(at('-0.9,-0.55 -0.35,-1.12 0.3,-0.95 0.02,-0.55 -0.45,-0.4'), pen.color(SNOW_COLOR));
  const flank = at('0.3,-0.95 0.85,-0.6 1.02,0 0.3,0.22 0.02,-0.55');
  pen.fill(flank, pen.color(DEEP_ICE_COLOR));
  pen.fill(flank, pen.shadeColor(0.45));
  pen.line(at('-0.9,-0.55 -0.45,-0.4 0.02,-0.55 0.3,-0.95'), 0.6, 0.8, 1);
  pen.line(at('0.02,-0.55 0.16,-0.15 0.3,0.2'), 0.6, 0.8, 2);
  for (const mark of [
    '0.5,-0.6 0.58,-0.3 0.54,-0.08',
    '0.72,-0.42 0.78,-0.2 0.74,-0.02',
    '-0.6,-0.28 -0.4,-0.18 -0.5,0',
  ])
    pen.line(at(mark), 0.45, 0.6, 3);
  pen.line([...outline, outline[0]], 1.05, 1, 1);
}

/** Neige accrochée à un sommet : bord bas en langues, ombre douce dessous. */
export function drawSnowCap(pen: SettlementPen, points: PointList) {
  const cap = readPoints(points);
  pen.fill(pointsAround([0.8, 1.3], cap), pen.shadeColor(0.55));
  pen.fill(cap, pen.color(SNOW_COLOR));
}

/** La partie immergée d'un iceberg, qui se perd vers le fond ; `points` va de la gauche à la droite de la ligne d'eau. */
export function drawSunkenMass(pen: SettlementPen, points: PointList, facets: PointList[], depth: number) {
  const mass = readPoints(points);
  pen.drawFaded(
    () => {
      pen.fill(mass, pen.color(SUNKEN_ICE_COLOR));
      for (const facet of facets) {
        const line = readPoints(facet);
        pen.fill([...line, [line[0][0] + 9, line[0][1]]], cssColor(rgbOf(pen.style.water), 0.35));
        pen.line(line, 0.8, 0.7, 1);
      }
      pen.line(mass, 1, 0.8, 1);
    },
    {
      from: [0, 0],
      to: [0, depth],
      stops: [
        [0, 0.8],
        [0.45, 0.55],
        [1, 0.06],
      ],
    },
  );
}
