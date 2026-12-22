/**
 * quay-foundations
 * Ce qui porte un quai et touche l'eau, dessiné sous sa surface : ombre portée, remous, mur de pierre ou pieux.
 */
import { fadeColor, shadeColor } from '../plazas/plaza-colors.js';
import { polygonShape } from '../plazas/plaza-geometry.js';
import type { QuayStrip, StripArea } from './quay-strip.js';
import { quayMaterial } from './quay-tones.js';

/** Longueur de l'ombre portée sur l'eau. */
const SHADOW_LENGTH = 3.4;
/** Largeur du mur visible sous le bord d'un quai de pierre, et longueur moyenne de ses pierres. */
const WALL_HEIGHT = 1.7;
const WALL_STONE_LENGTH = 6;
/** Pieux : écart le long du bord, rayon, et retrait des pieux au bout d'une jetée. */
const PILE_SPACING = 7;
const PILE_RADIUS = 1.35;
const PILE_END_INSET = 1.6;
/** Remous le long d'une jetée : écart moyen entre deux traits, et distance au pied, qui peut être sur la rive. */
const RIPPLE_SPACING = 9;
const RIPPLE_FOOT_DISTANCE = 12;

/** Ombre d'un quai ou d'une jetée sur l'eau et la rive. */
export function castQuayShadow(strip: QuayStrip) {
  const outline = strip.outlineOf([0, 0, strip.length, strip.width + (strip.isPier ? 0 : WALL_HEIGHT)]);
  strip.pen.castShadow(polygonShape(outline), SHADOW_LENGTH);
}

/** Couleur des remous : blanc, ou encre légère sur les cartes à l'encre. */
function rippleColor({ pen }: QuayStrip, opacity: number): string {
  return pen.tones.mode === 'ink' ? fadeColor(pen.tones.ink, opacity * 0.45) : fadeColor('#f4fbfc', opacity);
}

/**
 * Petits traits de remous des deux côtés d'une jetée. Un quai n'en a pas : la rive n'arrive pas toujours
 * jusqu'à son bord, et ils tomberaient sur l'herbe.
 */
export function drawPierRipples(strip: QuayStrip) {
  const { pen, width, length } = strip,
    color = rippleColor(strip, 0.75);
  for (let i = 0; RIPPLE_FOOT_DISTANCE + i * RIPPLE_SPACING < length; i++) {
    const start = RIPPLE_FOOT_DISTANCE + i * RIPPLE_SPACING + pen.jitter(3),
      across = i % 2 ? width + 2.6 + pen.random() * 1.6 : -2.4 - pen.random();
    strip.line([start, across, start + 3 + pen.random() * 3.5, across + pen.jitter(0.5)], 0.45, color);
  }
}

/** Mur de pierre sous le bord côté eau, ou au bout d'une jetée. */
export function drawQuayWall(strip: QuayStrip, color: string) {
  const { pen, length, width, isPier } = strip,
    area: StripArea = isPier
      ? [length - 0.4, 0, length + WALL_HEIGHT, width]
      : [0, width - 0.4, length, width + WALL_HEIGHT],
    wallLength = isPier ? width : length;
  strip.fillArea(area, shadeColor(strip.tone(color), -0.34));
  for (
    let along = pen.random() * WALL_STONE_LENGTH;
    along < wallLength;
    along += WALL_STONE_LENGTH * (0.7 + pen.random() * 0.6)
  )
    strip.line(
      isPier
        ? [length, along, length + WALL_HEIGHT, along]
        : [along, width, along + pen.jitter(0.4), width + WALL_HEIGHT],
      0.28,
    );
  if (isPier) strip.line([length + WALL_HEIGHT, 0, length + WALL_HEIGHT, width], 0.6);
  else strip.longLine(width + WALL_HEIGHT, 0.5);
}

/** Pieux qui portent un quai de bois, chacun avec son remous. */
export function drawPiles(strip: QuayStrip, color: string) {
  const { length, width, isPier } = strip,
    wood = shadeColor(strip.tone(color), -0.2);
  for (let along = PILE_SPACING / 2; along < length; along += PILE_SPACING) {
    drawPile(strip, along, width + 0.7, wood);
    if (isPier) drawPile(strip, along + strip.pen.jitter(0.5), -0.7, wood);
  }
  if (isPier)
    for (const across of [PILE_END_INSET, width / 2, width - PILE_END_INSET])
      drawPile(strip, length + 0.7, across, wood);
}

/** Un pieu vu du dessus. */
function drawPile(strip: QuayStrip, along: number, across: number, color: string) {
  const { pen } = strip,
    [x, y] = strip.pointAt(along, across);
  pen.drum(x, y, PILE_RADIUS, quayMaterial(color), 0.36, 1.2);
  pen.ring(x, y, 0.65, 0.18, pen.tones.hatch);
  pen.ring(x + 0.2, y + 0.2, 2.2, 0.32, rippleColor(strip, 0.75), 0.1, 2);
}
