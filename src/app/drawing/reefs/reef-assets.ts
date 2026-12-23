/**
 * reef-assets
 * Icônes des récifs de corail et des écueils sur la carte du monde. Chacune garde le modèle que donne son nombre `v`,
 * et le bouton « Aspect » montre les autres.
 */
import { activeMapStyle } from '../../core/render-style.js';
import type { MapItem } from '../../models/map.model.js';
import { reefModelOf, type ReefType } from '../../models/reef.model.js';
import { DesignImages } from '../design-images.js';
import { drawReef } from './reef-designs.js';

/** Icône d'un récif : nom affiché, rayon (sélection, nom écrit dessous), place en hauteur et dessin. */
interface ReefAsset {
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
const WATERLINE_OFFSET = 0.3;
/** Cadre qui contient tous les modèles et leur haut-fond, en unités de dessin. */
const FRAME = { left: 70, right: 70, above: 56, below: 36 };
/** Ce que les récifs occupent sous leur ligne d'eau, sans le bord fondu du haut-fond. */
const DEPTH_BELOW_WATERLINE = 24;
/** Images gardées : les huit modèles à deux zooms, et les vignettes. */
const MAX_IMAGES = 24;

const reefImages = new DesignImages(FRAME, MAX_IMAGES);

/** Fabrique une icône ; `tallest` est la hauteur de son plus grand modèle, en unités de dessin. */
function reefAsset(name: string, type: ReefType, radius: number, tallest: number): ReefAsset {
  const waterlineY = radius * WATERLINE_OFFSET;
  return {
    n: name,
    r: radius,
    above: tallest * DRAWING_SCALE - waterlineY,
    below: DEPTH_BELOW_WATERLINE * DRAWING_SCALE + waterlineY,
    d(c, item) {
      const style = activeMapStyle.current,
        model = reefModelOf(type, item.v),
        design = {
          key: [type, model, style.id].join('/'),
          // la plume de ces dessins a sa propre suite de nombres
          seed: 0,
          draw: ({ context }: { context: CanvasRenderingContext2D }) => drawReef(context, style, type, model),
        };
      reefImages.draw(c, design, { x: 0, y: waterlineY, scale: DRAWING_SCALE, mirrored: false });
    },
  };
}

/** Les deux icônes ; leurs clés sont enregistrées dans les cartes et ne changent pas. */
export const REEF_ASSETS: Record<ReefType, ReefAsset> = {
  corail: reefAsset('Récif de corail', 'corail', 14, 44),
  ecueil: reefAsset('Écueils, récif rocheux', 'ecueil', 14, 50),
};
