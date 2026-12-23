/**
 * seamark-assets
 * Icônes des balises, des bouées et des arches rocheuses sur la carte du monde. Chacune garde le modèle que donne son
 * nombre `v`, et le bouton « Aspect » montre les autres.
 */
import { activeMapStyle } from '../../core/render-style.js';
import type { MapItem } from '../../models/map.model.js';
import { seamarkModelOf, type SeamarkType } from '../../models/seamark.model.js';
import { DesignImages } from '../design-images.js';
import { drawSeamark } from './seamark-designs.js';

/** Icône d'une balise ou d'une arche : nom affiché, rayon (sélection, nom écrit dessous), place en hauteur et dessin. */
interface SeamarkAsset {
  n: string;
  r: number;
  /** Ce que le plus grand de ses dessins occupe au-dessus et au-dessous du centre de l'icône. */
  above: number;
  below: number;
  d(c: CanvasRenderingContext2D, item: Partial<MapItem>): void;
}

/** Taille sur la carte : unités de carte pour une unité de dessin, la même que pour les lieux habités. */
const DRAWING_SCALE = 0.37;
/** La ligne d'eau est posée à cette part du rayon sous le centre de l'icône. */
const WATERLINE_OFFSET = 0.5;
/** Cadre qui contient tous les modèles, en unités de dessin. */
const FRAME = { left: 64, right: 64, above: 78, below: 18 };
/** Images gardées : les douze modèles à deux zooms, et les vignettes. */
const MAX_IMAGES = 36;

const seamarkImages = new DesignImages(FRAME, MAX_IMAGES);

/** Fabrique une icône ; `tallest` est la hauteur de son plus grand modèle, en unités de dessin. */
function seamarkAsset(name: string, type: SeamarkType, radius: number, tallest: number): SeamarkAsset {
  const waterlineY = radius * WATERLINE_OFFSET;
  return {
    n: name,
    r: radius,
    above: tallest * DRAWING_SCALE - waterlineY,
    below: FRAME.below * DRAWING_SCALE + waterlineY,
    d(c, item) {
      const style = activeMapStyle.current,
        model = seamarkModelOf(type, item.v),
        design = {
          key: [type, model, style.id].join('/'),
          // la plume de ces dessins a sa propre suite de nombres
          seed: 0,
          draw: ({ context }: { context: CanvasRenderingContext2D }) => drawSeamark(context, style, type, model),
        };
      seamarkImages.draw(c, design, { x: 0, y: waterlineY, scale: DRAWING_SCALE, mirrored: false });
    },
  };
}

/** Les deux icônes ; leurs clés sont enregistrées dans les cartes et ne changent pas. */
export const SEAMARK_ASSETS: Record<SeamarkType, SeamarkAsset> = {
  bouee: seamarkAsset('Balise, bouée', 'bouee', 10, 69),
  arche: seamarkAsset('Arche rocheuse', 'arche', 14, 64),
};
