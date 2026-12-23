/**
 * reef.model
 * Les modèles de récif de corail et d'écueils de la carte du monde, les mêmes dans tous les styles de carte.
 * Le modèle vient du nombre `v` déjà enregistré avec chaque élément : aucun champ de plus.
 */

/** Types de ces éléments, valeurs enregistrées dans les cartes. */
export type ReefType = 'corail' | 'ecueil';

/** Noms des modèles. L'ordre ne doit pas changer : c'est lui que retrouve le nombre `v` des cartes enregistrées. */
export const REEF_MODEL_NAMES: Record<ReefType, string[]> = {
  corail: ['Jardin de coraux', 'Barrière de corail', 'Atoll'],
  ecueil: ['Écueils noirs', 'Orgues de basalte', 'Arche percée', 'Dalles à marée basse', 'Récif aux naufrages'],
};

/** Vrai si un élément de ce type est un récif ou des écueils. */
export const isReef = (type: string): type is ReefType => type in REEF_MODEL_NAMES;

/** Rang du modèle que choisit la valeur enregistrée `v` (entre 0 et 1). */
export function reefModelOf(type: ReefType, variantValue: number | undefined): number {
  const count = REEF_MODEL_NAMES[type].length;
  return Math.min(count - 1, Math.floor((variantValue || 0) * count));
}

/** La valeur `v` à enregistrer pour obtenir ce modèle ; après le dernier, on revient au premier. */
export function valueOfReefModel(type: ReefType, model: number): number {
  const count = REEF_MODEL_NAMES[type].length;
  return ((model % count) + 0.5) / count;
}
