/**
 * seamark.model
 * Les modèles de balise, de bouée et d'arche rocheuse de la carte du monde, les mêmes dans tous les styles de carte.
 * Le modèle vient du nombre `v` déjà enregistré avec chaque élément : aucun champ de plus.
 */

/** Types de ces éléments, valeurs enregistrées dans les cartes. */
export type SeamarkType = 'bouee' | 'arche';

/** Noms des modèles. L'ordre ne doit pas changer : c'est lui que retrouve le nombre `v` des cartes enregistrées. */
export const SEAMARK_MODEL_NAMES: Record<SeamarkType, string[]> = {
  bouee: [
    'Bouée à cloche',
    'Tonneau flottant',
    'Balise à lanterne',
    'Perches de chenal',
    'Tourelle à feu',
    'Mât au crâne',
  ],
  arche: [
    'Grande arche',
    'Falaise et aiguille',
    'Double arche',
    'Arche brisée',
    'Arche runique',
    "Rocher de l'éléphant",
  ],
};

/** Vrai si un élément de ce type est une balise, une bouée ou une arche. */
export const isSeamark = (type: string): type is SeamarkType => type in SEAMARK_MODEL_NAMES;

/** Rang du modèle que choisit la valeur enregistrée `v` (entre 0 et 1). */
export function seamarkModelOf(type: SeamarkType, variantValue: number | undefined): number {
  const count = SEAMARK_MODEL_NAMES[type].length;
  return Math.min(count - 1, Math.floor((variantValue || 0) * count));
}

/** La valeur `v` à enregistrer pour obtenir ce modèle ; après le dernier, on revient au premier. */
export function valueOfSeamarkModel(type: SeamarkType, model: number): number {
  const count = SEAMARK_MODEL_NAMES[type].length;
  return ((model % count) + 0.5) / count;
}
