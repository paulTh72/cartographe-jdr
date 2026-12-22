/**
 * settlement-assets
 * Icônes des lieux habités, du château et de la tour sur la carte du monde. Chaque style de carte a trois ou quatre
 * architectures ; chaque lieu garde la sienne, et le bouton « Aspect » passe à la suivante.
 */
import { activeMapStyle } from '../../core/render-style.js';
import type { MapItem } from '../../models/map.model.js';
import { settlementDesignIndex, type SettlementType } from './settlement-designs.js';
import { settlementImage, type SettlementFrame } from './settlement-image.js';

/** Icône d'un lieu : nom affiché, rayon (sélection, port, nom écrit dessous) et dessin. */
interface SettlementAsset {
  n: string;
  r: number;
  /** Ce que le plus grand de ses dessins occupe au-dessus et au-dessous du centre de l'icône. */
  above: number;
  below: number;
  d(c: CanvasRenderingContext2D, item: Partial<MapItem>): void;
}

/** Taille sur la carte : unités de carte pour une unité de dessin. */
const DRAWING_SCALE = 0.37;
/** Le pied du dessin est posé à cette part du rayon sous le centre de l'icône. */
const FOOT_OFFSET = 0.5;

/** Fabrique l'icône d'un lieu ; `frame` est le cadre qui contient ses dessins dans toutes les architectures. */
function settlementAsset(name: string, type: SettlementType, radius: number, frame: SettlementFrame): SettlementAsset {
  return {
    n: name,
    r: radius,
    above: frame.above * DRAWING_SCALE - radius * FOOT_OFFSET,
    below: frame.below * DRAWING_SCALE + radius * FOOT_OFFSET,
    d(c, item) {
      const designIndex = settlementDesignIndex(item, activeMapStyle.current.id);
      c.save();
      c.translate(0, radius * FOOT_OFFSET);
      c.scale(DRAWING_SCALE, DRAWING_SCALE);
      const { a, b } = c.getTransform(),
        image = settlementImage(type, designIndex, frame, Math.hypot(a, b));
      c.imageSmoothingEnabled = true;
      c.imageSmoothingQuality = 'high';
      c.drawImage(image, -frame.halfWidth, -frame.above, frame.halfWidth * 2, frame.above + frame.below);
      c.restore();
    },
  };
}

/** Les lieux, du plus petit au plus grand ; leurs clés sont enregistrées dans les cartes et ne changent pas. */
export const SETTLEMENT_ASSETS: Record<SettlementType, SettlementAsset> = {
  hameau: settlementAsset('Hameau', 'hameau', 13, { halfWidth: 48, above: 50, below: 22 }),
  village: settlementAsset('Village', 'village', 19, { halfWidth: 68, above: 78, below: 24 }),
  bourg: settlementAsset('Petite ville', 'bourg', 22, { halfWidth: 78, above: 100, below: 28 }),
  ville: settlementAsset('Ville', 'ville', 22, { halfWidth: 72, above: 120, below: 30 }),
  grandeville: settlementAsset('Grande ville', 'grandeville', 29, { halfWidth: 102, above: 154, below: 32 }),
  capitale: settlementAsset('Capitale', 'capitale', 34, { halfWidth: 118, above: 152, below: 38 }),
  chateau: settlementAsset('Château', 'chateau', 18, { halfWidth: 58, above: 120, below: 22 }),
  tour: settlementAsset('Tour', 'tour', 13, { halfWidth: 34, above: 86, below: 18 }),
};

/** Vrai si `type` est un lieu dessiné par ce fichier. */
function isSettlementType(type: string): type is SettlementType {
  return type in SETTLEMENT_ASSETS;
}

/**
 * Échelle et décalage vertical du centre pour montrer un lieu entier dans une case de hauteur `boxHeight`
 * (vignette, légende) : ses tours montent plus haut que son rayon. Null pour les autres éléments.
 */
export function fitSettlementInBox(type: string, boxHeight: number, largestScale: number) {
  if (!isSettlementType(type)) return null;
  const { above, below } = SETTLEMENT_ASSETS[type],
    scale = Math.min(largestScale, boxHeight / (above + below));
  return { scale, centerOffset: ((above - below) / 2) * scale };
}
