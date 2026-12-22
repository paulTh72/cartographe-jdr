/**
 * block-image
 * Un îlot demande une centaine de traits, et une ville a des centaines d'îlots : chacun est dessiné une seule fois par
 * style et par finesse, dans une image gardée en mémoire, puis recopié sur le plan.
 */
import { activeMapStyle } from '../../core/render-style.js';
import { extentAlong, rotatePolygon } from '../../core/utils/polygon.util.js';
import { type CityBlockKind, blockKindOf, blockOutlineOf } from '../../models/city-block.model.js';
import type { MapItem } from '../../models/map.model.js';
import type { Point } from '../ships/ship-surfaces.js';
import { shipStyleFor } from '../ships/ship-tones.js';
import { BLOCK_DRAWING_SCALE, BlockPen } from './block-pen.js';
import { drawCourtyardBlock } from './courtyard-block.js';
import { drawEngravedBlock } from './engraved-block.js';
import { drawRoofBlock } from './roof-block.js';

const BLOCK_DRAWINGS: Record<CityBlockKind, (pen: BlockPen, outline: Point[]) => void> = {
  toits: drawRoofBlock,
  grave: drawEngravedBlock,
  cour: drawCourtyardBlock,
};

/** Finesses possibles des images, en pixels par unité de carte : au-delà, le zoom est un peu flou. */
const IMAGE_RESOLUTIONS = [0.5, 1, 2, 4];
/** Pixels gardés en tout (quatre octets chacun) : assez pour une capitale entière ; au-delà, les plus anciens s'en vont. */
const MAX_CACHED_PIXELS = 16_000_000;
/** Marge autour de l'îlot, en unités de carte, pour son ombre et son contour. */
const IMAGE_MARGIN = 5;
/** Nombre de dessins différents que donne le hasard d'un îlot. */
const SEED_COUNT = 100_000;

/** L'image d'un îlot, et le coin de son cadre autour de son centre, en unités de carte. */
interface BlockImage {
  canvas: HTMLCanvasElement;
  left: number;
  top: number;
}

const blockImages = new Map<string, BlockImage>();
let cachedPixels = 0;

/** Dessine un îlot au centre du repère. Le contexte est déjà tourné : la lumière, elle, vient toujours d'en haut à gauche. */
export function drawCityBlock(context: CanvasRenderingContext2D, item: Partial<MapItem>) {
  const { a, b } = context.getTransform(),
    { canvas, left, top, resolution } = blockImage(item, Math.hypot(a, b));
  context.save();
  context.rotate(-(item.r || 0));
  context.imageSmoothingEnabled = true;
  context.imageSmoothingQuality = 'high';
  context.drawImage(canvas, left, top, canvas.width / resolution, canvas.height / resolution);
  context.restore();
}

/** L'image d'un îlot dans le style courant, au moins aussi fine que demandé (dans la limite du possible). */
function blockImage(item: Partial<MapItem>, neededResolution: number): BlockImage & { resolution: number } {
  const finest = IMAGE_RESOLUTIONS[IMAGE_RESOLUTIONS.length - 1],
    resolution = IMAGE_RESOLUTIONS.find((candidate) => candidate >= neededResolution) || finest,
    outline = blockOutlineOf(item),
    kind = blockKindOf(item),
    imageKey = [activeMapStyle.current.id, resolution, kind, item.v, item.r, outline].join('/');
  let image = blockImages.get(imageKey);
  // remise en dernier : les images qui servent encore ne sont pas celles qu'on oublie
  if (image) blockImages.delete(imageKey);
  else {
    image = drawBlockImage(rotatePolygon(outline, item.r || 0), kind, item.v || 0, resolution);
    cachedPixels += image.canvas.width * image.canvas.height;
  }
  blockImages.set(imageKey, image);
  forgetOldestImages();
  return { ...image, resolution };
}

/** Oublie les images les plus anciennes quand elles prennent trop de place, sauf la dernière. */
function forgetOldestImages() {
  for (const [imageKey, { canvas }] of blockImages) {
    if (cachedPixels <= MAX_CACHED_PIXELS || blockImages.size === 1) return;
    cachedPixels -= canvas.width * canvas.height;
    blockImages.delete(imageKey);
  }
}

/** Dessine l'image d'un îlot, son contour déjà tourné. */
function drawBlockImage(outline: number[][], kind: CityBlockKind, variant: number, resolution: number): BlockImage {
  const [left, right] = extentAlong(outline, [1, 0]),
    [top, bottom] = extentAlong(outline, [0, 1]),
    canvas = document.createElement('canvas'),
    context = canvas.getContext('2d'),
    frame = { canvas, left: left - IMAGE_MARGIN, top: top - IMAGE_MARGIN };
  canvas.width = Math.ceil((right - left + 2 * IMAGE_MARGIN) * resolution);
  canvas.height = Math.ceil((bottom - top + 2 * IMAGE_MARGIN) * resolution);
  context.scale(resolution, resolution);
  context.translate(-frame.left, -frame.top);
  context.scale(BLOCK_DRAWING_SCALE, BLOCK_DRAWING_SCALE);
  const pen = new BlockPen(context, shipStyleFor(activeMapStyle.current), Math.floor(variant * SEED_COUNT) + 1);
  BLOCK_DRAWINGS[kind](
    pen,
    outline.map(([x, y]): Point => [x / BLOCK_DRAWING_SCALE, y / BLOCK_DRAWING_SCALE]),
  );
  return frame;
}
