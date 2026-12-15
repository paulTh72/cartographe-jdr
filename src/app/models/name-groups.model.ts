/**
 * name-groups.model
 * Familles de noms qu'on peut afficher ou masquer d'un coup sur la carte du monde (bouton « Noms ») :
 * mers et golfes, fleuves, forêts, montagnes, royaumes, villes, autres lieux.
 * Le choix est enregistré avec la carte (`lay.hiddenNames`) et vaut aussi à l'export et à l'impression.
 */

/** Une famille de noms. Valeur enregistrée dans les cartes (`lay.hiddenNames`) : ne pas renommer. */
export type NameGroup = 'waters' | 'rivers' | 'forests' | 'mountains' | 'realms' | 'towns' | 'landmarks';

/** Les familles, dans l'ordre de la fenêtre, avec le texte de leur case. */
export const NAME_GROUP_TITLES: [NameGroup, string][] = [
  ['waters', 'Mers, golfes et détroits'],
  ['rivers', 'Fleuves et rivières'],
  ['forests', 'Forêts'],
  ['mountains', 'Montagnes, pics et volcans'],
  ['realms', 'Royaumes'],
  ['towns', 'Villes et villages'],
  ['landmarks', 'Autres lieux (châteaux, ruines, temples…)'],
];
