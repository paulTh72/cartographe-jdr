/**
 * compass-painted
 * Roses des vents de DnD peint (atlas) : bois et or comme la plaque du cartouche, touches de peinture
 * pleines, ombre portée et rehauts marqués, peu de contour.
 * Trois roses fixes, dessinées dans un rayon `COMPASS_RADIUS`.
 */
import { TAU } from '../../core/constants.js';
import { PAINTED_COLORS } from '../cartouche/cartouche-frames.js';
import type { CartoucheLook } from '../cartouche/cartouche-looks.js';
import {
  COMPASS_RADIUS,
  drawNorthLetter,
  drawStar,
  drawTicks,
  fillCircle,
  strokeCircle,
  type BranchLook,
  type StarTier,
} from './compass-brush.js';
import type { CompassRoseDesign } from './compass-design.js';

const R = COMPASS_RADIUS;
/** Rouge sombre et bleu nuit des branches peintes. */
const PAINTED_RED = '#8f2d22';
const PAINTED_RED_LIGHT = '#c4553f';
const PAINTED_BLUE = '#2c4566';
const PAINTED_BLUE_LIGHT = '#5d7da3';
/** Décalage de l'ombre portée sous une rose peinte. */
const DROP_SHADOW_OFFSET = 2.2;
/** Ombre portée, assez claire pour laisser voir la mer. */
const DROP_SHADOW_COLOR = 'rgba(40,24,12,.28)';

/** Branche peinte : deux tons pleins, contour fin, rehaut clair le long de l'arête. */
const paintedBranch = (light: string, dark: string, outline = 0.45): BranchLook => ({
  light,
  dark,
  ink: PAINTED_COLORS.woodDark,
  outline,
  highlight: 'rgba(255,246,214,.75)',
});

/** Étoile avec son ombre portée en bas à droite, comme une pièce posée sur la carte. */
function drawStarWithShadow(c: CanvasRenderingContext2D, tiers: StarTier[], seed: number) {
  const shadowTiers = tiers.map((tier) => ({
    ...tier,
    look: { light: DROP_SHADOW_COLOR, dark: DROP_SHADOW_COLOR, ink: 'rgba(0,0,0,0)', outline: 0 },
  }));
  c.save();
  c.translate(DROP_SHADOW_OFFSET, DROP_SHADOW_OFFSET);
  drawStar(c, shadowTiers, seed);
  c.restore();
  drawStar(c, tiers, seed);
}

/** Disque de bois cerclé d'or, éclairé en haut à gauche. */
function drawWoodDisc(c: CanvasRenderingContext2D, radius: number) {
  fillCircle(c, DROP_SHADOW_OFFSET, DROP_SHADOW_OFFSET, radius + 1.5, DROP_SHADOW_COLOR);
  const shading = c.createRadialGradient(-radius * 0.4, -radius * 0.4, radius * 0.1, 0, 0, radius);
  shading.addColorStop(0, PAINTED_COLORS.woodLight);
  shading.addColorStop(1, PAINTED_COLORS.woodDark);
  fillCircle(c, 0, 0, radius, shading);
  strokeCircle(c, radius, 2.2, PAINTED_COLORS.gold);
  c.beginPath();
  c.arc(0, 0, radius - 0.4, Math.PI * 0.95, Math.PI * 1.55);
  c.strokeStyle = PAINTED_COLORS.goldLight;
  c.lineWidth = 0.9;
  c.stroke();
  strokeCircle(c, radius - 3.2, 0.6, PAINTED_COLORS.gold);
}

/** Peint 1 : huit branches d'or et de rouge sur un disque de bois cerclé d'or. */
function drawPaintedWoodRose(c: CanvasRenderingContext2D, look: CartoucheLook) {
  drawWoodDisc(c, R * 0.62);
  drawStar(
    c,
    [
      { length: R, halfWidth: R * 0.15, look: paintedBranch(PAINTED_COLORS.goldLight, PAINTED_COLORS.gold) },
      { length: R * 0.58, halfWidth: R * 0.11, look: paintedBranch(PAINTED_RED_LIGHT, PAINTED_RED) },
    ],
    13,
  );
  fillCircle(c, 0, 0, R * 0.08, PAINTED_COLORS.gold);
  fillCircle(c, -R * 0.02, -R * 0.02, R * 0.035, PAINTED_COLORS.goldLight);
  drawNorthLetter(c, -R - 3, R * 0.32, look.ink);
}

/** Disque de laiton gradué, plus clair en haut à gauche. */
function drawBrassDisc(c: CanvasRenderingContext2D, radius: number) {
  fillCircle(c, DROP_SHADOW_OFFSET, DROP_SHADOW_OFFSET, radius + 1, DROP_SHADOW_COLOR);
  const shading = c.createRadialGradient(-radius * 0.35, -radius * 0.35, radius * 0.05, 0, 0, radius);
  shading.addColorStop(0, PAINTED_COLORS.goldLight);
  shading.addColorStop(1, '#a87a2c');
  fillCircle(c, 0, 0, radius, shading);
  strokeCircle(c, radius, 1.2, PAINTED_COLORS.woodDark);
  strokeCircle(c, radius * 0.82, 0.5, PAINTED_COLORS.woodDark);
  drawTicks(c, radius * 0.84, radius * 0.97, 36, 9, 0.5, PAINTED_COLORS.woodDark);
}

/** Peint 2 : étoile bleu nuit à quatre branches sur un disque de laiton gradué. */
function drawPaintedBrassRose(c: CanvasRenderingContext2D, look: CartoucheLook) {
  drawBrassDisc(c, R * 0.8);
  drawStar(
    c,
    [
      { length: R * 0.95, halfWidth: R * 0.17, look: paintedBranch(PAINTED_BLUE_LIGHT, PAINTED_BLUE, 0.6) },
      { length: R * 0.5, halfWidth: R * 0.1, look: paintedBranch(look.paperLight, PAINTED_COLORS.woodLight, 0.5) },
    ],
    14,
  );
  fillCircle(c, 0, 0, R * 0.07, PAINTED_COLORS.woodDark);
  drawNorthLetter(c, -R - 3, R * 0.3, look.ink);
}

/** Pointe rouge peinte sur le bout de la branche du nord. */
function paintNorthTip(c: CanvasRenderingContext2D, length: number, halfWidth: number) {
  const base = length * 0.62,
    width = halfWidth * (1 - base / length);
  c.fillStyle = PAINTED_RED;
  c.beginPath();
  c.moveTo(0, -length);
  c.lineTo(width, -base);
  c.lineTo(-width, -base);
  c.closePath();
  c.fill();
}

/** Peint 3 : seize branches d'or et de blanc, pointe du nord rouge, posées sans disque. */
function drawPaintedGoldStar(c: CanvasRenderingContext2D, look: CartoucheLook) {
  const cardinalLength = R,
    cardinalHalfWidth = R * 0.13;
  drawStarWithShadow(
    c,
    [
      {
        length: cardinalLength,
        halfWidth: cardinalHalfWidth,
        look: paintedBranch(look.paperLight, PAINTED_COLORS.gold),
      },
      { length: R * 0.66, halfWidth: R * 0.1, look: paintedBranch(PAINTED_COLORS.goldLight, PAINTED_COLORS.woodLight) },
      { length: R * 0.44, halfWidth: R * 0.07, look: paintedBranch(look.paperLight, PAINTED_RED, 0.35) },
    ],
    15,
  );
  paintNorthTip(c, cardinalLength, cardinalHalfWidth);
  for (let i = 0; i < 8; i++) {
    const angle = (i * TAU) / 8;
    fillCircle(c, Math.cos(angle) * R * 0.14, Math.sin(angle) * R * 0.14, 0.9, PAINTED_COLORS.gold);
  }
  fillCircle(c, 0, 0, R * 0.08, PAINTED_RED);
  drawNorthLetter(c, -R - 3, R * 0.32, look.ink);
}

/** Les trois roses de DnD peint ; la première est celle par défaut. */
export const PAINTED_ROSES: CompassRoseDesign[] = [
  { name: 'Bois et or', draw: drawPaintedWoodRose },
  { name: 'Disque de laiton', draw: drawPaintedBrassRose },
  { name: 'Étoile d’or', draw: drawPaintedGoldStar },
];
