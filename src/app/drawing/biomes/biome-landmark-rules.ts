/**
 * biome-landmark-rules
 * Combien de modèles poser dans une zone de biome, et lesquels, selon la taille de la zone. Le sol coloré fait le
 * biome ; les modèles n'en sont que le signe. Une petite zone de désert n'a que des cactus, une grande des chaînes
 * de dunes ; une miette de biome n'a que sa couleur.
 *
 * Les tailles sont en blocs de décor (16 unités de dessin).
 */
import { BiomeLetter, CANYON, DESERT, HILLS, SAVANNA, VOLCANO } from './biome-models.js';

/** Une sorte de repère d'un biome, et les zones où il a sa place. */
export interface LandmarkRule {
  /** Modèles possibles. */
  variants: number[];
  /** Tailles de zone qui le reçoivent, en blocs : à partir de `minZone`, sous `maxZone` (sans limite par défaut). */
  minZone: number;
  maxZone?: number;
  /** Un repère pour tant de blocs de zone (toujours au moins un), sans dépasser `max`. */
  blocksPerLandmark: number;
  max: number;
  /** Taille du dessin. */
  scale: number;
  /** Place prise dans la zone, en blocs : de chaque côté du pied, et au-dessus. */
  beside: number;
  above: number;
  /** Distance vide autour du repère, en blocs. */
  clearance: number;
}

/* Une règle par ligne, de la plus importante à la plus petite : les premières choisissent leur place d'abord. */
// prettier-ignore
export const LANDMARK_RULES: Record<BiomeLetter, LandmarkRule[]> = {
  [HILLS]: [
    { variants: [1, 2], minZone: 12, blocksPerLandmark: 40, max: 5, scale: 1.25, beside: 1, above: 0, clearance: 4 },
    { variants: [0, 3], minZone: 4, blocksPerLandmark: 45, max: 5, scale: 1, beside: 0, above: 0, clearance: 4 },
  ],
  [VOLCANO]: [
    { variants: [0, 1], minZone: 9, blocksPerLandmark: 160, max: 2, scale: 1.6, beside: 1, above: 1, clearance: 5 },
    { variants: [2, 3], minZone: 45, blocksPerLandmark: 90, max: 3, scale: 1.2, beside: 1, above: 0, clearance: 4 },
    { variants: [3], minZone: 1, maxZone: 9, blocksPerLandmark: 9, max: 1, scale: 1.1, beside: 0, above: 0, clearance: 3 },
  ],
  [CANYON]: [
    { variants: [3], minZone: 24, blocksPerLandmark: 130, max: 2, scale: 1.45, beside: 1, above: 0, clearance: 5 },
    { variants: [0, 2], minZone: 10, blocksPerLandmark: 55, max: 4, scale: 1.25, beside: 1, above: 0, clearance: 4 },
    { variants: [1], minZone: 3, blocksPerLandmark: 65, max: 4, scale: 1, beside: 0, above: 0, clearance: 3.5 },
  ],
  [SAVANNA]: [
    { variants: [2], minZone: 18, blocksPerLandmark: 90, max: 3, scale: 1.2, beside: 1, above: 0, clearance: 4 },
    { variants: [0, 1], minZone: 4, blocksPerLandmark: 22, max: 8, scale: 1.1, beside: 0, above: 0, clearance: 3 },
    { variants: [3], minZone: 24, blocksPerLandmark: 60, max: 4, scale: 0.9, beside: 0, above: 0, clearance: 2.5 },
    { variants: [4], minZone: 40, blocksPerLandmark: 150, max: 2, scale: 0.9, beside: 0, above: 0, clearance: 3 },
  ],
  [DESERT]: [
    { variants: [1], minZone: 45, blocksPerLandmark: 34, max: 7, scale: 1.55, beside: 1, above: 0, clearance: 4 },
    { variants: [2], minZone: 60, blocksPerLandmark: 200, max: 1, scale: 1.1, beside: 1, above: 0, clearance: 4 },
    { variants: [0], minZone: 26, maxZone: 45, blocksPerLandmark: 45, max: 1, scale: 1.15, beside: 1, above: 0, clearance: 3 },
    { variants: [3], minZone: 60, blocksPerLandmark: 110, max: 2, scale: 1, beside: 0, above: 0, clearance: 3.5 },
    { variants: [4], minZone: 3, maxZone: 45, blocksPerLandmark: 7, max: 4, scale: 0.95, beside: 0, above: 0, clearance: 2 },
    { variants: [4], minZone: 45, blocksPerLandmark: 70, max: 3, scale: 0.95, beside: 0, above: 0, clearance: 3 },
  ],
};
