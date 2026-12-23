/**
 * border-post-assets
 * Le poste-frontière, comme élément posable sur la carte du monde. Chaque exemplaire garde un des cinq modèles, choisi
 * par son nombre `v` ; le bouton « Aspect » montre les autres.
 */
import { activeMapStyle } from '../../core/render-style.js';
import { BORDER_POST_TYPE, borderPostModelOf } from '../../models/border-post.model.js';
import type { MapItem } from '../../models/map.model.js';
import { DesignImages } from '../design-images.js';
import { SettlementPen } from '../settlements/tools/settlement-pen.js';
import { shipStyleFor } from '../ships/ship-tones.js';
import { borderPostLookOf } from './border-post-looks.js';
import { BORDER_POST_DRAWINGS } from './border-post-models.js';

/** Ce qu'occupe le plus grand des dessins, en unités de dessin, autour du milieu de la route. */
const FRAME = { left: 50, right: 58, above: 88, below: 20 };
/** Images gardées : les cinq modèles à quelques zooms, dans deux ou trois styles. */
const MAX_IMAGES = 40;
/** Taille sur la carte : unités de carte pour une unité de dessin, la même que celle des lieux habités. */
const DRAWING_SCALE = 0.37;
/** Rayon de l'icône : sélection, et place du nom écrit dessous. */
const RADIUS = 11;
/** Descente du milieu de la route sous le centre de l'icône, en unités de carte. */
const FOOT_OFFSET = 4;
/** Départ de la suite de nombres fixes : il garde les détails validés sur la planche. */
const FIRST_SEED = 11;

const borderPostImages = new DesignImages(FRAME, MAX_IMAGES);

/** Le poste-frontière, à ajouter aux icônes du monde. */
export const BORDER_POST_ASSETS = {
  [BORDER_POST_TYPE]: {
    n: 'Poste-frontière',
    r: RADIUS,
    above: FRAME.above * DRAWING_SCALE - FOOT_OFFSET,
    below: FRAME.below * DRAWING_SCALE + FOOT_OFFSET,
    d(c: CanvasRenderingContext2D, item: Partial<MapItem>) {
      const model = borderPostModelOf(item?.v),
        style = activeMapStyle.current,
        seed = FIRST_SEED + model,
        design = {
          key: `${style.id}/${model}`,
          seed,
          draw: ({ context }: { context: CanvasRenderingContext2D }) =>
            BORDER_POST_DRAWINGS[model](
              new SettlementPen(context, shipStyleFor(style), seed),
              borderPostLookOf(style.id),
            ),
        };
      borderPostImages.draw(c, design, { x: 0, y: FOOT_OFFSET, scale: DRAWING_SCALE, mirrored: false });
    },
  },
};
