/**
 * fog-zone-preview
 * Le contour qu'on trace pour lever (ou remettre) le brouillard dans une zone.
 */
import { appState } from '../../core/state.js';

/** Longueur des tirets et écart entre eux, en pixels à l'écran. */
const DASH_PIXELS = [7, 5];
/** Le liseré clair d'abord, puis les tirets par-dessus : ils se lisent sur toutes les cartes. */
const STROKES = [
  { color: 'rgba(255,255,255,.9)', pixels: 4, isDashed: false },
  { color: '#d9482b', pixels: 2, isDashed: true },
];

/** Dessine la zone de brouillard en cours sous le doigt, s'il y en a une. */
export function drawFogZonePreview(c: CanvasRenderingContext2D) {
  const gesture = appState.pointerGesture;
  if (gesture?.type !== 'fogzone' || !gesture.pts || gesture.pts.length < 2) return;
  const scale = appState.viewport.s;
  c.save();
  c.lineJoin = c.lineCap = 'round';
  c.beginPath();
  for (const [x, y] of gesture.pts) c.lineTo(x, y);
  c.closePath();
  for (const { color, pixels, isDashed } of STROKES) {
    c.strokeStyle = color;
    c.lineWidth = pixels / scale;
    c.setLineDash(isDashed ? DASH_PIXELS.map((length) => length / scale) : []);
    c.stroke();
  }
  c.restore();
}
