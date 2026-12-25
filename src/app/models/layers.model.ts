/**
 * layers.model
 * Calques affichables.
 */
export const LAYERS = [
  ['rivieres', 'Rivières'],
  ['routes', 'Routes, chemins, rues, remparts'],
  ['lieux', 'Lieux et bâtiments'],
  ['textes', 'Textes'],
  ['details', 'Décors peints'],
  ['quartiers', 'Quartiers (plans de ville)'],
  ['royaumes', 'Royaumes (couleurs)'],
  ['notes', 'Annotations MJ'],
  ['groupe', 'Groupe et son chemin'],
  ['brouillard', 'Brouillard (vue du MJ)'],
];

/** Calques peints dans l'image du terrain : les montrer ou les cacher oblige à la repeindre. */
export const LAYERS_PAINTED_IN_TERRAIN = ['details', 'quartiers', 'royaumes'];
