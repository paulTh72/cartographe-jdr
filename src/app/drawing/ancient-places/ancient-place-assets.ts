/**
 * ancient-place-assets
 * Icônes des temples et des ruines sur la carte du monde. Chaque lieu garde le modèle que donne son nombre `v`, et le
 * bouton « Aspect » montre les autres.
 */
import { activeMapStyle } from '../../core/render-style.js';
import { type AncientPlaceType, ancientPlaceModelOf } from '../../models/ancient-place.model.js';
import type { MapItem } from '../../models/map.model.js';
import { DesignImages } from '../design-images.js';
import { drawAncientPlace } from './ancient-place-designs.js';

/** Icône d'un lieu : nom affiché, rayon (sélection, nom écrit dessous), place prise en hauteur et dessin. */
interface AncientPlaceAsset {
  n: string;
  r: number;
  /** Ce que le plus grand de ses dessins occupe au-dessus et au-dessous du centre de l'icône. */
  above: number;
  below: number;
  d(c: CanvasRenderingContext2D, item: Partial<MapItem>): void;
}

/** Taille sur la carte : unités de carte pour une unité de dessin, la même que pour les lieux habités. */
const DRAWING_SCALE = 0.37;
/** Rayon de l'icône, et descente du pied du dessin sous son centre, en unités de carte. */
const RADIUS = 14;
const FOOT_OFFSET = 7;
/** Cadre qui contient tous les modèles, en unités de dessin. */
const FRAME = { left: 60, right: 68, above: 92, below: 20 };
/** Images gardées : les dix modèles à deux zooms, et les vignettes. */
const MAX_IMAGES = 40;

const ancientPlaceImages = new DesignImages(FRAME, MAX_IMAGES);

/** Fabrique l'icône d'un lieu ; `tallest` est la hauteur de son plus grand modèle, en unités de dessin. */
function ancientPlaceAsset(name: string, type: AncientPlaceType, tallest: number): AncientPlaceAsset {
  return {
    n: name,
    r: RADIUS,
    above: tallest * DRAWING_SCALE - FOOT_OFFSET,
    below: FRAME.below * DRAWING_SCALE + FOOT_OFFSET,
    d(c, item) {
      const style = activeMapStyle.current,
        model = ancientPlaceModelOf(type, item.v),
        design = {
          key: [type, model, style.id].join('/'),
          // la plume de ces lieux a sa propre suite de nombres
          seed: 0,
          draw: ({ context }: { context: CanvasRenderingContext2D }) => drawAncientPlace(context, style, type, model),
        };
      ancientPlaceImages.draw(c, design, { x: 0, y: FOOT_OFFSET, scale: DRAWING_SCALE, mirrored: false });
    },
  };
}

/** Les deux lieux ; leurs clés sont enregistrées dans les cartes et ne changent pas. */
export const ANCIENT_PLACE_ASSETS: Record<AncientPlaceType, AncientPlaceAsset> = {
  temple: ancientPlaceAsset('Temple', 'temple', 83),
  ruine: ancientPlaceAsset('Ruines', 'ruine', 65),
};
