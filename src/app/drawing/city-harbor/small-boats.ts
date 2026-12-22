/**
 * small-boats
 * Barques du port (choisies par Paul sur la planche de #120), vues d'en haut, proue vers +x.
 * Barques : 0 à rames, 1 de pêche avec son petit mât et son filet, 2 échouée sur le sable (ombre courte, pas de reflet).
 */
import { type HarborPalette, harborPalette } from './harbor-palette.js';
import { traceHull } from './ships.js';

/** Les trois barques, dans l'ordre des variantes enregistrées. */
export const ROWBOAT = 0;
export const FISHING_BOAT = 1;
export const BEACHED_BOAT = 2;
/** Demi-longueur et demi-largeur d'une barque ; la barque de pêche est un peu plus grande. */
const ROWBOAT_HALF_SIZE: [number, number] = [9, 3.4];
const FISHING_BOAT_HALF_SIZE: [number, number] = [11, 4];
/** Poupe plus large que celle d'un navire. */
const ROWBOAT_STERN_WIDTH = 0.45;
/** Avancée des rames au-delà du bord. */
const OAR_REACH = 4.5;
/** Fils du filet de pêche posé à l'arrière. */
const NET_STRANDS = 5;

/** La barque que choisit la valeur enregistrée `v` (entre 0 et 1) d'un élément `'bateau'` : à rames ou de pêche. */
export function rowboatVariantOf(value: number): number {
  return (value || 0) >= 0.5 ? FISHING_BOAT : ROWBOAT;
}

/** La valeur `v` à enregistrer pour obtenir la barque à rames ou la barque de pêche. */
export function valueOfRowboatVariant(variant: number): number {
  return variant === FISHING_BOAT ? 0.75 : 0.25;
}

/** Demi-longueur et demi-largeur de la barque `variant`. */
export function rowboatHalfSize(variant: number): [number, number] {
  return variant === FISHING_BOAT ? FISHING_BOAT_HALF_SIZE : ROWBOAT_HALF_SIZE;
}

/** Dessine la barque `variant` (0 à rames, 1 de pêche, 2 échouée), centrée sur l'origine. */
export function drawRowboat(c: CanvasRenderingContext2D, variant: number) {
  const palette = harborPalette(),
    [halfLength, halfBeam] = rowboatHalfSize(variant);
  drawRowboatShadow(c, halfLength, halfBeam, variant === BEACHED_BOAT, palette);
  drawRowboatHull(c, halfLength, halfBeam, palette);
  if (variant === ROWBOAT) drawOars(c, halfLength, halfBeam, palette);
  if (variant === FISHING_BOAT) drawMastAndNet(c, halfLength, halfBeam, palette);
  c.globalAlpha = 0.5;
  c.strokeStyle = palette.highlight;
  c.lineWidth = 0.4;
  c.beginPath();
  c.moveTo(-halfLength * 0.4, -halfBeam + 0.4);
  c.quadraticCurveTo(halfLength * 0.4, -halfBeam + 0.3, halfLength - 1, -0.2);
  c.stroke();
  c.globalAlpha = 1;
}

/** Ombre sur l'eau, ou ombre courte et un peu de travers pour une barque tirée sur le sable. */
function drawRowboatShadow(
  c: CanvasRenderingContext2D,
  halfLength: number,
  halfBeam: number,
  isBeached: boolean,
  palette: HarborPalette,
) {
  c.save();
  if (isBeached) {
    c.translate(1, 1);
    c.rotate(0.05);
  } else c.translate(1.6, 1.8);
  traceHull(c, halfLength * 2, halfBeam * 2, ROWBOAT_STERN_WIDTH);
  c.fillStyle = isBeached ? 'rgba(40,30,15,.3)' : palette.shadow;
  c.fill();
  c.restore();
}

/** Coque, fond de planches et deux bancs. */
function drawRowboatHull(c: CanvasRenderingContext2D, halfLength: number, halfBeam: number, palette: HarborPalette) {
  traceHull(c, halfLength * 2, halfBeam * 2, ROWBOAT_STERN_WIDTH);
  c.fillStyle = palette.hull;
  c.fill();
  c.strokeStyle = palette.outline;
  c.lineWidth = 0.7;
  c.stroke();
  c.save();
  c.scale(0.8, 0.68);
  traceHull(c, halfLength * 2, halfBeam * 2, ROWBOAT_STERN_WIDTH);
  c.restore();
  c.fillStyle = palette.deck;
  c.fill();
  c.strokeStyle = palette.plank;
  c.lineWidth = 0.35;
  c.beginPath();
  for (let y = -halfBeam * 0.6; y <= halfBeam * 0.6; y += 1.1) {
    c.moveTo(-halfLength * 0.75, y);
    c.lineTo(halfLength * 0.7, y);
  }
  c.stroke();
  c.fillStyle = palette.woodDark;
  for (const x of [-halfLength * 0.35, halfLength * 0.2]) c.fillRect(x - 0.6, -halfBeam * 0.66, 1.2, halfBeam * 1.32);
}

/** Deux rames rentrées le long des bords, pelles vers l'arrière. */
function drawOars(c: CanvasRenderingContext2D, halfLength: number, halfBeam: number, palette: HarborPalette) {
  c.strokeStyle = palette.woodDark;
  c.lineWidth = 0.7;
  c.lineCap = 'round';
  c.beginPath();
  for (const side of [-1, 1]) {
    c.moveTo(-halfLength * 0.1, side * halfBeam * 0.6);
    c.lineTo(-halfLength * 0.7, side * (halfBeam + OAR_REACH));
  }
  c.stroke();
}

/** Pied du petit mât et filet croisé à l'arrière. */
function drawMastAndNet(c: CanvasRenderingContext2D, halfLength: number, halfBeam: number, palette: HarborPalette) {
  c.fillStyle = palette.hullDark;
  c.beginPath();
  c.arc(halfLength * 0.35, 0, 0.9, 0, Math.PI * 2);
  c.fill();
  c.strokeStyle = palette.rope;
  c.lineWidth = 0.3;
  c.beginPath();
  for (let strand = 0; strand < NET_STRANDS; strand++) {
    const start = -halfLength * 0.7 + strand * 1.2,
      end = -halfLength * 0.3 + strand * 0.6;
    c.moveTo(start, -halfBeam * 0.5);
    c.lineTo(end, halfBeam * 0.5);
    c.moveTo(start, halfBeam * 0.5);
    c.lineTo(end, -halfBeam * 0.5);
  }
  c.stroke();
}
