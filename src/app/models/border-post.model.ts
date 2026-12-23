/**
 * border-post.model
 * Les modèles de poste-frontière de la carte du monde, les mêmes dans tous les styles de carte. Comme pour la taverne,
 * le modèle vient du nombre `v` déjà enregistré avec chaque élément : aucun champ de plus.
 */

/** Type du poste-frontière, valeur enregistrée dans les cartes. */
export const BORDER_POST_TYPE = 'poste';

/** Noms des modèles. L'ordre ne doit pas changer : c'est lui que retrouve le nombre `v` des cartes enregistrées. */
export const BORDER_POST_MODEL_NAMES = [
  'La barrière',
  'La porte',
  'La tour de guet',
  'Les bannières',
  'Le camp de douane',
];

/** Rang du modèle que choisit la valeur enregistrée `v` (entre 0 et 1). */
export function borderPostModelOf(variantValue: number | undefined): number {
  const count = BORDER_POST_MODEL_NAMES.length;
  return Math.min(count - 1, Math.floor((variantValue || 0) * count));
}

/** La valeur `v` à enregistrer pour obtenir ce modèle ; après le dernier, on revient au premier. */
export function valueOfBorderPostModel(model: number): number {
  const count = BORDER_POST_MODEL_NAMES.length;
  return ((model % count) + 0.5) / count;
}
