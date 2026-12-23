/**
 * camp-pieces
 * La vie du poste : tente rayée, voile tendue, charrette qu'on fouille, brasero, coffre du péage et hallebardes.
 */
import { smoothCurve } from '../../sea-waves/wave-brush.js';
import { type Point, pointBetween, pointsAround, readPoints } from '../../ships/ship-surfaces.js';
import { drawFlag } from '../../settlements/buildings/round-towers.js';
import { SETTLEMENT_COLORS } from '../../settlements/tools/settlement-colors.js';
import type { SettlementPen } from '../../settlements/tools/settlement-pen.js';
import { boxFaces } from '../../settlements/tools/shapes.js';
import { surfaceBetween } from '../../settlements/tools/textures.js';
import type { StripeColors } from './barrier.js';

const FLAME = '#ee8a34';
const FLAME_HEART = '#ffd773';
/** Pans visibles d'un pavillon, et part de hauteur prise par son mur de toile. */
const PAVILION_PANELS = 6;
const PAVILION_WALL_SHARE = 0.42;
const WHEEL_SPOKES = 8;

/** Pied, rayon et hauteur d'un pavillon ; (x, y) est le milieu de son pied. */
interface PavilionPlace {
  x: number;
  y: number;
  radius: number;
  height: number;
}

/** Pavillon rond à pans de deux couleurs. */
export function drawPavilion(pen: SettlementPen, place: PavilionPlace, stripes: StripeColors, flag: string) {
  const { x, y, radius, height } = place,
    wallTop = y - height * PAVILION_WALL_SHARE;
  for (const side of [-1, 1])
    pen.segment([x + side * radius, wallTop + 1], [x + side * (radius + 6), y + 1.5], 0.6, 0.85);
  for (let i = 0; i < PAVILION_PANELS; i++) {
    const [topLeft, topRight] = panelEdge(x, wallTop, radius * 0.9, i),
      [left, right] = panelEdge(x, y, radius, i);
    pen.face([topLeft, topRight, right, left], stripes[i % 2], { dark: panelShade(i) + 0.15, shade: 0.2 });
    pen.segment(topRight, right, 0.5, 0.7);
  }
  drawTentDoor(pen, [x - radius * 0.25, y + radius * 0.23], height * 0.4, radius * 0.26);
  for (let i = 0; i < PAVILION_PANELS; i++) drawRoofPanel(pen, place, i, stripes[(i + 1) % 2]);
  drawFlag(pen, x, y - height + 1, 9, flag);
}

/** Les deux coins du pan `index` sur un cercle vu de biais. */
function panelEdge(x: number, y: number, reach: number, index: number): Point[] {
  return [index, index + 1].map((rank): Point => {
    const angle = (rank / PAVILION_PANELS - 0.5) * Math.PI;
    return [x + Math.sin(angle) * reach, y + Math.cos(angle) * reach * 0.24];
  });
}

/** Part d'ombre d'un pan : nulle à gauche, plus forte vers la droite. */
function panelShade(index: number): number {
  return Math.max(0, (index - 2.5) * 0.18);
}

/** Un pan du toit, creusé par son poids et festonné en bas. */
function drawRoofPanel(pen: SettlementPen, { x, y, radius, height }: PavilionPlace, index: number, color: string) {
  const peak: Point = [x, y - height],
    [from, to] = panelEdge(x, y - height * PAVILION_WALL_SHARE, radius * 1.12, index),
    [middleX, middleY] = pointBetween(from, to, 0.5);
  const sag = (corner: Point): Point => {
    const [sagX, sagY] = pointBetween(corner, peak, 0.5);
    return [sagX + (x - sagX) * 0.16, sagY + 0.6];
  };
  const panel: Point[] = [peak, sag(from), from, [middleX, middleY + 2.4], to, sag(to)];
  pen.face(panel, color, { dark: panelShade(index), shade: 0.25 });
  pen.outline(panel, 0.75);
}

/** Entrée sombre d'une tente, un pan de toile relevé. */
function drawTentDoor(pen: SettlementPen, [x, y]: Point, height: number, halfWidth: number) {
  const opening: Point[] = [
    [x - halfWidth, y],
    [x, y - height],
    [x + halfWidth, y],
  ];
  pen.fill(opening, pen.color(SETTLEMENT_COLORS.opening));
  pen.outline(opening, 0.8);
  const flap: Point[] = [
    [x, y - height],
    [x + halfWidth * 1.8, y - height * 0.5],
    [x + halfWidth, y],
  ];
  pen.outlinedFace(flap, SETTLEMENT_COLORS.white, 0.7, { shade: 0.5 });
}

/** Tente à deux pans tendue sur une perche, en toile ou en vieille voile rapiécée ; (x, y) est son coin avant gauche. */
export function drawRidgeTent(
  pen: SettlementPen,
  { x, y, width, height }: { x: number; y: number; width: number; height: number },
  cloth: string,
  hasPatches: boolean,
) {
  const depth = width * 1.15,
    rise = depth * 0.22,
    peak: Point = [x + width / 2, y - height],
    farPeak: Point = [peak[0] + depth, peak[1] - rise + 0.4],
    right: Point = [x + width, y],
    farRight: Point = [right[0] + depth, y - rise],
    slope = surfaceBetween(peak, farPeak, farRight, right);
  pen.segment(farPeak, [farRight[0] + 6, farRight[1] + 2], 0.6, 0.85);
  pen.segment(peak, [x - 6, y + 3], 0.6, 0.85);
  pen.outlinedFace([peak, slope(0.5, 0.05), farPeak, farRight, slope(0.5, 1.05), right], cloth, 1.15, {
    dark: 0.2,
    shade: 0.45,
    drawTexture: () => {
      for (const u of [0.25, 0.5, 0.75]) pen.line([slope(u, 0), slope(u + 0.02, 0.5), slope(u, 1)], 0.5, 0.65, 3);
      for (const u of [0.12, 0.4, 0.64, 0.88])
        pen.line([slope(u, 0.55), slope(u + 0.03, 0.8), slope(u, 1)], 0.45, 0.45, 3);
    },
  });
  if (hasPatches) drawPatch(pen, slope(0.36, 0.55), 5);
  pen.outlinedFace([[x, y], peak, right], cloth, 1.1, { shade: 0.35 });
  drawTentDoor(pen, [x + width / 2, y], height * 0.72, width * 0.2);
  for (const [side, foot] of [
    [-1, 2.4],
    [1, -2.4],
  ])
    pen.post(
      [x + width / 2 + foot, y - height + 3.5],
      [x + width / 2 + side * 1.6, y - height - 3],
      1.8,
      0.9,
      SETTLEMENT_COLORS.wood,
    );
}

/** Pièce cousue à gros points. */
function drawPatch(pen: SettlementPen, center: Point, size: number) {
  const patch = pointsAround(center, '-0.5,-0.4 0.45,-0.55 0.5,0.4 -0.4,0.5', size);
  pen.outlinedFace(patch, SETTLEMENT_COLORS.hutWall, 0.6, { shade: 0.3 });
  patch.forEach((corner, i) => {
    const [x, y] = pointBetween(corner, patch[(i + 1) % patch.length], 0.5);
    pen.segment([x - 0.8, y - 0.6], [x + 0.8, y + 0.6], 0.4, 0.9);
  });
}

/** Charrette chargée, arrêtée pour la fouille ; (x, y) est le bas de sa roue avant. */
export function drawCart(pen: SettlementPen, x: number, y: number, cargo: string) {
  const { front, side, top } = boxFaces(x - 8, y - 4, 17, 5, 7);
  drawWheel(pen, x + 9, y - 6.5, 3.6);
  pen.post([x - 8, y - 6], [x - 19, y - 1.4], 2, 1, SETTLEMENT_COLORS.wood);
  pen.outlinedFace(side, SETTLEMENT_COLORS.wood, 0.9, { dark: 0.6 });
  pen.fill(top, pen.color(SETTLEMENT_COLORS.darkWood));
  drawSack(pen, x + 6, y - 9, 4.4, SETTLEMENT_COLORS.hutWall);
  drawBarrel(pen, x - 3.5, y - 8.6, 3.2, 8);
  drawSack(pen, x + 2, y - 8, 3.8, cargo);
  pen.outlinedFace(front, SETTLEMENT_COLORS.wood, 1.05, {
    shade: 0.4,
    drawTexture: () => {
      for (const height of [1.7, 3.4]) pen.segment([x - 8, y - 4 - height], [x + 9, y - 4 - height], 0.45, 0.7);
    },
  });
  for (const dx of [-5, 6.5]) pen.segment([x + dx, y - 4], [x + dx, y - 9.4], 1);
  drawWheel(pen, x, y - 4, 4.6);
}

/** Roue à rayons, un peu de biais. */
function drawWheel(pen: SettlementPen, x: number, y: number, radius: number) {
  const ring = (reach: number): Point[] =>
    Array.from({ length: 19 }, (_, i): Point => {
      const angle = (i / 18) * Math.PI * 2;
      return [x + Math.cos(angle) * reach * 0.9, y + Math.sin(angle) * reach];
    });
  const rim = ring(radius);
  pen.taperedLine(rim, 2.2 * pen.inkWidth, pen.style.ink, 1, 1);
  pen.taperedLine(rim, 1, pen.color(SETTLEMENT_COLORS.brown), 1, 1);
  for (let i = 0; i < WHEEL_SPOKES; i++) {
    const angle = (i / WHEEL_SPOKES) * Math.PI * 2 + 0.2;
    pen.segment([x, y], [x + Math.cos(angle) * radius * 0.85, y + Math.sin(angle) * radius * 0.92], 0.75);
  }
  pen.dot([x, y], 1.1, pen.style.ink);
}

/** Tonneau cerclé ; (x, y) est le milieu de son pied. */
export function drawBarrel(pen: SettlementPen, x: number, y: number, radius: number, height: number) {
  const outline = smoothCurve(
    pointsAround(
      [x, y],
      [
        [-radius * 0.8, 0],
        [-radius, -height / 2],
        [-radius * 0.8, -height],
        [0, -height - 0.9],
        [radius * 0.8, -height],
        [radius, -height / 2],
        [radius * 0.8, 0],
        [0, 0.9],
        [-radius * 0.8, 0],
      ],
    ),
    3,
  );
  pen.face(outline, SETTLEMENT_COLORS.hutWall, { shade: 0.9 });
  for (const share of [-0.4, 0.05, 0.45])
    pen.segment([x + radius * share, y], [x + radius * share, y - height], 0.4, 0.6);
  for (const share of [0.24, 0.76]) {
    const hoopY = y - height * share;
    pen.line(
      [
        [x - radius * 0.95, hoopY],
        [x, hoopY + 0.8],
        [x + radius * 0.95, hoopY],
      ],
      0.95,
      1,
      3,
    );
  }
  pen.line(outline, 0.95, 1, 1);
}

/** Sac noué ; (x, y) est le milieu de son pied. */
function drawSack(pen: SettlementPen, x: number, y: number, radius: number, hexColor: string) {
  const outline = smoothCurve(
    pointsAround(
      [x, y],
      '-1,0 -1.2,-0.6 -0.75,-1.1 -0.2,-1.3 -0.6,-1.75 0,-1.55 0.55,-1.8 0.2,-1.3 0.8,-1.05 1.2,-0.6 1,0 0,0.12 -1,0',
      radius,
    ),
    3,
  );
  pen.face(outline, hexColor, { shade: 0.8 });
  pen.line(outline, 0.9, 1, 1);
  pen.segment([x - radius * 0.32, y - radius * 1.32], [x + radius * 0.32, y - radius * 1.32], 0.8);
  pen.line(pointsAround([x, y], '-0.2,-1.3 -0.4,-0.9 -0.3,-0.5', radius), 0.45, 0.7);
}

/** Brasero sur trois pieds, avec ses flammes. */
export function drawBrazier(pen: SettlementPen, x: number, y: number) {
  for (const dx of [-2.8, 0.2, 2.8]) pen.segment([x + dx * 0.5, y - 5], [x + dx, y + (dx > 0 && dx < 1 ? 1 : 0)], 1);
  const flame = smoothCurve(
    pointsAround([x, y], '-2.9,-6.6 -3.2,-9.4 -1.6,-11 -1.5,-14 0.4,-11.8 1.6,-13 2.9,-9.6 2.8,-6.6 -2.9,-6.6'),
    3,
  );
  pen.fill(flame, pen.color(FLAME));
  pen.line(flame, 0.7, 1, 1);
  pen.fill(
    smoothCurve(pointsAround([x, y], '-1.5,-6.6 -1.4,-9 0,-10.8 1.4,-8.6 1.4,-6.6 -1.5,-6.6'), 3),
    pen.color(FLAME_HEART),
  );
  pen.outlinedFace(pointsAround([x, y], '-3.7,-7.2 3.7,-7.2 2.3,-4.3 -2.3,-4.3'), SETTLEMENT_COLORS.darkSlate, 0.95);
}

/** Coffre du péage, cerclé de fer ; (x, y) est son coin avant gauche. */
export function drawTollChest(pen: SettlementPen, x: number, y: number) {
  const { front, side } = boxFaces(x, y, 8, 3.6, 3.4),
    lid = pointsAround([x, y - 3.6], '-0.4,0 0.2,-2 1.8,-3 9.6,-3 8.4,0');
  pen.outlinedFace(side, SETTLEMENT_COLORS.wood, 0.8, { dark: 0.6 });
  pen.outlinedFace(front, SETTLEMENT_COLORS.wood, 0.9, { shade: 0.4 });
  pen.outlinedFace([...lid, [x + 11.4, y - 5]], SETTLEMENT_COLORS.brown, 0.9, { shade: 0.5 });
  for (const dx of [1.8, 6.2]) pen.segment([x + dx, y], [x + dx + 0.4, y - 6.3], 0.9);
  pen.dot([x + 4, y - 3], 1, pen.color(SETTLEMENT_COLORS.gold));
}

/** Pieds et têtes des hallebardes, et inclinaison de leur fer. */
const HALBERDS = [
  { foot: -1.5, tip: 5, height: 19 },
  { foot: 1.5, tip: -5, height: 19 },
  { foot: 0, tip: 0, height: 23 },
];

/** Hallebardes appuyées en faisceau : hache d'un côté, croc de l'autre et longue pointe. */
export function drawHalberds(pen: SettlementPen, x: number, y: number) {
  for (const { foot, tip, height } of HALBERDS) {
    const top: Point = [x + tip, y - height],
      side = tip < 0 ? -1 : 1;
    pen.post([x + foot * 2.4, y], top, 1.6, 0.8, SETTLEMENT_COLORS.wood);
    const blade = readPoints('0,2.6 2.8,3.6 3.6,1 2.6,-1 0.5,0 0.2,-6 -0.6,0 -2.6,1.4 -0.6,1.8').map(
      ([dx, dy]): Point => [top[0] + dx * side, top[1] + dy],
    );
    pen.outlinedFace(blade, SETTLEMENT_COLORS.glass, 0.6);
  }
  pen.segment([x - 1.4, y - 8.4], [x + 1.6, y - 7.8], 1.2);
}
