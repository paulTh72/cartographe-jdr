/**
 * mine-gear
 * Le matériel des mines : portail de bois, rails, wagonnet, chevalement, tas de minerai, grue et roue à eau.
 */
import { smoothCurve } from '../sea-waves/wave-brush.js';
import { SETTLEMENT_COLORS } from '../settlements/tools/settlement-colors.js';
import type { SettlementPen } from '../settlements/tools/settlement-pen.js';
import { interpolate, type Point, pointBetween, pointsAround, readPoints } from '../ships/ship-surfaces.js';
import { drawBoulder } from './rocks.js';

const IRON_COLOR = '#76716c';
const EARTH_COLOR = '#a78a66';
const WATER_COLOR = '#9ccbd6';
/** Le sol est vu de biais : une longueur qui s'éloigne de nous est réduite d'autant. */
const GROUND_TILT = 0.45;
/** Contour au bout d'une poutre. */
const BEAM_CAP = 0.7;
/** Traverses par unité de longueur de rail. */
const SLEEPERS_PER_LENGTH = 0.3;
/** Pales d'une roue à eau et rayons d'une molette. */
const PADDLES = 14;
const PULLEY_SPOKES = 6;

/** Poutre équarrie : bois clair entre deux bords d'encre, avec une veine. */
export function drawBeam(
  pen: SettlementPen,
  from: Point,
  to: Point,
  width: number,
  color: string = SETTLEMENT_COLORS.wood,
) {
  const cap = BEAM_CAP / (Math.hypot(to[0] - from[0], to[1] - from[1]) || 1);
  pen.taperedLine(
    [pointBetween(from, to, -cap), pointBetween(from, to, 1 + cap)],
    width + 1.5 * pen.inkWidth,
    pen.style.ink,
    1,
    1,
  );
  pen.taperedLine([from, to], width, pen.color(color), 1, 1);
  pen.taperedLine(
    [pointBetween(from, to, 0.08), pointBetween(from, to, 0.9)],
    width * 0.22,
    pen.shadeColor(1.6),
    0.4,
    1,
  );
}

/** Portail de bois à l'entrée d'une galerie : deux montants, un linteau et des coins. */
export function drawTimberPortal(pen: SettlementPen, x: number, y: number, width: number, height: number) {
  const half = width / 2;
  drawBeam(pen, [x - half, y + 0.5], [x - half * 0.86, y - height], 3.4);
  drawBeam(pen, [x + half, y + 0.5], [x + half * 0.86, y - height], 3.4);
  drawBeam(pen, [x - half * 0.86, y - height * 0.62], [x - half * 0.3, y - height], 1.8);
  drawBeam(pen, [x + half * 0.86, y - height * 0.62], [x + half * 0.3, y - height], 1.8);
  drawBeam(pen, [x - half - 3, y - height - 0.4], [x + half + 3, y - height - 1.2], 4.2, SETTLEMENT_COLORS.brown);
}

/** Voie ferrée qui sort d'une galerie et s'élargit vers nous. */
export function drawRails(pen: SettlementPen, points: string, startGauge: number, endGauge: number) {
  const curve = smoothCurve(readPoints(points), 12),
    last = curve.length - 1;
  const railAt = (i: number, side: number): Point => {
    const [fromX, fromY] = curve[Math.max(0, i - 1)],
      [toX, toY] = curve[Math.min(last, i + 1)],
      dx = toX - fromX,
      depth = (toY - fromY) / GROUND_TILT,
      reach = (side * interpolate(startGauge, endGauge, i / last)) / 2 / (Math.hypot(dx, depth) || 1);
    return [curve[i][0] + depth * reach, curve[i][1] - dx * reach * GROUND_TILT];
  };
  let travelled = 0;
  for (let i = 1; i <= last; i++) {
    travelled += Math.hypot(curve[i][0] - curve[i - 1][0], curve[i][1] - curve[i - 1][1]) * SLEEPERS_PER_LENGTH;
    if (travelled < 1) continue;
    travelled = 0;
    const left = railAt(i, -1.45),
      right = railAt(i, 1.45);
    pen.post(left, right, 2.4, 1.4, SETTLEMENT_COLORS.brown);
  }
  for (const side of [-1, 1])
    pen.line(
      curve.map((_, i) => railAt(i, side)),
      1.3,
      1,
      1,
    );
}

/** Wagonnet chargé de minerai, le bas de ses roues en (x, y). */
export function drawMineCart(pen: SettlementPen, x: number, y: number, size: number, oreColor: string) {
  const at = (points: string) => pointsAround([x, y], points, size);
  for (const [dx, dy, radius] of [
    [-0.42, -0.95, 0.24],
    [0.02, -1.05, 0.28],
    [0.44, -0.95, 0.25],
    [0.72, -1, 0.2],
  ])
    drawBoulder(pen, x + dx * size, y + dy * size + radius * size * 0.4, radius * size, oreColor);
  pen.outlinedFace(at('0.6,-0.86 0.98,-1 0.84,-0.36 0.5,-0.2'), SETTLEMENT_COLORS.wood, 0.9, { dark: 0.6, shade: 0.2 });
  pen.outlinedFace(at('-0.72,-0.86 0.62,-0.86 0.5,-0.2 -0.58,-0.2'), SETTLEMENT_COLORS.wood, 1.1, { shade: 0.5 });
  for (const level of [-0.64, -0.42]) pen.line(at(`-0.66,${level} 0,${level + 0.01} 0.57,${level}`), 0.5, 0.75, 1);
  for (const corner of ['-0.68,-0.84 -0.55,-0.22', '0.58,-0.84 0.46,-0.22'])
    pen.taperedLine(at(corner), size * 0.1, pen.color(IRON_COLOR), 1, 1);
  for (const dx of [-0.34, 0.3]) {
    const wheel: Point = [x + dx * size, y - size * 0.14];
    pen.dot(wheel, size * 0.2);
    pen.dot(wheel, size * 0.12, pen.color(IRON_COLOR));
    pen.dot(wheel, size * 0.05);
  }
}

/** Tas de déblais ou de minerai, avec des éclats de couleur. */
export function drawSpoilHeap(
  pen: SettlementPen,
  x: number,
  y: number,
  size: number,
  oreColor: string,
  color = EARTH_COLOR,
) {
  const outline = smoothCurve(
    pointsAround(
      [x, y],
      '-1,0.04 -0.74,-0.26 -0.4,-0.44 -0.08,-0.72 0.18,-0.66 0.44,-0.36 0.78,-0.2 1.04,0.04 0,0.12 -1,0.04',
      size,
    ),
    4,
  );
  pen.face(outline, color, { shade: 0.85 });
  pen.clipTo(outline, () => {
    for (let i = 0; i < size * 2.4; i++) {
      const across = pen.random(-0.85, 0.85),
        pebble: Point = [x + across * size, y - pen.random(0, 0.62) * (1 - Math.abs(across)) * size];
      if (i % 4) pen.line(pointsAround(pebble, '-0.9,0.3 -0.2,-0.5 0.9,0.2'), 0.55, 0.65, 3);
      else drawBoulder(pen, pebble[0], pebble[1], pen.random(1.4, 2), oreColor);
    }
  });
  pen.line(outline, 1.1, 1, 1);
}

/** Molette : la grande poulie d'un chevalement. */
function drawPulley(pen: SettlementPen, x: number, y: number, radius: number) {
  const circle = Array.from(
    { length: 25 },
    (_, i): Point => [x + Math.cos((i * Math.PI) / 12) * radius * 0.86, y + Math.sin((i * Math.PI) / 12) * radius],
  );
  pen.taperedLine(circle, 2.6 * pen.inkWidth, pen.style.ink, 1, 1);
  pen.taperedLine(circle, 1, pen.color(IRON_COLOR), 1, 1);
  for (let i = 0; i < PULLEY_SPOKES; i++) {
    const angle = (i * Math.PI * 2) / PULLEY_SPOKES + 0.3;
    pen.segment([x, y], [x + Math.cos(angle) * radius * 0.8, y + Math.sin(angle) * radius * 0.92], 0.85);
  }
  pen.dot([x, y], 1.3);
}

/** Chevalement de bois au-dessus d'un puits, avec sa molette et son câble ; (x, y) est le milieu du pied. */
export function drawHeadframe(pen: SettlementPen, x: number, y: number, height: number) {
  const at = (u: number, v: number): Point => [x + u * height, y - v * height];
  drawBeam(pen, at(0.2, 0.09), at(0.09, 0.9), 2.2, SETTLEMENT_COLORS.brown);
  drawBeam(pen, at(-0.12, 0.09), at(-0.03, 0.9), 2.2, SETTLEMENT_COLORS.brown);
  drawBeam(pen, at(0.62, 0.02), at(0.08, 0.84), 2.6, SETTLEMENT_COLORS.brown);
  for (const [low, high] of [
    [0.05, 0.34],
    [0.34, 0.62],
    [0.62, 0.84],
  ]) {
    const reach = (level: number) => 0.24 - level * 0.18;
    drawBeam(pen, at(-reach(low), low), at(reach(high) * 0.9, high), 1.3);
    drawBeam(pen, at(reach(low) * 0.9, low), at(-reach(high), high), 1.3);
    drawBeam(pen, at(-reach(high) - 0.02, high), at(reach(high) + 0.02, high), 1.8);
  }
  drawBeam(pen, at(-0.24, 0), at(-0.08, 0.92), 3);
  drawBeam(pen, at(0.24, 0), at(0.08, 0.92), 3);
  pen.rope(at(0, 1), at(0, 0.02), 0, 1);
  drawBeam(pen, at(-0.16, 0.9), at(0.2, 0.9), 2.8);
  drawPulley(pen, x + height * 0.02, y - height * 1.03, height * 0.15);
}

/** Grue de bois et sa charge ; `reach` est la portée de sa flèche, vers la gauche si elle est négative. */
export function drawCrane(pen: SettlementPen, x: number, y: number, height: number, reach: number) {
  const tip: Point = [x + reach, y - height * 1.12];
  drawBeam(pen, [x - 5, y], [x + 5, y], 2.6);
  drawBeam(pen, [x - 4, y], [x, y - height * 0.42], 1.6);
  drawBeam(pen, [x + 4, y], [x, y - height * 0.42], 1.6);
  drawBeam(pen, [x, y], [x, y - height], 2.8);
  drawBeam(pen, [x - reach * 0.32, y - height * 0.72], tip, 2.2);
  pen.rope([x - reach * 0.3, y - height * 0.72], [x, y - height], 0, 0.7);
  pen.rope([x, y - height], tip, 0, 0.7);
  pen.rope(tip, [tip[0], y - height * 0.5], 0, 0.8);
  drawBoulder(pen, tip[0], y - height * 0.32, height * 0.16);
  pen.line(
    [
      [tip[0] - height * 0.15, y - height * 0.36],
      [tip[0], y - height * 0.52],
      [tip[0] + height * 0.15, y - height * 0.38],
    ],
    0.8,
    1,
    1,
  );
}

/** Roue à eau vue de trois quarts, son axe en (x, y). */
export function drawWaterWheel(pen: SettlementPen, x: number, y: number, radius: number) {
  const point = (angle: number, share: number, shift = 0): Point => [
      x + shift + Math.cos(angle) * radius * share * 0.72,
      y - shift * 0.3 + Math.sin(angle) * radius * share,
    ],
    ring = (share: number, shift: number) =>
      Array.from({ length: 29 }, (_, i) => point((i * Math.PI) / 14, share, shift));
  const rim = (shift: number) => {
    pen.taperedLine(ring(0.86, shift), radius * 0.17 + 1.5 * pen.inkWidth, pen.style.ink, 1, 1);
    pen.taperedLine(ring(0.86, shift), radius * 0.17, pen.color(SETTLEMENT_COLORS.wood), 1, 1);
  };
  rim(4);
  for (let i = 0; i < PADDLES; i++) {
    const angle = (i * Math.PI * 2) / PADDLES;
    pen.outlinedFace(
      [point(angle, 0.8), point(angle, 1.06), point(angle, 1.06, 4), point(angle, 0.8, 4)],
      SETTLEMENT_COLORS.brown,
      0.8,
      { shade: 0.4 },
    );
  }
  for (let i = 0; i < 4; i++)
    drawBeam(pen, point((i * Math.PI) / 4 + 0.2, 0.82), point((i * Math.PI) / 4 + 0.2 + Math.PI, 0.82), 1.3);
  rim(0);
  pen.dot([x, y], radius * 0.17);
  pen.dot([x, y], radius * 0.1, pen.color(IRON_COLOR));
}

/** Goulotte de bois sur ses tréteaux, qui verse son eau en `to`. */
export function drawFlume(pen: SettlementPen, from: Point, to: Point, groundY: number) {
  for (const share of [0.1, 0.55]) {
    const [x, y] = pointBetween(from, to, share);
    drawBeam(pen, [x - 2, groundY], [x, y], 1.4);
    drawBeam(pen, [x + 2.4, groundY - 0.6], [x + 0.5, y], 1.4);
  }
  drawBeam(pen, from, to, 3.4);
  pen.taperedLine(
    [
      [from[0], from[1] - 1.3],
      [to[0], to[1] - 1.3],
    ],
    1.5,
    pen.color(WATER_COLOR),
    1,
    1,
  );
}

/** Filet d'eau qui tombe en se cassant, d'un point à un autre. */
export function drawSpill(pen: SettlementPen, from: Point, to: Point, width: number) {
  const bend: Point = [interpolate(from[0], to[0], 0.7), interpolate(from[1], to[1], 0.25)];
  pen.taperedLine([from, bend, to], width + 1, pen.ink(0.8), 0.8, 6);
  pen.taperedLine([from, bend, to], width, pen.color(WATER_COLOR), 0.8, 6);
  pen.taperedLine([from, bend, to], width * 0.35, pen.style.foam, 0.4, 6);
}
