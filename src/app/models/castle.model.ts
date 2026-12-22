/**
 * castle.model
 * Les quinze modèles de château d'un plan de ville, les mêmes dans tous les styles de carte. Le modèle vient du nombre
 * `v` déjà enregistré avec chaque élément : aucun champ de plus, et les anciennes cartes en reçoivent un aussi.
 */

/** Type d'un château, valeur enregistrée dans les cartes. */
export const CASTLE_TYPE = 'chateau';

/** Noms des modèles. L'ordre ne doit pas changer : c'est lui que retrouve le nombre `v` des cartes enregistrées. */
export const CASTLE_MODEL_NAMES = [
  'Château dans ses douves',
  'Vieux donjon rond',
  'Palais et jardins',
  'Donjon carré',
  'Double enceinte',
  'Forteresse en triangle',
  'Motte et basse-cour',
  'Vieille forteresse',
  'Nid d’aigle',
  'Château aux flèches',
  'Citadelle à six tours',
  'Palais au dôme',
  'Fort en étoile',
  'Batterie en demi-lune',
  'Repaire des forbans',
];

/** Rang du modèle que choisit la valeur enregistrée `v` (entre 0 et 1) d'un château. */
export function castleModelOf(variantValue: number | undefined): number {
  const count = CASTLE_MODEL_NAMES.length;
  return Math.min(count - 1, Math.floor((variantValue || 0) * count));
}

/** La valeur `v` à enregistrer pour obtenir ce modèle ; après le dernier, on revient au premier. */
export function valueOfCastleModel(model: number): number {
  const count = CASTLE_MODEL_NAMES.length;
  return ((model % count) + 0.5) / count;
}
