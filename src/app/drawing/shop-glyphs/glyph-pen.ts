/**
 * glyph-pen
 * Couleurs et traits communs aux pictogrammes des enseignes.
 */

/** Couleur claire des pictogrammes, et leur contour. */
export const GLYPH = '#f6ecd2';
export const GLYPH_LINE = 'rgba(40,28,20,.85)';

/** Remplit le chemin courant en clair cerné de sombre. */
export function fillGlyph(c: CanvasRenderingContext2D, fillColor = GLYPH) {
  c.fillStyle = fillColor;
  c.fill();
  c.strokeStyle = GLYPH_LINE;
  c.lineWidth = 0.6;
  c.stroke();
}

/** Trait clair épais cerné de sombre (pour les formes en ligne). */
export function strokeGlyph(c: CanvasRenderingContext2D, width: number, lineColor = GLYPH) {
  c.strokeStyle = GLYPH_LINE;
  c.lineWidth = width + 1.1;
  c.stroke();
  c.strokeStyle = lineColor;
  c.lineWidth = width;
  c.stroke();
}
