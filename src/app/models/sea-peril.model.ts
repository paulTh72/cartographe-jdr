/**
 * sea-peril.model
 * Les modèles d'épave, de tourbillon, de serpent de mer et de créature des abysses de la carte du monde, les mêmes
 * dans tous les styles de carte. Le modèle vient du nombre `v` déjà enregistré avec chaque élément : aucun champ de plus.
 */

/** Types de ces dangers, valeurs enregistrées dans les cartes. */
export type SeaPerilType = 'epave' | 'tourbillon' | 'serpent' | 'tentacules';

/** Noms des modèles. L'ordre ne doit pas changer : c'est lui que retrouve le nombre `v` des cartes enregistrées. */
export const SEA_PERIL_MODEL_NAMES: Record<SeaPerilType, string[]> = {
  epave: ['Proue dressée', 'Carcasse échouée', 'Mâts engloutis', 'Navire brisé'],
  tourbillon: ['Grand gouffre', 'Avaleur de navires', 'Gueule de Charybde', 'Trombe marine'],
  serpent: ['Anneaux', 'Cou dressé', 'Hydre', 'Gardien du rocher'],
  tentacules: ['Tentacules', 'Broyeur de navires', 'Tête de kraken', 'Baudroie géante'],
};

/** Vrai si un élément de ce type est l'un de ces dangers. */
export const isSeaPeril = (type: string): type is SeaPerilType => type in SEA_PERIL_MODEL_NAMES;

/** Rang du modèle que choisit la valeur enregistrée `v` (entre 0 et 1). */
export function seaPerilModelOf(type: SeaPerilType, variantValue: number | undefined): number {
  const count = SEA_PERIL_MODEL_NAMES[type].length;
  return Math.min(count - 1, Math.floor((variantValue || 0) * count));
}

/** La valeur `v` à enregistrer pour obtenir ce modèle ; après le dernier, on revient au premier. */
export function valueOfSeaPerilModel(type: SeaPerilType, model: number): number {
  const count = SEA_PERIL_MODEL_NAMES[type].length;
  return ((model % count) + 0.5) / count;
}
