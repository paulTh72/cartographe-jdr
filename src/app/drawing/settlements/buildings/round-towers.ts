/**
 * round-towers
 * Tours rondes : fût de pierre légèrement évasé, encorbellement, puis toit conique ou couronne de merlons.
 * Avec leurs garnitures : drapeau, boule dorée et croix.
 */
import { smoothCurve } from '../../sea-waves/wave-brush.js';
import { type Point, pointsAround, type Surface } from '../../ships/ship-surfaces.js';
import { drawWindow } from '../tools/openings.js';
import { SETTLEMENT_COLORS } from '../tools/settlement-colors.js';
import type { SettlementPen } from '../tools/settlement-pen.js';
import { bandOf, cylinder, rimAt, TOWER_TILT } from '../tools/shapes.js';
import { drawMasonry, patchOf } from '../tools/textures.js';

/** Réglages d'une tour ronde. */
export interface RoundTowerLook {
  top?: 'cone' | 'crenel';
  wall?: string;
  roof?: string;
  roofHeight?: number;
  flag?: string;
  /** Nombre de meurtrières, l'une au-dessus de l'autre. */
  slits?: number;
  merlons?: number;
}

/** Hauteur d'une assise de pierre. */
const COURSE_HEIGHT = 3.6;
/** Bas du toit conique un peu creusé, comme un toit qui se relève. */
const CONE_FLARE = 0.12;
const CONE_EDGE_STEPS = 6;
const MERLON_HEIGHT = 3;
/** Hauteur du mât au-dessus d'un toit et au-dessus d'une plate-forme. */
const ROOF_FLAG_HEIGHT = 8;
export const PLATFORM_FLAG_HEIGHT = 13;

/** Tour ronde, dont le pied est centré en (x, y). */
export function drawRoundTower(
  pen: SettlementPen,
  x: number,
  y: number,
  radius: number,
  height: number,
  look: RoundTowerLook = {},
) {
  const { top = 'cone', wall = SETTLEMENT_COLORS.stone, roof = SETTLEMENT_COLORS.slate } = look,
    { roofHeight = radius * 2.4, flag, slits = 1, merlons = 5 } = look,
    crownRadius = radius + 1.3,
    crownY = y - height + 1;
  drawDrum(pen, x, y, radius, height, wall, { batter: radius * 0.12 });
  for (let i = 0; i < slits; i++)
    drawWindow(pen, x - radius * 0.18, y - height * (0.42 + i * 0.27), 1.2, 3, { arched: true });
  drawDrum(pen, x, crownY, crownRadius, COURSE_HEIGHT, wall, { hasStones: false });
  if (top === 'crenel') {
    drawMerlonRing(pen, x, crownY - 3.3, crownRadius, wall, merlons);
    if (flag) drawFlag(pen, x, crownY - 3.6, PLATFORM_FLAG_HEIGHT, flag);
    return;
  }
  drawCone(pen, x, crownY - 3, crownRadius + 1.3, roofHeight, roof);
  if (flag) drawFlag(pen, x, crownY - 2 - roofHeight, ROOF_FLAG_HEIGHT, flag);
  else drawFinial(pen, x, crownY - 3 - roofHeight);
}

/** Fût rond ; `batter` est l'évasement de son pied. */
export function drawDrum(
  pen: SettlementPen,
  x: number,
  y: number,
  radius: number,
  height: number,
  hexColor: string,
  { hasStones = true, batter = 0 } = {},
) {
  const straight = cylinder(x, y, radius, height),
    at: Surface = (u, v) => {
      const [pointX, pointY] = straight(u, v);
      return [x + (pointX - x) * (1 + (batter * v * v) / radius), pointY];
    },
    rows = Math.max(2, Math.round(height / COURSE_HEIGHT)),
    columns = Math.max(4, Math.round(radius * 0.9));
  pen.face(bandOf(at), hexColor, {
    shadeStart: 0.3,
    shade: 1,
    drawTexture: () => hasStones && drawMasonry(pen, at, rows, columns, 0.36),
  });
  pen.line(rimAt(at, 1), 1.35, 1, 1);
  pen.line([at(0, 0), at(0, 0.5), at(0, 1)], 1.15);
  pen.line([at(1, 0), at(1, 0.5), at(1, 1)], 1.5);
}

/** Toit conique, dont le bas est centré en (x, y). */
export function drawCone(pen: SettlementPen, x: number, y: number, radius: number, height: number, hexColor: string) {
  const at: Surface = (u, v) => {
    const angle = (u - 0.5) * Math.PI,
      reach = radius * (v - CONE_FLARE * Math.sin(Math.PI * v));
    return [x + reach * Math.sin(angle), y - height * (1 - v) + reach * TOWER_TILT * Math.cos(angle)];
  };
  const edge = (u: number) => Array.from({ length: CONE_EDGE_STEPS + 1 }, (_, i) => at(u, i / CONE_EDGE_STEPS)),
    left = edge(0),
    right = edge(1),
    bottom = rimAt(at, 1);
  pen.face([...left, ...bottom, ...right.slice().reverse()], hexColor, {
    shadeStart: 0.42,
    shade: 0.95,
    drawTexture: () => drawConeTiles(pen, at, radius, height),
  });
  pen.line(left, 1.25, 1, 1);
  pen.line(right, 1.5, 1, 1);
  pen.line(bottom, 1.35, 1, 1);
}

/** Rangs de tuiles interrompus autour d'un cône, et quelques tuiles isolées. */
function drawConeTiles(pen: SettlementPen, at: Surface, radius: number, height: number) {
  const rows = Math.max(3, Math.round(height / 3.2));
  for (let row = 1; row < rows; row++) {
    const v = row / rows;
    let u = pen.random(0, 0.1);
    while (u < 1) {
      const nextU = Math.min(1, u + pen.random(0.12, 0.32));
      if (pen.random() < 0.75) pen.line([at(u, v), at((u + nextU) / 2, v + 0.012), at(nextU, v)], 0.5, 0.62, 2);
      u = nextU + pen.random(0.01, 0.06);
    }
  }
  for (let i = 0; i < radius * 1.6; i++) {
    const u = pen.random(0.08, 0.95),
      v = pen.random(0.35, 0.85);
    pen.segment(at(u, v), at(u, v + 0.1), 0.42, 0.5);
    if (i % 3 === 0) pen.fill(patchOf(at, u, v, u + 0.1, v + 0.1), i % 2 ? pen.shadeColor(0.6) : pen.light(0.3));
  }
}

/** Merlons autour d'une plate-forme ronde ; ceux du fond ne se voient que sur les couronnes serrées. */
function drawMerlonRing(pen: SettlementPen, x: number, y: number, radius: number, hexColor: string, count: number) {
  const ring = (angle: number, height = 0): Point => [
    x + radius * Math.sin(angle),
    y + radius * TOWER_TILT * Math.cos(angle) - height,
  ];
  const halfWidth = 0.26 / Math.sqrt(count / 4);
  const merlon = (angle: number, dark: number) => {
    const start = angle - halfWidth,
      end = angle + halfWidth;
    const outline = [ring(start), ring(start, MERLON_HEIGHT), ring(end, MERLON_HEIGHT), ring(end)];
    pen.outlinedFace(outline, hexColor, 0.75, { dark, shade: 0.3 });
  };
  const walkway = Array.from({ length: 24 }, (_, i) => ring((i / 24) * Math.PI * 2));
  pen.fill(walkway, pen.color(SETTLEMENT_COLORS.walkway));
  if (count > 5) for (let i = 0; i < count; i++) merlon(Math.PI + ((i + 0.5) / count - 0.5) * Math.PI * 0.95, 0.75);
  for (let i = 0; i < count; i++) {
    const angle = ((i + 0.5) / count - 0.5) * Math.PI * 0.98;
    merlon(angle, angle > 0.4 ? 0.6 : 0);
  }
}

/** Drapeau au vent, le pied de son mât en (x, y). */
export function drawFlag(pen: SettlementPen, x: number, y: number, height: number, hexColor: string) {
  const outline = pointsAround([x, y - height + 0.4], '0,0 4,-0.9 8,0.7 11,0.2 7.6,2.7 4,3.2 0,4.4 0,0');
  pen.segment([x, y], [x, y - height], 0.95);
  pen.fill(smoothCurve(outline, 4), pen.color(hexColor));
  pen.line(outline, 0.7);
}

/** Pointe et boule dorée au sommet d'un toit. */
export function drawFinial(pen: SettlementPen, x: number, y: number) {
  pen.segment([x, y + 1], [x, y - 4], 0.9);
  pen.dot([x, y - 1.2], 1.15, pen.style.ink);
  pen.dot([x - 0.1, y - 1.3], 0.7, pen.color(SETTLEMENT_COLORS.gold));
}

/** Croix au sommet d'une flèche. */
export function drawCross(pen: SettlementPen, x: number, y: number) {
  pen.segment([x, y + 1], [x, y - 5.5], 0.95);
  pen.segment([x - 1.7, y - 3.7], [x + 1.7, y - 3.7], 0.95);
}
