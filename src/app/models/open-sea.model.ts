/**
 * open-sea.model
 * Les éléments des glaces et du grand large, et les noms de leurs modèles.
 */
export type OpenSeaType = 'iceberg' | 'glacons' | 'phoques' | 'poissons' | 'varech' | 'fumerolle' | 'brume';

/** Les noms des modèles, dans l'ordre des dessins. */
export const OPEN_SEA_MODEL_NAMES: Record<OpenSeaType, string[]> = {
  iceberg: ['Grand pic', 'Table de glace', 'Arche de glace', 'Épave prise dans la glace'],
  glacons: ['Plaques à la dérive', 'Amas de blocs', 'Plaque brisée', 'Traîne de glaçons'],
  phoques: ['Mère et son petit', 'Colonie', 'Morses', 'Trou de respiration'],
  poissons: ['Banc qui file', 'Poissons volants', 'Ronde de poissons', 'Chasse des mouettes'],
  varech: ['Laminaires', 'Varech géant', 'Radeau d’algues', 'Rocher à goémon'],
  fumerolle: ['Cratère qui affleure', 'Cheminées noires', 'Éruption', 'Eau bouillonnante'],
  brume: ['Nappes de brume', 'Mur de brume', 'Navire perdu', 'Brume sur les récifs'],
};
