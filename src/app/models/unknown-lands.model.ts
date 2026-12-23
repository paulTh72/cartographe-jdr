/**
 * unknown-lands.model
 * Les terres inconnues d'une carte du monde : un parchemin vierge, comme si personne n'y était encore allé.
 * Le bord entre la carte et le parchemin se choisit parmi cinq dessins, le même pour toute la carte.
 */

/** Les bords, dans l'ordre du panneau. Ces valeurs sont enregistrées dans les cartes : ne jamais les changer. */
export const UNKNOWN_LANDS_EDGES = {
  nu: 'Parchemin nu',
  pinceau: 'Peinture inachevée',
  dechire: 'Carte déchirée',
  nuages: 'Nuages de l’inconnu',
  traces: 'Tracés du cartographe',
} as const;

/** Un des cinq bords. */
export type UnknownLandsEdge = keyof typeof UNKNOWN_LANDS_EDGES;

/** Le bord d'une carte qui n'en a pas choisi. */
export const DEFAULT_UNKNOWN_LANDS_EDGE: UnknownLandsEdge = 'nu';

/** `edge` est-il l'un des cinq bords ? */
export const isUnknownLandsEdge = (edge: unknown): edge is UnknownLandsEdge =>
  typeof edge === 'string' && Object.hasOwn(UNKNOWN_LANDS_EDGES, edge);
