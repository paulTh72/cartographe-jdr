/**
 * bridge.model
 * Les quinze modèles de ponts de la carte du monde (onze ponts et quatre gués), leur longueur, et la reprise des ponts
 * et des gués des anciennes cartes.
 */
import { BRIDGE_TYPE, CITY_BRIDGE_LENGTH, cityBridgeSpanOf } from './city-bridge.model.js';
import type { MapData, MapItem } from './map.model.js';

/** Modèle d'un pont, enregistré dans la carte (champ `bridgeKind`) : ces valeurs ne se renomment jamais. */
export type BridgeKind =
  | 'humpback'
  | 'great-arches'
  | 'towers'
  | 'drawbridge'
  | 'ruin'
  | 'logs'
  | 'trestle'
  | 'roofed'
  | 'hanging'
  | 'boats'
  | 'bones'
  | 'stepping-stones'
  | 'slab-ford'
  | 'pebble-ford'
  | 'staked-ford';

/** Nom de chaque modèle, dans l'ordre de la galerie du bouton « Aspect ». */
export const BRIDGE_KIND_NAMES: Record<BridgeKind, string> = {
  humpback: "Dos d'âne",
  'great-arches': 'Grandes arches',
  towers: 'Pont fortifié',
  drawbridge: 'Pont-levis',
  ruin: 'Pont en ruine',
  logs: "Troncs d'arbres",
  trestle: 'Bois sur chevalets',
  roofed: 'Pont couvert',
  hanging: 'Pont suspendu',
  boats: 'Pont de bateaux',
  bones: 'Ossements de dragon',
  'stepping-stones': 'Pierres de gué',
  'slab-ford': 'Chaussée de dalles',
  'pebble-ford': 'Gué de galets',
  'staked-ford': 'Gué balisé',
};
export const BRIDGE_KINDS = Object.keys(BRIDGE_KIND_NAMES) as BridgeKind[];

/** Les gués, où l'on passe à pied au ras de l'eau. */
const FORD_KINDS: BridgeKind[] = ['stepping-stones', 'slab-ford', 'pebble-ford', 'staked-ford'];

/** Demi-longueur et demi-largeur du cadre d'un pont, dans son axe, en unités de dessin. */
export interface BridgeFrame {
  halfLength: number;
  halfWidth: number;
}

/** Longueur d'un pont du monde à l'échelle 1 et à `span` = 1 : plus court, ses tours se toucheraient. */
export const WORLD_BRIDGE_LENGTH = 22;

/** Le modèle d'un pont ; sans modèle connu (vignette de la liste des lieux), un dos d'âne. */
export const worldBridgeKindOf = ({ bridgeKind }: Partial<MapItem>): BridgeKind =>
  bridgeKind in BRIDGE_KIND_NAMES ? (bridgeKind as BridgeKind) : 'humpback';

/** Un gué peut être plus court qu'un pont : sur une rivière étroite, il déborderait trop sur les rives. */
const SHORTEST_FORD_SPAN = 0.6;

/** Le plus petit `span` d'un pont du monde, selon son modèle. */
export const shortestSpanOf = (kind: BridgeKind): number => (FORD_KINDS.includes(kind) ? SHORTEST_FORD_SPAN : 1);

/** Longueur dessinée d'un pont du monde à l'échelle 1. */
export const worldBridgeLengthOf = (bridge: Partial<MapItem>): number =>
  WORLD_BRIDGE_LENGTH * Math.max(shortestSpanOf(worldBridgeKindOf(bridge)), bridge.span || 1);

/**
 * Vrai si le pont garde sa vraie longueur à l'écran : pont de ville étiré, ou pont du monde, à la taille de l'eau
 * qu'il franchit. Il ne grossit alors pas quand on dézoome, comme l'eau sous lui.
 */
export function keepsTrueLength(item: { span?: number; bridgeKind?: string }) {
  return item.span > 1 || !!item.bridgeKind;
}

/** Cadre du monde : marge au bout du tablier, et demi-largeur. Pont de ville : ses maisons et ses piles dépassent. */
const WORLD_FRAME_MARGIN = 1.5;
const WORLD_FRAME_HALF_WIDTH = 5;
const CITY_FRAME_HALF_WIDTH = 10;

/** Le cadre d'un pont étiré, pour le sélectionner et montrer qu'il l'est. */
export function bridgeFrameOf(bridge: Partial<MapItem>, isCityMap: boolean): BridgeFrame {
  if (isCityMap)
    return {
      halfLength: (CITY_BRIDGE_LENGTH / 2) * cityBridgeSpanOf(bridge.span),
      halfWidth: CITY_FRAME_HALF_WIDTH,
    };
  return { halfLength: worldBridgeLengthOf(bridge) / 2 + WORLD_FRAME_MARGIN, halfWidth: WORLD_FRAME_HALF_WIDTH };
}

/** Avant les modèles actuels, un pont à l'échelle 1 et à `span` = 1 avait cette longueur. */
const FORMER_BRIDGE_LENGTH = 24;
/** Avant, un pont posé sur une rivière était enregistré à cette échelle ; elle vaut maintenant 1. */
const FORMER_RIVER_BRIDGE_SCALE = 0.5;
/** Sans sorte enregistrée, un pont était en bois sous cette valeur de `v`, et en pierre au-dessus. */
const FORMER_WOOD_SHARE = 0.4;
/** Un gué était un objet à part, enregistré sous ce type ; c'est maintenant un aspect des ponts. */
const FORMER_FORD_TYPE = 'gue';
/** Les modèles qui remplacent chaque ancienne sorte ; le nombre `v` du pont en choisit un. */
const REPLACEMENTS_OF_FORMER_KIND: Record<string, BridgeKind[]> = {
  'stone-arch': ['humpback', 'great-arches', 'drawbridge'],
  'stone-arches': ['great-arches', 'boats'],
  'wood-trestle': ['trestle', 'boats'],
  covered: ['roofed'],
  fortified: ['towers'],
  footbridge: ['logs', 'trestle', 'hanging'],
  rope: ['hanging'],
  ford: FORD_KINDS,
};

/** À l'ouverture d'une ancienne carte, donne un modèle à chacun de ses ponts et de ses gués, à la même place. */
export function modernizeWorldBridges(map: MapData) {
  if (map.kind !== 'world') return;
  for (const bridge of map.objs) {
    if (bridge.t === FORMER_FORD_TYPE) turnIntoBridge(bridge);
    if (bridge.t === BRIDGE_TYPE && !(bridge.bridgeKind in BRIDGE_KIND_NAMES)) modernizeBridge(bridge);
  }
}

/** Un ancien gué devient un pont, à la même taille ; son nombre `v` choisit lequel des quatre. */
function turnIntoBridge(ford: MapItem) {
  ford.t = BRIDGE_TYPE;
  ford.bridgeKind = kindAmong(FORD_KINDS, ford.v || 0);
  ford.span = 1;
}

/** Le modèle d'une liste que désigne un nombre entre 0 et 1. */
const kindAmong = (kinds: BridgeKind[], variant: number) =>
  kinds[Math.min(kinds.length - 1, Math.floor(variant * kinds.length))];

function modernizeBridge(bridge: MapItem) {
  const formerLength = FORMER_BRIDGE_LENGTH * (bridge.span || 1),
    variant = bridge.v || 0,
    formerKind = bridge.bridgeKind ?? (variant < FORMER_WOOD_SHARE ? 'wood-trestle' : 'stone-arch'),
    kinds = REPLACEMENTS_OF_FORMER_KIND[formerKind] ?? BRIDGE_KINDS,
    // un pont sans sorte était déjà enregistré à l'échelle 1
    formerScale = bridge.bridgeKind ? FORMER_RIVER_BRIDGE_SCALE : 1;
  bridge.bridgeKind = kindAmong(kinds, variant);
  bridge.s = (bridge.s || 1) / formerScale;
  bridge.span = Math.max(1, Math.round(((formerLength * formerScale) / WORLD_BRIDGE_LENGTH) * 100) / 100);
}
