/**
 * masonry
 * La pierre des temples et des ruines : soubassements à gradins, colonnes, pans de mur épais percés d'ouvertures,
 * blocs tombés et lierre. La lumière vient d'en haut à gauche ; le côté droit fuit vers le fond.
 */
import { smoothCurve } from '../sea-waves/wave-brush.js';
import { SETTLEMENT_COLORS } from '../settlements/tools/settlement-colors.js';
import type { SettlementPen } from '../settlements/tools/settlement-pen.js';
import { boxFaces, DEPTH_SLOPE, ellipseArc, rectangle } from '../settlements/tools/shapes.js';
import { drawMasonry, surfaceBetween } from '../settlements/tools/textures.js';
import { boundsOf } from '../ships/ship-pen.js';
import { interpolate, type Point, type PointList, pointsAround, readPoints } from '../ships/ship-surfaces.js';

/** Taille d'une pierre de taille. */
const STONE_LENGTH = 5.2;
const COURSE_HEIGHT = 3.6;
/** Aplatissement des cercles vus d'en haut. */
export const DISC_TILT = 0.26;
/** Écart entre deux feuilles de lierre. */
const IVY_SPACING = 1.9;

/** Emprise au sol d'un volume : son coin avant gauche, sa largeur et sa profondeur. */
export interface Footprint {
  x: number;
  y: number;
  width: number;
  depth: number;
}

/** Fût d'une colonne, propre à chaque style. */
export type ColumnKind = 'fluted' | 'square' | 'carved' | 'slender' | 'totem';

/** Matière et état d'une colonne. */
export interface ColumnLook {
  kind: ColumnKind;
  color: string;
  isBroken?: boolean;
  /** Sans base ni chapiteau, pour une colonne très petite. */
  isPlain?: boolean;
}

/** Boîte de pierre : côté à l'ombre, dessus éclairé, façade appareillée. */
export function drawStoneBox(
  pen: SettlementPen,
  { x, y, width, depth }: Footprint,
  height: number,
  color: string,
  hasStones = true,
) {
  const { front, side, top } = boxFaces(x, y, width, height, depth),
    rise = depth * DEPTH_SLOPE;
  pen.outlinedFace(side, color, 1, {
    dark: 0.6,
    shade: 0.3,
    drawTexture: () =>
      hasStones &&
      drawMasonry(
        pen,
        surfaceBetween(
          [x + width, y - height],
          [x + width + depth, y - height - rise],
          [x + width + depth, y - rise],
          [x + width, y],
        ),
        Math.max(1, Math.round(height / COURSE_HEIGHT)),
        Math.max(2, Math.round(depth / STONE_LENGTH)),
      ),
  });
  pen.outlinedFace(top, color, 0.9, { shade: 0.25 });
  pen.fill(top, pen.light(0.25));
  pen.outlinedFace(front, color, 1.1, {
    shade: 0.45,
    drawTexture: () => hasStones && drawStones(pen, front),
  });
}

/** Appareil de pierre sur tout le cadre d'un contour. */
export function drawStones(pen: SettlementPen, outline: Point[], density = 0.42) {
  const { left, right, top, bottom } = boundsOf(outline);
  drawMasonry(
    pen,
    surfaceBetween([left, top], [right, top], [right, bottom], [left, bottom]),
    Math.max(1, Math.round((bottom - top) / COURSE_HEIGHT)),
    Math.max(2, Math.round((right - left) / STONE_LENGTH)),
    density,
  );
}

/** Emprise posée au milieu d'une autre, en retrait de `inset` de chaque côté, `height` plus haut. */
export function insetFootprint({ x, y, width, depth }: Footprint, inset: number, height: number): Footprint {
  return {
    x: x + inset * 2,
    y: y - height - inset * DEPTH_SLOPE,
    width: width - inset * 2,
    depth: depth - inset * 2,
  };
}

/** Marches tout autour d'un temple ; rend l'emprise du sol, en haut. */
export function drawSteppedBase(pen: SettlementPen, base: Footprint, count: number, color: string): Footprint {
  const stepHeight = 3,
    inset = 1.5;
  let step = base;
  for (let i = 0; i < count; i++) {
    drawStoneBox(pen, step, stepHeight, color, false);
    pen.segment(
      [step.x + 1, step.y - stepHeight + 0.7],
      [step.x + step.width - 2, step.y - stepHeight + 0.7],
      0.4,
      0.4,
    );
    for (let k = 0; k < 4; k++) {
      const jointX = step.x + step.width * pen.random(0.05, 0.95);
      pen.segment([jointX, step.y - 0.4], [jointX, step.y - stepHeight + 0.6], 0.45, 0.6);
    }
    step = insetFootprint(step, inset, stepHeight);
  }
  return step;
}

/** Disque de pierre vu d'en haut, son bord avant à l'ombre ; (x, y) est le milieu de sa base. */
export function drawDisc(pen: SettlementPen, x: number, y: number, radius: number, height: number, color: string) {
  const rim = (centerY: number, from: number, to: number) =>
      ellipseArc([x, centerY], [radius, radius * DISC_TILT], from, to, 40),
    top = rim(y - height, 0, Math.PI * 2),
    front = [...rim(y - height, 0, Math.PI), ...rim(y, Math.PI, 0)];
  pen.face(front, color, { dark: 0.15, shade: 0.8 });
  pen.fill(top, pen.color(color));
  pen.fill(top, pen.light(0.28));
  pen.line(top, 0.85, 1, 1);
  pen.line(rim(y, 0, Math.PI), 1.35, 1, 1);
  for (const side of [-1, 1]) pen.segment([x + side * radius, y - height], [x + side * radius, y], 1.1);
  for (let i = 0; i < radius * 0.3; i++) {
    const angle = pen.random(0.15, 0.85) * Math.PI,
      jointX = x + Math.cos(angle) * radius,
      jointY = y + Math.sin(angle) * radius * DISC_TILT;
    pen.segment([jointX, jointY - height + 0.4], [jointX, jointY - 0.3], 0.45, 0.6);
  }
}

/** Colonne dont le pied est centré en (x, y). */
export function drawColumn(pen: SettlementPen, x: number, y: number, width: number, height: number, look: ColumnLook) {
  const { kind, color, isBroken = false, isPlain = false } = look,
    half = width / 2,
    neck = half * (kind === 'square' ? 1 : 0.84),
    foot = isPlain ? 0 : 1.8,
    head = isPlain || isBroken ? 0 : 2,
    top = y - height + head,
    break_: Point[] = isBroken
      ? [
          [x - neck, top + 1.5],
          [x - neck * 0.35, top - 0.8],
          [x + neck * 0.2, top + 1.2],
          [x + neck, top - 0.2],
        ]
      : [
          [x - neck, top],
          [x + neck, top],
        ];
  const shaft: Point[] = [[x - half, y - foot], ...break_, [x + half, y - foot]];
  pen.face(shaft, color, { shadeStart: 0.25, shade: 1.15 });
  drawShaftCarving(pen, kind, x, y - foot, top, half);
  pen.outline(shaft, 1);
  if (!isPlain) pen.outlinedFace(rectangle(x - half - 0.9, y, width + 1.8, foot), color, 0.85, { shade: 0.8 });
  if (head) drawCapital(pen, kind, x, top, half, color);
}

/** Ce qui est sculpté dans le fût : cannelures, joints, entailles ou visages. */
function drawShaftCarving(pen: SettlementPen, kind: ColumnKind, x: number, bottom: number, top: number, half: number) {
  const height = bottom - top;
  if (kind === 'fluted' || kind === 'slender') {
    for (const share of kind === 'fluted' ? [-0.4, 0.05, 0.5] : [0.25])
      pen.line(
        [
          [x + share * half, bottom - 0.6],
          [x + share * half * 0.95, bottom - height * 0.5],
          [x + share * half * 0.85, top + height * pen.random(0.06, 0.2)],
        ],
        0.42,
        0.55,
        2,
      );
    if (kind === 'slender') for (const share of [0.33, 0.67]) drawRing(pen, x, bottom - height * share, half);
    return;
  }
  const bands = Math.max(1, Math.floor(height / (kind === 'square' ? 4.2 : 5.6)));
  for (let i = 1; i <= bands; i++) {
    const level = bottom - (height * i) / (bands + 0.6);
    if (kind === 'square') pen.segment([x - half, level], [x + half, level + 0.1], 0.5, 0.65);
    else {
      pen.line(pointsAround([x, level], '-1,-0.5 0,0.7 1,-0.5', half), 0.7, 0.9, 3);
      if (kind === 'totem')
        for (const side of [-0.42, 0.42]) pen.dot([x + side * half, level - half * 0.85], half * 0.2 + 0.2);
      else pen.line(pointsAround([x, level - 1.6], '-1,-0.5 0,0.7 1,-0.5', half), 0.45, 0.7, 3);
    }
  }
}

/** Anneau en relief autour d'un fût. */
function drawRing(pen: SettlementPen, x: number, y: number, half: number) {
  pen.line(pointsAround([x, y], '-1.05,-0.15 0,0.35 1.05,-0.15', half), 0.95, 0.9, 3);
}

/** Chapiteau : volutes, tailloir carré ou corbeau de bois. */
function drawCapital(pen: SettlementPen, kind: ColumnKind, x: number, y: number, half: number, color: string) {
  const wide = half + (kind === 'slender' ? 1.4 : 1.1);
  pen.outlinedFace(
    [
      [x - half * 0.9, y + 0.6],
      [x - wide, y - 1.1],
      [x - wide, y - 2],
      [x + wide, y - 2],
      [x + wide, y - 1.1],
      [x + half * 0.9, y + 0.6],
    ],
    color,
    0.8,
    { shade: 0.7 },
  );
  if (kind === 'fluted') for (const side of [-1, 1]) pen.dot([x + side * wide * 0.85, y - 0.5], 0.75);
}

/** Pan de mur : contour de sa face avant, épaisseur, et ouvertures par lesquelles on voit au travers. */
export interface WallSlab {
  outline: PointList;
  color: string;
  depth: number;
  openings?: Point[][];
  /** Dessiné sur la face, avant de percer les ouvertures. */
  drawOnFace?: () => void;
}

/** Pan de mur épais, vu un peu de la droite et d'en haut ; le sommet peut être déchiqueté. */
export function drawSlab(pen: SettlementPen, { outline, color, depth, openings = [], drawOnFace }: WallSlab) {
  const face = readPoints(outline),
    towardsBack = (points: Point[]) => points.map(([x, y]): Point => [x + depth, y - depth * DEPTH_SLOPE]);
  const drawWallAndEdges = () => {
    const back = towardsBack(face);
    face.forEach((corner, i) => {
      const next = (i + 1) % face.length,
        // les dessus sont éclairés, les tranches de droite sont à l'ombre
        isTop = Math.abs(face[next][0] - corner[0]) > Math.abs(face[next][1] - corner[1]) * 0.6;
      if (i === face.length - 1) return;
      const edge = [corner, face[next], back[next], back[i]];
      pen.fill(edge, pen.color(color));
      pen.fill(edge, isTop ? pen.light(0.3) : pen.shadeColor(1.1));
      pen.outline(edge, 0.75);
    });
    pen.outlinedFace(face, color, 1.25, {
      shade: 0.6,
      drawTexture: () => {
        drawStones(pen, face, 0.5);
        drawOnFace?.();
      },
    });
    for (const opening of openings) {
      pen.fill(opening, pen.color(color));
      pen.fill(opening, pen.shadeColor(1.5));
    }
  };
  pen.drawPierced(drawWallAndEdges, () => {
    for (const opening of openings) pen.clipTo(opening, () => pen.fill(towardsBack(opening), '#000'));
  });
  for (const opening of openings) {
    pen.clipTo(opening, () => pen.line(towardsBack(opening), 0.6, 1, 1));
    pen.line([...opening, opening[0]], 0.95, 1, 1);
  }
}

/** Ouverture en arc, le milieu de son seuil en (x, y) ; `isPointed` : arc brisé. */
export function archOpening(x: number, y: number, width: number, height: number, isPointed = false): Point[] {
  const shape = isPointed
    ? '-0.5,0 -0.5,-0.52 -0.4,-0.74 -0.22,-0.9 0,-1.04 0.22,-0.9 0.4,-0.74 0.5,-0.52 0.5,0'
    : '-0.5,0 -0.5,-0.62 -0.43,-0.8 -0.27,-0.94 0,-1 0.27,-0.94 0.43,-0.8 0.5,-0.62 0.5,0';
  return readPoints(shape).map(([u, v]): Point => [x + u * width, y + v * height]);
}

/** Bloc taillé tombé au sol, penché de `tilt` radians ; (x, y) est le milieu de son pied. */
export function drawFallenBlock(pen: SettlementPen, x: number, y: number, size: number, color: string, tilt = 0.12) {
  pen.context.save();
  pen.context.translate(x, y);
  pen.context.rotate(tilt);
  drawStoneBox(pen, { x: -size, y: 0, width: size * 1.5, depth: size * 0.7 }, size * 0.85, color, false);
  pen.segment([-size * 0.6, -size * 0.5], [-size * 0.1, -size * 0.3], 0.45, 0.6);
  pen.context.restore();
}

/** Tambour de colonne couché, son axe de gauche à droite ; (x, y) est le milieu de son pied. */
export function drawFallenDrum(
  pen: SettlementPen,
  x: number,
  y: number,
  radius: number,
  length: number,
  color: string,
) {
  const half = length / 2,
    end = (centerX: number, from: number, to: number) =>
      ellipseArc([centerX, y - radius], [radius * 0.45, radius], from, to, 14),
    body = [...end(x - half, Math.PI * 1.5, Math.PI * 0.5), ...end(x + half, Math.PI * 0.5, -Math.PI * 0.5)],
    cut = end(x + half, 0, Math.PI * 2);
  pen.face(body, color, { shade: 0.6 });
  for (const share of [-0.5, 0, 0.5])
    pen.segment([x - half, y - radius + share * radius], [x + half - 1, y - radius + share * radius], 0.45, 0.6);
  pen.line([...body, body[0]], 1.05, 1, 1);
  pen.fill(cut, pen.color(color));
  pen.fill(cut, pen.shadeColor(0.6));
  pen.line(cut, 0.9, 1, 1);
  pen.dot([x + half, y - radius], radius * 0.18, pen.ink(0.7));
}

/** Lierre qui suit une ligne, du haut vers le bas, ses feuilles de part et d'autre. */
export function drawIvy(pen: SettlementPen, path: PointList, spread = 1.7) {
  const curve = smoothCurve(readPoints(path), 8);
  pen.line(curve, 0.7, 0.9, 1);
  let travelled = 0;
  for (let i = 1; i < curve.length; i++) {
    travelled += Math.hypot(curve[i][0] - curve[i - 1][0], curve[i][1] - curve[i - 1][1]);
    if (travelled < IVY_SPACING) continue;
    travelled = 0;
    for (const side of [-1, 1]) {
      const thinning = interpolate(1, 0.55, i / curve.length);
      drawIvyLeaf(pen, [
        curve[i][0] + side * pen.random(0.2, 1) * spread * thinning,
        curve[i][1] + pen.random(-0.8, 0.8),
      ]);
    }
  }
}

/** Une feuille de lierre, à trois pointes. */
function drawIvyLeaf(pen: SettlementPen, center: Point) {
  const leaf = pointsAround(
      center,
      '-1.2,-0.5 -0.3,-0.7 0.1,-1.3 0.5,-0.6 1.3,-0.4 0.7,0.4 0.1,1.4 -0.6,0.5',
      pen.random(0.95, 1.4),
    ),
    isDark = pen.random() < 0.4;
  pen.fill(leaf, pen.color(isDark ? SETTLEMENT_COLORS.darkGreen : SETTLEMENT_COLORS.green));
  if (!isDark) pen.dot([center[0] - 0.4, center[1] - 0.4], 0.4, pen.light(0.4));
  pen.line([...leaf, leaf[0]], 0.42, 0.85, 1);
}
