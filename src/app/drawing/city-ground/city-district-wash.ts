/**
 * city-district-wash
 * Quartiers d'un plan de ville peints comme un lavis léger, sans pointillés : chaque quartier a sa teinte,
 * ses limites sont arrondies et passent au milieu des rues (voir city-district-areas). Le lavis se calcule
 * une fois pour toute la carte, puis chaque partie redessinée le reprend tel quel, sans raccord.
 * Les styles à l'encre cernent les quartiers au lieu de les laver (voir city-district-edges).
 */
import { appState } from '../../core/state.js';
import { activeMapStyle, toRGB } from '../../core/render-style.js';
import { DISTRICTS } from '../../models/terrain.model.js';
import { DistrictGrid, computeDistrictGrid } from './city-district-areas.js';
import { DistrictEdge, findDistrictEdges, paintDistrictEdges } from './city-district-edges.js';
import { createMemoryCanvas } from '../../core/utils/canvas.util.js';

/** Opacité de la teinte d'un quartier sur le terrain. */
const DISTRICT_OPACITY = 0.26;
/** Flou qui fond le bord du lavis, en unités de dessin. */
const WASH_BLUR = 1.5;
/** Code des cases sans quartier. */
const NO_DISTRICT = '0';

let cachedWash: { key: string; canvas: HTMLCanvasElement } | null = null;
let cachedEdges: { key: string; edges: DistrictEdge[] } | null = null;

/** Le lavis de toute la carte, un pixel par point de la grille fine. */
function paintDistrictWash(grid: DistrictGrid): HTMLCanvasElement {
  const canvas = createMemoryCanvas();
  canvas.width = grid.width;
  canvas.height = grid.height;
  const context = canvas.getContext('2d')!,
    image = context.createImageData(grid.width, grid.height),
    colors = Object.keys(DISTRICTS).map((code) => toRGB(DISTRICTS[code].c)),
    alpha = Math.round(DISTRICT_OPACITY * 255);
  for (let i = 0; i < grid.codes.length; i++) {
    const code = grid.codes[i];
    if (code) image.data.set([...colors[code], alpha], i * 4);
  }
  context.putImageData(image, 0, 0);
  return canvas;
}

/** Repère du lavis en cache : il change quand un quartier est repeint, un terrain changé ou une rue déplacée. */
function districtWashKey(): string {
  const cityMap = appState.currentMap,
    paths = cityMap.paths.map((path) => path.t + (path.w || 1) + path.pts.join(';'));
  return [cityMap.w, cityMap.dist!.join(''), cityMap.cells.join(''), ...paths].join('|');
}

/** Peint les quartiers sur toute la carte de ville (le dessin est déjà coupé à la partie redessinée). */
export function paintCityDistricts(context: CanvasRenderingContext2D) {
  const cityMap = appState.currentMap;
  if (!cityMap.dist || cityMap.dist.every((code) => code === NO_DISTRICT)) return;
  const key = districtWashKey();
  if (activeMapStyle.current.outlinesDistricts) {
    if (cachedEdges?.key !== key) {
      const { cellSize } = appState;
      cachedEdges = { key, edges: findDistrictEdges(computeDistrictGrid(cityMap, cellSize), cityMap, cellSize) };
    }
    paintDistrictEdges(context, cachedEdges.edges);
    return;
  }
  if (cachedWash?.key !== key)
    cachedWash = { key, canvas: paintDistrictWash(computeDistrictGrid(cityMap, appState.cellSize)) };
  context.save();
  context.imageSmoothingEnabled = true;
  context.imageSmoothingQuality = 'high';
  // le dessin peut être agrandi (export en haute définition) : le flou suit l'échelle
  const scale = context.getTransform().a;
  if ('filter' in context) context.filter = `blur(${(WASH_BLUR * scale).toFixed(1)}px)`;
  context.drawImage(cachedWash.canvas, 0, 0, cityMap.w * appState.cellSize, cityMap.h * appState.cellSize);
  context.restore();
}
