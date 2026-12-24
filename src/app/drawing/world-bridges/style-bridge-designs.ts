/**
 * style-bridge-designs
 * Les ponts du monde que certains styles de carte dessinent à leur façon. Un style ou un modèle absent d'ici garde le
 * dessin commun à tous les styles.
 */
import type { BridgeKind } from '../../models/bridge.model.js';
import type { BridgeScene } from './bridge-scene.js';
import { buildGothicArches, buildGothicTrestle } from './gothic-bridge-designs.js';

type StyleDesigns = Partial<Record<BridgeKind, (scene: BridgeScene) => void>>;

/** Dessins propres à un style, par identifiant de style. */
export const STYLE_BRIDGE_DESIGNS: Record<string, StyleDesigns | undefined> = {
  brigandine: { 'great-arches': buildGothicArches, trestle: buildGothicTrestle },
};
