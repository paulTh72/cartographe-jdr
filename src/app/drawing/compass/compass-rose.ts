/**
 * compass-rose
 * La rose des vents de la carte, dessinée selon le style : trois roses fixes par style,
 * aux couleurs du cartouche du même style (voir cartouche-looks), le N dans l'écriture des titres.
 * La première rose du style est celle par défaut ; le bouton « Aspect » montre les trois.
 */
import { cartoucheLookFor } from '../cartouche/cartouche-looks.js';
import type { CompassRoseDrawing } from './compass-design.js';
import { INK_ROSES, PIRATE_ROSES } from './compass-engraved.js';
import { PAINTED_ROSES } from './compass-painted.js';
import { BRIGANDINE_ROSES, WATERCOLOR_ROSES } from './compass-washed.js';

/** Les roses de chaque style ; un style absent de la table prend celles de l'aquarelle. */
const ROSES_BY_STYLE: Record<string, CompassRoseDrawing[]> = {
  aquarelle: WATERCOLOR_ROSES,
  brigandine: BRIGANDINE_ROSES,
  dnd_encre: INK_ROSES,
  dnd_atlas: PAINTED_ROSES,
  pirate: PIRATE_ROSES,
};

/** Nombre de roses proposées par chaque style. */
export const ROSES_PER_STYLE = 3;

/** Numéro de la rose qui suit `design` (0 : celle par défaut), en revenant à la première après la dernière. */
export function nextCompassDesign(design: number | undefined): number {
  return ((design || 0) + 1) % ROSES_PER_STYLE;
}

/** Dessine la rose numéro `design` (0 : celle par défaut) du style `styleId`, centrée sur l'origine. */
export function drawCompassRose(c: CanvasRenderingContext2D, styleId: string | undefined, design: number) {
  const roses = ROSES_BY_STYLE[styleId || 'aquarelle'] || WATERCOLOR_ROSES;
  c.save();
  c.lineJoin = 'round';
  (roses[design] || roses[0])(c, cartoucheLookFor(styleId));
  c.restore();
}
