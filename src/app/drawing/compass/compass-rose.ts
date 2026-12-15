/**
 * compass-rose
 * La rose des vents de la carte, dessinée selon le style : trois roses fixes par style,
 * aux couleurs du cartouche du même style (voir cartouche-looks), le N dans l'écriture des titres.
 */
import { cartoucheLookFor, type CartoucheLook } from '../cartouche/cartouche-looks.js';
import { BRIGANDINE_ROSES, WATERCOLOR_ROSES } from './compass-washed.js';
import { INK_ROSES, PIRATE_ROSES } from './compass-engraved.js';
import { PAINTED_ROSES } from './compass-painted.js';

/** Dessin d'une rose, centrée sur l'origine. */
type RoseDrawing = (c: CanvasRenderingContext2D, look: CartoucheLook) => void;

/** Les roses de chaque style ; un style absent de la table prend celles de l'aquarelle. */
const ROSES_BY_STYLE: Record<string, RoseDrawing[]> = {
  aquarelle: WATERCOLOR_ROSES,
  brigandine: BRIGANDINE_ROSES,
  dnd_encre: INK_ROSES,
  dnd_atlas: PAINTED_ROSES,
  pirate: PIRATE_ROSES,
};

/** Nombre de roses proposées par style. */
export const COMPASS_ROSE_VARIANTS = 3;

/** Dessine la rose numéro `variant` (de 0 à 2) du style `styleId`, centrée sur l'origine. */
export function drawCompassRose(c: CanvasRenderingContext2D, styleId: string | undefined, variant: number) {
  const roses = ROSES_BY_STYLE[styleId || 'aquarelle'] || WATERCOLOR_ROSES;
  c.save();
  c.lineJoin = 'round';
  roses[variant % roses.length](c, cartoucheLookFor(styleId));
  c.restore();
}
