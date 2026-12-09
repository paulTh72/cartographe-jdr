/**
 * bridge.model
 * Les sortes de ponts de la carte du monde, et ce qui distingue un pont mis à la taille de l'eau.
 */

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

/** Longueur du tablier d'un pont à l'échelle 1 et à `span` = 1, en unités de dessin. */
export const BRIDGE_UNIT_LENGTH = 24;

/**
 * Vrai si le pont garde sa vraie longueur à l'écran : pont étiré sur un bras de mer, ou pont mis à la taille
 * de l'eau qu'il franchit. Il ne grossit alors pas quand on dézoome, comme l'eau sous lui.
 */
export function keepsTrueLength(item: { span?: number; bridgeKind?: string }) {
  return item.span > 1 || !!item.bridgeKind;
}
