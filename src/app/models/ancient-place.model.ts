/**
 * ancient-place.model
 * Les modèles de temple et de ruines de la carte du monde, les mêmes dans tous les styles de carte.
 * Le modèle vient du nombre `v` déjà enregistré avec chaque élément : aucun champ de plus.
 */

/** Types de ces lieux, valeurs enregistrées dans les cartes. */
export type AncientPlaceType = 'temple' | 'ruine';

/** Noms des modèles. L'ordre ne doit pas changer : c'est lui que retrouve le nombre `v` des cartes enregistrées. */
export const ANCIENT_PLACE_MODEL_NAMES: Record<AncientPlaceType, string[]> = {
  temple: ['Temple à colonnes', 'Rotonde', 'Pyramide à degrés', 'Pagode', 'Grande idole'],
  ruine: ['Donjon éventré', 'Colonnes brisées', 'Abbaye', 'Aqueduc rompu', 'Colosse enseveli'],
};
