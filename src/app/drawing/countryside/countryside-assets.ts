/**
 * countryside-assets
 * Les petits lieux de la campagne, comme éléments posables sur la carte du monde : la ferme, le moulin à vent
 * et le moulin à eau.
 * Chaque exemplaire tire une des variantes fixes avec le hasard de l'icône, pour se dessiner toujours pareil.
 */
import { iconRandom, seedIconRandom } from '../watercolor.js';
import { countrysideTonesForCurrentStyle } from './countryside-tones.js';
import { FARM_VARIANTS } from './farms.js';
import { WATERMILL_VARIANTS } from './watermills.js';
import { WINDMILL_VARIANTS } from './windmills.js';
import type { MapItem } from '../../models/map.model.js';

/** Dessine une des variantes fixes, tirée par l'icône. */
function drawOneVariant(c: CanvasRenderingContext2D, item: MapItem, variants: typeof FARM_VARIANTS) {
  seedIconRandom(item);
  variants[Math.floor(iconRandom() * variants.length)](c, countrysideTonesForCurrentStyle());
}

/** Les petits lieux, à ajouter aux icônes du monde. */
export const COUNTRYSIDE_ASSETS = {
  ferme: {
    n: 'Ferme',
    r: 9,
    d: (c: CanvasRenderingContext2D, item: MapItem) => drawOneVariant(c, item, FARM_VARIANTS),
  },
  moulinavent: {
    n: 'Moulin à vent',
    r: 10,
    d: (c: CanvasRenderingContext2D, item: MapItem) => drawOneVariant(c, item, WINDMILL_VARIANTS),
  },
  moulinaeau: {
    n: 'Moulin à eau',
    r: 10,
    d: (c: CanvasRenderingContext2D, item: MapItem) => drawOneVariant(c, item, WATERMILL_VARIANTS),
  },
};
