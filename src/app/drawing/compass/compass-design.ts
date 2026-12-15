/**
 * compass-design
 * Ce qu'est une rose des vents proposée par un style : un dessin centré sur l'origine,
 * aux couleurs du cartouche du style.
 */
import type { CartoucheLook } from '../cartouche/cartouche-looks.js';

/** Dessin d'une rose des vents, centré sur l'origine. */
export type CompassRoseDrawing = (c: CanvasRenderingContext2D, look: CartoucheLook) => void;
