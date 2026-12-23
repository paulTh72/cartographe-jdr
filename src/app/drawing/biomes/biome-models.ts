/**
 * biome-models
 * Les biomes qui ont leurs propres modèles (collines, volcans, canyons, savane, déserts) : quelle fonction dessine
 * chaque modèle, avec quelle encre.
 */
import { CANYON_INK, drawCanyon } from './canyons.js';
import { DESERT_INK, drawDesert } from './deserts.js';
import { HILL_INK, drawHill } from './hills.js';
import { SAVANNA_INK, drawSavanna } from './savanna.js';
import { VOLCANO_INK, drawVolcano } from './volcanoes.js';
import { BiomePalette, biomePaletteFor } from './biome-tones.js';

/** Lettres des biomes dans les cartes enregistrées : ne jamais les changer. */
export const HILLS = 'h';
export const VOLCANO = 'v';
export const CANYON = 'k';
export const SAVANNA = 's';
export const DESERT = 'd';

/** Lettre d'un biome qui a ses modèles. */
export type BiomeLetter = typeof HILLS | typeof VOLCANO | typeof CANYON | typeof SAVANNA | typeof DESERT;

type ModelDrawing = (c: CanvasRenderingContext2D, variant: number, palette: BiomePalette) => void;

const MODEL_DRAWINGS: Record<BiomeLetter, { draw: ModelDrawing; ink: string }> = {
  [HILLS]: { draw: drawHill, ink: HILL_INK },
  [VOLCANO]: { draw: drawVolcano, ink: VOLCANO_INK },
  [CANYON]: { draw: drawCanyon, ink: CANYON_INK },
  [SAVANNA]: { draw: drawSavanna, ink: SAVANNA_INK },
  [DESERT]: { draw: drawDesert, ink: DESERT_INK },
};

/** Place que prend chaque modèle à la taille 1, en unités de dessin : [demi-largeur, hauteur], fumée des volcans comprise. */
export const BIOME_MODEL_SIZES: Record<BiomeLetter, [number, number][]> = {
  // prettier-ignore
  [HILLS]: [[18, 9], [17, 11], [18, 11], [17, 9]],
  // prettier-ignore
  [VOLCANO]: [[15, 29], [17, 17], [16, 14], [12, 26]],
  // prettier-ignore
  [CANYON]: [[15, 12], [13, 16], [13, 14], [16, 14]],
  // acacias, baobab, hautes herbes, termitière
  // prettier-ignore
  [SAVANNA]: [[11, 16], [11, 17], [11, 17], [10, 11], [7, 11]],
  // prettier-ignore
  [DESERT]: [[16, 8], [16, 9], [12, 17], [10, 11], [8, 11]],
};

/** Le terrain a-t-il ses propres modèles ? */
export function isModeledBiome(terrain: string): terrain is BiomeLetter {
  return Object.hasOwn(MODEL_DRAWINGS, terrain);
}

/** Dessine le modèle `variant` du biome, pied au milieu en (x, y), à la taille `scale`, retourné ou non. */
export function drawBiomeModel(
  c: CanvasRenderingContext2D,
  biome: BiomeLetter,
  model: { variant: number; x: number; y: number; scale: number; mirrored: boolean },
) {
  const { draw, ink } = MODEL_DRAWINGS[biome];
  c.save();
  c.translate(model.x, model.y);
  c.scale(model.mirrored ? -model.scale : model.scale, model.scale);
  draw(c, model.variant, biomePaletteFor(biome, ink));
  c.restore();
}
