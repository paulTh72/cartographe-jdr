/**
 * bridge-choice.service
 * Choisit le modèle d'un pont de la carte du monde selon l'endroit, en évitant de répéter ceux que la carte a déjà.
 */
import { appState } from '../core/state.js';
import { BRIDGE_KINDS, type BridgeKind } from '../models/bridge.model.js';
import { BRIDGE_TYPE } from '../models/city-bridge.model.js';
import type { MapItem } from '../models/map.model.js';

/** Au-delà de cette longueur d'eau, c'est une grande rivière. */
const WIDE_WATER_LENGTH = 9;

/** Chaque pont du même modèle déjà sur la carte divise ses chances par ce nombre. */
const REPEAT_PENALTY = 12;

/** Ce qu'on sait de l'endroit d'un pont pour choisir son modèle. */
export interface BridgeSite {
  /** Longueur d'eau à franchir le long de la route. */
  waterLength: number;
  /** Route qui traverse la mer ou un lac (et non une rivière). */
  isStrait: boolean;
  onFootpath: boolean;
  inMountains: boolean;
  inWoodsOrCold: boolean;
  nearBigTown: boolean;
}

/** Chances de chaque modèle à un endroit ; un modèle absent n'y vient jamais. */
type KindChances = Partial<Record<BridgeKind, number>>;

/** Modèles rares, possibles partout loin des grandes villes : une surprise de temps en temps. */
const RARE_KINDS: KindChances = { ruin: 0.35, bones: 0.2 };

const FOOTPATH_KINDS: KindChances = { ...RARE_KINDS, logs: 3, trestle: 2, hanging: 1.5, humpback: 1.5 };
const MOUNTAIN_FOOTPATH_KINDS: KindChances = { ...RARE_KINDS, hanging: 5, logs: 1.5, humpback: 1 };
const WIDE_WATER_KINDS: KindChances = { ...RARE_KINDS, 'great-arches': 3, boats: 3, trestle: 1, drawbridge: 1 };
const ROAD_KINDS: KindChances = {
  ...RARE_KINDS,
  humpback: 3,
  trestle: 2.5,
  'great-arches': 2,
  roofed: 1,
  boats: 1,
  drawbridge: 0.7,
};
const WOODS_ROAD_KINDS: KindChances = { ...ROAD_KINDS, roofed: 4, logs: 1.5 };
const BIG_TOWN_KINDS: KindChances = { towers: 4, drawbridge: 3, 'great-arches': 2.5 };

/** Les modèles qui vont à cet endroit, et leurs chances. */
function kindsForSite(site: BridgeSite): KindChances {
  if (site.onFootpath) return site.inMountains ? MOUNTAIN_FOOTPATH_KINDS : FOOTPATH_KINDS;
  if (site.nearBigTown) return BIG_TOWN_KINDS;
  if (site.isStrait || site.waterLength > WIDE_WATER_LENGTH) return WIDE_WATER_KINDS;
  return site.inWoodsOrCold ? WOODS_ROAD_KINDS : ROAD_KINDS;
}

/** Le modèle du pont : `bridge.v`, déjà tiré à sa pose (aucun nouveau tirage), départage les modèles possibles. */
export function chooseBridgeKind(site: BridgeSite, bridge: MapItem): BridgeKind {
  const kindsOnMap = appState.currentMap.objs
      .filter((other) => other.t === BRIDGE_TYPE && other !== bridge)
      .map((other) => other.bridgeKind),
    siteKinds = kindsForSite(site),
    chances = BRIDGE_KINDS.filter((kind) => siteKinds[kind]).map((kind) => ({
      kind,
      weight: siteKinds[kind] / REPEAT_PENALTY ** kindsOnMap.filter((other) => other === kind).length,
    }));
  let remaining = (bridge.v || 0) * chances.reduce((sum, { weight }) => sum + weight, 0);
  for (const { kind, weight } of chances) {
    remaining -= weight;
    if (remaining < 0) return kind;
  }
  return chances[chances.length - 1].kind;
}
