/**
 * bridge.model
 * Les sortes de ponts de la carte du monde, et ce qui distingue un pont mis à la taille de l'eau.
 */
import { CITY_BRIDGE_LENGTH, cityBridgeSpanOf } from './city-bridge.model.js';

/**
 * Sorte d'un pont, enregistrée dans la carte (champ `bridgeKind`) : ces valeurs ne se renomment jamais.
 * Un pont sans sorte vient d'une ancienne version : il garde son ancien dessin (bois ou pierre selon `v`).
 */
export type BridgeKind =
  | 'stone-arch'
  | 'stone-arches'
  | 'wood-trestle'
  | 'covered'
  | 'fortified'
  | 'footbridge'
  | 'rope'
  | 'ford';

/** Demi-longueur et demi-largeur du cadre d'un pont, dans son axe, en unités de dessin. */
export interface BridgeFrame {
  halfLength: number;
  halfWidth: number;
}

/** Longueur du tablier d'un pont à l'échelle 1 et à `span` = 1, en unités de dessin. */
export const BRIDGE_UNIT_LENGTH = 24;

/**
 * Vrai si le pont garde sa vraie longueur à l'écran : pont étiré sur un bras de mer, ou pont mis à la taille
 * de l'eau qu'il franchit. Il ne grossit alors pas quand on dézoome, comme l'eau sous lui.
 */
export function keepsTrueLength(item: { span?: number; bridgeKind?: string }) {
  return item.span > 1 || !!item.bridgeKind;
}

/** Cadre du monde : marge au bout du tablier, et demi-largeur. Pont de ville : ses maisons et ses piles dépassent. */
const WORLD_FRAME_MARGIN = 3;
const WORLD_FRAME_HALF_WIDTH = 6;
const CITY_FRAME_HALF_WIDTH = 10;

/** Le cadre d'un pont étiré, pour le sélectionner et montrer qu'il l'est. */
export function bridgeFrameOf(bridge: { span?: number }, isCityMap: boolean): BridgeFrame {
  if (isCityMap)
    return {
      halfLength: (CITY_BRIDGE_LENGTH / 2) * cityBridgeSpanOf(bridge.span),
      halfWidth: CITY_FRAME_HALF_WIDTH,
    };
  return {
    halfLength: (BRIDGE_UNIT_LENGTH / 2) * bridge.span + WORLD_FRAME_MARGIN,
    halfWidth: WORLD_FRAME_HALF_WIDTH,
  };
}
