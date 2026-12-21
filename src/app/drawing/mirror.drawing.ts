/**
 * mirror.drawing
 * Mode miroir des éléments posés : le dessin de l'icône est retourné de gauche à droite.
 * Seul le dessin propre de l'élément est retourné : le port, l'enseigne d'un commerce ou le drapeau
 * sont dessinés à part, pour rester du bon côté de l'eau et lisibles.
 */
import type { MapItem } from '../models/map.model.js';

/** Éléments qui ne se retournent pas : un texte et une rose des vents deviendraient illisibles ou faux. */
const UNMIRRORABLE_TYPES = new Set(['text', 'rose']);

/** Dit si l'élément peut passer en mode miroir. */
export function canBeMirrored(item: MapItem): boolean {
  return !UNMIRRORABLE_TYPES.has(item.t);
}

/** Dessine l'icône d'un élément, retournée de gauche à droite s'il est en mode miroir. */
export function drawItemIcon(context: CanvasRenderingContext2D, item: MapItem, drawIcon: () => void) {
  if (!item.mirrored || !canBeMirrored(item)) {
    drawIcon();
    return;
  }
  context.save();
  // le repère est déjà tourné : le retournement suit l'axe de l'élément, pas celui de la carte
  context.scale(-1, 1);
  drawIcon();
  context.restore();
}
