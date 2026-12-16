/**
 * city-relief
 * Peint le relief d'un plan de ville sur le canevas du terrain, sous les rues et les maisons :
 * d'abord l'ombrage et les courbes de niveau, puis la paroi de la falaise ou le ravin.
 * Le canevas est déjà découpé à la zone redessinée : la paroi et le ravin se redessinent à l'identique.
 */
import { appState } from '../../core/state.js';
import { CLIFF, RAVINE } from '../../models/city-relief.model.js';
import { cliffLowSide } from '../../services/city-relief/relief-geometry.js';
import type { Point } from '../sea-waves/wave-brush.js';
import { drawCliffFace } from './cliff-face.js';
import { drawRavine } from './ravine.js';
import { cityReliefPalette } from './relief-palette.js';
import { paintReliefShading } from './relief-shading.js';

/** Graines fixes des dessins de la paroi et du ravin (le dessin ne doit pas changer d'un rendu à l'autre). */
const CLIFF_DRAWING_SEED = 7;
const RAVINE_DRAWING_SEED = 11;

/** Peint le relief du plan sur les cases x0..x1, y0..y1 du canevas du terrain. */
export function paintCityRelief(context: CanvasRenderingContext2D, x0: number, y0: number, x1: number, y1: number) {
  const relief = appState.currentMap.cityRelief;
  if (!relief) return;
  paintReliefShading(context, x0, y0, x1, y1);
  const line = relief.line.map(([x, y]): Point => [x, y]);
  if (relief.kind === CLIFF)
    drawCliffFace(context, line, relief.size, CLIFF_DRAWING_SEED, cityReliefPalette(), cliffLowSide(relief));
  if (relief.kind === RAVINE) drawRavine(context, line, relief.size, RAVINE_DRAWING_SEED, cityReliefPalette());
}
