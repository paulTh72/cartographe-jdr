/**
 * port.model
 * Les quatre modèles de port de la carte du monde, les mêmes dans tous les styles. Le modèle vient du nombre `v` déjà
 * enregistré avec chaque élément : aucun champ de plus, et les anciennes cartes en reçoivent un aussi.
 */

/** Type d'un port, valeur enregistrée dans les cartes. */
export const PORT_TYPE = 'port';

/** Noms des modèles. L'ordre ne doit pas changer : c'est lui que retrouve le nombre `v` des cartes enregistrées. */
export const PORT_MODEL_NAMES = ['Comptoir marchand', 'Port de pêche', 'Chantier naval', 'Capitainerie'];

/** Rang du modèle que choisit la valeur enregistrée `v` (entre 0 et 1) d'un port. */
export function portModelOf(variantValue: number | undefined): number {
  const count = PORT_MODEL_NAMES.length;
  return Math.min(count - 1, Math.floor((variantValue || 0) * count));
}

/** La valeur `v` à enregistrer pour obtenir ce modèle ; après le dernier, on revient au premier. */
export function valueOfPortModel(model: number): number {
  const count = PORT_MODEL_NAMES.length;
  return ((model % count) + 0.5) / count;
}
