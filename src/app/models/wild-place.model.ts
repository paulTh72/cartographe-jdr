/**
 * wild-place.model
 * Les modèles de grotte, de mine et de campement de la carte du monde, les mêmes dans tous les styles de carte.
 * Le modèle vient du nombre `v` déjà enregistré avec chaque élément : aucun champ de plus.
 */

/** Types de ces lieux, valeurs enregistrées dans les cartes. */
export type WildPlaceType = 'grotte' | 'mine' | 'camp';

/** Noms des modèles. L'ordre ne doit pas changer : c'est lui que retrouve le nombre `v` des cartes enregistrées. */
export const WILD_PLACE_MODEL_NAMES: Record<WildPlaceType, string[]> = {
  grotte: ['Falaise', 'Rocher du crâne', 'Porte de donjon', 'Tanière', 'Cascade'],
  mine: ['Galerie boisée', 'Chevalement', 'Porte naine', 'Carrière', 'Roue à eau'],
  camp: ["Camp d'armée", 'Caravane', 'Chasseurs', 'Nomades', 'Brigands'],
};

/** Vrai si un élément de ce type est l'un de ces lieux. */
export const isWildPlace = (type: string): type is WildPlaceType => type in WILD_PLACE_MODEL_NAMES;

/** Rang du modèle que choisit la valeur enregistrée `v` (entre 0 et 1). */
export function wildPlaceModelOf(type: WildPlaceType, variantValue: number | undefined): number {
  const count = WILD_PLACE_MODEL_NAMES[type].length;
  return Math.min(count - 1, Math.floor((variantValue || 0) * count));
}

/** La valeur `v` à enregistrer pour obtenir ce modèle ; après le dernier, on revient au premier. */
export function valueOfWildPlaceModel(type: WildPlaceType, model: number): number {
  const count = WILD_PLACE_MODEL_NAMES[type].length;
  return ((model % count) + 0.5) / count;
}
