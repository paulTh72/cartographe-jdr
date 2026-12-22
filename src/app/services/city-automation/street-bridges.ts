/**
 * street-bridges
 * Les ponts automatiques d'un plan de ville : là où une rue, tracée à la main ou non, franchit une rivière ou un ravin.
 */
import { segmentIntersection } from '../../core/utils/math.util.js';
import { RAVINE } from '../../models/city-relief.model.js';
import type { MapData, MapPath } from '../../models/map.model.js';
import { bridgeRavineCrossings } from '../generators/city/city-ravine.js';
import type { CityDraft } from './city-draft.js';

/** Taille d'un pont pour une rue et une rivière d'épaisseur 1, et son emprise. */
const BRIDGE_SCALE = 1.3;
const BRIDGE_FOOTPRINT = 18;
/** Pas de pont à moins de cette distance d'un autre. */
const BRIDGE_SPACING = 24;

/** Pose dans le brouillon les ponts qui manquent sur la carte. */
export function placeMissingBridges(draft: CityDraft, cityMap: MapData) {
  const { c } = draft,
    rivers = cityMap.paths.filter((path) => path.t === 'riviere'),
    itemCountBefore = c.items.length;
  for (const street of c.paths) for (const river of rivers) bridgeCrossings(draft, street, river);
  if (c.relief?.kind === RAVINE) bridgeRavineCrossings(c, c.relief);
  const placed = cityMap.objs.filter((item) => item.t === 'pont');
  for (const bridge of c.items.splice(itemCountBefore)) {
    if (placed.some((other) => Math.hypot(other.x - bridge.x, other.y - bridge.y) < BRIDGE_SPACING)) continue;
    placed.push(bridge);
    c.items.push(bridge);
  }
}

/** Un pont à chaque endroit où la rue coupe la rivière. */
function bridgeCrossings({ c }: CityDraft, street: MapPath, river: MapPath) {
  const scale = BRIDGE_SCALE * (street.w || 1) * Math.max(1, river.w || 1);
  for (let i = 1; i < street.pts.length; i++)
    for (let j = 1; j < river.pts.length; j++) {
      const crossing = segmentIntersection(street.pts[i - 1], street.pts[i], river.pts[j - 1], river.pts[j]);
      if (crossing) c.addItem('pont', crossing.x, crossing.y, crossing.aA, scale, BRIDGE_FOOTPRINT);
    }
}
