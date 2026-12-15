/**
 * compass-design
 * Ce qu'est une rose des vents proposée par un style : son nom (affiché dans la mise en page) et son dessin.
 */
import type { CartoucheLook } from '../cartouche/cartouche-looks.js';

/** Une rose des vents d'un style : son nom et son dessin, centré sur l'origine. */
export interface CompassRoseDesign {
  name: string;
  draw: (c: CanvasRenderingContext2D, look: CartoucheLook) => void;
}
