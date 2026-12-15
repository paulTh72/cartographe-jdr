/**
 * compass-rose
 * La rose des vents de la carte, dessinée selon le style : trois roses fixes par style,
 * aux couleurs du cartouche du même style (voir cartouche-looks), le N dans l'écriture des titres.
 * La première rose du style est celle par défaut ; la mise en page permet de choisir une des deux autres.
 */
import { cartoucheLookFor } from '../cartouche/cartouche-looks.js';
import type { CompassRoseDesign } from './compass-design.js';
import { INK_ROSES, PIRATE_ROSES } from './compass-engraved.js';
import { PAINTED_ROSES } from './compass-painted.js';
import { BRIGANDINE_ROSES, WATERCOLOR_ROSES } from './compass-washed.js';

/** Les roses de chaque style ; un style absent de la table prend celles de l'aquarelle. */
const ROSES_BY_STYLE: Record<string, CompassRoseDesign[]> = {
  aquarelle: WATERCOLOR_ROSES,
  brigandine: BRIGANDINE_ROSES,
  dnd_encre: INK_ROSES,
  dnd_atlas: PAINTED_ROSES,
  pirate: PIRATE_ROSES,
};

/** Les roses proposées par le style `styleId`, la première étant celle par défaut. */
export function compassRosesOf(styleId: string | undefined): CompassRoseDesign[] {
  return ROSES_BY_STYLE[styleId || 'aquarelle'] || WATERCOLOR_ROSES;
}

/** Dessine la rose numéro `choice` (0 : celle par défaut) du style `styleId`, centrée sur l'origine. */
export function drawCompassRose(c: CanvasRenderingContext2D, styleId: string | undefined, choice: number) {
  const roses = compassRosesOf(styleId),
    rose = roses[choice] || roses[0];
  c.save();
  c.lineJoin = 'round';
  rose.draw(c, cartoucheLookFor(styleId));
  c.restore();
}
