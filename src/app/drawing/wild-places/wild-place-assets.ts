/**
 * wild-place-assets
 * Icônes des grottes, des mines et des campements sur la carte du monde. Chaque lieu garde le modèle que donne son
 * nombre `v`, et le bouton « Aspect » montre les autres.
 */
import { activeMapStyle } from '../../core/render-style.js';
import type { MapItem } from '../../models/map.model.js';
import { type WildPlaceType, wildPlaceModelOf } from '../../models/wild-place.model.js';
import { DesignImages } from '../design-images.js';
import { drawWildPlace } from './wild-place-designs.js';

/** Icône d'un lieu : nom affiché, rayon (sélection, nom écrit dessous), place prise en hauteur et dessin. */
interface WildPlaceAsset {
  n: string;
  r: number;
  /** Ce que le plus grand de ses dessins occupe au-dessus et au-dessous du centre de l'icône. */
  above: number;
  below: number;
  d(c: CanvasRenderingContext2D, item: Partial<MapItem>): void;
}

/** Taille sur la carte : unités de carte pour une unité de dessin, la même que pour les lieux habités. */
const DRAWING_SCALE = 0.37;
/** Le pied du dessin est posé à cette part du rayon sous le centre de l'icône. */
const FOOT_OFFSET = 0.5;
/** Cadre qui contient tous les modèles, en unités de dessin. */
const FRAME = { left: 58, right: 58, above: 78, below: 20 };
/** Images gardées : les quinze modèles à deux zooms, et les vignettes. */
const MAX_IMAGES = 45;

const wildPlaceImages = new DesignImages(FRAME, MAX_IMAGES);

/** Fabrique l'icône d'un lieu ; `tallest` est la hauteur de son plus grand modèle, en unités de dessin. */
function wildPlaceAsset(name: string, type: WildPlaceType, radius: number, tallest: number): WildPlaceAsset {
  const footY = radius * FOOT_OFFSET;
  return {
    n: name,
    r: radius,
    above: tallest * DRAWING_SCALE - footY,
    below: FRAME.below * DRAWING_SCALE + footY,
    d(c, item) {
      const style = activeMapStyle.current,
        model = wildPlaceModelOf(type, item.v),
        design = {
          key: [type, model, style.id].join('/'),
          // la plume de ces lieux a sa propre suite de nombres
          seed: 0,
          draw: ({ context }: { context: CanvasRenderingContext2D }) => drawWildPlace(context, style, type, model),
        };
      wildPlaceImages.draw(c, design, { x: 0, y: footY, scale: DRAWING_SCALE, mirrored: false });
    },
  };
}

/** Les trois lieux ; leurs clés sont enregistrées dans les cartes et ne changent pas. */
export const WILD_PLACE_ASSETS: Record<WildPlaceType, WildPlaceAsset> = {
  grotte: wildPlaceAsset('Grotte, donjon', 'grotte', 13, 64),
  mine: wildPlaceAsset('Mine', 'mine', 14, 66),
  camp: wildPlaceAsset('Campement', 'camp', 14, 78),
};
