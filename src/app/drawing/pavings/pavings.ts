/**
 * pavings
 * Les neuf sols de place, six en pierre et trois en terre, chacun avec la lettre de son terrain (voir CITY_TERRAINS).
 */
import { PAVINGS } from '../../models/terrain.model.js';
import type { Point } from '../sea-waves/wave-brush.js';
import { drawCrackedEarth, drawMarketEarth, drawTroddenEarth } from './beaten-earth.js';
import { drawIrregularFlagstones, drawRiverPebbles } from './fitted-stones.js';
import { drawFanCobbles, drawHerringboneBricks, drawLozengeCheckerboard } from './patterned-stones.js';
import { type PavingArea, PavingPen } from './paving-pen.js';
import { drawRosette } from './rosette.js';
import { createMemoryCanvas } from '../../core/utils/canvas.util.js';

const DRAW_BY_PAVING: Record<string, (pen: PavingPen, area: PavingArea, center: Point) => void> = {
  [PAVINGS.irregularFlagstones]: drawIrregularFlagstones,
  [PAVINGS.fanCobbles]: drawFanCobbles,
  [PAVINGS.herringboneBricks]: drawHerringboneBricks,
  [PAVINGS.lozengeCheckerboard]: drawLozengeCheckerboard,
  [PAVINGS.rosette]: drawRosette,
  [PAVINGS.riverPebbles]: drawRiverPebbles,
  [PAVINGS.troddenEarth]: drawTroddenEarth,
  [PAVINGS.crackedEarth]: drawCrackedEarth,
  [PAVINGS.marketEarth]: drawMarketEarth,
};

/**
 * Dessine un pavage dans un rectangle du plan ; `center` est le milieu de la place (il ne sert qu'à la rosace).
 * Les milliers de traits se font sur une image à part, recopiée d'un coup : découper chacun d'eux dans le contour de
 * la place serait bien plus lent.
 */
export function drawPaving(context: CanvasRenderingContext2D, paving: string, area: PavingArea, center: Point) {
  const { a: scaleX, d: scaleY } = context.getTransform(),
    width = area.right - area.left,
    height = area.bottom - area.top,
    image = createMemoryCanvas();
  image.width = Math.ceil(width * scaleX);
  image.height = Math.ceil(height * scaleY);
  const imageContext = image.getContext('2d');
  imageContext.scale(scaleX, scaleY);
  imageContext.translate(-area.left, -area.top);
  DRAW_BY_PAVING[paving](new PavingPen(imageContext), area, center);
  context.drawImage(image, area.left, area.top, image.width / scaleX, image.height / scaleY);
}
