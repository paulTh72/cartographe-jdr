/**
 * slow-buttons
 * Boutons du panneau qui recalculent ou repeignent toute la carte, et ce que dit l'écran de chargement pendant ce temps.
 */

/** Terres, relief et mer d'une carte du monde. */
const TERRAIN_MESSAGES: Record<string, string> = {
  rough: 'Découpage des côtes…',
  smooth: 'Adoucissement des côtes…',
  gshape: 'Création des terres…',
  clear: 'Mise en mer…',
  auto: 'Génération du relief…',
  shallow: 'Tirage des hauts-fonds…',
  depths: 'Tirage des profondeurs…',
  relief: 'Changement du relief…',
};

/** Rivières, routes, lieux et royaumes. */
const NETWORK_MESSAGES: Record<string, string> = {
  rivers: 'Génération des rivières…',
  clearriv: 'Effacement des rivières…',
  autoroads: 'Génération des routes…',
  clearauto: 'Effacement des routes…',
  autopont: 'Pose des ponts…',
  autoposte: 'Pose des postes-frontières…',
  autosettle: 'Génération des lieux…',
  clearsettle: 'Effacement des lieux…',
  'o-fields': 'Ajout des champs…',
  'o-roads': 'Tracé de la route…',
  realmgen: 'Génération des royaumes…',
  realmclear: 'Effacement des royaumes…',
  rborders: 'Tracé des frontières…',
  rdel: 'Suppression du royaume…',
};

/** Étapes d'un plan de ville. */
const CITY_MESSAGES: Record<string, string> = {
  cityground: 'Génération du terrain…',
  clearcityground: 'Effacement du terrain…',
  citystreets: 'Génération des rues…',
  clearcitystreets: 'Effacement des rues…',
  citydistricts: 'Génération des quartiers…',
  clearcitydistricts: 'Effacement des quartiers…',
  citybuildings: 'Génération des bâtiments…',
  clearcitybuildings: 'Effacement des bâtiments…',
};

const SLOW_BUTTON_MESSAGES: Record<string, string> = { ...TERRAIN_MESSAGES, ...NETWORK_MESSAGES, ...CITY_MESSAGES };

/** Ce que dit l'écran de chargement pour ce bouton, ou undefined si le bouton répond tout de suite. */
export const slowButtonMessage = (buttonName: string): string | undefined => SLOW_BUTTON_MESSAGES[buttonName];
