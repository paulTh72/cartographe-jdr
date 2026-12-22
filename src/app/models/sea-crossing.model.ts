/**
 * sea-crossing.model
 * Les quatre modèles de traversée en bateau de la carte du monde, choisis par Paul sur la planche.
 * La clé est enregistrée dans les cartes (champ `crossingKind` d'une route maritime) : ne pas la renommer.
 * Une route maritime sans modèle, ou d'un modèle inconnu, garde l'ancien dessin : les cartes d'avant ne changent pas.
 * La génération automatique ne pose jamais de traversée : elles sont toujours tracées à la main.
 */

/** Type de tracé qui porte les traversées (clé de WORLD_PATH_TYPES). */
export const SEA_ROUTE = 'routemer';

/** Modèle d'une traversée en bateau. */
export type CrossingKind = 'dashes' | 'dots' | 'boat' | 'ripples';

/** Nom affiché de chaque modèle, dans l'ordre du panneau. */
export const CROSSING_KIND_NAMES: Record<CrossingKind, string> = {
  dashes: 'Tirets à la plume',
  dots: 'Points et ancres',
  boat: 'Barque en route',
  ripples: 'Vaguelettes',
};

/** Les modèles de traversée, dans l'ordre du panneau. */
export const CROSSING_KINDS = Object.keys(CROSSING_KIND_NAMES) as CrossingKind[];

/** Modèle d'une route maritime, ou null si le tracé garde l'ancien dessin. */
export function crossingKindOf(path: { t: string; crossingKind?: string }): CrossingKind | null {
  const kind = path.crossingKind as CrossingKind;
  return path.t === SEA_ROUTE && CROSSING_KINDS.includes(kind) ? kind : null;
}
