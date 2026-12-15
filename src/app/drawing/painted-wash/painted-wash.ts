/**
 * painted-wash
 * Lavis peint des terres (style Brigandine) : il remplace l'ombrage flou du relief,
 * qui faisait de grosses taches rondes. Étapes, sur les terres seulement :
 *   1. lire le relief (relief.ts) ;
 *   2. peindre des flaques de lavis par paliers, à bord mouillé (wash-puddles.ts) ;
 *   3. poser par-dessus des touches de pinceau légères qui suivent le relief (brush-strokes.ts).
 * Tout vient de la carte et de bruits fixes : une même carte se peint toujours pareil.
 */
import { coastLines, tracePath } from '../../services/contour.service.js';
import { buildRelief } from './relief.js';
import { paintWashPuddles } from './wash-puddles.js';
import { paintBrushStrokes } from './brush-strokes.js';

/**
 * Peint le lavis dans le rectangle [gauche, haut, droite, bas] de la carte (en unités de carte),
 * à partir des hauteurs du terrain (une par case).
 */
export function paintPaintedWash(c: CanvasRenderingContext2D, heights: Float32Array, box: number[]) {
  const relief = buildRelief(heights);
  c.save();
  // les côtes ferment la terre : la mer et les lacs restent blancs
  c.beginPath();
  tracePath(c, coastLines());
  c.clip('evenodd');
  paintWashPuddles(c, relief, box);
  paintBrushStrokes(c, relief, box);
  c.restore();
}
