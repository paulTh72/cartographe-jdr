/**
 * item-aspect.service
 * Le bouton « Autre aspect » d'un élément posé : une rose des vents passe à la rose suivante
 * de son style, les autres éléments tirent un nouvel aspect au hasard.
 */
import { nextCompassDesign } from '../drawing/compass/compass-rose.js';
import type { MapItem } from '../models/map.model.js';

/** Donne un autre aspect à l'élément `item` (sans effet sur un texte). */
export function changeItemAspect(item: MapItem) {
  if (item.t === 'text') return;
  // une rose a trois dessins fixes : on les fait défiler dans l'ordre pour être sûr d'en changer
  if (item.t === 'rose') item.compassDesign = nextCompassDesign(item.compassDesign);
  else item.v = Math.random();
}
