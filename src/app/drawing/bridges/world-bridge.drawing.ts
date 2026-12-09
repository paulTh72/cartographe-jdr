/**
 * world-bridge.drawing
 * Dessin d'un pont de la carte du monde selon sa sorte (voir bridge.model).
 * Un pont enregistré sans sorte garde son ancien dessin : bois ou pierre selon `v`, au moins 24 unités de long.
 */
import { BridgeKind, BRIDGE_UNIT_LENGTH } from '../../models/bridge.model.js';
import type { MapItem } from '../../models/map.model.js';
import { seedIconRandom } from '../watercolor.js';
import { drawCoveredBridge, drawFortifiedBridge } from './covered-bridges.js';
import { drawFootbridge, drawFord, drawRopeBridge } from './path-crossings.js';
import { drawStoneArchBridge, drawStoneArchesBridge, drawWoodTrestleBridge } from './road-bridges.js';

/** Ancien dessin : en dessous de cette valeur de `v`, le pont était en bois. */
const OLD_WOOD_SHARE = 0.4;

const DRAW_BY_KIND: Record<BridgeKind, (c: CanvasRenderingContext2D, angle: number, halfLength: number) => void> = {
  'stone-arch': drawStoneArchBridge,
  'stone-arches': drawStoneArchesBridge,
  'wood-trestle': drawWoodTrestleBridge,
  covered: drawCoveredBridge,
  fortified: drawFortifiedBridge,
  footbridge: drawFootbridge,
  rope: drawRopeBridge,
  ford: (c, _angle, halfLength) => drawFord(c, halfLength),
};

/** Dessine un pont du monde, déjà placé et tourné : `o.span` donne sa longueur. */
export function drawWorldBridge(c: CanvasRenderingContext2D, o: MapItem) {
  seedIconRandom(o);
  const angle = o.r || 0,
    halfLength = (BRIDGE_UNIT_LENGTH / 2) * (o.span || 1),
    drawKind = DRAW_BY_KIND[o.bridgeKind as BridgeKind];
  if (drawKind) return drawKind(c, angle, halfLength);
  const oldHalfLength = Math.max(BRIDGE_UNIT_LENGTH / 2, halfLength);
  if ((o.v || 0) < OLD_WOOD_SHARE) drawWoodTrestleBridge(c, angle, oldHalfLength);
  else drawStoneArchesBridge(c, angle, oldHalfLength, 1);
}
