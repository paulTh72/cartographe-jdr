/**
 * unknown-lands-layer.service
 * Le parchemin des terres inconnues, gardé en image par-dessus le terrain, les tracés et les lieux connus.
 *
 * Étapes : à chaque fois qu'un morceau de terrain est repeint, mesurer la profondeur de l'inconnu puis repeindre le
 * même morceau de parchemin ; au dessin de la carte, poser l'image, puis la limite en pointillé si le bord en a une.
 */
import { activeMapStyle } from '../../core/render-style.js';
import { appState } from '../../core/state.js';
import { levelContours } from '../../drawing/marshes/level-contours.js';
import type { MapBox } from '../../drawing/unknown-lands/cloud-bank.js';
import { paintParchment } from '../../drawing/unknown-lands/parchment-painter.js';
import { knownLandsLimit, limitInk } from '../../drawing/unknown-lands/survey-lines.js';
import { wornPaperTonesFor } from '../../drawing/worn-paper/worn-paper-tones.js';
import { paperNight } from '../../drawing/layout.drawing.js';
import { currentMapLayout } from '../../models/layout.model.js';
import type { MapItem, MapPath } from '../../models/map.model.js';
import { UNKNOWN_LAND } from '../../models/terrain.model.js';
import { DEFAULT_UNKNOWN_LANDS_EDGE } from '../../models/unknown-lands.model.js';
import { vignette } from '../scene/map-scene.js';
import { growBox, wholeMap } from '../terrain-changes.js';
import type { CellBox } from '../world-decor.js';
import { type UnknownDepth, measureUnknownDepth } from './unknown-depth.js';
import { createTerrainCanvas } from '../../core/utils/canvas.util.js';

/** Au-delà des cases repeintes, le bord peut encore changer : largeur du bord, plus celle d'un nuage. */
const REPAINT_MARGIN = 56;
/** Le pointillé suit la ligne de cette profondeur ; plus courte que `MIN_LIMIT_LENGTH`, elle n'est pas tracée. */
const LIMIT_DEPTH = 6;
const MIN_LIMIT_LENGTH = 40;
/** Un tracé dont un point est plus loin que cela dans l'inconnu y a été dessiné exprès : il passe sur le parchemin. */
const DRAWN_ON_PARCHMENT_DEPTH = 20;

/** Le parchemin peint pour un terrain peint. */
interface ParchmentLayer {
  image: HTMLCanvasElement;
  /** Style, bord et papier avec lesquels l'image a été peinte. */
  look: string;
  depth: UnknownDepth;
  limit: Path2D | null;
}

/** Un parchemin par image de terrain : celle de l'écran, et celle, plus fine, d'un export. */
const layers = new WeakMap<HTMLCanvasElement, ParchmentLayer>();

const chosenEdge = () => appState.currentMap.unknownLandsEdge ?? DEFAULT_UNKNOWN_LANDS_EDGE;

/** Y a-t-il des terres inconnues sur la carte ouverte ? */
export const hasUnknownLands = () =>
  appState.currentMap.kind === 'world' && appState.currentMap.cells.includes(UNKNOWN_LAND);

const currentLook = () => [appState.currentMap.style, chosenEdge(), currentMapLayout().paper].join('|');

/** Le rectangle des cases données, élargi de la marge, dans la carte et calé sur des pixels entiers. */
function boxToRepaint(x0: number, y0: number, x1: number, y1: number, width: number, height: number): MapBox {
  const { cellSize, terrainScale } = appState,
    pixel = (position: number, size: number) => Math.max(0, Math.min(size, Math.round(position * terrainScale)));
  return {
    left: pixel(x0 * cellSize - REPAINT_MARGIN, width) / terrainScale,
    top: pixel(y0 * cellSize - REPAINT_MARGIN, height) / terrainScale,
    right: pixel((x1 + 1) * cellSize + REPAINT_MARGIN, width) / terrainScale,
    bottom: pixel((y1 + 1) * cellSize + REPAINT_MARGIN, height) / terrainScale,
  };
}

/** Le contour des terres connues, si le bord choisi le montre. */
function limitOf(depth: UnknownDepth): Path2D | null {
  if (chosenEdge() !== 'traces') return null;
  return knownLandsLimit(levelContours(depth.values, depth.grid, LIMIT_DEPTH, MIN_LIMIT_LENGTH), depth.at);
}

/** Le papier de nuit et les bords roussis de la carte touchent aussi le parchemin, sans déborder sur le connu. */
function matchMapPaper(painting: HTMLCanvasElement, box: MapBox) {
  const c = painting.getContext('2d')!,
    { currentMap, cellSize, terrainScale } = appState,
    outline = createTerrainCanvas();
  outline.width = painting.width;
  outline.height = painting.height;
  outline.getContext('2d')!.drawImage(painting, 0, 0);
  c.setTransform(terrainScale, 0, 0, terrainScale, -box.left * terrainScale, -box.top * terrainScale);
  paperNight(c, currentMap.w * cellSize, currentMap.h * cellSize);
  if (activeMapStyle.current.vignette) vignette(c, currentMap.w * cellSize, currentMap.h * cellSize);
  c.setTransform(1, 0, 0, 1, 0, 0);
  c.globalCompositeOperation = 'destination-in';
  c.drawImage(outline, 0, 0);
}

/** Les cases où la carte change quand celles de `box` sont repeintes : le bord du parchemin bouge un peu plus loin. */
function changedWithParchment(box: CellBox): CellBox {
  // le pointillé se recale sur toute la longueur de la limite
  if (chosenEdge() === 'traces') return wholeMap();
  return growBox(box, Math.ceil(REPAINT_MARGIN / appState.cellSize));
}

/**
 * Repeint le parchemin sur les cases de x0, y0 à x1, y1 ; en entier s'il n'a pas encore été peint tel qu'il doit l'être.
 * Renvoie les cases où la carte a changé.
 */
export function repaintUnknownLands(x0: number, y0: number, x1: number, y1: number): CellBox {
  const { terrainCanvas, terrainScale, currentMap } = appState,
    { width, height } = terrainCanvas;
  if (!hasUnknownLands()) {
    // le dernier morceau d'inconnu vient peut-être de disparaître
    const hadParchment = layers.delete(terrainCanvas);
    return hadParchment ? changedWithParchment({ x0, y0, x1, y1 }) : { x0, y0, x1, y1 };
  }
  const known = layers.get(terrainCanvas),
    look = currentLook(),
    canKeep = known?.look === look && known.image.width === width && known.image.height === height,
    image = canKeep ? known.image : createTerrainCanvas(),
    depth = measureUnknownDepth(currentMap),
    box = canKeep
      ? boxToRepaint(x0, y0, x1, y1, width, height)
      : boxToRepaint(0, 0, currentMap.w - 1, currentMap.h - 1, width, height);
  if (!canKeep) {
    image.width = width;
    image.height = height;
  }
  const painting = paintParchment({
      box,
      scale: terrainScale,
      edge: chosenEdge(),
      tones: wornPaperTonesFor(currentMap.style),
      depthAt: depth.at,
    }),
    left = Math.round(box.left * terrainScale),
    top = Math.round(box.top * terrainScale),
    c = image.getContext('2d')!;
  matchMapPaper(painting, box);
  c.clearRect(left, top, painting.width, painting.height);
  c.drawImage(painting, left, top);
  layers.set(terrainCanvas, { image, look, depth, limit: limitOf(depth) });
  return changedWithParchment({ x0, y0, x1, y1 });
}

/** Le parchemin de la carte ouverte, repeint s'il ne correspond plus aux réglages ; null sans terres inconnues. */
function currentLayer(): ParchmentLayer | null {
  if (!hasUnknownLands()) return null;
  if (layers.get(appState.terrainCanvas)?.look !== currentLook())
    repaintUnknownLands(0, 0, appState.currentMap.w - 1, appState.currentMap.h - 1);
  return layers.get(appState.terrainCanvas) ?? null;
}

/** Pose le parchemin sur la carte déjà dessinée. */
export function drawUnknownLands(c: CanvasRenderingContext2D) {
  const layer = currentLayer();
  if (!layer) return;
  const { currentMap, cellSize } = appState;
  c.save();
  c.imageSmoothingQuality = 'high';
  c.drawImage(layer.image, 0, 0, currentMap.w * cellSize, currentMap.h * cellSize);
  if (layer.limit) {
    c.fillStyle = limitInk(wornPaperTonesFor(currentMap.style));
    c.fill(layer.limit);
  }
  c.restore();
}

/** Le parchemin déborde de ses cases de cette distance, en unités de carte. */
const PARCHMENT_OVERFLOW = 10;

/** Les cases inconnues et le débord du parchemin : c'est là seulement qu'un tracé se redessine par-dessus lui. */
export function unknownLandsOutline(): Path2D {
  const outline = new Path2D(),
    { currentMap, cellSize } = appState,
    { cells, w: width } = currentMap;
  for (let start = 0; start < cells.length; start++) {
    if (cells[start] !== UNKNOWN_LAND) continue;
    // les cases qui se suivent sur une ligne font un seul rectangle
    let end = start;
    while ((end + 1) % width && cells[end + 1] === UNKNOWN_LAND) end++;
    outline.rect(
      (start % width) * cellSize - PARCHMENT_OVERFLOW,
      Math.floor(start / width) * cellSize - PARCHMENT_OVERFLOW,
      (end - start + 1) * cellSize + 2 * PARCHMENT_OVERFLOW,
      cellSize + 2 * PARCHMENT_OVERFLOW,
    );
    start = end;
  }
  return outline;
}

/** Ce lieu a-t-il été posé exprès sur les terres inconnues ? Il se dessine alors par-dessus le parchemin. */
export function isItemOnParchment({ x, y }: MapItem): boolean {
  const { currentMap, cellSize } = appState,
    column = Math.floor(x / cellSize),
    row = Math.floor(y / cellSize);
  if (column < 0 || row < 0 || column >= currentMap.w || row >= currentMap.h) return false;
  return currentMap.kind === 'world' && currentMap.cells[row * currentMap.w + column] === UNKNOWN_LAND;
}

/** Les tracés dessinés exprès sur les terres inconnues : eux aussi passent par-dessus le parchemin. */
export function pathsOnParchment(paths: MapPath[]): Set<MapPath> {
  const layer = currentLayer();
  if (!layer) return new Set();
  return new Set(
    paths.filter(({ pts: points }) => points?.some(([x, y]) => layer.depth.at(x, y) > DRAWN_ON_PARCHMENT_DEPTH)),
  );
}
