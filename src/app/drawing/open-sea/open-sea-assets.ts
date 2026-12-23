/**
 * open-sea-assets
 * Icônes des glaces et du grand large sur la carte du monde. Chacune garde le modèle que donne son nombre `v`, et le
 * bouton « Aspect » montre les autres.
 */
import { activeMapStyle } from '../../core/render-style.js';
import type { MapItem } from '../../models/map.model.js';
import { openSeaModelOf, type OpenSeaType } from '../../models/open-sea.model.js';
import { DesignImages } from '../design-images.js';
import { drawOpenSea } from './open-sea-designs.js';

/** Icône du grand large : nom affiché, rayon (sélection, nom écrit dessous), place prise en hauteur et dessin. */
interface OpenSeaAsset {
  n: string;
  r: number;
  /** Ce que le plus grand de ses dessins occupe au-dessus et au-dessous du centre de l'icône. */
  above: number;
  below: number;
  d(c: CanvasRenderingContext2D, item: Partial<MapItem>): void;
}

/** Taille sur la carte : unités de carte pour une unité de dessin, la même que pour les lieux habités. */
const DRAWING_SCALE = 0.37;
/** Rayon de toutes ces icônes, et part de ce rayon où passe la ligne d'eau, sous leur centre. */
const RADIUS = 14;
const WATERLINE_OFFSET = 0.5;
/** Cadre qui contient tous les modèles, en unités de dessin. */
const FRAME = { left: 70, right: 70, above: 76, below: 30 };
/** Images gardées : les vingt-huit modèles à deux zooms, et les vignettes. */
const MAX_IMAGES = 84;

const openSeaImages = new DesignImages(FRAME, MAX_IMAGES);

/** Fabrique une icône ; `tallest` est la hauteur de son plus grand modèle, en unités de dessin. */
function openSeaAsset(name: string, type: OpenSeaType, tallest: number): OpenSeaAsset {
  const waterlineY = RADIUS * WATERLINE_OFFSET;
  return {
    n: name,
    r: RADIUS,
    above: tallest * DRAWING_SCALE - waterlineY,
    below: FRAME.below * DRAWING_SCALE + waterlineY,
    d(c, item) {
      const style = activeMapStyle.current,
        model = openSeaModelOf(type, item.v),
        design = {
          key: [type, model, style.id].join('/'),
          // la plume de ces dessins a sa propre suite de nombres
          seed: 0,
          draw: ({ context }: { context: CanvasRenderingContext2D }) => drawOpenSea(context, style, type, model),
        };
      openSeaImages.draw(c, design, { x: 0, y: waterlineY, scale: DRAWING_SCALE, mirrored: false });
    },
  };
}

/** Les sept icônes ; leurs clés sont enregistrées dans les cartes et ne changent pas. */
export const OPEN_SEA_ASSETS: Record<OpenSeaType, OpenSeaAsset> = {
  iceberg: openSeaAsset('Iceberg', 'iceberg', 64),
  glacons: openSeaAsset('Glaces flottantes', 'glacons', 32),
  phoques: openSeaAsset('Phoques sur la glace', 'phoques', 51),
  poissons: openSeaAsset('Banc de poissons', 'poissons', 59),
  varech: openSeaAsset('Forêt de varech', 'varech', 59),
  fumerolle: openSeaAsset('Volcan sous-marin', 'fumerolle', 74),
  brume: openSeaAsset('Banc de brume', 'brume', 52),
};
