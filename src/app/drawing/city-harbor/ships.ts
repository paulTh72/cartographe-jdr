/**
 * ships
 * Navires amarrés vus d'en haut (choisis par Paul sur la planche de #120), proue vers +x :
 * 0 cogue à un mât, 1 caravelle à deux mâts, 2 caraque à trois mâts.
 * Étapes du dessin : ombre et sillage, coque ombrée, pont de planches, gaillard et écoutilles, contour et rehaut,
 * gouvernail et beaupré, haubans, voiles carguées, pavillon.
 */
import { type HarborPalette, harborPalette } from './harbor-palette.js';

/** La forme d'un navire : longueur, largeur, et pour chaque mât sa place le long de la coque et la demi-longueur de sa vergue. */
interface ShipShape {
  length: number;
  beam: number;
  masts: [position: number, halfYard: number][];
  hasCastle: boolean;
}

/** Les trois navires, du plus petit au plus grand. */
const SHIP_SHAPES: ShipShape[] = [
  { length: 40, beam: 13, masts: [[2, 8.5]], hasCastle: false },
  {
    length: 54,
    beam: 16,
    masts: [
      [-10, 9.5],
      [8, 11],
    ],
    hasCastle: true,
  },
  {
    length: 68,
    beam: 19,
    masts: [
      [-17, 10.5],
      [0, 13],
      [16, 11],
    ],
    hasCastle: true,
  },
];
/** Nombre de navires différents : la variante enregistrée `v` (entre 0 et 1) en choisit un. */
export const SHIP_VARIANT_COUNT = SHIP_SHAPES.length;
/** Décalage de l'ombre de la coque sur l'eau. */
const SHIP_SHADOW_OFFSET = [3, 3.5];
/** Écart entre deux planches du pont. */
const DECK_PLANK_SPACING = 1.5;
/** Pont : part de la coque qu'il couvre, en longueur et en largeur (le reste est le bordage). */
const DECK_SCALE = [0.86, 0.74];
/** Longueur du beaupré au-delà de la proue, plus long sur les grands navires. */
const BOWSPRIT_LENGTH = 9;
const BOWSPRIT_GROWTH = 2;

/** Le navire que choisit la valeur enregistrée `v` (entre 0 et 1) d'un élément `'voilier'`. */
export function shipVariantOf(value: number): number {
  return Math.min(SHIP_VARIANT_COUNT - 1, Math.floor((value || 0) * SHIP_VARIANT_COUNT));
}

/** La valeur `v` à enregistrer pour obtenir le navire `variant`. */
export function valueOfShipVariant(variant: number): number {
  return (variant + 0.5) / SHIP_VARIANT_COUNT;
}

/** Demi-longueur et demi-largeur d'un navire. */
export function shipHalfSize(variant: number): [number, number] {
  const shape = SHIP_SHAPES[variant];
  return [shape.length / 2, shape.beam / 2];
}

/**
 * Trace la coque vue d'en haut : proue en pointe vers +x, poupe carrée.
 * `sternWidth` règle la largeur de la poupe (plus large pour une barque).
 */
export function traceHull(c: CanvasRenderingContext2D, length: number, beam: number, sternWidth = 0.35) {
  const halfLength = length / 2,
    halfBeam = beam / 2,
    stern = halfBeam * sternWidth * 1.6;
  c.beginPath();
  c.moveTo(-halfLength, -stern);
  c.quadraticCurveTo(-halfLength * 0.9, -halfBeam, -halfLength * 0.35, -halfBeam);
  c.bezierCurveTo(halfLength * 0.35, -halfBeam * 1.02, halfLength * 0.75, -halfBeam * 0.7, halfLength, 0);
  c.bezierCurveTo(halfLength * 0.75, halfBeam * 0.7, halfLength * 0.35, halfBeam * 1.02, -halfLength * 0.35, halfBeam);
  c.quadraticCurveTo(-halfLength * 0.9, halfBeam, -halfLength, stern);
  c.closePath();
}

/** Dessine le navire `variant` (0 à 2), centré sur l'origine, proue vers +x. */
export function drawShip(c: CanvasRenderingContext2D, variant: number) {
  const palette = harborPalette(),
    shape = SHIP_SHAPES[variant];
  drawShadowAndWake(c, shape, palette);
  drawHull(c, shape, palette);
  drawDeck(c, shape, palette);
  drawCastleAndHatches(c, shape, palette);
  drawHullOutline(c, shape, palette);
  drawBowspritAndRudder(c, shape, variant, palette);
  drawRigging(c, shape, variant, palette);
  for (const [position, halfYard] of shape.masts) drawFurledSail(c, position, halfYard, palette);
  if (variant > 0) drawFlag(c, shape.masts[Math.floor(shape.masts.length / 2)][0], palette);
}

/** Ombre de la coque sur l'eau et petites vagues de part et d'autre de la proue. */
function drawShadowAndWake(c: CanvasRenderingContext2D, shape: ShipShape, palette: HarborPalette) {
  const halfLength = shape.length / 2,
    halfBeam = shape.beam / 2;
  c.save();
  c.translate(SHIP_SHADOW_OFFSET[0], SHIP_SHADOW_OFFSET[1]);
  traceHull(c, shape.length, shape.beam);
  c.fillStyle = palette.shadow;
  c.fill();
  c.restore();
  c.strokeStyle = palette.foam;
  c.lineWidth = 0.8;
  c.beginPath();
  for (const side of [-1, 1]) {
    c.moveTo(halfLength + 1, 0);
    c.quadraticCurveTo(halfLength - 4, side * (halfBeam + 2), halfLength - 12, side * (halfBeam + 2.4));
  }
  c.stroke();
}

/** Coque pleine, assombrie du côté opposé à la lumière. */
function drawHull(c: CanvasRenderingContext2D, shape: ShipShape, palette: HarborPalette) {
  const halfBeam = shape.beam / 2;
  traceHull(c, shape.length, shape.beam);
  c.fillStyle = palette.hull;
  c.fill();
  const shade = c.createLinearGradient(0, -halfBeam, 0, halfBeam);
  shade.addColorStop(0.5, 'rgba(0,0,0,0)');
  shade.addColorStop(1, 'rgba(0,0,0,.28)');
  c.fillStyle = shade;
  c.fill();
}

/** Pont de planches dans la coque, avec leurs aboutages en quinconce. */
function drawDeck(c: CanvasRenderingContext2D, shape: ShipShape, palette: HarborPalette) {
  const halfLength = shape.length / 2,
    halfBeam = shape.beam / 2;
  c.save();
  c.scale(DECK_SCALE[0], DECK_SCALE[1]);
  traceHull(c, shape.length, shape.beam);
  c.restore();
  c.fillStyle = palette.deck;
  c.fill();
  c.save();
  c.clip();
  c.strokeStyle = palette.plank;
  c.lineWidth = 0.4;
  c.beginPath();
  for (let y = -halfBeam; y <= halfBeam; y += DECK_PLANK_SPACING) {
    c.moveTo(-halfLength, y);
    c.lineTo(halfLength, y);
  }
  for (let x = -halfLength + 3; x < halfLength; x += 9)
    for (let y = -halfBeam + 0.75; y <= halfBeam; y += 2 * DECK_PLANK_SPACING) {
      const joint = x + ((y * 3) % 4.5);
      c.moveTo(joint, y);
      c.lineTo(joint, y + DECK_PLANK_SPACING);
    }
  c.stroke();
  c.restore();
}

/** Gaillard d'arrière plus clair (grands navires) et écoutilles sombres entre les mâts. */
function drawCastleAndHatches(c: CanvasRenderingContext2D, shape: ShipShape, palette: HarborPalette) {
  const halfLength = shape.length / 2,
    halfBeam = shape.beam / 2;
  if (shape.hasCastle) {
    c.fillStyle = palette.deckLight;
    c.strokeStyle = palette.outline;
    c.lineWidth = 0.5;
    c.fillRect(-halfLength * 0.86, -halfBeam * 0.62, shape.length * 0.2, halfBeam * 1.24);
    c.strokeRect(-halfLength * 0.86, -halfBeam * 0.62, shape.length * 0.2, halfBeam * 1.24);
  }
  const hatches = shape.masts.slice(0, -1).map(([position]) => position + 5);
  hatches.push(shape.masts[0][0] - 5);
  c.fillStyle = palette.hullDark;
  for (const x of hatches) c.fillRect(x - 1.8, -1.5, 3.6, 3);
}

/** Contour à la plume et rehaut clair sur le flanc éclairé. */
function drawHullOutline(c: CanvasRenderingContext2D, shape: ShipShape, palette: HarborPalette) {
  const halfLength = shape.length / 2,
    halfBeam = shape.beam / 2;
  traceHull(c, shape.length, shape.beam);
  c.strokeStyle = palette.outline;
  c.lineWidth = 1;
  c.stroke();
  c.globalAlpha = 0.55;
  c.strokeStyle = palette.highlight;
  c.lineWidth = 0.6;
  c.beginPath();
  c.moveTo(-halfLength * 0.3, -halfBeam + 0.7);
  c.bezierCurveTo(halfLength * 0.3, -halfBeam + 0.6, halfLength * 0.65, -halfBeam * 0.62, halfLength - 1.5, -0.3);
  c.stroke();
  c.globalAlpha = 1;
}

/** Gouvernail à la poupe et beaupré à la proue. */
function drawBowspritAndRudder(c: CanvasRenderingContext2D, shape: ShipShape, variant: number, palette: HarborPalette) {
  const halfLength = shape.length / 2;
  c.fillStyle = palette.hullDark;
  c.fillRect(-halfLength - 2.2, -0.9, 2.6, 1.8);
  c.strokeStyle = palette.outline;
  c.lineWidth = 1;
  c.lineCap = 'round';
  c.beginPath();
  c.moveTo(halfLength - 1, 0);
  c.lineTo(halfLength + BOWSPRIT_LENGTH + variant * BOWSPRIT_GROWTH, 0);
  c.stroke();
}

/** Haubans du pied de chaque mât vers les bords, et étai du dernier mât au beaupré. */
function drawRigging(c: CanvasRenderingContext2D, shape: ShipShape, variant: number, palette: HarborPalette) {
  const halfBeam = shape.beam / 2,
    foremast = shape.masts[shape.masts.length - 1][0];
  c.strokeStyle = palette.rope;
  c.lineWidth = 0.35;
  c.beginPath();
  for (const [position] of shape.masts)
    for (const side of [-1, 1])
      for (const spread of [-3, 0, 3]) {
        c.moveTo(position, 0);
        c.lineTo(position + spread, side * halfBeam * 0.86);
      }
  c.moveTo(foremast, 0);
  c.lineTo(shape.length / 2 + BOWSPRIT_LENGTH - 1 + variant * BOWSPRIT_GROWTH, 0);
  c.stroke();
}

/** Voile carguée sur sa vergue, en travers du navire, avec ses plis et le pied du mât. */
function drawFurledSail(c: CanvasRenderingContext2D, position: number, halfYard: number, palette: HarborPalette) {
  c.beginPath();
  c.moveTo(position - 1.6, -halfYard);
  c.quadraticCurveTo(position + 2.8, 0, position - 1.6, halfYard);
  c.lineTo(position + 1.4, halfYard);
  c.quadraticCurveTo(position + 5.6, 0, position + 1.4, -halfYard);
  c.closePath();
  c.fillStyle = palette.sail;
  c.fill();
  c.save();
  c.clip();
  c.fillStyle = palette.sailShade;
  c.fillRect(position - 3, 0, 10, halfYard);
  c.strokeStyle = palette.rope;
  c.lineWidth = 0.3;
  c.beginPath();
  for (const fold of [-0.45, 0.1, 0.6]) {
    c.moveTo(position - 2, halfYard * fold);
    c.lineTo(position + 5, halfYard * fold);
  }
  c.stroke();
  c.restore();
  c.strokeStyle = palette.outline;
  c.lineWidth = 0.6;
  c.stroke();
  c.fillStyle = palette.hullDark;
  c.beginPath();
  c.arc(position, 0, 1.4, 0, Math.PI * 2);
  c.fill();
}

/** Pavillon rouge en tête du grand mât, flottant vers la poupe. */
function drawFlag(c: CanvasRenderingContext2D, position: number, palette: HarborPalette) {
  c.fillStyle = palette.flag;
  c.beginPath();
  c.moveTo(position, 0);
  c.lineTo(position - 6, -1.6);
  c.lineTo(position - 5, 0);
  c.lineTo(position - 6, 1.6);
  c.closePath();
  c.fill();
}
