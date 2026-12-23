/**
 * sea-peril-assets
 * Icônes des épaves, des tourbillons, des serpents de mer et des créatures des abysses sur la carte du monde. Chacune
 * garde le modèle que donne son nombre `v`, et le bouton « Aspect » montre les autres.
 */
import { activeMapStyle } from '../../core/render-style.js';
import type { MapItem } from '../../models/map.model.js';
import { seaPerilModelOf, type SeaPerilType } from '../../models/sea-peril.model.js';
import { DesignImages } from '../design-images.js';
import { drawSeaPeril } from './sea-peril-designs.js';

/** Icône d'un danger : nom affiché, rayon (sélection, nom écrit dessous), place prise en hauteur et dessin. */
interface SeaPerilAsset {
  n: string;
  r: number;
  /** Ce que le plus grand de ses dessins occupe au-dessus et au-dessous du centre de l'icône. */
  above: number;
  below: number;
  d(c: CanvasRenderingContext2D, item: Partial<MapItem>): void;
}

/** Taille sur la carte : unités de carte pour une unité de dessin ; un peu moins que les navires. */
const DRAWING_SCALE = 0.42;
/** La ligne d'eau est posée à cette part du rayon sous le centre de l'icône. */
const WATERLINE_OFFSET = 0.5;
/** Cadre qui contient tous les modèles, en unités de dessin. */
const FRAME = { left: 68, right: 68, above: 106, below: 22 };
/** Images gardées : les seize modèles à deux zooms, et les vignettes. */
const MAX_IMAGES = 48;

const seaPerilImages = new DesignImages(FRAME, MAX_IMAGES);

/** Fabrique une icône ; `tallest` est la hauteur de son plus grand modèle, en unités de dessin. */
function seaPerilAsset(name: string, type: SeaPerilType, radius: number, tallest: number): SeaPerilAsset {
  const waterlineY = radius * WATERLINE_OFFSET;
  return {
    n: name,
    r: radius,
    above: tallest * DRAWING_SCALE - waterlineY,
    below: FRAME.below * DRAWING_SCALE + waterlineY,
    d(c, item) {
      const style = activeMapStyle.current,
        model = seaPerilModelOf(type, item.v),
        design = {
          key: [type, model, style.id].join('/'),
          // la plume de ces dessins a sa propre suite de nombres
          seed: 0,
          draw: ({ context }: { context: CanvasRenderingContext2D }) => drawSeaPeril(context, style, type, model),
        };
      seaPerilImages.draw(c, design, { x: 0, y: waterlineY, scale: DRAWING_SCALE, mirrored: false });
    },
  };
}

/** Les quatre dangers ; leurs clés sont enregistrées dans les cartes et ne changent pas. */
export const SEA_PERIL_ASSETS: Record<SeaPerilType, SeaPerilAsset> = {
  epave: seaPerilAsset('Épave', 'epave', 18, 72),
  tourbillon: seaPerilAsset('Tourbillon', 'tourbillon', 18, 104),
  serpent: seaPerilAsset('Serpent de mer', 'serpent', 18, 88),
  tentacules: seaPerilAsset('Créature des abysses', 'tentacules', 18, 74),
};
