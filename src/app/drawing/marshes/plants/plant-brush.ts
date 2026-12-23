/**
 * plant-brush
 * Petits outils partagés par les plantes des marais : touche ovale et rides au pied des plantes d'eau.
 */
import { TAU } from '../../../core/constants.js';
import { foldLine } from '../../biomes/biome-brush.js';
import type { MarshPlantTones } from '../marsh-tones.js';

/** Dessin d'une petite plante : pied au milieu en (0, 0), en unités de décor ; `variant` va de 0 à 2. */
export type PlantDrawing = (c: CanvasRenderingContext2D, variant: number, tones: MarshPlantTones) => void;

/** Touche de pinceau ovale. */
export function drawDab(
  c: CanvasRenderingContext2D,
  [x, y, radiusX, radiusY]: [number, number, number, number],
  rotation: number,
  color: string,
) {
  c.fillStyle = color;
  c.beginPath();
  c.ellipse(x, y, radiusX, radiusY, rotation, 0, TAU);
  c.fill();
}

/** Trois rides claires au pied d'une plante d'eau, large de `width`. */
export function drawWaterRings(c: CanvasRenderingContext2D, width: number, color: string) {
  for (const [x, y, reach] of [
    [-width * 0.5, 0.9, width * 0.45],
    [width * 0.45, 1.3, width * 0.5],
    [0, 2, width * 0.4],
  ])
    foldLine(c, [x - reach, y, x, y + 0.45, x + reach, y], 0.16, color, 0.75);
}
