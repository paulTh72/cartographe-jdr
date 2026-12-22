/**
 * quay.model
 * Les douze matières de quai et de jetée des plans de ville, choisies par Paul sur la planche de #177.
 * La clé est enregistrée dans les cartes (champ `quayKind` d'un tracé 'quai' ou 'ponton') : ne pas la renommer.
 * Un tracé sans matière, ou d'une matière inconnue, garde l'ancien dessin : les cartes d'avant ne changent pas.
 */

/** Matière d'un quai ou d'une jetée. */
export type QuayKind =
  | 'ashlar'
  | 'limestone'
  | 'basalt'
  | 'cobble'
  | 'brick'
  | 'ruined'
  | 'oak'
  | 'weathered'
  | 'tarred'
  | 'logs'
  | 'redwood'
  | 'crib';

/** Nom affiché de chaque matière, dans l'ordre du panneau : la pierre, puis le bois. */
export const QUAY_KIND_NAMES: Record<QuayKind, string> = {
  ashlar: 'Pierre de taille',
  limestone: 'Calcaire blond',
  basalt: 'Pavés de basalte',
  cobble: 'Galets et mousse',
  brick: 'Brique',
  ruined: 'Vieux quai ébréché',
  oak: 'Planches de chêne',
  weathered: 'Bois grisé',
  tarred: 'Pin goudronné',
  logs: 'Rondins et cordes',
  redwood: 'Bois rouge',
  crib: 'Caissons de pierres',
};

export const QUAY_KINDS = Object.keys(QUAY_KIND_NAMES) as QuayKind[];

/** Types de tracés qui ont une matière de quai. */
export const QUAY_PATH_TYPES = ['quai', 'ponton'];

/** Matière d'un tracé, ou null s'il garde l'ancien dessin. */
export function quayKindOf(path: { t: string; quayKind?: string }): QuayKind | null {
  const isKnown = QUAY_PATH_TYPES.includes(path.t) && QUAY_KINDS.includes(path.quayKind as QuayKind);
  return isKnown ? (path.quayKind as QuayKind) : null;
}
