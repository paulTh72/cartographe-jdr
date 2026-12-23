/**
 * wall-image
 * Images gardées en mémoire des murailles, des tours et des portes : chacune compte des centaines de traits, trop
 * pour les refaire à chaque image de la carte.
 */
import { countrysideTonesForCurrentStyle } from '../countryside/countryside-tones.js';
import { PlazaPen } from '../plazas/plaza-pen.js';
import { fixedSequence } from '../sea-monsters/styles/style-brush.js';
import { createMemoryCanvas } from '../../core/utils/canvas.util.js';

/** Place d'une image, en unités de dessin. */
export interface ImageFrame {
  left: number;
  top: number;
  width: number;
  height: number;
}

export interface WallImage extends ImageFrame {
  canvas: HTMLCanvasElement;
}

/** Finesses possibles des images, en pixels par unité de plan : au-delà, le zoom est un peu flou. */
const IMAGE_RESOLUTIONS = [2, 4, 8];

/** Finesse d'image qui convient au zoom du dessin en cours. */
export function imageResolutionFor(c: CanvasRenderingContext2D): number {
  const { a, b } = c.getTransform(),
    zoom = Math.hypot(a, b);
  return IMAGE_RESOLUTIONS.find((resolution) => resolution >= zoom) ?? IMAGE_RESOLUTIONS.at(-1);
}

/** Peint une image ; `seed` : la même graine redonne toujours le même dessin. */
export function paintWallImage(
  frame: ImageFrame,
  resolution: number,
  seed: number,
  paint: (pen: PlazaPen) => void,
): WallImage {
  const canvas = createMemoryCanvas();
  canvas.width = Math.ceil(frame.width * resolution);
  canvas.height = Math.ceil(frame.height * resolution);
  const context = canvas.getContext('2d');
  context.scale(resolution, resolution);
  context.translate(-frame.left, -frame.top);
  paint(new PlazaPen(context, countrysideTonesForCurrentStyle(), fixedSequence(seed)));
  return { canvas, ...frame, width: canvas.width / resolution, height: canvas.height / resolution };
}

export function drawWallImage(c: CanvasRenderingContext2D, { canvas, left, top, width, height }: WallImage) {
  c.drawImage(canvas, left, top, width, height);
}

/** Le cadre touche-t-il ce qu'on voit du dessin en cours ? */
export function isFrameVisible(c: CanvasRenderingContext2D, { left, top, width, height }: ImageFrame): boolean {
  const transform = c.getTransform(),
    corners = [
      [left, top],
      [left + width, top],
      [left, top + height],
      [left + width, top + height],
    ].map(([x, y]) => transform.transformPoint({ x, y })),
    horizontal = corners.map((corner) => corner.x),
    vertical = corners.map((corner) => corner.y);
  return (
    Math.max(...horizontal) > 0 &&
    Math.max(...vertical) > 0 &&
    Math.min(...horizontal) < c.canvas.width &&
    Math.min(...vertical) < c.canvas.height
  );
}
