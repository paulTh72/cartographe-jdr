/**
 * parchment-painter
 * Peint un morceau de terres inconnues dans une image transparente : le parchemin, découpé selon le bord choisi, puis
 * les nuages s'il y en a. Sert à la carte comme aux vignettes du panneau.
 */
import type { UnknownLandsEdge } from '../../models/unknown-lands.model.js';
import type { WornPaperTones } from '../worn-paper/worn-paper-tones.js';
import { type MapBox, drawCloudBank } from './cloud-bank.js';
import {
  type DepthAt,
  type EdgeLayer,
  FULLY_COVERED_DEPTH,
  NEVER_COVERED_DEPTH,
  edgeLayers,
} from './parchment-edges.js';
import { parchmentTile } from './parchment-tile.js';
import { surveyLinesTile } from './survey-lines.js';
import { createMemoryCanvas } from '../../core/utils/canvas.util.js';

/** Ce qu'il faut savoir pour peindre un morceau : où, à quelle échelle, avec quel bord et quels tons. */
export interface ParchmentJob {
  /** Rectangle à peindre, en unités de carte ; ses bords tombent sur des pixels entiers. */
  box: MapBox;
  /** Pixels par unité de carte. */
  scale: number;
  edge: UnknownLandsEdge;
  tones: WornPaperTones;
  depthAt: DepthAt;
}

function createImage(width: number, height: number): CanvasRenderingContext2D {
  const image = createMemoryCanvas();
  image.width = width;
  image.height = height;
  return image.getContext('2d')!;
}

/** Profondeur au milieu de chaque pixel du morceau. */
function depthPerPixel({ box, scale, depthAt }: ParchmentJob, width: number, height: number): Float32Array {
  const depths = new Float32Array(width * height);
  for (let row = 0, pixel = 0; row < height; row++)
    for (let column = 0; column < width; column++, pixel++)
      depths[pixel] = depthAt(box.left + (column + 0.5) / scale, box.top + (row + 0.5) / scale);
  return depths;
}

/** Image de l'opacité d'une couche, un pixel par pixel. */
function opacityImage(
  { opacityAt }: EdgeLayer,
  { box, scale }: ParchmentJob,
  depths: Float32Array,
  width: number,
): CanvasRenderingContext2D {
  const c = createImage(width, depths.length / width),
    pixels = c.createImageData(width, depths.length / width);
  // loin du bord, une couche a la même opacité partout : on ne la calcule qu'une fois
  let deepOpacity: number | null = null;
  depths.forEach((depth, pixel) => {
    if (depth <= NEVER_COVERED_DEPTH) return;
    const x = box.left + ((pixel % width) + 0.5) / scale,
      y = box.top + (Math.floor(pixel / width) + 0.5) / scale,
      opacity = depth < FULLY_COVERED_DEPTH ? opacityAt(depth, x, y) : (deepOpacity ??= opacityAt(depth, x, y));
    pixels.data[pixel * 4 + 3] = 255 * opacity;
  });
  c.putImageData(pixels, 0, 0);
  return c;
}

/** Remplit de la matière de la couche ce qui est déjà opaque dans `c`. */
function fillWithMaterial(c: CanvasRenderingContext2D, { material }: EdgeLayer, { box, scale, tones }: ParchmentJob) {
  c.globalCompositeOperation = 'source-in';
  if (typeof material === 'object') {
    c.fillStyle = material.color;
    c.fillRect(0, 0, c.canvas.width, c.canvas.height);
    return;
  }
  const tile = material === 'parchment' ? parchmentTile(tones, scale) : surveyLinesTile(tones, scale),
    left = Math.round(box.left * scale),
    top = Math.round(box.top * scale);
  c.fillStyle = c.createPattern(tile, 'repeat')!;
  // le motif est accroché au coin de la carte : deux morceaux voisins se raccordent
  c.translate(-left, -top);
  c.fillRect(left, top, c.canvas.width, c.canvas.height);
}

/** Peint le morceau demandé. Renvoie une image de la taille de sa boîte, transparente là où la carte est connue. */
export function paintParchment(job: ParchmentJob): HTMLCanvasElement {
  const { box, scale, edge, tones, depthAt } = job,
    width = Math.max(1, Math.round((box.right - box.left) * scale)),
    height = Math.max(1, Math.round((box.bottom - box.top) * scale)),
    painting = createImage(width, height),
    depths = depthPerPixel(job, width, height);
  if (depths.some((depth) => depth > NEVER_COVERED_DEPTH))
    for (const layer of edgeLayers(edge, tones, depthAt)) {
      const layerImage = opacityImage(layer, job, depths, width);
      fillWithMaterial(layerImage, layer, job);
      painting.drawImage(layerImage.canvas, 0, 0);
    }
  if (edge === 'nuages') {
    painting.scale(scale, scale);
    painting.translate(-box.left, -box.top);
    drawCloudBank(painting, box, depthAt, tones, scale);
  }
  return painting.canvas;
}
