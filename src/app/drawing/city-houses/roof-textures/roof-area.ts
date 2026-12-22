/**
 * roof-area
 * Le pan de toit à couvrir, dans son propre repère : u le long du faîte, v du faîte (0) vers la gouttière.
 */
import type { HousePen } from '../house-pen.js';

export interface RoofArea {
  startU: number;
  endU: number;
  /** Longueur de la pente, vue du dessus. */
  depth: number;
  /** Part d'ombre du pan, de 0 à 1. */
  shadow: number;
  /** Ton du toit. */
  tone: string;
}

/** Couvre un pan de toit de sa matière. */
export type DrawRoofTexture = (pen: HousePen, area: RoofArea) => void;
