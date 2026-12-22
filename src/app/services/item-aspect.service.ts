/**
 * item-aspect.service
 * Le bouton « Autre aspect » d'un élément posé : une rose des vents passe à la rose suivante de son style, un lieu
 * habité à l'architecture suivante, un château, un pont, un bâtiment de métier, une grue, des caisses, une tente, un
 * cimetière, un puits, une fontaine, une statue ou des étals de plan de ville au modèle suivant. Les autres éléments
 * tirent un nouvel aspect au hasard.
 */
import { appState } from '../core/state.js';
import { nextCompassDesign } from '../drawing/compass/compass-rose.js';
import { SETTLEMENT_ASSETS } from '../drawing/settlements/settlement-assets.js';
import { nextSettlementDesign } from '../drawing/settlements/settlement-designs.js';
import { CASTLE_TYPE, castleModelOf, valueOfCastleModel } from '../models/castle.model.js';
import { BRIDGE_TYPE, cityBridgeModelOf, valueOfCityBridgeModel } from '../models/city-bridge.model.js';
import type { MapItem } from '../models/map.model.js';
import {
  isStreetFurniture,
  streetFurnitureModelOf,
  valueOfStreetFurnitureModel,
} from '../models/street-furniture.model.js';
import { isTradeHouse, tradeHouseModelOf, valueOfTradeHouseModel } from '../models/trade-house.model.js';

/** Vrai si l'élément est un lieu de la carte du monde qui a plusieurs architectures (sur un plan, une tour n'en a pas). */
function hasSettlementDesigns(item: MapItem): boolean {
  return appState.currentMap.kind === 'world' && item.t in SETTLEMENT_ASSETS;
}

/** Vrai pour un pont de plan de ville ; ceux de la carte du monde ont leurs propres sortes. */
const isCityBridge = (item: MapItem): boolean => appState.currentMap.kind === 'city' && item.t === BRIDGE_TYPE;

/** Donne un autre aspect à l'élément `item` (sans effet sur un texte). */
export function changeItemAspect(item: MapItem) {
  if (item.t === 'text') return;
  // roses et architectures sont des dessins fixes : on les fait défiler dans l'ordre pour être sûr d'en changer
  if (item.t === 'rose') item.compassDesign = nextCompassDesign(item.compassDesign);
  else if (hasSettlementDesigns(item)) item.settlementDesign = nextSettlementDesign(item, appState.currentMap.style);
  else if (item.t === CASTLE_TYPE) item.v = valueOfCastleModel(castleModelOf(item.v) + 1);
  else if (isCityBridge(item)) item.v = valueOfCityBridgeModel(cityBridgeModelOf(item.v) + 1);
  else if (isTradeHouse(item.t)) item.v = valueOfTradeHouseModel(item.t, tradeHouseModelOf(item.t, item.v) + 1);
  else if (isStreetFurniture(item.t))
    item.v = valueOfStreetFurnitureModel(item.t, streetFurnitureModelOf(item.t, item.v) + 1);
  else item.v = Math.random();
}
