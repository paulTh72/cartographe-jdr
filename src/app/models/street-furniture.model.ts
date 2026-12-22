/**
 * street-furniture.model
 * Les modèles de puits, de fontaine, de statue et d'étals d'un plan de ville, les mêmes dans tous les styles de carte.
 * Comme pour la taverne, le modèle vient du nombre `v` déjà enregistré avec chaque élément : aucun champ de plus.
 */

/** Types de ces éléments, valeurs enregistrées dans les cartes. */
export type StreetFurnitureType = 'puits' | 'fontaine' | 'statue' | 'marche';

/** Noms des modèles. L'ordre ne doit pas changer : c'est lui que retrouve le nombre `v` des cartes enregistrées. */
export const STREET_FURNITURE_MODEL_NAMES: Record<StreetFurnitureType, string[]> = {
  puits: ['Au treuil', 'À auvent', 'À balancier', 'De rondins', 'Vieux puits moussu'],
  fontaine: ['À deux vasques', 'Aux quatre gueules', 'Au poisson', 'Abreuvoir', 'De rocaille'],
  statue: ['Chevalier', 'Cavalier', 'Mage', 'Lion'],
  marche: ['Auvents rayés', 'Parasols', 'Charrettes', 'Tentes pointues', 'Tapis'],
};

/** Vrai si un élément de ce type est l'un de ceux-là. */
export const isStreetFurniture = (type: string): type is StreetFurnitureType => type in STREET_FURNITURE_MODEL_NAMES;

/** Rang du modèle que choisit la valeur enregistrée `v` (entre 0 et 1). */
export function streetFurnitureModelOf(type: StreetFurnitureType, variantValue: number | undefined): number {
  const count = STREET_FURNITURE_MODEL_NAMES[type].length;
  return Math.min(count - 1, Math.floor((variantValue || 0) * count));
}

/** La valeur `v` à enregistrer pour obtenir ce modèle ; après le dernier, on revient au premier. */
export function valueOfStreetFurnitureModel(type: StreetFurnitureType, model: number): number {
  const count = STREET_FURNITURE_MODEL_NAMES[type].length;
  return ((model % count) + 0.5) / count;
}
