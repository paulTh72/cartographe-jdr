/**
 * terrain-mipmaps
 * Versions réduites du terrain peint (moitié, quart, huitième), pour l'afficher vite et net quand on dézoome.
 * Quand une partie du terrain est repeinte, seule cette partie est refaite dans chaque version.
 */
import { appState } from '../core/state.js';
import type { CellBox } from './world-decor.js';
import { createTerrainCanvas } from '../core/utils/canvas.util.js';

/** Sous cette échelle, une version réduite est plus nette que le terrain entier. */
const LARGEST_REDUCED_SCALE = 0.55;
/** Nombre de versions réduites, chacune deux fois plus petite que la précédente. */
const REDUCED_LEVELS = 3;
/** Pixels refaits autour de la partie repeinte : une réduction mélange des pixels voisins. */
const EDGE_PIXELS = 4;
/** Pixels copiés en plus autour de la partie refaite, pour que son bord soit réduit comme le reste. */
const COPY_MARGIN_PIXELS = 8;

const partCanvas = createTerrainCanvas(),
  partContext = partCanvas.getContext('2d')!;

/** Oublie les versions réduites : le terrain entier a été repeint. */
export function forgetTerrainMipmaps() {
  appState.terrainMipmaps = [];
}

/** Le terrain peint, réduit d'avance pour l'échelle `scale`. */
export function terrainMipmapFor(scale: number): HTMLCanvasElement {
  let source = appState.terrainCanvas,
    remainingScale = scale;
  for (let level = 0; level < REDUCED_LEVELS && remainingScale <= LARGEST_REDUCED_SCALE; level++) {
    appState.terrainMipmaps[level] ??= createReducedCopy(source);
    source = appState.terrainMipmaps[level];
    remainingScale *= 2;
  }
  return source;
}

/** Une copie de `source`, deux fois plus petite. */
function createReducedCopy(source: HTMLCanvasElement): HTMLCanvasElement {
  const reduced = createTerrainCanvas();
  reduced.width = Math.max(1, source.width >> 1);
  reduced.height = Math.max(1, source.height >> 1);
  const context = reduced.getContext('2d')!;
  context.imageSmoothingEnabled = true;
  context.imageSmoothingQuality = 'high';
  context.drawImage(source, 0, 0, reduced.width, reduced.height);
  return reduced;
}

/** Une partie d'une version réduite, en pixels. */
interface PixelBox {
  left: number;
  top: number;
  width: number;
  height: number;
}

/** Refait une partie de `reduced` à partir de `source`, deux fois plus grande. */
function refreshPart(reduced: HTMLCanvasElement, source: HTMLCanvasElement, { left, top, width, height }: PixelBox) {
  const context = reduced.getContext('2d')!,
    copyLeft = left - COPY_MARGIN_PIXELS,
    copyTop = top - COPY_MARGIN_PIXELS,
    copyWidth = width + 2 * COPY_MARGIN_PIXELS,
    copyHeight = height + 2 * COPY_MARGIN_PIXELS;
  // réduire un petit morceau copié à part évite au navigateur de préparer toute la grande image à chaque pas
  partCanvas.width = copyWidth * 2;
  partCanvas.height = copyHeight * 2;
  partContext.drawImage(source, -copyLeft * 2, -copyTop * 2);
  context.save();
  context.beginPath();
  context.rect(left, top, width, height);
  context.clip();
  context.imageSmoothingEnabled = true;
  context.imageSmoothingQuality = 'high';
  context.drawImage(partCanvas, copyLeft, copyTop, copyWidth, copyHeight);
  context.restore();
}

/** Refait les versions réduites sur les cases de `box`, qui viennent d'être repeintes. */
export function refreshTerrainMipmaps(box: CellBox) {
  let source = appState.terrainCanvas,
    pixelsPerCell = appState.cellSize * appState.terrainScale;
  for (const reduced of appState.terrainMipmaps) {
    pixelsPerCell /= 2;
    const left = Math.floor(box.x0 * pixelsPerCell) - EDGE_PIXELS,
      top = Math.floor(box.y0 * pixelsPerCell) - EDGE_PIXELS,
      right = Math.ceil((box.x1 + 1) * pixelsPerCell) + EDGE_PIXELS,
      bottom = Math.ceil((box.y1 + 1) * pixelsPerCell) + EDGE_PIXELS;
    refreshPart(reduced, source, { left, top, width: right - left, height: bottom - top });
    source = reduced;
  }
}
