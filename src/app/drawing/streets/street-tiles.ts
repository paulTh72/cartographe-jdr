/**
 * street-tiles
 * Les images des rues, par carreaux du plan : seuls les carreaux visibles sont peints, à la finesse du zoom, et les
 * plus anciens sont oubliés quand ils prennent trop de mémoire.
 */
import type { PlazaPen } from '../plazas/plaza-pen.js';
import type { StreetBounds, StreetGesture } from './street-recorder.js';
import { createMemoryCanvas } from '../../core/utils/canvas.util.js';

/** Côté d'un carreau, en unités de plan. */
const TILE_SIZE = 64;
/** Finesses possibles des images, en pixels par unité de plan. */
const TILE_RESOLUTIONS = [2, 4, 8];
/** Un carreau déborde de ce nombre de pixels sur ses voisins, pour qu'on ne voie pas de couture. */
const TILE_OVERLAP = 1;
/** Nombre de pixels gardés en mémoire, toutes rues confondues (quatre octets chacun). */
const LARGEST_MEMORY = 24_000_000;

/** Un carreau traversé par une rue : ses bords, ses gestes, et ses images selon la finesse. */
export interface StreetTile extends StreetBounds {
  gestures: StreetGesture[];
  images: Map<number, HTMLCanvasElement>;
}

/** Une image en mémoire, et le carreau à qui la retirer quand elle est trop vieille. */
interface KeptImage {
  tile: StreetTile;
  resolution: number;
}

/** Images en mémoire, de la plus ancienne à la dernière utilisée. */
const keptImages = new Map<HTMLCanvasElement, KeptImage>();
let keptPixels = 0;

/** Range les gestes d'une rue dans les carreaux où passe son tracé (`course` : des points serrés, sur `reach` de chaque côté). */
export function sortIntoTiles(gestures: StreetGesture[], course: number[][], reach: number): StreetTile[] {
  const tiles = new Map<string, StreetTile>(),
    column = (position: number) => Math.floor(position / TILE_SIZE);
  for (const [x, y] of course)
    for (let i = column(x - reach); i <= column(x + reach); i++)
      for (let j = column(y - reach); j <= column(y + reach); j++) {
        const [left, top] = [i * TILE_SIZE, j * TILE_SIZE],
          bounds = { left, top, right: left + TILE_SIZE, bottom: top + TILE_SIZE };
        if (!tiles.has(`${i} ${j}`)) tiles.set(`${i} ${j}`, { ...bounds, gestures: [], images: new Map() });
      }
  for (const gesture of gestures)
    for (let i = column(gesture.left - 1); i <= column(gesture.right + 1); i++)
      for (let j = column(gesture.top - 1); j <= column(gesture.bottom + 1); j++)
        tiles.get(`${i} ${j}`)?.gestures.push(gesture);
  return [...tiles.values()];
}

/** Dessine les carreaux visibles ; `createPen` donne la plume qui peint sur un canevas. */
export function drawTiles(
  c: CanvasRenderingContext2D,
  tiles: StreetTile[],
  createPen: (context: CanvasRenderingContext2D) => PlazaPen,
) {
  const transform = c.getTransform(),
    zoom = Math.hypot(transform.a, transform.b),
    resolution = TILE_RESOLUTIONS.find((candidate) => candidate >= zoom) ?? TILE_RESOLUTIONS.at(-1),
    overlap = TILE_OVERLAP / resolution,
    size = TILE_SIZE + 2 * overlap;
  for (const tile of tiles)
    if (isOnCanvas(tile, transform, c.canvas))
      c.drawImage(tileImage(tile, resolution, createPen), tile.left - overlap, tile.top - overlap, size, size);
}

/** Le rectangle, placé par `transform`, tombe-t-il dans le canevas ? */
export function isOnCanvas(
  { left, top, right, bottom }: StreetBounds,
  transform: DOMMatrix,
  canvas: HTMLCanvasElement,
) {
  const corners = [
      [left, top],
      [right, top],
      [right, bottom],
      [left, bottom],
    ].map(([x, y]) => transform.transformPoint({ x, y })),
    horizontal = corners.map((corner) => corner.x),
    vertical = corners.map((corner) => corner.y);
  return (
    Math.max(...horizontal) >= 0 &&
    Math.min(...horizontal) <= canvas.width &&
    Math.max(...vertical) >= 0 &&
    Math.min(...vertical) <= canvas.height
  );
}

/** L'image d'un carreau à cette finesse, peinte si elle n'est pas en mémoire. */
function tileImage(
  tile: StreetTile,
  resolution: number,
  createPen: (context: CanvasRenderingContext2D) => PlazaPen,
): HTMLCanvasElement {
  const image = tile.images.get(resolution) ?? paintTile(tile, resolution, createPen);
  // remise à la fin : c'est la dernière utilisée
  keptImages.delete(image);
  keptImages.set(image, { tile, resolution });
  return image;
}

function paintTile(tile: StreetTile, resolution: number, createPen: (context: CanvasRenderingContext2D) => PlazaPen) {
  const image = createMemoryCanvas();
  image.width = image.height = TILE_SIZE * resolution + 2 * TILE_OVERLAP;
  const context = image.getContext('2d');
  context.setTransform(
    resolution,
    0,
    0,
    resolution,
    TILE_OVERLAP - tile.left * resolution,
    TILE_OVERLAP - tile.top * resolution,
  );
  const pen = createPen(context);
  for (const gesture of tile.gestures) gesture.paint(pen);
  tile.images.set(resolution, image);
  keptPixels += image.width * image.height;
  forgetOldImages();
  return image;
}

/** Oublie les images les plus anciennes tant qu'il y en a trop. */
function forgetOldImages() {
  for (const [image, { tile, resolution }] of keptImages) {
    if (keptPixels <= LARGEST_MEMORY) return;
    keptImages.delete(image);
    tile.images.delete(resolution);
    keptPixels -= image.width * image.height;
  }
}
