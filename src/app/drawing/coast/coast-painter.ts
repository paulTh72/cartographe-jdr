/**
 * coast-painter
 * Les côtes de la carte du monde dans chaque style. Dans l'ordre : ce qui borde l'eau (lignes d'eau parallèles ou mer
 * gravée), ce qui borde la terre (lavis), puis le liseré clair et le trait de côte.
 */
import { activeMapStyle, worldTerrainColor } from '../../core/render-style.js';
import { appState } from '../../core/state.js';
import { currentMapLayout } from '../../models/layout.model.js';
import type { Ripples } from '../../models/style.model.js';
import { isWater, WORLD_TERRAINS } from '../../models/terrain.model.js';
import { coastLines, tracePath } from '../../services/contour.service.js';
import { terrainUnderUnknownLands } from '../../services/unknown-lands/known-terrain.js';
import { isOnWhitePaper } from '../style-filter.js';
import { engraveSea } from './engraved-sea.js';

/** Couches du lavis au bord de la terre : plus nombreuses, passage plus doux. */
const WASH_LAYERS = 7;
/** Le rectangle qui entoure la carte dépasse d'autant : la mer continue au-delà du bord. */
const OUTSIDE_MARGIN = 1e4;

/** Trace le contour de la terre dans le contexte courant. */
type TraceLand = (context: CanvasRenderingContext2D) => void;

/** Peint les côtes entre les hauteurs `top` et `bottom` ; elles sont calculées sur toute la carte, sans raccord visible. */
export function paintCoast(context: CanvasRenderingContext2D, top: number, bottom: number) {
  const lines = coastLines();
  if (!lines.length) return;
  const { coast } = activeMapStyle.current,
    traceLand: TraceLand = (c) => tracePath(c, lines);
  insideSea(context, traceLand, () => {
    const engraving = engravedSeaColor();
    strokeRipples(context, traceLand);
    if (engraving) engraveSea(context, currentSeaMap(), engraving, { top, bottom });
  });
  if (coast.landWash) washLandEdge(context, traceLand);
  strokeOutline(context, traceLand, ...coast.halo);
  strokeOutline(context, traceLand, ...coast.line);
}

function strokeOutline(context: CanvasRenderingContext2D, traceLand: TraceLand, color: string, width: number) {
  context.strokeStyle = color;
  context.lineWidth = width;
  context.lineCap = 'round';
  context.lineJoin = 'round';
  context.beginPath();
  traceLand(context);
  context.stroke();
}

/** Limite un dessin à l'eau : tout ce qui entoure la terre, et les lacs. */
export function insideSea(context: CanvasRenderingContext2D, traceLand: TraceLand, draw: () => void) {
  const { w, h } = appState.currentMap;
  context.save();
  context.beginPath();
  context.rect(
    -OUTSIDE_MARGIN,
    -OUTSIDE_MARGIN,
    2 * OUTSIDE_MARGIN + w * appState.cellSize,
    2 * OUTSIDE_MARGIN + h * appState.cellSize,
  );
  traceLand(context);
  context.clip('evenodd');
  draw();
  context.restore();
}

/** Lignes d'eau à dessiner : celles du style, ou celles que la carte a demandées. */
function chosenRipples(): Ripples | undefined {
  const { coast } = activeMapStyle.current;
  return coast.ripples ?? (currentMapLayout().waterLines ? coast.optionalRipples : undefined);
}

/** Couleur de la mer gravée ; rien si le style n'en a pas, ou si des lignes d'eau la remplacent. */
export function engravedSeaColor(): string | undefined {
  return chosenRipples() ? undefined : activeMapStyle.current.coast.engravedSea;
}

/** Lignes d'eau parallèles à la côte : de la plus éloignée à la plus proche, chacune évidée par la couleur de la mer. */
export function strokeRipples(context: CanvasRenderingContext2D, traceLand: TraceLand) {
  const ripples = chosenRipples(),
    seaColor = worldTerrainColor('o', WORLD_TERRAINS.o.c);
  if (!ripples) return;
  // une encre légère disparaîtrait sur le papier blanc
  const ink = isOnWhitePaper() ? activeMapStyle.current.coast.line[0] : ripples.col;
  for (let i = ripples.n; i >= 1; i--) {
    strokeOutline(context, traceLand, ink, i * ripples.gap * 2 + 1);
    strokeOutline(context, traceLand, seaColor, i * ripples.gap * 2 - 0.4);
  }
}

/** Lavis au bord de la terre : des couches de plus en plus larges, donc plus foncé contre la côte. */
export function washLandEdge(context: CanvasRenderingContext2D, traceLand: TraceLand) {
  const { landWash } = activeMapStyle.current.coast;
  if (!landWash) return;
  context.save();
  context.beginPath();
  traceLand(context);
  context.clip('evenodd');
  for (let layer = 1; layer <= WASH_LAYERS; layer++)
    strokeOutline(context, traceLand, landWash.color, (landWash.width * 2 * layer) / WASH_LAYERS);
  context.restore();
}

/** La carte ouverte, vue par la mer gravée. */
function currentSeaMap() {
  const { w: columns, h: rows, cells } = appState.currentMap,
    terrain = terrainUnderUnknownLands(cells, columns);
  return { columns, rows, cellSize: appState.cellSize, isSea: (cell: number) => isWater(terrain[cell]) };
}
