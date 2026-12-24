/**
 * item-aspect.service
 * Les aspects d'un élément posé : la liste de ceux qu'il peut prendre (la galerie du bouton « Aspect »), et le passage
 * à un autre aspect pour toute une sélection. Une rose des vents a les roses de son style, un lieu habité ses
 * architectures, un monstre ses styles de dessin, un château, un port, un poste-frontière, un pont, un bâtiment de métier, un puits, une grotte,
 * une bouée, un iceberg ou une épave ses modèles ; les autres éléments ont des dessins tirés du nombre `v` enregistré
 * avec eux.
 */
import {
  ANCIENT_PLACE_MODEL_NAMES,
  ancientPlaceModelOf,
  type AncientPlaceType,
  isAncientPlace,
  valueOfAncientPlaceModel,
} from '../models/ancient-place.model.js';
import { appState } from '../core/state.js';
import { nextCompassDesign, ROSES_PER_STYLE } from '../drawing/compass/compass-rose.js';
import { SETTLEMENT_ASSETS } from '../drawing/settlements/settlement-assets.js';
import { nextSettlementDesign, settlementDesignsOf } from '../drawing/settlements/settlement-designs.js';
import { BRIDGE_KIND_NAMES, type BridgeKind, BRIDGE_KINDS, worldBridgeKindOf } from '../models/bridge.model.js';
import {
  BORDER_POST_MODEL_NAMES,
  BORDER_POST_TYPE,
  borderPostModelOf,
  valueOfBorderPostModel,
} from '../models/border-post.model.js';
import { CASTLE_MODEL_NAMES, CASTLE_TYPE, castleModelOf, valueOfCastleModel } from '../models/castle.model.js';
import {
  BRIDGE_TYPE,
  CITY_BRIDGE_MODEL_NAMES,
  cityBridgeModelOf,
  valueOfCityBridgeModel,
} from '../models/city-bridge.model.js';
import type { MapItem } from '../models/map.model.js';
import { isOpenSea, OPEN_SEA_MODEL_NAMES, openSeaModelOf, valueOfOpenSeaModel } from '../models/open-sea.model.js';
import { PORT_MODEL_NAMES, PORT_TYPE, portModelOf, valueOfPortModel } from '../models/port.model.js';
import { isSeaPeril, SEA_PERIL_MODEL_NAMES, seaPerilModelOf, valueOfSeaPerilModel } from '../models/sea-peril.model.js';
import { isReef, REEF_MODEL_NAMES, reefModelOf, valueOfReefModel } from '../models/reef.model.js';
import { isSeamark, SEAMARK_MODEL_NAMES, seamarkModelOf, valueOfSeamarkModel } from '../models/seamark.model.js';
import {
  isStreetFurniture,
  STREET_FURNITURE_MODEL_NAMES,
  streetFurnitureModelOf,
  valueOfStreetFurnitureModel,
} from '../models/street-furniture.model.js';
import {
  isTradeHouse,
  TRADE_HOUSE_MODEL_NAMES,
  tradeHouseModelOf,
  valueOfTradeHouseModel,
} from '../models/trade-house.model.js';
import {
  isWildPlace,
  valueOfWildPlaceModel,
  WILD_PLACE_MODEL_NAMES,
  wildPlaceModelOf,
  type WildPlaceType,
} from '../models/wild-place.model.js';
import { isMonster, monsterStyleAspects, nextMonsterStyle } from './monster-aspect.service.js';
import { spanForKind } from './bridge-fitting.service.js';

/** Vrai pour une grotte, une mine ou un campement qui montre son dessin, et non un blason tiré avec `v`. */
const showsWildPlaceModel = (type: string): type is WildPlaceType =>
  appState.currentMap.kind === 'world' && appState.currentMap.icons !== 'blason' && isWildPlace(type);

/** Vrai pour un temple ou des ruines de la carte du monde, hors blasons ; le temple des plans de ville a ses dessins. */
const showsAncientPlaceModel = (type: string): type is AncientPlaceType =>
  appState.currentMap.kind === 'world' && appState.currentMap.icons !== 'blason' && isAncientPlace(type);

/** Aspects proposés pour un élément sans modèles nommés ; plus haut, la galerie est plus longue à dessiner. */
const SAMPLED_ASPECT_COUNT = 12;

/** Les champs enregistrés qui décident de l'aspect d'un élément. */
export type ItemAspect = Pick<
  MapItem,
  'v' | 'settlementDesign' | 'compassDesign' | 'bridgeKind' | 'span' | 'monsterStyle'
>;

/** Un aspect proposé ; sans nom quand le modèle n'en a pas. */
export interface AspectChoice {
  name?: string;
  aspect: ItemAspect;
}

/**
 * Vrai si l'élément est un lieu de la carte du monde qui montre son architecture : sur un plan, une tour n'en a pas,
 * et une carte à blasons montre un écu, tiré avec `v`.
 */
function hasSettlementDesigns(item: MapItem): boolean {
  return appState.currentMap.kind === 'world' && appState.currentMap.icons !== 'blason' && item.t in SETTLEMENT_ASSETS;
}

/** Vrai pour un pont de plan de ville ; ceux de la carte du monde ont leurs propres modèles. */
const isCityBridge = (item: MapItem): boolean => appState.currentMap.kind === 'city' && item.t === BRIDGE_TYPE;
const isWorldBridge = (item: MapItem): boolean => appState.currentMap.kind === 'world' && item.t === BRIDGE_TYPE;

/** Vrai pour un poste-frontière dessiné ; sur une carte à blasons, c'est un écu tiré avec `v`. */
const isDrawnBorderPost = (item: MapItem): boolean =>
  item.t === BORDER_POST_TYPE && appState.currentMap.icons !== 'blason';

/** Le modèle de pont qui suit, dans l'ordre de la galerie. */
const nextBridgeKind = (kind: BridgeKind): BridgeKind =>
  BRIDGE_KINDS[(BRIDGE_KINDS.indexOf(kind) + 1) % BRIDGE_KINDS.length];

/** L'aspect d'un pont du monde qui prend ce modèle : un gué est plus court qu'un pont. */
const bridgeAspectOf = (bridge: MapItem, bridgeKind: BridgeKind): ItemAspect => ({
  v: bridge.v,
  bridgeKind,
  span: spanForKind(bridge, bridgeKind),
});

/** Donne un autre aspect à l'élément `item` (sans effet sur un texte). */
export function changeItemAspect(item: MapItem) {
  if (item.t === 'text') return;
  // roses et architectures sont des dessins fixes : on les fait défiler dans l'ordre pour être sûr d'en changer
  if (item.t === 'rose') item.compassDesign = nextCompassDesign(item.compassDesign);
  else if (hasSettlementDesigns(item)) item.settlementDesign = nextSettlementDesign(item, appState.currentMap.style);
  else if (isMonster(item)) item.monsterStyle = nextMonsterStyle(item);
  else if (item.t === CASTLE_TYPE) item.v = valueOfCastleModel(castleModelOf(item.v) + 1);
  else if (item.t === PORT_TYPE) item.v = valueOfPortModel(portModelOf(item.v) + 1);
  else if (isDrawnBorderPost(item)) item.v = valueOfBorderPostModel(borderPostModelOf(item.v) + 1);
  else if (isCityBridge(item)) item.v = valueOfCityBridgeModel(cityBridgeModelOf(item.v) + 1);
  else if (isWorldBridge(item)) applyItemAspect(item, bridgeAspectOf(item, nextBridgeKind(worldBridgeKindOf(item))));
  else if (isTradeHouse(item.t)) item.v = valueOfTradeHouseModel(item.t, tradeHouseModelOf(item.t, item.v) + 1);
  else if (isStreetFurniture(item.t))
    item.v = valueOfStreetFurnitureModel(item.t, streetFurnitureModelOf(item.t, item.v) + 1);
  else if (showsWildPlaceModel(item.t)) item.v = valueOfWildPlaceModel(item.t, wildPlaceModelOf(item.t, item.v) + 1);
  else if (showsAncientPlaceModel(item.t))
    item.v = valueOfAncientPlaceModel(item.t, ancientPlaceModelOf(item.t, item.v) + 1);
  else if (isSeamark(item.t)) item.v = valueOfSeamarkModel(item.t, seamarkModelOf(item.t, item.v) + 1);
  else if (isSeaPeril(item.t)) item.v = valueOfSeaPerilModel(item.t, seaPerilModelOf(item.t, item.v) + 1);
  else if (isOpenSea(item.t)) item.v = valueOfOpenSeaModel(item.t, openSeaModelOf(item.t, item.v) + 1);
  else if (isReef(item.t)) item.v = valueOfReefModel(item.t, reefModelOf(item.t, item.v) + 1);
  else item.v = Math.random();
}

/** L'aspect actuel d'un élément. */
export function aspectOf({ v, settlementDesign, compassDesign, bridgeKind, span, monsterStyle }: MapItem): ItemAspect {
  return { v, settlementDesign, compassDesign, bridgeKind, span, monsterStyle };
}

/** Donne cet aspect à l'élément `item`. */
export function applyItemAspect(item: MapItem, aspect: ItemAspect) {
  Object.assign(item, aspect);
  // un champ absent le reste : la carte enregistrée est la même qu'avant l'essai d'un autre aspect
  for (const field of Object.keys(aspect)) if (aspect[field] === undefined) delete item[field];
}

/** Les modèles nommés, dans l'ordre, avec la valeur `v` qui donne chacun. */
function namedChoices(names: string[], valueOfModel: (model: number) => number): AspectChoice[] {
  return names.map((name, model) => ({ name, aspect: { v: valueOfModel(model) } }));
}

/**
 * Tous les aspects que l'élément `item` peut prendre, dans l'ordre. Pour un élément tiré du hasard, ce sont des valeurs
 * de `v` bien réparties : plusieurs peuvent donner le même dessin.
 */
export function aspectChoicesOf(item: MapItem): AspectChoice[] {
  const { t: type } = item;
  if (type === 'text') return [];
  if (type === 'rose')
    return Array.from({ length: ROSES_PER_STYLE }, (_, compassDesign) => ({ aspect: { v: item.v, compassDesign } }));
  if (hasSettlementDesigns(item))
    return settlementDesignsOf(appState.currentMap.style).map((_, settlementDesign) => ({
      aspect: { v: item.v, settlementDesign },
    }));
  if (isMonster(item)) return monsterStyleAspects(item);
  if (type === CASTLE_TYPE) return namedChoices(CASTLE_MODEL_NAMES, valueOfCastleModel);
  if (type === PORT_TYPE) return namedChoices(PORT_MODEL_NAMES, valueOfPortModel);
  if (isDrawnBorderPost(item)) return namedChoices(BORDER_POST_MODEL_NAMES, valueOfBorderPostModel);
  if (isCityBridge(item)) return namedChoices(CITY_BRIDGE_MODEL_NAMES, valueOfCityBridgeModel);
  if (isWorldBridge(item))
    return BRIDGE_KINDS.map((bridgeKind) => ({
      name: BRIDGE_KIND_NAMES[bridgeKind],
      aspect: bridgeAspectOf(item, bridgeKind),
    }));
  if (isTradeHouse(type))
    return namedChoices(TRADE_HOUSE_MODEL_NAMES[type], (model) => valueOfTradeHouseModel(type, model));
  if (isStreetFurniture(type))
    return namedChoices(STREET_FURNITURE_MODEL_NAMES[type], (model) => valueOfStreetFurnitureModel(type, model));
  if (showsWildPlaceModel(type))
    return namedChoices(WILD_PLACE_MODEL_NAMES[type], (model) => valueOfWildPlaceModel(type, model));
  if (showsAncientPlaceModel(type))
    return namedChoices(ANCIENT_PLACE_MODEL_NAMES[type], (model) => valueOfAncientPlaceModel(type, model));
  if (isSeamark(type)) return namedChoices(SEAMARK_MODEL_NAMES[type], (model) => valueOfSeamarkModel(type, model));
  if (isSeaPeril(type)) return namedChoices(SEA_PERIL_MODEL_NAMES[type], (model) => valueOfSeaPerilModel(type, model));
  if (isOpenSea(type)) return namedChoices(OPEN_SEA_MODEL_NAMES[type], (model) => valueOfOpenSeaModel(type, model));
  if (isReef(type)) return namedChoices(REEF_MODEL_NAMES[type], (model) => valueOfReefModel(type, model));
  return Array.from({ length: SAMPLED_ASPECT_COUNT }, (_, i) => ({ aspect: { v: (i + 0.5) / SAMPLED_ASPECT_COUNT } }));
}
