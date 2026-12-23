/**
 * open-sea.model
 * Les modèles des glaces et du grand large de la carte du monde (icebergs, phoques, brume…), les mêmes dans tous les
 * styles de carte. Le modèle vient du nombre `v` déjà enregistré avec chaque élément : aucun champ de plus.
 */

/** Types de ces éléments, valeurs enregistrées dans les cartes. */
export type OpenSeaType = 'iceberg' | 'glacons' | 'phoques' | 'poissons' | 'varech' | 'fumerolle' | 'brume';

/** Noms des modèles. L'ordre ne doit pas changer : c'est lui que retrouve le nombre `v` des cartes enregistrées. */
export const OPEN_SEA_MODEL_NAMES: Record<OpenSeaType, string[]> = {
  iceberg: ['Grand pic', 'Table de glace', 'Arche de glace', 'Épave prise dans la glace'],
  glacons: ['Plaques à la dérive', 'Amas de blocs', 'Plaque brisée', 'Traîne de glaçons'],
  phoques: ['Mère et son petit', 'Colonie', 'Morses', 'Trou de respiration'],
  poissons: ['Banc qui file', 'Poissons volants', 'Ronde de poissons', 'Chasse des mouettes'],
  varech: ['Laminaires', 'Varech géant', "Radeau d'algues", 'Rocher à goémon'],
  fumerolle: ['Cratère qui affleure', 'Cheminées noires', 'Éruption', 'Eau bouillonnante'],
  brume: ['Nappes de brume', 'Mur de brume', 'Navire perdu', 'Brume sur les récifs'],
};

/** Vrai si un élément de ce type fait partie des glaces et du grand large. */
export const isOpenSea = (type: string): type is OpenSeaType => type in OPEN_SEA_MODEL_NAMES;

/** Rang du modèle que choisit la valeur enregistrée `v` (entre 0 et 1). */
export function openSeaModelOf(type: OpenSeaType, variantValue: number | undefined): number {
  const count = OPEN_SEA_MODEL_NAMES[type].length;
  return Math.min(count - 1, Math.floor((variantValue || 0) * count));
}

/** La valeur `v` à enregistrer pour obtenir ce modèle ; après le dernier, on revient au premier. */
export function valueOfOpenSeaModel(type: OpenSeaType, model: number): number {
  const count = OPEN_SEA_MODEL_NAMES[type].length;
  return ((model % count) + 0.5) / count;
}
