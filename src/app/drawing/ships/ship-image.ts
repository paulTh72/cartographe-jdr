/**
 * ship-image
 * Un navire demande des milliers de traits : il est dessiné une seule fois par modèle, par style et par finesse,
 * dans une image gardée en mémoire, puis recopié sur la carte.
 */
import { activeMapStyle } from '../../core/render-style.js';
import { ShipPen } from './ship-pen.js';
import { shipStyleFor } from './ship-tones.js';
import { createMemoryCanvas } from '../../core/utils/canvas.util.js';

/** Un modèle de navire : sa clé, la suite de nombres fixe de ses détails, et son dessin. */
export interface ShipModel {
  key: string;
  seed: number;
  draw: (pen: ShipPen) => void;
}

/** Cadre d'un dessin, en unités de dessin ; la flottaison est à y = 0. */
export const SHIP_FRAME = { left: -64, top: -107, width: 134, height: 120 };
/** Finesses possibles des images, en pixels par unité de dessin : au-delà, le zoom est un peu flou. */
const IMAGE_RESOLUTIONS = [1, 2, 4, 8];

const shipImages = new Map<string, HTMLCanvasElement>();

/** L'image d'un navire dans le style courant, au moins aussi fine que demandé (dans la limite du possible). */
export function shipImage(model: ShipModel, neededResolution: number): HTMLCanvasElement {
  const style = activeMapStyle.current,
    finest = IMAGE_RESOLUTIONS[IMAGE_RESOLUTIONS.length - 1],
    resolution = IMAGE_RESOLUTIONS.find((candidate) => candidate >= neededResolution) || finest,
    imageKey = [model.key, style.id, resolution].join('/'),
    known = shipImages.get(imageKey);
  if (known) return known;
  const canvas = createMemoryCanvas();
  canvas.width = SHIP_FRAME.width * resolution;
  canvas.height = SHIP_FRAME.height * resolution;
  const context = canvas.getContext('2d');
  context.scale(resolution, resolution);
  context.translate(-SHIP_FRAME.left, -SHIP_FRAME.top);
  model.draw(new ShipPen(context, shipStyleFor(style), model.seed));
  shipImages.set(imageKey, canvas);
  return canvas;
}
