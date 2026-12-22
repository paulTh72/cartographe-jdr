/**
 * mountain-image
 * Recopie une montagne sur la carte depuis son image : chaque modèle n'est dessiné qu'une fois par style.
 */
import { activeMapStyle } from '../../../core/render-style.js';
import { DesignImages } from '../../design-images.js';
import { drawMountainModel, type MountainOptions } from './mountain-models.js';

/** Cadre d'un dessin : le massif le plus large et son ombre, le plus haut sommet, et l'eau d'une source au pied. */
const FRAME = { left: 86, right: 112, above: 112, below: 20 };
/** Images gardées : les modèles d'un style, enneigés ou non, à deux finesses. */
const MAX_IMAGES = 120;
/** Suite de nombres fixes de chaque modèle : celle de la planche validée par Paul. */
const FIRST_SEED = 900;
const SEEDS_PER_MODEL = 31;

const mountainImages = new DesignImages(FRAME, MAX_IMAGES);

/** Dessine le modèle `modelIndex` dans le style courant, le pied en (x, y). Jamais en miroir : la lumière vient de gauche. */
export function drawMountainImage(
  context: CanvasRenderingContext2D,
  modelIndex: number,
  options: MountainOptions,
  place: { x: number; y: number; scale: number },
) {
  const styleId = activeMapStyle.current.id;
  mountainImages.draw(
    context,
    {
      key: [styleId, modelIndex, options.snowy, options.riverShare].join('/'),
      seed: FIRST_SEED + modelIndex * SEEDS_PER_MODEL,
      draw: (pen) => drawMountainModel(pen, styleId, modelIndex, options),
    },
    { ...place, mirrored: false },
  );
}
