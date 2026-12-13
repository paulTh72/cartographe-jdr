/**
 * tundra-motifs
 * Les cinq motifs de la toundra validés par Paul : laîche couchée par le vent, linaigrette, pierres à lichens,
 * saule nain couché et amas de neige. Chacun existe en quatre variantes figées.
 */
import { createVariantRandom, VariantRandom } from '../grass/grass-brush.js';
import { drawCottonGrass, drawDwarfWillow, drawWindSedge } from './tundra-plants.js';
import { drawSnowPatch } from './tundra-snow.js';
import { drawLichenStones } from './tundra-stones.js';
import type { TundraTones } from './tundra-tones.js';

/** Les motifs de la toundra. */
export type TundraMotif = 'windSedge' | 'cottonGrass' | 'lichenStones' | 'dwarfWillow' | 'snowPatch';

/** Nombre de variantes figées de chaque motif. */
export const TUNDRA_VARIANT_COUNT = 4;
/** Graine de la première variante de chaque motif (celles de la planche validée) ; les suivantes s'en écartent de `VARIANT_SEED_STEP`. */
const MOTIF_SEEDS: Record<TundraMotif, number> = {
  windSedge: 201,
  cottonGrass: 208,
  lichenStones: 215,
  dwarfWillow: 222,
  snowPatch: 229,
};
const VARIANT_SEED_STEP = 13;

type MotifDrawing = (
  c: CanvasRenderingContext2D,
  random: VariantRandom,
  x: number,
  y: number,
  tones: TundraTones,
) => void;

const MOTIF_DRAWINGS: Record<TundraMotif, MotifDrawing> = {
  windSedge: drawWindSedge,
  cottonGrass: drawCottonGrass,
  lichenStones: drawLichenStones,
  dwarfWillow: drawDwarfWillow,
  snowPatch: drawSnowPatch,
};

/** Dessine la variante `variant` (0 à 3) du motif `motif`, pied en (x, y). */
export function drawTundraMotif(
  c: CanvasRenderingContext2D,
  motif: TundraMotif,
  variant: number,
  x: number,
  y: number,
  tones: TundraTones,
) {
  const random = createVariantRandom(MOTIF_SEEDS[motif] + variant * VARIANT_SEED_STEP);
  MOTIF_DRAWINGS[motif](c, random, x, y, tones);
}
