/**
 * lighthouse-assets
 * Le phare, comme élément posable sur la carte du monde. Il suit l'endroit où il est posé : dessin de mer si son
 * pied est dans l'eau, dessin terrestre sinon. Il change donc tout seul quand on le déplace.
 * Chaque exemplaire tire une des variantes fixes avec le hasard de l'icône, pour se dessiner toujours pareil.
 */
import { appState } from '../../core/state.js';
import type { MapItem } from '../../models/map.model.js';
import { isWater } from '../../models/terrain.model.js';
import { iconRandom, seedIconRandom } from '../watercolor.js';
import { LAND_LIGHTHOUSE_VARIANTS } from './land-lighthouses.js';
import { lighthouseTonesForCurrentStyle } from './lighthouse-brush.js';
import { SEA_LIGHTHOUSE_VARIANTS } from './sea-lighthouses.js';

/** Hauteur du pied de la tour sous le centre de l'icône : c'est lui qui dit si le phare est dans l'eau. */
const FOOT_OFFSET = 7;

/** Le pied du phare est-il dans l'eau ? Sans position (vignette de la palette), on montre un phare de mer. */
function standsInWater(item: MapItem): boolean {
  const { currentMap, cellSize } = appState;
  if (!currentMap || item.x === undefined) return true;
  const footY = item.y + FOOT_OFFSET * (item.s || 1),
    column = Math.floor(item.x / cellSize),
    row = Math.floor(footY / cellSize);
  // au-delà du bord de la carte, la mer continue
  if (column < 0 || row < 0 || column >= currentMap.w || row >= currentMap.h) return true;
  return isWater(currentMap.cells[row * currentMap.w + column]);
}

/** Le phare, à ajouter aux icônes du monde. */
export const LIGHTHOUSE_ASSETS = {
  phare: {
    n: 'Phare',
    r: 12,
    d(c: CanvasRenderingContext2D, item: MapItem) {
      const variants = standsInWater(item) ? SEA_LIGHTHOUSE_VARIANTS : LAND_LIGHTHOUSE_VARIANTS;
      seedIconRandom(item);
      variants[Math.floor(iconRandom() * variants.length)](c, lighthouseTonesForCurrentStyle());
    },
  },
};
