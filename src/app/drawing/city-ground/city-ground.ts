/**
 * city-ground
 * Sol d'un plan de ville, dans l'ordre :
 * 1. chaque case peinte de son terrain (l'eau, le sable et la terre battue d'abord en herbe) ;
 * 2. le lavis de l'herbe ;
 * 3. la terre battue, le sable puis l'eau, chacun découpé dans son contour lisse (city-ground-outlines) :
 *    plus de marches d'escalier sur les rives, les plages et les faubourgs ;
 * 4. les jardins (city-gardens) ;
 * 5. les places pavées, dans leur contour lisse (city-pavings) ;
 * 6. le trait de la rive, le long du contour lisse de l'eau.
 * Les cases enregistrées ne changent pas : les cartes d'avant prennent aussi les rives lisses.
 */
import { activeMapStyle } from '../../core/render-style.js';
import { appState } from '../../core/state.js';
import { PAVING_LETTERS } from '../../models/terrain.model.js';
import { drawCityCell } from '../terrain-decor.js';
import { paintCityGardens } from '../city-gardens/city-gardens.js';
import { paintCityGrassWash } from './city-grass-wash.js';
import { paintCityPavings } from './city-pavings.js';
import { traceSmoothOutlines } from './city-ground-outlines.js';

/** Lettres enregistrées de l'herbe, de la terre battue, du sable et de l'eau (voir CITY_TERRAINS). */
const GRASS = 'g';
const BEATEN_EARTH = 'd';
const SAND = 's';
const WATER = 'e';
/**
 * Terrains au contour lissé, du dessous au-dessus. Chacun est peint dans le contour de sa zone et de celles
 * qui passent par-dessus : le sable peint sous l'eau ne laisse pas de jour entre la plage et l'eau.
 */
const SMOOTHED_LAYERS = [
  { terrain: BEATEN_EARTH, region: new Set([BEATEN_EARTH, SAND, WATER]) },
  { terrain: SAND, region: new Set([SAND, WATER]) },
  { terrain: WATER, region: new Set([WATER]) },
];
/** Terrains peints d'abord en herbe, avant d'être repeints dans leur contour lisse. */
const SMOOTHED_TERRAINS = new Set([...SMOOTHED_LAYERS.map((layer) => layer.terrain), ...PAVING_LETTERS]);
/** Couleur et épaisseur du trait de la rive. */
const SHORELINE_COLOR = '#4b7a8c';
const SHORELINE_WIDTH = 1.2;

/** Couleur du trait de la rive : l'encre des côtes dans les styles à l'encre, où un trait bleu jurerait. */
function shorelineColor(): string {
  const { icon, coast } = activeMapStyle.current;
  return icon === 'ink' ? coast.line[0] : SHORELINE_COLOR;
}

let cachedOutlines: { key: string; paths: Map<string, Path2D> } | null = null;

/** Le contour lisse de chaque terrain lissé (une zone vide n'a pas de contour), calculé une fois par carte. */
function smoothedOutlines(): Map<string, Path2D> {
  const cityMap = appState.currentMap,
    key = appState.cellSize + '|' + cityMap.w + '|' + cityMap.cells.join('');
  if (cachedOutlines?.key === key) return cachedOutlines.paths;
  const paths = new Map<string, Path2D>();
  for (const layer of SMOOTHED_LAYERS) {
    if (!cityMap.cells.includes(layer.terrain)) continue;
    const path = new Path2D();
    for (const loop of traceSmoothOutlines(cityMap.cells, cityMap.w, cityMap.h, layer.region)) {
      loop.forEach(([x, y], i) =>
        i
          ? path.lineTo(x * appState.cellSize, y * appState.cellSize)
          : path.moveTo(x * appState.cellSize, y * appState.cellSize),
      );
      path.closePath();
    }
    paths.set(layer.terrain, path);
  }
  cachedOutlines = { key, paths };
  return paths;
}

/** Une case de la zone touche-t-elle la case (x, y) ou l'une de ses huit voisines ? */
function touchesRegion(region: Set<string>, x: number, y: number): boolean {
  const cityMap = appState.currentMap;
  for (let dy = -1; dy <= 1; dy++)
    for (let dx = -1; dx <= 1; dx++) {
      const nx = Math.min(cityMap.w - 1, Math.max(0, x + dx)),
        ny = Math.min(cityMap.h - 1, Math.max(0, y + dy));
      if (region.has(cityMap.cells[ny * cityMap.w + nx])) return true;
    }
  return false;
}

/** Peint chaque terrain lissé dans son contour, sur les cases de la partie redessinée (x0, y0) – (x1, y1). */
function paintSmoothedLayers(context: CanvasRenderingContext2D, x0: number, y0: number, x1: number, y1: number) {
  const outlines = smoothedOutlines();
  for (const layer of SMOOTHED_LAYERS) {
    const outline = outlines.get(layer.terrain);
    if (!outline) continue;
    context.save();
    context.clip(outline, 'evenodd');
    for (let y = y0; y <= y1; y++)
      for (let x = x0; x <= x1; x++) if (touchesRegion(layer.region, x, y)) drawCityCell(context, layer.terrain, x, y);
    context.restore();
  }
}

/** Peint le sol du plan de ville sur les cases (x0, y0) – (x1, y1) ; le dessin est déjà coupé à cette partie. */
export function paintCityGround(context: CanvasRenderingContext2D, x0: number, y0: number, x1: number, y1: number) {
  const cells = appState.currentMap.cells,
    width = appState.currentMap.w;
  for (let y = y0; y <= y1; y++)
    for (let x = x0; x <= x1; x++) {
      const terrain = cells[y * width + x];
      drawCityCell(context, SMOOTHED_TERRAINS.has(terrain) ? GRASS : terrain, x, y);
    }
  paintCityGrassWash(context);
  paintSmoothedLayers(context, x0, y0, x1, y1);
  paintCityGardens(context, { x0, y0, x1, y1 });
  paintCityPavings(context, { x0, y0, x1, y1 });
  const waterOutline = smoothedOutlines().get(WATER);
  if (!waterOutline) return;
  context.strokeStyle = shorelineColor();
  context.lineWidth = SHORELINE_WIDTH;
  context.stroke(waterOutline);
}
