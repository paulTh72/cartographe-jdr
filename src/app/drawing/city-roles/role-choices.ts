/**
 * role-choices
 * Vocations et ports que l'on peut donner à un lieu habité.
 */

/** Vocation d'un lieu habité. */
export type CityRole = 'port' | 'fort' | 'sainte' | 'mine';

/** Vocations choisies à la main (champ `role` du lieu). */
export const ROLES: [string, string][] = [
  ['', 'Aucune'],
  ['fort', 'Place forte'],
  ['sainte', 'Cité sainte'],
  ['mine', 'Cité minière'],
];

/** Port (champ `port` du lieu) : automatique près de l'eau, ou forcé. */
export const PORT_MODES: [string, string][] = [
  ['', 'Automatique'],
  ['oui', 'Toujours'],
  ['non', 'Jamais'],
];
