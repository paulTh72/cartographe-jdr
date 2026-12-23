/**
 * settlement-image
 * Un lieu habité demande des milliers de traits : il est dessiné une seule fois par type, par architecture, par style
 * et par finesse, dans une image gardée en mémoire, puis recopié sur la carte.
 */
import { activeMapStyle } from '../../core/render-style.js';
import { shipStyleFor } from '../ships/ship-tones.js';
import { settlementDesignsOf, type SettlementType } from './settlement-designs.js';
import { SettlementPen } from './tools/settlement-pen.js';
import { createMemoryCanvas } from '../../core/utils/canvas.util.js';

/** Cadre d'un dessin, en unités de dessin, autour du point (0, 0) posé au pied du lieu. */
export interface SettlementFrame {
  halfWidth: number;
  /** Hauteur au-dessus et au-dessous du pied. */
  above: number;
  below: number;
}

/** Finesses possibles des images, en pixels par unité de dessin : au-delà, le zoom est un peu flou. */
const IMAGE_RESOLUTIONS = [0.5, 1, 2, 4];
/** Images gardées : assez pour tous les lieux d'une carte à deux zooms ; au-delà, la plus ancienne est oubliée. */
const MAX_IMAGES = 72;

/** Rang de chaque lieu dans la suite des nombres fixes : il garde les détails validés sur les planches. */
const SEED_RANKS: Record<Exclude<SettlementType, 'ville'>, number> = {
  hameau: 0,
  village: 1,
  bourg: 2,
  grandeville: 3,
  capitale: 4,
  chateau: 5,
  tour: 6,
};
const SEEDS_PER_RANK = 5;
const FIRST_CITY_SEED = 3;

const settlementImages = new Map<string, HTMLCanvasElement>();

/** Départ de la suite de nombres fixe d'un dessin. */
function seedOf(type: SettlementType, designIndex: number): number {
  return type === 'ville' ? designIndex + FIRST_CITY_SEED : SEED_RANKS[type] * SEEDS_PER_RANK + designIndex + 1;
}

/** L'image d'un lieu dans le style courant, au moins aussi fine que demandé (dans la limite du possible). */
export function settlementImage(
  type: SettlementType,
  designIndex: number,
  frame: SettlementFrame,
  neededResolution: number,
): HTMLCanvasElement {
  const style = activeMapStyle.current,
    finest = IMAGE_RESOLUTIONS[IMAGE_RESOLUTIONS.length - 1],
    resolution = IMAGE_RESOLUTIONS.find((candidate) => candidate >= neededResolution) || finest,
    imageKey = [type, designIndex, style.id, resolution].join('/');
  let image = settlementImages.get(imageKey);
  // remise en dernier : les images qui servent encore ne sont pas celles qu'on oublie
  if (image) settlementImages.delete(imageKey);
  else image = drawSettlementImage(type, designIndex, frame, resolution);
  settlementImages.set(imageKey, image);
  if (settlementImages.size > MAX_IMAGES) settlementImages.delete(settlementImages.keys().next().value);
  return image;
}

/** Dessine l'image d'un lieu. */
function drawSettlementImage(
  type: SettlementType,
  designIndex: number,
  { halfWidth, above, below }: SettlementFrame,
  resolution: number,
): HTMLCanvasElement {
  const style = activeMapStyle.current,
    canvas = createMemoryCanvas(),
    context = canvas.getContext('2d');
  canvas.width = Math.ceil(halfWidth * 2 * resolution);
  canvas.height = Math.ceil((above + below) * resolution);
  context.scale(resolution, resolution);
  context.translate(halfWidth, above);
  const pen = new SettlementPen(context, shipStyleFor(style), seedOf(type, designIndex));
  settlementDesignsOf(style.id)[designIndex].drawings[type](pen);
  pen.drawParts();
  return canvas;
}
