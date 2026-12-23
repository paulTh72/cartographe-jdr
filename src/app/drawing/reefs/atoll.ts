/**
 * atoll
 * L'atoll : un anneau de sable brisé en îlots autour d'un lagon, avec ses buissons et ses palmiers.
 */
import { drawPalm } from '../settlements/buildings/greenery.js';
import { SETTLEMENT_COLORS } from '../settlements/tools/settlement-colors.js';
import type { SettlementPen } from '../settlements/tools/settlement-pen.js';
import { type Point, pointBetween, pointsAround } from '../ships/ship-surfaces.js';
import { blob, closedCurve, frontEdge, ring, shifted } from './reef-shapes.js';
import type { ReefTones } from './reef-tones.js';
import { drawFoam, drawRipples, drawShoal, fillSoft } from './reef-water.js';

const SAND = '#efdcae';
const WET_SAND = '#c8a774';
/** Centre de l'anneau, et ses rayons. */
const CENTER: Point = [0, -3];
const RING_RADIUS_X = 41;
const RING_RADIUS_Y = 16.5;
/** Les îlots de l'anneau : angles de début et de fin, et demi-largeur. */
const ISLETS = [
  [3.35, 4.55, 4.6],
  [4.75, 5.75, 3.6],
  [5.95, 7.35, 5],
  [7.75, 8.75, 4.4],
  [2.6, 3.12, 3.2],
];
/** Grains et rides du sable, par îlot. */
const SAND_MARKS = 26;
/** Buissons : angle sur l'anneau et rayon. */
const BUSHES = [
  [3.65, 2.4],
  [3.95, 3],
  [4.25, 2.3],
  [5.1, 2.4],
  [5.4, 2],
  [6.25, 2.6],
  [6.5, 3.1],
  [6.85, 2.6],
  [8.05, 2.5],
  [8.4, 2.8],
];
/** Palmiers : angle sur l'anneau, hauteur et penchant. */
const PALMS = [
  [3.8, 17, -5],
  [4.08, 20, 3],
  [5.25, 14, 4],
  [6.4, 18, 6],
  [6.7, 15, -3],
  [8.2, 15, -4],
  [8.5, 18, 4],
];

/** Atoll. */
export function drawAtoll(pen: SettlementPen, tones: ReefTones) {
  drawShoal(pen, tones, blob(pen, { center: [0, -2], radiusX: 56, radiusY: 25, unevenness: 0.07 }));
  drawRipples(pen, [
    [-49, 13, 5],
    [47, 14, 5],
    [8, 23, 6],
  ]);
  const lagoon = blob(pen, { center: CENTER, radiusX: 37, radiusY: 14, unevenness: 0.05 }),
    deepWater = lagoon.map(([x, y]): Point => [x * 0.55, (y - CENTER[1]) * 0.5 + CENTER[1]]);
  fillSoft(pen, lagoon, tones.lagoon, 1.1, 0.85);
  fillSoft(pen, deepWater, tones.deepLagoon, 2, 0.5);
  const lowestPoint = (outline: Point[]) => Math.max(...outline.map(([, y]) => y)),
    islets = ISLETS.map((islet) => isletOutline(pen, islet));
  for (const islet of islets.sort((first, second) => lowestPoint(first) - lowestPoint(second))) drawIslet(pen, islet);
  for (const [angle, radius] of BUSHES) {
    const place = onRing(angle);
    pen.addPart(place[1], () => drawBush(pen, place, radius));
  }
  for (const [angle, height, lean] of PALMS) {
    const [x, y] = onRing(angle);
    pen.addPart(y + 0.4, () => drawPalm(pen, x, y, height, lean));
  }
  pen.drawParts();
}

/** Point de l'anneau, un peu irrégulier ; `offset` l'écarte vers le large (ou vers le lagon s'il est négatif). */
function onRing(angle: number, offset = 0): Point {
  return [
    CENTER[0] + Math.cos(angle) * (RING_RADIUS_X + 1.6 * Math.sin(angle * 5) + offset),
    CENTER[1] + Math.sin(angle) * (RING_RADIUS_Y + 0.8 * Math.sin(angle * 7) + offset * 0.55),
  ];
}

/** Contour d'un îlot : un arc de l'anneau, aminci aux deux bouts. */
function isletOutline(pen: SettlementPen, [from, to, halfWidth]: number[]): Point[] {
  const seaEdge: Point[] = [],
    lagoonEdge: Point[] = [];
  for (let i = 0; i <= 10; i++) {
    const share = i / 10,
      reach = halfWidth * Math.sin(Math.PI * (share * 0.9 + 0.05)) ** 0.55 * pen.random(0.86, 1.12),
      angle = from + (to - from) * share;
    seaEdge.push(onRing(angle, reach));
    lagoonEdge.push(onRing(angle, -reach));
  }
  return closedCurve([...seaEdge, ...lagoonEdge.reverse()], 5);
}

/** Îlot de sable, son bord mouillé et son écume. */
function drawIslet(pen: SettlementPen, outline: Point[]) {
  const wetEdge = shifted(outline, 0, 1.3),
    front = frontEdge(wetEdge);
  pen.fill(wetEdge, pen.color(WET_SAND));
  pen.fill(wetEdge, pen.shadeColor(1));
  pen.face(outline, SAND, {
    shadeStart: 0.5,
    shade: 0.45,
    drawTexture: () => {
      for (let i = 0; i < SAND_MARKS; i++) {
        const edge = outline[Math.floor(pen.random(0, outline.length - 1))],
          inside: Point = [edge[0] * 0.93, (edge[1] - CENTER[1]) * 0.93 + CENTER[1]];
        pen.line(pointsAround(pointBetween(edge, inside, pen.random()), '-0.7,0 0,-0.3 0.8,0.05'), 0.38, 0.55, 2);
      }
    },
  });
  pen.line(ring(outline), 0.7, 0.85, 1);
  pen.line(front, 1.1, 1, 1);
  drawFoam(pen, front, 2.5);
}

/** Buisson bas. */
function drawBush(pen: SettlementPen, [x, y]: Point, radius: number) {
  const silhouette =
      '-1.5,0.15 -1.35,-0.6 -0.7,-0.75 -0.35,-1.25 0.35,-1.05 0.75,-0.7 1.3,-0.65 1.55,0.1 0.4,0.3 -0.6,0.3',
    outline = closedCurve(pointsAround([x, y], silhouette, radius), 4);
  pen.face(outline, SETTLEMENT_COLORS.green, {
    shade: 0.9,
    drawTexture: () => {
      for (let i = 0; i < 8; i++) {
        const leaf: Point = [x + pen.random(-1.1, 1.1) * radius, y - pen.random(0, 0.9) * radius];
        pen.line(pointsAround(leaf, '-0.6,-0.2 0,0.35 0.6,-0.1'), 0.45, 0.65, 3);
        pen.taperedLine(pointsAround(leaf, '-1,-0.6 -0.4,-1.2 0.2,-0.7'), 0.55, pen.light(0.4), 0.2, 3);
      }
    },
  });
  pen.line(ring(outline), 0.9, 1, 1);
}
