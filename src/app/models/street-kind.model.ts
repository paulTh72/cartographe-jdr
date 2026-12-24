/**
 * street-kind.model
 * Les six modèles de rue et les cinq modèles de ruelle des plans de ville, choisis sur la planche de #170
 * (la terre à ornières des ruelles sert aussi aux rues).
 * La clé est enregistrée dans les cartes (champ `streetKind` d'un tracé 'rue' ou 'ruelle') : ne pas la renommer.
 * Une rue sans modèle, ou d'un modèle inconnu, garde l'ancien dessin : les cartes d'avant ne changent pas.
 */

/** Modèle d'une rue. */
export type MainStreetKind = 'arched' | 'flagged' | 'cobbled' | 'brick' | 'logs' | 'rutted';
/** Modèle d'une ruelle. */
export type AlleyKind = 'rutted' | 'gutter' | 'grassy' | 'gravel' | 'planks';
export type StreetKind = MainStreetKind | AlleyKind;

/** Nom affiché de chaque modèle, pour chaque type de tracé qui en a, dans l'ordre du panneau. */
export const STREET_KIND_NAMES: Record<string, Partial<Record<StreetKind, string>>> = {
  rue: {
    arched: 'Pavés cintrés',
    flagged: 'Voie dallée',
    cobbled: 'Galets et chapes',
    brick: 'Briques en chevrons',
    logs: 'Chaussée de rondins',
    rutted: 'Terre à ornières',
  },
  ruelle: {
    rutted: 'Terre à ornières',
    gutter: 'Pavés à rigole',
    grassy: "Dalles dans l'herbe",
    gravel: 'Gravier',
    planks: 'Plancher de bois',
  },
};

/** Ce type de tracé a-t-il plusieurs modèles ? */
export const hasStreetKinds = (pathType: string) => pathType in STREET_KIND_NAMES;

/** Les modèles d'un type de tracé. */
export const streetKindsFor = (pathType: string) => Object.keys(STREET_KIND_NAMES[pathType] ?? {}) as StreetKind[];

/** Modèle d'un tracé, ou null s'il garde l'ancien dessin. */
export function streetKindOf(path: { t: string; streetKind?: string }): StreetKind | null {
  const kind = path.streetKind as StreetKind;
  return streetKindsFor(path.t).includes(kind) ? kind : null;
}
