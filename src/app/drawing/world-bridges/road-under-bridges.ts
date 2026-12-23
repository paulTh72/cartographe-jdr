/**
 * road-under-bridges
 * La route est peinte sur le tablier des ponts du monde : au sol, elle s'arrête donc aux deux bouts de chaque pont,
 * sinon on la verrait une seconde fois sur l'eau, sous les arches ou sous les cordes.
 */
import { worldBridgeLengthOf } from '../../models/bridge.model.js';
import { BRIDGE_TYPE } from '../../models/city-bridge.model.js';
import type { MapData, MapItem } from '../../models/map.model.js';
import { roadOnBridge } from '../../services/bridge-road.service.js';

/** La route au sol entre un peu sous chaque bout du pont, pour qu'il n'y ait pas de vide entre les deux. */
const ROAD_UNDER_END = 1;
/** Demi-largeur effacée : une route et son bas-côté, même un peu de biais. */
const HIDDEN_HALF_WIDTH = 3;

/** Toute la carte sauf le dessous des ponts où passe une route ; null s'il n'y en a pas. */
export function groundOutsideBridges(map: MapData, mapWidth: number, mapHeight: number): Path2D | null {
  if (map.kind !== 'world') return null;
  const bridges = map.objs.filter((item) => item.t === BRIDGE_TYPE && roadOnBridge(item));
  if (!bridges.length) return null;
  const ground = new Path2D();
  ground.rect(0, 0, mapWidth, mapHeight);
  for (const bridge of bridges) addFootprint(ground, bridge);
  return ground;
}

/** Ajoute le rectangle caché par un pont, dans l'axe de la route. */
function addFootprint(ground: Path2D, bridge: MapItem) {
  const scale = bridge.s || 1,
    halfLength = (worldBridgeLengthOf(bridge) / 2) * scale - ROAD_UNDER_END,
    halfWidth = HIDDEN_HALF_WIDTH * scale,
    footprint = new Path2D();
  footprint.rect(-halfLength, -halfWidth, halfLength * 2, halfWidth * 2);
  ground.addPath(footprint, new DOMMatrix().translate(bridge.x, bridge.y).rotate(((bridge.r || 0) * 180) / Math.PI));
}
