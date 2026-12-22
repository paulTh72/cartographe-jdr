/**
 * monster-color.model
 * La couleur choisie pour un monstre, marin ou terrestre : les couleurs proposées et la lecture de celle enregistrée.
 */
import type { MapItem } from './map.model.js';

/** Couleurs proposées dans le panneau : couleur et libellé. */
export const MONSTER_COLOR_CHOICES: [string, string][] = [
  ['#b03a2e', 'Rouge'],
  ['#c8792f', 'Cuivre'],
  ['#d2a63c', 'Or'],
  ['#4f8a4b', 'Vert'],
  ['#3b6ea8', 'Bleu'],
  ['#7a4f97', 'Violet'],
  ['#2b2a30', 'Noir'],
  ['#eceae4', 'Blanc'],
];

const HEXADECIMAL_COLOR = /^#[0-9a-f]{6}$/i;

/** La couleur choisie pour ce monstre (« #rrggbb »), ou rien s'il garde ses couleurs d'origine. */
export function monsterColorOf(monster: Partial<MapItem>): string | undefined {
  // une carte importée peut contenir n'importe quoi, et une couleur illisible arrêterait le dessin
  return HEXADECIMAL_COLOR.test(monster.monsterColor ?? '') ? monster.monsterColor : undefined;
}
