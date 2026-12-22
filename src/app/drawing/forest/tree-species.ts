/**
 * tree-species
 * Dessin de chaque arbre de la jungle, vu de profil, posé au sol en (x, y) : grand feuillu, fromager, palmier,
 * fougère arborescente. Les arbres des forêts sont dans `trees/`, avec un dessin par style de carte.
 */
import { TAU } from '../../core/constants.js';
import { drawFronds, drawGroundShadow, drawTrunk, paintCrown } from './tree-parts.js';
import type { FoliageColors, JungleSpecies, TreePaint } from './tree-paint.js';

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

/** Lobes de la couronne du grand feuillu : décalage (x, y) et rayon, en proportion de la taille. */
const BROADLEAF_LOBES: [number, number, number][] = [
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
/** Le grand feuillu est un peu plus gros que les autres arbres de la jungle. */
const BROADLEAF_SCALE = 1.1;

/** Grand feuillu : couronne large, sombre et dense, tronc court et épais. */
function drawBroadleaf(
  context: CanvasRenderingContext2D,
  x: number,
  y: number,
  treeSize: number,
  colors: FoliageColors,
  paint: TreePaint,
) {
  const size = treeSize * BROADLEAF_SCALE;
  drawGroundShadow(context, x, y, size * 1.1, paint);
  drawTrunk(context, x, y - size * 0.9, y, size * 0.3, paint);
  const crownY = y - size * 1.45;
  const crownPath = () => {
    context.beginPath();
    for (const [dx, dy, radius] of BROADLEAF_LOBES) {
      context.moveTo(x + dx * size + radius * size, crownY + dy * size);
      context.arc(x + dx * size, crownY + dy * size, radius * size, 0, TAU);
    }
  };
  paintCrown(context, crownPath, x, crownY, size, colors, paint);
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

/** Fonction de dessin de chaque arbre de la jungle. */
export const JUNGLE_TREE_DRAWERS: Record<JungleSpecies, TreeDrawer> = {
  broadleaf: drawBroadleaf,
  kapok: drawKapok,
  palm: drawPalm,
  treeFern: drawTreeFern,
};
