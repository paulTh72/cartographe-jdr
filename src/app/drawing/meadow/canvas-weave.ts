/**
 * canvas-weave
 * Grain de toile léger sur les prairies (style DnD peint), comme une carte peinte sur une toile :
 * des fils croisés dessus / dessous, chacun un peu plus clair ou plus sombre que son voisin.
 * Le carreau de toile ne dépend que de la taille du fil : une même carte se peint toujours pareil.
 */
import { appState } from '../../core/state.js';
import { randomAt } from '../../core/utils/math.util.js';
import { createMemoryCanvas } from '../../core/utils/canvas.util.js';

/** Largeur d'un fil, en unités de carte. */
const THREAD_WIDTH = 2.2;
/** Fils par côté du carreau répété : assez pour que la répétition ne se voie pas. */
const THREADS_PER_TILE = 16;
/** Écart de ton d'un fil à l'autre, et relief du fil (bombé au milieu, creux aux bords). */
const THREAD_TONE_SPREAD = 30;
const THREAD_RELIEF = 70;
/** Le fil reste à peu près gris moyen : en lumière douce, il ne fait que nuancer la couleur dessous. */
const THREAD_MIDDLE = 0.55;
/** Force du grain sur la prairie. */
const WEAVE_OPACITY = 0.9;
/** Le bord du grain s'estompe sur une demi-case, pour ne pas dessiner le contour des cases. */
const MASK_SOFTNESS = 0.5;
const WEAVE_SEED = 407;

const weaveCanvas = createMemoryCanvas(),
  meadowMask = createMemoryCanvas();

/** Le flou du bord du masque lit les cases voisines : on prend ces cases en plus autour de la zone. */
const MASK_MARGIN_CELLS = 2;

let cachedTile: { thread: number; tile: HTMLCanvasElement } | null = null;

/**
 * Pose le grain de toile sur les cases de prairie de la zone [gauche, haut, droite, bas] (en cases).
 * Seule cette zone est calculée : une retouche au pinceau reste rapide, et le carreau est calé
 * sur le coin de la carte, donc la zone raccorde avec le reste.
 */
export function paintCanvasWeave(
  c: CanvasRenderingContext2D,
  isMeadow: (terrain: string) => boolean,
  cellBox: number[],
) {
  const size = appState.cellSize,
    scale = appState.terrainScale,
    left = Math.max(0, cellBox[0] - 1),
    top = Math.max(0, cellBox[1] - 1),
    right = Math.min(appState.currentMap.w, cellBox[2] + 2),
    bottom = Math.min(appState.currentMap.h, cellBox[3] + 2);
  if (right <= left || bottom <= top) return;
  weaveCanvas.width = Math.round((right - left) * size * scale);
  weaveCanvas.height = Math.round((bottom - top) * size * scale);
  const weaveContext = weaveCanvas.getContext('2d') as CanvasRenderingContext2D;
  fillWithWeave(weaveContext, left * size * scale, top * size * scale);
  keepMeadowsOnly(weaveContext, isMeadow, [left, top, right, bottom]);
  c.save();
  c.globalCompositeOperation = 'soft-light';
  c.globalAlpha = WEAVE_OPACITY;
  c.drawImage(weaveCanvas, left * size, top * size, (right - left) * size, (bottom - top) * size);
  c.restore();
}

/** Remplit le calque de toile, carreau calé sur le coin de la carte (décalage en pixels du calque). */
function fillWithWeave(weaveContext: CanvasRenderingContext2D, offsetX: number, offsetY: number) {
  const thread = Math.max(2, Math.round(THREAD_WIDTH * appState.terrainScale));
  if (!cachedTile || cachedTile.thread !== thread) cachedTile = { thread, tile: weaveTile(thread) };
  weaveContext.save();
  weaveContext.translate(-offsetX, -offsetY);
  weaveContext.fillStyle = weaveContext.createPattern(cachedTile.tile, 'repeat') as CanvasPattern;
  weaveContext.fillRect(offsetX, offsetY, weaveCanvas.width, weaveCanvas.height);
  weaveContext.restore();
}

/** Efface la toile hors des prairies, avec un bord estompé. `cellBox` : zone du calque, en cases. */
function keepMeadowsOnly(
  weaveContext: CanvasRenderingContext2D,
  isMeadow: (terrain: string) => boolean,
  cellBox: number[],
) {
  const [left, top, right, bottom] = cellBox,
    pixelsPerCell = appState.cellSize * appState.terrainScale,
    margin = MASK_MARGIN_CELLS,
    sourceLeft = Math.max(0, left - margin),
    sourceTop = Math.max(0, top - margin),
    sourceRight = Math.min(appState.currentMap.w, right + margin),
    sourceBottom = Math.min(appState.currentMap.h, bottom + margin);
  weaveContext.globalCompositeOperation = 'destination-in';
  weaveContext.imageSmoothingEnabled = true;
  weaveContext.filter = `blur(${(pixelsPerCell * MASK_SOFTNESS).toFixed(1)}px)`;
  weaveContext.drawImage(
    drawMeadowMask(isMeadow),
    sourceLeft,
    sourceTop,
    sourceRight - sourceLeft,
    sourceBottom - sourceTop,
    (sourceLeft - left) * pixelsPerCell,
    (sourceTop - top) * pixelsPerCell,
    (sourceRight - sourceLeft) * pixelsPerCell,
    (sourceBottom - sourceTop) * pixelsPerCell,
  );
  weaveContext.filter = 'none';
  weaveContext.globalCompositeOperation = 'source-over';
}

/** Masque des prairies, une case par pixel : opaque sur une prairie, transparent ailleurs. */
function drawMeadowMask(isMeadow: (terrain: string) => boolean) {
  const width = appState.currentMap.w,
    height = appState.currentMap.h;
  meadowMask.width = width;
  meadowMask.height = height;
  const maskContext = meadowMask.getContext('2d') as CanvasRenderingContext2D,
    image = maskContext.createImageData(width, height);
  for (let i = 0; i < width * height; i++) image.data[i * 4 + 3] = isMeadow(appState.currentMap.cells[i]) ? 255 : 0;
  maskContext.putImageData(image, 0, 0);
  return meadowMask;
}

/** Carreau de toile : fils horizontaux et verticaux qui passent l'un sur l'autre en damier. */
function weaveTile(thread: number) {
  const size = thread * THREADS_PER_TILE,
    tile = createMemoryCanvas();
  tile.width = tile.height = size;
  const tileContext = tile.getContext('2d') as CanvasRenderingContext2D,
    image = tileContext.createImageData(size, size);
  for (let y = 0; y < size; y++)
    for (let x = 0; x < size; x++) {
      const tone = threadTone(x, y, thread),
        k = (y * size + x) * 4;
      image.data[k] = image.data[k + 1] = image.data[k + 2] = tone;
      image.data[k + 3] = 255;
    }
  tileContext.putImageData(image, 0, 0);
  return tile;
}

/** Gris du pixel (x, y) du carreau : le fil du dessus, bombé, avec son ton propre. */
function threadTone(x: number, y: number, thread: number) {
  const column = Math.floor(x / thread),
    row = Math.floor(y / thread),
    horizontalOnTop = (column + row) % 2 === 0,
    across = (horizontalOnTop ? y % thread : x % thread) / thread,
    along = (horizontalOnTop ? x % thread : y % thread) / thread,
    ownTone =
      (randomAt(horizontalOnTop ? row : column, horizontalOnTop ? 1 : 2, WEAVE_SEED) - 0.5) * THREAD_TONE_SPREAD,
    relief = Math.sin(across * Math.PI) * 0.8 + Math.sin(along * Math.PI) * 0.2;
  return 128 + (relief - THREAD_MIDDLE) * THREAD_RELIEF + ownTone;
}
