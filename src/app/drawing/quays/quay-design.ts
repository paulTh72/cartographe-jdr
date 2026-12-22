/**
 * quay-design
 * Ce que chaque matière de quai doit fournir pour être dessinée.
 */
import type { QuayStrip } from './quay-strip.js';

export interface QuayDesign {
  /** Teinte du mur de pierre ou des pieux, sous la surface. */
  color: string;
  /** Pierre : un mur plonge dans l'eau ; bois : des pieux. */
  isStone: boolean;
  /** Bords irréguliers (planches ou rondins inégaux) : pas de trait de contour autour de la bande. */
  hasLooseEdges?: boolean;
  /** Le revêtement, d'un bord à l'autre. */
  drawSurface: (strip: QuayStrip) => void;
  /** Ce qui est posé dessus : bittes, cordages, escalier… */
  drawFittings: (strip: QuayStrip) => void;
}
