/**
 * tree-parts
 * Morceaux communs aux arbres des forêts et des jungles : couronne peinte, tronc, ombre au sol, palmes.
 * Chaque morceau s'adapte à la manière de peindre du style (aquarelle, atlas, encre, noir et blanc).
 */
import { TAU } from '../../core/constants.js';
import { lightenOrDarken } from '../../core/utils/color.util.js';
import type { FoliageColors, TreePaint } from './tree-paint.js';

/** Couleur de l'ombre portée au pied des arbres. */
const GROUND_SHADOW_COLOR = '#1e2a16';
/** Écorce du bouleau, et ses marques sombres. */
const BIRCH_BARK = '#ece8dc';
const BIRCH_MARKS = '#2a2a2a';

/** Trace le contour d'une couronne (le chemin est refait à chaque appel). */
export type CrownPath = () => void;

/** Peint une couronne : contour (sauf en aquarelle), aplat, ombre à droite, lumière en haut à gauche. */
export function paintCrown(
  context: CanvasRenderingContext2D,
  crownPath: CrownPath,
  centerX: number,
  centerY: number,
  size: number,
  colors: FoliageColors,
  paint: TreePaint,
) {
  if (paint.mode !== 'wash') {
    // Le trait est posé avant l'aplat : seule sa moitié extérieure reste, d'où un contour de toute la couronne.
    crownPath();
    context.strokeStyle = paint.inkColor;
    context.lineWidth = paint.mode === 'ink' ? 1.2 : 1.1;
    context.globalAlpha = paint.mode === 'ink' ? 1 : 0.8;
    context.stroke();
  }
  crownPath();
  context.globalAlpha = paint.mode === 'wash' ? 0.9 : 1;
  context.fillStyle = colors[1];
  context.fill();
  context.save();
  crownPath();
  context.clip();
  if (paint.mode === 'ink') hatchShadedSide(context, centerX, centerY, size, paint);
  else paintLightAndShade(context, centerX, centerY, size, colors, paint);
  context.restore();
  if (paint.mode === 'wash') {
    // Bord mouillé : le pigment s'accumule au bord du lavis, sans trait d'encre.
    crownPath();
    context.globalAlpha = 0.5;
    context.strokeStyle = lightenOrDarken(colors[2], -0.15);
    context.lineWidth = 0.7;
    context.stroke();
  }
  context.globalAlpha = 1;
}

/** Hachures du côté droit, à l'ombre (styles à l'encre). */
function hatchShadedSide(
  context: CanvasRenderingContext2D,
  centerX: number,
  centerY: number,
  size: number,
  paint: TreePaint,
) {
  context.globalAlpha = 1;
  context.strokeStyle = paint.inkColor;
  context.lineWidth = 0.35;
  context.beginPath();
  for (let i = 0; i <= 3; i++) {
    const startX = centerX + size * (0.15 + i * 0.22);
    context.moveTo(startX, centerY - size * 1.6);
    context.lineTo(startX + size * 0.5, centerY + size * 1.2);
  }
  context.stroke();
}

/** Modelé en couleur : tache d'ombre en bas à droite, reflet en haut à gauche. */
function paintLightAndShade(
  context: CanvasRenderingContext2D,
  centerX: number,
  centerY: number,
  size: number,
  colors: FoliageColors,
  paint: TreePaint,
) {
  const wash = paint.mode === 'wash';
  context.globalAlpha = wash ? 0.55 : 0.9;
  context.fillStyle = colors[2];
  context.beginPath();
  context.ellipse(centerX + size * 0.75, centerY + size * 0.55, size * 0.95, size * 1.3, 0, 0, TAU);
  context.fill();
  context.globalAlpha = wash ? 0.45 : 0.9;
  context.fillStyle = colors[0];
  context.beginPath();
  context.ellipse(centerX - size * 0.35, centerY - size * 0.45, size * 0.42, size * 0.5, 0, 0, TAU);
  context.fill();
}

/** Tronc vertical de top à bottom ; celui du bouleau est blanc marqué de traits sombres. */
export function drawTrunk(
  context: CanvasRenderingContext2D,
  x: number,
  top: number,
  bottom: number,
  width: number,
  paint: TreePaint,
  isBirch = false,
) {
  context.lineCap = 'butt';
  context.strokeStyle = isBirch && paint.mode !== 'ink' ? BIRCH_BARK : paint.trunkColor;
  context.lineWidth = width;
  context.globalAlpha = paint.mode === 'wash' ? 0.85 : 1;
  context.beginPath();
  context.moveTo(x, top);
  context.lineTo(x, bottom);
  context.stroke();
  if (isBirch) {
    context.strokeStyle = paint.mode === 'ink' ? paint.baseFoliage[0] : BIRCH_MARKS;
    context.lineWidth = 0.35;
    context.beginPath();
    for (let markY = top + 0.6; markY < bottom; markY += 1.1) {
      context.moveTo(x - width / 2, markY);
      context.lineTo(x + width * 0.1, markY);
    }
    context.stroke();
  }
  context.globalAlpha = 1;
}

/** Ombre portée au pied d'un arbre, décalée vers la droite comme le reste du relief. */
export function drawGroundShadow(
  context: CanvasRenderingContext2D,
  x: number,
  y: number,
  radiusX: number,
  paint: TreePaint,
) {
  context.globalAlpha = paint.mode === 'ink' ? 0.12 : 0.2;
  context.fillStyle = GROUND_SHADOW_COLOR;
  context.beginPath();
  context.ellipse(x + radiusX * 0.45, y, radiusX, radiusX * 0.32, 0, 0, TAU);
  context.fill();
  context.globalAlpha = 1;
}

/** Forme d'une palme : extrémité, point de courbure de la nervure et demi-largeur de la feuille. */
interface FrondShape {
  endX: number;
  endY: number;
  bendX: number;
  bendY: number;
  widthX: number;
  widthY: number;
}

/** Bouquet de palmes effilées partant de (topX, topY) en éventail et retombant de `droop`. */
export function drawFronds(
  context: CanvasRenderingContext2D,
  topX: number,
  topY: number,
  count: number,
  length: number,
  droop: number,
  colors: FoliageColors,
  paint: TreePaint,
) {
  for (let i = 0; i < count; i++) {
    const shape = frondShape(topX, topY, i / (count - 1), length, droop);
    paintFrond(context, topX, topY, shape, i % 2 ? colors[1] : colors[0], colors[2], paint);
  }
}

/** Géométrie d'une palme ; `fan` va de 0 (palme de gauche) à 1 (palme de droite). */
function frondShape(topX: number, topY: number, fan: number, length: number, droop: number): FrondShape {
  const directionX = Math.cos(Math.PI * (1 + fan)),
    directionY = -Math.sin(Math.PI * fan) * 0.55;
  const endX = topX + directionX * length,
    endY = topY + directionY * length + droop * (1 - Math.abs(directionY) * 1.4);
  const normalX = topY - endY,
    normalY = endX - topX,
    normalLength = Math.hypot(normalX, normalY) || 1,
    halfWidth = length * 0.2;
  return {
    endX,
    endY,
    bendX: topX + directionX * length * 0.55,
    bendY: topY + directionY * length - droop * 0.35,
    widthX: (normalX / normalLength) * halfWidth,
    widthY: (normalY / normalLength) * halfWidth,
  };
}

/** Peint une palme : contour (sauf en aquarelle), aplat, puis nervure. */
function paintFrond(
  context: CanvasRenderingContext2D,
  topX: number,
  topY: number,
  shape: FrondShape,
  fillColor: string,
  veinColor: string,
  paint: TreePaint,
) {
  const { endX, endY, bendX, bendY, widthX, widthY } = shape;
  const leafPath = () => {
    context.beginPath();
    context.moveTo(topX, topY);
    context.quadraticCurveTo(bendX + widthX, bendY + widthY, endX, endY);
    context.quadraticCurveTo(bendX - widthX, bendY - widthY, topX, topY);
  };
  if (paint.mode !== 'wash') {
    leafPath();
    context.strokeStyle = paint.inkColor;
    context.lineWidth = paint.mode === 'ink' ? 0.9 : 0.8;
    context.globalAlpha = paint.mode === 'ink' ? 1 : 0.75;
    context.stroke();
  }
  leafPath();
  context.globalAlpha = paint.mode === 'wash' ? 0.92 : 1;
  context.fillStyle = fillColor;
  context.fill();
  context.beginPath();
  context.moveTo(topX, topY);
  context.quadraticCurveTo(bendX, bendY, endX, endY);
  context.strokeStyle = paint.mode === 'ink' ? paint.inkColor : veinColor;
  context.lineWidth = 0.35;
  context.globalAlpha = 0.8;
  context.stroke();
  context.globalAlpha = 1;
}
