/**
 * city-pavings
 * Les places pavées d'un plan de ville : chaque pavage est peint dans le contour lisse de ses cases, puis bordé d'un
 * trait. Une rosace est centrée sur sa place : quand la place change, il faut la redessiner en entier
 * (voir `includeWholeRosettes`).
 */
import { blendColors } from '../plazas/plaza-colors.js';
import { countrysideTonesForCurrentStyle } from '../countryside/countryside-tones.js';
import { drawPaving } from '../pavings/pavings.js';
import type { PavingArea } from '../pavings/paving-pen.js';
import type { Point } from '../sea-waves/wave-brush.js';
import { cityTerrainColor } from '../../core/render-style.js';
import { appState } from '../../core/state.js';
import { CITY_TERRAINS, PAVING_LETTERS, PAVINGS } from '../../models/terrain.model.js';
import { traceSmoothOutlines } from './city-ground-outlines.js';

/** Bordure d'une place : épaisseur de son trait, et part d'encre dans sa couleur. */
const BORDER_WIDTH = 0.9;
const BORDER_STRENGTH = 0.7;
/** Le contour lisse déborde un peu des cases d'une rosace : on la peint jusqu'à cette part de case au-delà. */
const ROSETTE_MARGIN = 0.5;

/** Une rosace : ses cases, son rectangle en cases, et son milieu en unités de plan. */
interface RosetteSquare {
  cells: number[];
  bounds: CellBounds;
  center: Point;
}

/** Un rectangle de cases, bords compris. */
export interface CellBounds {
  x0: number;
  y0: number;
  x1: number;
  y1: number;
}

/** Ce qu'on calcule une fois par état de la carte : le contour de chaque pavage présent, et les rosaces. */
interface PavedGround {
  key: string;
  outlines: Map<string, Path2D>;
  rosettes: RosetteSquare[];
}

let cachedGround: PavedGround | null = null;

/** Les pavages de la carte ouverte. */
function pavedGround(): PavedGround {
  const { cells, w, h } = appState.currentMap,
    key = appState.cellSize + '|' + w + '|' + cells.join('');
  if (cachedGround?.key === key) return cachedGround;
  const outlines = new Map<string, Path2D>();
  PAVING_LETTERS.forEach((paving, i) => {
    if (!cells.includes(paving)) return;
    // Le contour prend aussi les pavages peints après lui : pas de jour entre deux pavages qui se touchent.
    outlines.set(paving, outlinePath(traceSmoothOutlines(cells, w, h, new Set(PAVING_LETTERS.slice(i)))));
  });
  cachedGround = { key, outlines, rosettes: findRosettes(cells, w, h) };
  return cachedGround;
}

/** Le chemin des boucles d'un contour, données en cases. */
function outlinePath(loops: number[][][]): Path2D {
  const path = new Path2D(),
    { cellSize } = appState;
  for (const loop of loops) {
    loop.forEach(([x, y], i) =>
      i ? path.lineTo(x * cellSize, y * cellSize) : path.moveTo(x * cellSize, y * cellSize),
    );
    path.closePath();
  }
  return path;
}

/** Les contours lisses des places pavées de la carte ouverte. */
export const pavingOutlines = (): Path2D[] => [...pavedGround().outlines.values()];

/** Les groupes de cases voisines pavées en rosace. */
function findRosettes(cells: string[], width: number, height: number): RosetteSquare[] {
  const seen = new Set<number>(),
    rosettes: RosetteSquare[] = [];
  cells.forEach((terrain, start) => {
    if (terrain !== PAVINGS.rosette || seen.has(start)) return;
    const group = [start];
    seen.add(start);
    // la liste s'allonge pendant qu'on la parcourt : chaque case y ajoute ses voisines
    for (const cell of group) {
      const x = cell % width;
      for (const [neighbor, isOnMap] of [
        [cell - 1, x > 0],
        [cell + 1, x < width - 1],
        [cell - width, cell >= width],
        [cell + width, cell < width * (height - 1)],
      ] as [number, boolean][]) {
        if (!isOnMap || seen.has(neighbor) || cells[neighbor] !== PAVINGS.rosette) continue;
        seen.add(neighbor);
        group.push(neighbor);
      }
    }
    rosettes.push(describeRosette(group, width));
  });
  return rosettes;
}

/** Le rectangle et le milieu d'une rosace, d'après ses cases. */
function describeRosette(cells: number[], width: number): RosetteSquare {
  const bounds = { x0: Infinity, y0: Infinity, x1: -Infinity, y1: -Infinity };
  let sumX = 0,
    sumY = 0;
  for (const cell of cells) {
    const x = cell % width,
      y = Math.floor(cell / width);
    bounds.x0 = Math.min(bounds.x0, x);
    bounds.y0 = Math.min(bounds.y0, y);
    bounds.x1 = Math.max(bounds.x1, x);
    bounds.y1 = Math.max(bounds.y1, y);
    sumX += x + 0.5;
    sumY += y + 0.5;
  }
  const { cellSize } = appState;
  return { cells, bounds, center: [(sumX / cells.length) * cellSize, (sumY / cells.length) * cellSize] };
}

/** Agrandit une partie à redessiner pour qu'elle prenne en entier les rosaces qu'elle touche. */
export function includeWholeRosettes(bounds: CellBounds): CellBounds {
  const whole = { ...bounds };
  for (const { bounds: rosette } of pavedGround().rosettes) {
    const touches =
      rosette.x0 <= bounds.x1 + 1 &&
      rosette.x1 >= bounds.x0 - 1 &&
      rosette.y0 <= bounds.y1 + 1 &&
      rosette.y1 >= bounds.y0 - 1;
    if (!touches) continue;
    whole.x0 = Math.min(whole.x0, rosette.x0 - 1);
    whole.y0 = Math.min(whole.y0, rosette.y0 - 1);
    whole.x1 = Math.max(whole.x1, rosette.x1 + 1);
    whole.y1 = Math.max(whole.y1, rosette.y1 + 1);
  }
  return whole;
}

/** Peint toutes les places pavées sur les cases de `bounds` ; le dessin est déjà coupé à cette partie. */
export function paintCityPavings(context: CanvasRenderingContext2D, bounds: CellBounds) {
  const { outlines, rosettes } = pavedGround();
  for (const [paving, outline] of outlines) {
    context.save();
    context.clip(outline, 'evenodd');
    if (paving === PAVINGS.rosette) for (const rosette of rosettes) paintRosette(context, rosette, bounds);
    else for (const area of pavedAreas(paving, bounds)) drawPaving(context, paving, area, [0, 0]);
    context.restore();
  }
  context.strokeStyle = blendColors(
    cityTerrainColor('q', CITY_TERRAINS.q.c),
    countrysideTonesForCurrentStyle().ink,
    BORDER_STRENGTH,
  );
  context.lineWidth = BORDER_WIDTH;
  for (const outline of outlines.values()) context.stroke(outline);
}

/** Peint une rosace sur ses propres cases (et un peu autour, où passe le contour lisse), pas sur une rosace voisine. */
function paintRosette(context: CanvasRenderingContext2D, rosette: RosetteSquare, bounds: CellBounds) {
  const { cellSize, currentMap } = appState,
    { cells, center } = rosette,
    margin = cellSize * ROSETTE_MARGIN,
    area = areaOf(rosette.bounds, bounds);
  if (!area) return;
  const path = new Path2D();
  for (const cell of cells)
    path.rect(
      (cell % currentMap.w) * cellSize - margin,
      Math.floor(cell / currentMap.w) * cellSize - margin,
      cellSize + margin * 2,
      cellSize + margin * 2,
    );
  context.save();
  context.clip(path);
  drawPaving(context, PAVINGS.rosette, area, center);
  context.restore();
}

/** Les morceaux de `bounds` où ce pavage est présent, par bandes de lignes : on ne dessine pas de pierres ailleurs. */
function pavedAreas(paving: string, bounds: CellBounds): PavingArea[] {
  const { cells, w } = appState.currentMap,
    first = PAVING_LETTERS.indexOf(paving),
    letters = new Set(PAVING_LETTERS.slice(first)),
    areas: CellBounds[] = [];
  for (let y = bounds.y0; y <= bounds.y1; y++)
    for (let x = bounds.x0; x <= bounds.x1; x++) {
      if (!letters.has(cells[y * w + x])) continue;
      const near = areas.find((area) => x >= area.x0 - 1 && x <= area.x1 + 1 && y <= area.y1 + 1);
      if (!near) {
        areas.push({ x0: x, y0: y, x1: x, y1: y });
        continue;
      }
      near.x0 = Math.min(near.x0, x);
      near.x1 = Math.max(near.x1, x);
      near.y1 = y;
    }
  return areas.map((area) => areaOf(area, bounds)).filter((area) => area !== null);
}

/** La partie commune à deux rectangles de cases, en unités de plan et un peu débordante, ou null s'il n'y en a pas. */
function areaOf(cells: CellBounds, bounds: CellBounds): PavingArea | null {
  const { cellSize } = appState,
    left = Math.max(cells.x0 - 1, bounds.x0),
    top = Math.max(cells.y0 - 1, bounds.y0),
    right = Math.min(cells.x1 + 1, bounds.x1),
    bottom = Math.min(cells.y1 + 1, bounds.y1);
  if (left > right || top > bottom) return null;
  return {
    left: left * cellSize,
    top: top * cellSize,
    right: (right + 1) * cellSize,
    bottom: (bottom + 1) * cellSize,
  };
}
