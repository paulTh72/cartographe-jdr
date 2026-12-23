/**
 * mountain-amount.model
 * Quantité de montagnes du relief généré, de 1 (très rares) à 10 (partout) : la valeur de départ,
 * et les quantités proposées dans la fenêtre « Nouvelle carte ».
 */

/**
 * Quantité de départ, pour les mondes générés comme pour « Remplir le relief ».
 * À 4, les montagnes couvrent environ un dixième des terres ; à 6, près d'un tiers (moins sur des îlots).
 */
export const DEFAULT_MOUNTAIN_AMOUNT = 4;

/** Quantités proposées pour un monde généré : quantité, nom affiché et explication. */
export const MOUNTAIN_AMOUNT_CHOICES: [number, string, string][] = [
  [2, 'Montagnes rares', 'Presque que des plaines et des forêts, avec un sommet ou deux'],
  [DEFAULT_MOUNTAIN_AMOUNT, 'Quelques montagnes', 'Quelques massifs, séparés par des plaines'],
  [6, 'Beaucoup de montagnes', 'De grandes chaînes sur une bonne part des terres'],
  [8, 'Montagnes partout', 'Un pays de montagnes, avec peu de plaines'],
];
