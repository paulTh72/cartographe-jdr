/**
 * ancient-place.model
 * Les modèles de temple et de ruines de la carte du monde, les mêmes dans tous les styles de carte.
 * Le modèle vient du nombre `v` déjà enregistré avec chaque élément : aucun champ de plus.
 */

/** Types de ces lieux, valeurs enregistrées dans les cartes. */
export type AncientPlaceType = 'temple' | 'ruine';

/** Noms des modèles. L'ordre ne doit pas changer : c'est lui que retrouve le nombre `v` des cartes enregistrées. */
export const ANCIENT_PLACE_MODEL_NAMES: Record<AncientPlaceType, string[]> = {
  temple: ['Temple à colonnes', 'Rotonde', 'Pyramide à degrés', 'Pagode', 'Grande idole'],
  ruine: ['Donjon éventré', 'Colonnes brisées', 'Abbaye', 'Aqueduc rompu', 'Colosse enseveli'],
};

/** Vrai si un élément de ce type est un temple ou des ruines. */
export const isAncientPlace = (type: string): type is AncientPlaceType => type in ANCIENT_PLACE_MODEL_NAMES;

/** Rang du modèle que choisit la valeur enregistrée `v` (entre 0 et 1). */
export function ancientPlaceModelOf(type: AncientPlaceType, variantValue: number | undefined): number {
  const count = ANCIENT_PLACE_MODEL_NAMES[type].length;
  return Math.min(count - 1, Math.floor((variantValue || 0) * count));
}

/** La valeur `v` à enregistrer pour obtenir ce modèle ; après le dernier, on revient au premier. */
export function valueOfAncientPlaceModel(type: AncientPlaceType, model: number): number {
  const count = ANCIENT_PLACE_MODEL_NAMES[type].length;
  return ((model % count) + 0.5) / count;
}
