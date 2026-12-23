/**
 * seamark.model
 * Les modèles de balise, de bouée et d'arche rocheuse de la carte du monde, les mêmes dans tous les styles de carte.
 * Le modèle vient du nombre `v` déjà enregistré avec chaque élément : aucun champ de plus.
 */

/** Types de ces éléments, valeurs enregistrées dans les cartes. */
export type SeamarkType = 'bouee' | 'arche';

/** Noms des modèles. L'ordre ne doit pas changer : c'est lui que retrouve le nombre `v` des cartes enregistrées. */
export const SEAMARK_MODEL_NAMES: Record<SeamarkType, string[]> = {
  bouee: [
    'Bouée à cloche',
    'Tonneau flottant',
    'Balise à lanterne',
    'Perches de chenal',
    'Tourelle à feu',
    'Mât au crâne',
  ],
  arche: [
    'Grande arche',
    'Falaise et aiguille',
    'Double arche',
    'Arche brisée',
    'Arche runique',
    "Rocher de l'éléphant",
  ],
};
