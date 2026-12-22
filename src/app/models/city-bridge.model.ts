/**
 * city-bridge.model
 * Les huit modèles de pont d'un plan de ville, les mêmes dans tous les styles de carte. Le modèle vient du nombre `v`
 * déjà enregistré avec chaque élément : aucun champ de plus, et les anciennes cartes en reçoivent un aussi. Les ponts
 * de la carte du monde, du même type, ont leurs propres sortes (bridge.model).
 */

/** Type d'un pont, valeur enregistrée dans les cartes. */
export const BRIDGE_TYPE = 'pont';

/** Noms des modèles. L'ordre ne doit pas changer : c'est lui que retrouve le nombre `v` des cartes enregistrées. */
export const CITY_BRIDGE_MODEL_NAMES = [
  'Pont de bois',
  'Pont de pierre',
  'Pont habité',
  'Pont couvert',
  'Pont fortifié',
  'Pont-levis',
  'Pont de pierre délabré',
  'Pont de bois délabré',
];

/** Rang du modèle que choisit la valeur enregistrée `v` (entre 0 et 1) d'un pont. */
export function cityBridgeModelOf(variantValue: number | undefined): number {
  const count = CITY_BRIDGE_MODEL_NAMES.length;
  return Math.min(count - 1, Math.floor((variantValue || 0) * count));
}

/** La valeur `v` à enregistrer pour obtenir ce modèle ; après le dernier, on revient au premier. */
export function valueOfCityBridgeModel(model: number): number {
  const count = CITY_BRIDGE_MODEL_NAMES.length;
  return ((model % count) + 0.5) / count;
}
