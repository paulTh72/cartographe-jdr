/**
 * tree-species
 * Dessin de chaque essence d'arbre, vue de profil, posée au sol en (x, y).
 * Forêt : chêne, pin, bouleau, peuplier. Jungle : grand feuillu, fromager, palmier, fougère arborescente.
 */
import { TAU } from '../../core/constants.js';
import { drawFronds, drawGroundShadow, drawTrunk, paintCrown } from './tree-parts.js';
import type { FoliageColors, TreePaint, TreeSpecies } from './tree-paint.js';

/** Dessine un arbre au sol en (x, y) ; `lean` penche le tronc des palmiers. */
export type TreeDrawer = (
  context: CanvasRenderingContext2D,
  x: number,
  y: number,
  size: number,
  colors: FoliageColors,
  paint: TreePaint,
  lean: number,
) => void;

/** Lobes de la couronne du chêne : décalage (x, y) et rayon, en proportion de la taille. */
const OAK_LOBES: [number, number, number][] = [
  [-0.62, 0.15, 0.55],
  [0.62, 0.18, 0.53],
  [-0.3, -0.38, 0.58],
  [0.32, -0.36, 0.56],
  [0, 0.22, 0.6],
];
/** Lobes aplatis de la couronne en parasol du fromager. */
const KAPOK_LOBES: [number, number, number][] = [
  [-0.85, 0.05, 0.42],
  [0.85, 0.08, 0.42],
  [-0.35, -0.12, 0.5],
  [0.35, -0.1, 0.5],
];
/** Étages du pin, de bas en haut : hauteur de la base, demi-largeur et hauteur, en proportion de la taille. */
const PINE_TIERS: [number, number, number][] = [
  [0.45, 0.85, 1.25],
  [1.15, 0.68, 1.15],
  [1.8, 0.48, 1.05],
];
/** Le grand feuillu de jungle est un chêne un peu plus gros et plus sombre. */
const BROADLEAF_SCALE = 1.1;

/** Chêne : couronne large et festonnée, tronc court et épais. */
function drawOak(
  context: CanvasRenderingContext2D,
  x: number,
  y: number,
  size: number,
  colors: FoliageColors,
  paint: TreePaint,
) {
  drawGroundShadow(context, x, y, size * 1.1, paint);
  drawTrunk(context, x, y - size * 0.9, y, size * 0.3, paint);
  const crownY = y - size * 1.45;
  const crownPath = () => {
    context.beginPath();
    for (const [dx, dy, radius] of OAK_LOBES) {
      context.moveTo(x + dx * size + radius * size, crownY + dy * size);
      context.arc(x + dx * size, crownY + dy * size, radius * size, 0, TAU);
    }
  };
  paintCrown(context, crownPath, x, crownY, size, colors, paint);
}

/** Bouleau : couronne ovale et légère, tronc blanc et fin. */
function drawBirch(
  context: CanvasRenderingContext2D,
  x: number,
  y: number,
  size: number,
  colors: FoliageColors,
  paint: TreePaint,
) {
  drawGroundShadow(context, x, y, size * 0.7, paint);
  drawTrunk(context, x, y - size * 1.4, y, size * 0.2, paint, true);
  const crownY = y - size * 1.7;
  const crownPath = () => {
    context.beginPath();
    context.moveTo(x + size * 0.48, crownY - size * 0.2);
    context.arc(x, crownY - size * 0.2, size * 0.48, 0, TAU);
    context.moveTo(x + size * 0.55, crownY + size * 0.25);
    context.ellipse(x, crownY + size * 0.25, size * 0.55, size * 0.6, 0, 0, TAU);
  };
  paintCrown(context, crownPath, x, crownY, size * 0.7, colors, paint);
}

/** Peuplier : haute colonne étroite, pointue au sommet. */
function drawPoplar(
  context: CanvasRenderingContext2D,
  x: number,
  y: number,
  size: number,
  colors: FoliageColors,
  paint: TreePaint,
) {
  drawGroundShadow(context, x, y, size * 0.55, paint);
  drawTrunk(context, x, y - size * 0.5, y, size * 0.18, paint);
  const top = y - size * 3.1,
    bottom = y - size * 0.35,
    halfWidth = size * 0.42;
  const crownPath = () => {
    context.beginPath();
    context.moveTo(x, top);
    context.bezierCurveTo(x + halfWidth * 1.1, top + size * 0.7, x + halfWidth * 1.2, bottom - size * 0.4, x, bottom);
    context.bezierCurveTo(x - halfWidth * 1.2, bottom - size * 0.4, x - halfWidth * 1.1, top + size * 0.7, x, top);
    context.closePath();
  };
  paintCrown(context, crownPath, x, (top + bottom) / 2, size * 0.45, colors, paint);
}

/** Pin : étages de branches en triangles, du plus large en bas au plus étroit en haut. */
function drawPine(
  context: CanvasRenderingContext2D,
  x: number,
  y: number,
  size: number,
  colors: FoliageColors,
  paint: TreePaint,
) {
  drawGroundShadow(context, x, y, size * 0.75, paint);
  drawTrunk(context, x, y - size * 0.6, y, size * 0.2, paint);
  const crownPath = () => {
    context.beginPath();
    for (const [baseHeight, halfWidthRatio, heightRatio] of PINE_TIERS) {
      const base = y - size * baseHeight,
        halfWidth = size * halfWidthRatio,
        height = size * heightRatio;
      context.moveTo(x, base - height);
      context.quadraticCurveTo(x + halfWidth * 0.45, base - height * 0.45, x + halfWidth, base);
      context.quadraticCurveTo(x, base - height * 0.18, x - halfWidth, base);
      context.quadraticCurveTo(x - halfWidth * 0.45, base - height * 0.45, x, base - height);
    }
  };
  paintCrown(context, crownPath, x, y - size * 1.5, size * 0.55, colors, paint);
}

/** Grand feuillu de jungle : couronne ronde, sombre et dense. */
function drawBroadleaf(
  context: CanvasRenderingContext2D,
  x: number,
  y: number,
  size: number,
  colors: FoliageColors,
  paint: TreePaint,
) {
  drawOak(context, x, y, size * BROADLEAF_SCALE, colors, paint);
}

/** Fromager : haut tronc nu, couronne plate en parasol. */
function drawKapok(
  context: CanvasRenderingContext2D,
  x: number,
  y: number,
  size: number,
  colors: FoliageColors,
  paint: TreePaint,
) {
  drawGroundShadow(context, x, y, size * 0.9, paint);
  drawTrunk(context, x, y - size * 2.2, y, size * 0.26, paint);
  const crownY = y - size * 2.45;
  const crownPath = () => {
    context.beginPath();
    for (const [dx, dy, radius] of KAPOK_LOBES) {
      context.moveTo(x + dx * size + radius * size * 1.2, crownY + dy * size);
      context.ellipse(x + dx * size, crownY + dy * size, radius * size * 1.2, radius * size * 0.7, 0, 0, TAU);
    }
  };
  paintCrown(context, crownPath, x, crownY, size * 0.8, colors, paint);
}

/** Palmier : tronc fin et courbe, bouquet de palmes au sommet. */
function drawPalm(
  context: CanvasRenderingContext2D,
  x: number,
  y: number,
  size: number,
  colors: FoliageColors,
  paint: TreePaint,
  lean: number,
) {
  drawGroundShadow(context, x, y, size * 0.5, paint);
  context.strokeStyle = paint.trunkColor;
  context.lineWidth = 0.9;
  context.lineCap = 'round';
  context.beginPath();
  context.moveTo(x, y);
  context.quadraticCurveTo(x + lean * 0.2, y - size * 1.6, x + lean, y - size * 2.9);
  context.stroke();
  drawFronds(context, x + lean, y - size * 2.9, 7, size * 1.45, size * 0.8, colors, paint);
}

/** Fougère arborescente : tronc court, bouquet de frondes arquées. */
function drawTreeFern(
  context: CanvasRenderingContext2D,
  x: number,
  y: number,
  size: number,
  colors: FoliageColors,
  paint: TreePaint,
) {
  drawGroundShadow(context, x, y, size * 0.6, paint);
  context.strokeStyle = paint.trunkColor;
  context.lineWidth = size * 0.22;
  context.beginPath();
  context.moveTo(x, y);
  context.lineTo(x, y - size * 1.1);
  context.stroke();
  drawFronds(context, x, y - size * 1.1, 8, size * 1.2, size * 1.1, colors, paint);
}

/** Fonction de dessin de chaque essence. */
export const TREE_DRAWERS: Record<TreeSpecies, TreeDrawer> = {
  oak: drawOak,
  pine: drawPine,
  birch: drawBirch,
  poplar: drawPoplar,
  broadleaf: drawBroadleaf,
  kapok: drawKapok,
  palm: drawPalm,
  treeFern: drawTreeFern,
};
