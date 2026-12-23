/**
 * brush.service
 * Pinceau et lasso : peindre le terrain ou les quartiers, ajouter ou enlever de la terre.
 */
import { appState } from '../../core/state.js';
import { pointInPolygon } from '../../core/utils/math.util.js';
import { toolOptions } from '../../models/editor.model.js';
import type { MapPoint } from '../../models/pointer-gesture.model.js';
import { isWater, UNKNOWN_LAND } from '../../models/terrain.model.js';
import { requestMapRedraw, requestTerrainRedraw } from '../scene.service.js';
import { renderRegion } from '../terrain-render.service.js';
import { chosenPaintCode, paintedLayer } from './tool-choice.js';

/** Rayon du pinceau en cases, selon sa taille (1 : une seule case). */
export const brushRadius = (size: number) => Math.max(0, Math.round(((size - 1) * 16) / appState.cellSize));

/** Ce que devient une case peinte, d'après son code actuel ; `undefined` : elle ne change pas. */
type CellPainter = (code: string) => string | undefined;

/** Partie du rayon ajoutée au rond du pinceau : sans elle, un petit pinceau serait un losange. */
const BRUSH_ROUNDNESS = 0.8;
/** Cases redessinées autour de celles qui ont changé : leur dessin dépend de leurs voisines. */
const REDRAW_MARGIN = 2;

/**
 * Peint `cells` au pinceau le long du trait `from` → `to`, sans trou même si le doigt va vite.
 * `canPaint`, s'il est donné, dit si une case a le droit de changer.
 */
export function brushLine(
  from: MapPoint,
  to: MapPoint,
  size: number,
  cells: string[],
  painter: CellPainter,
  canPaint?: (cell: number) => boolean,
) {
  const { cellSize } = appState,
    { w: mapWidth, h: mapHeight } = appState.currentMap,
    brushCells = cellsUnderBrush(brushRadius(size)),
    stepCount = Math.max(1, Math.ceil(Math.hypot(to.x - from.x, to.y - from.y) / (cellSize * 0.5))),
    changedCells: number[] = [];
  for (let i = 0; i <= stepCount; i++) {
    const centerX = Math.floor((from.x + ((to.x - from.x) * i) / stepCount) / cellSize),
      centerY = Math.floor((from.y + ((to.y - from.y) * i) / stepCount) / cellSize);
    for (const [dx, dy] of brushCells) {
      const x = centerX + dx,
        y = centerY + dy;
      if (x < 0 || y < 0 || x >= mapWidth || y >= mapHeight) continue;
      const cell = y * mapWidth + x;
      if (canPaint && !canPaint(cell)) continue;
      const newCode = painter(cells[cell]);
      if (newCode === undefined || cells[cell] === newCode) continue;
      cells[cell] = newCode;
      changedCells.push(cell);
    }
  }
  if (!changedCells.length) return;
  redrawCells(changedCells, mapWidth);
  if (appState.pointerGesture) appState.pointerGesture.hit = true;
}

/** Écarts [dx, dy] des cases que couvre un pinceau rond, autour de sa case du milieu. */
function cellsUnderBrush(radius: number): number[][] {
  const offsets: number[][] = [];
  for (let dy = -radius; dy <= radius; dy++)
    for (let dx = -radius; dx <= radius; dx++)
      if (dx * dx + dy * dy <= radius * radius + radius * BRUSH_ROUNDNESS) offsets.push([dx, dy]);
  return offsets;
}

/** Redessine le terrain du rectangle qui contient ces cases. */
function redrawCells(cells: number[], mapWidth: number) {
  let left = Infinity,
    top = Infinity,
    right = -1,
    bottom = -1;
  for (const cell of cells) {
    const x = cell % mapWidth,
      y = Math.floor(cell / mapWidth);
    left = Math.min(left, x);
    top = Math.min(top, y);
    right = Math.max(right, x);
    bottom = Math.max(bottom, y);
  }
  requestTerrainRedraw(
    renderRegion(left - REDRAW_MARGIN, top - REDRAW_MARGIN, right + REDRAW_MARGIN, bottom + REDRAW_MARGIN),
  );
}

/** Avec « Ne peindre que sur les terres », ce terrain laisse-t-il la mer ? L'inconnu, lui, couvre tout. */
export const protectsSea = (terrain: string) => !isWater(terrain) && terrain !== UNKNOWN_LAND;

/** Ce que fait l'outil Peindre d'une case. */
function chosenPainter(): CellPainter {
  const v = chosenPaintCode();
  return appState.currentMap.kind === 'world' && toolOptions.paintLandOnly && protectsSea(v)
    ? (o) => (isWater(o) ? undefined : v)
    : () => v;
}

/** Ce que fait le pinceau des formes : ajouter de la terre, ou en enlever. */
export const shapeBrushEffect = (): CellPainter =>
  toolOptions.landShapeAdds ? (o) => (isWater(o) ? 'p' : undefined) : (o) => (isWater(o) ? undefined : 'o');

/** Peint avec l'outil Peindre le long du trait `a` → `b`. */
export function paintLine(a: MapPoint, b: MapPoint) {
  brushLine(a, b, toolOptions.brushSize, paintedLayer(), chosenPainter());
}

/** Ajoute ou enlève la terre entourée au lasso ; renvoie false si rien ne change. */
export function fillLasso(pts: number[][]): boolean {
  const f = shapeBrushEffect(),
    W = appState.currentMap.w,
    H = appState.currentMap.h,
    C = appState.currentMap.cells;
  let x0 = 1e9,
    y0 = 1e9,
    x1 = -1e9,
    y1 = -1e9;
  for (const [p, q] of pts) {
    x0 = Math.min(x0, p);
    y0 = Math.min(y0, q);
    x1 = Math.max(x1, p);
    y1 = Math.max(y1, q);
  }
  const cx0 = Math.max(0, Math.floor(x0 / appState.cellSize)),
    cy0 = Math.max(0, Math.floor(y0 / appState.cellSize)),
    cx1 = Math.min(W - 1, Math.floor(x1 / appState.cellSize)),
    cy1 = Math.min(H - 1, Math.floor(y1 / appState.cellSize));
  let ch = false;
  for (let y = cy0; y <= cy1; y++)
    for (let x = cx0; x <= cx1; x++) {
      if (!pointInPolygon((x + 0.5) * appState.cellSize, (y + 0.5) * appState.cellSize, pts)) continue;
      const k = y * W + x,
        nv = f(C[k]);
      if (nv !== undefined && C[k] !== nv) {
        C[k] = nv;
        ch = true;
      }
    }
  if (ch) renderRegion(cx0 - 2, cy0 - 2, cx1 + 2, cy1 + 2);
  requestMapRedraw();
  return ch;
}
