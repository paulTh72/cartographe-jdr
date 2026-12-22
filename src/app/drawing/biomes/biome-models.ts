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
