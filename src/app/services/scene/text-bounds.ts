/**
 * text-bounds
 * Place que prend un texte sur la carte.
 */
import { appState } from '../../core/state.js';
import { fontFor } from '../../drawing/text.drawing.js';

/** Largeur et hauteur d'un texte posé sur la carte. */
export function textBounds(o) {
  appState.canvasCtx.save();
  appState.canvasCtx.font = fontFor(o);
  const w =
    appState.canvasCtx.measureText(o.text || '').width * (o.font === 'titre' ? 1.12 : 1) +
    (o.text || '').length * o.size * (o.font === 'titre' ? 0 : o.letterSpacing || 0);
  appState.canvasCtx.restore();
  return { w, h: o.size };
}
