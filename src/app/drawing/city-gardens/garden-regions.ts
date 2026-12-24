/**
 * garden-regions
 * Les jardins d'un plan de ville : chaque groupe de cases « Jardin » qui se touchent est un jardin, avec son contour
 * lisse et son modèle. Rien n'est enregistré : le modèle vient de la forme et de la place du jardin.
 */
import { appState } from '../../core/state.js';
import { randomAt } from '../../core/utils/math.util.js';
import { traceSmoothOutlines } from '../city-ground/city-ground-outlines.js';
import type { CellBounds } from '../city-ground/city-pavings.js';
import type { Point } from '../sea-waves/wave-brush.js';
import { centerOfGarden } from './enclosed-garden.js';

/** Lettres enregistrées des jardins et des champs (voir CITY_TERRAINS). */
const GARDEN = 'k';
const FIELD = 'f';
/** Un jardin clos ou un pré a au plus tant de cases : au-delà, tout est en parcelles. */
const MOST_CELLS_OF_ONE_PIECE = 60;
/** Un jardin plus petit n'a pas la place d'allées ni de bassin. */
const FEWEST_CELLS_ENCLOSED = 8;
/** Graine du choix du modèle. */
const DESIGN_SEED = 73;

/** Un jardin et ce qu'il faut pour le dessiner. */
export interface GardenRegion {
  /** Numéros de ses cases, dans l'ordre de la carte. */
  cells: Set<number>;
  bounds: CellBounds;
  design: 'parcels' | 'enclosed' | 'meadow';
  /** Contour lisse, en unités de plan. */
  outline: Point[];
  /** Croisée des allées d'un jardin clos. */
  center: Point | null;
}

let knownRegions: { key: string; regions: GardenRegion[] } | null = null;

/** Les cases voisines d'une case, par ses quatre côtés. */
function neighborsOf(cell: number, width: number): number[] {
  const column = cell % width;
  return [cell - width, cell + width, ...(column > 0 ? [cell - 1] : []), ...(column < width - 1 ? [cell + 1] : [])];
}

/** Toutes les cases de jardin reliées à celle-ci. */
function connectedCells(cells: string[], width: number, first: number): Set<number> {
  const region = new Set([first]);
  // la liste s'allonge pendant qu'on la parcourt : chaque case ajoutée est visitée à son tour
  for (const cell of region)
    for (const neighbor of neighborsOf(cell, width)) if (cells[neighbor] === GARDEN) region.add(neighbor);
  return region;
}

function boundsOf(region: Set<number>, width: number): CellBounds {
  const columns = [...region].map((cell) => cell % width),
    rows = [...region].map((cell) => Math.floor(cell / width));
  return { x0: Math.min(...columns), y0: Math.min(...rows), x1: Math.max(...columns), y1: Math.max(...rows) };
}

/** Le contour lisse du jardin, ou null s'il entoure autre chose. */
function outlineOf(region: Set<number>, { x0, y0, x1, y1 }: CellBounds, width: number): Point[] | null {
  // une rangée vide autour : le contour se referme aussi au bord de la carte
  const columns = x1 - x0 + 3,
    rows = y1 - y0 + 3,
    mask = Array.from({ length: columns * rows }, (_, i) => {
      const column = x0 - 1 + (i % columns),
        isOnMap = column >= 0 && column < width;
      return isOnMap && region.has((y0 - 1 + Math.floor(i / columns)) * width + column) ? GARDEN : '';
    }),
    loops = traceSmoothOutlines(mask, columns, rows, new Set([GARDEN]));
  if (loops.length !== 1) return null;
  return loops[0].map(([x, y]): Point => [(x + x0 - 1) * appState.cellSize, (y + y0 - 1) * appState.cellSize]);
}

/** Choisit le modèle d'un jardin et prépare son dessin. */
function describeRegion(cells: string[], width: number, region: Set<number>): GardenRegion {
  const bounds = boundsOf(region, width),
    parcels: GardenRegion = { cells: region, bounds, design: 'parcels', outline: [], center: null },
    touchesField = [...region].some((cell) => neighborsOf(cell, width).some((neighbor) => cells[neighbor] === FIELD));
  // au milieu des champs, ses parcelles prolongent les leurs
  if (touchesField || region.size > MOST_CELLS_OF_ONE_PIECE) return parcels;
  const outline = outlineOf(region, bounds, width),
    [first] = region,
    choice = randomAt(first % width, Math.floor(first / width), DESIGN_SEED);
  if (!outline || choice < 1 / 3) return parcels;
  if (choice < 2 / 3) return { ...parcels, design: 'meadow', outline };
  const center = region.size >= FEWEST_CELLS_ENCLOSED ? centerOfGarden(outline) : null;
  return center ? { ...parcels, design: 'enclosed', outline, center } : parcels;
}

/** Les jardins de la carte ouverte, cherchés de nouveau seulement quand ses cases changent. */
export function gardenRegions(): GardenRegion[] {
  const { cells, w: width } = appState.currentMap,
    key = [appState.cellSize, width, cells.join('')].join('|');
  if (knownRegions?.key === key) return knownRegions.regions;
  const seen = new Set<number>(),
    regions: GardenRegion[] = [];
  cells.forEach((terrain: string, cell: number) => {
    if (terrain !== GARDEN || seen.has(cell)) return;
    const region = connectedCells(cells, width, cell);
    for (const member of region) seen.add(member);
    regions.push(describeRegion(cells, width, region));
  });
  knownRegions = { key, regions };
  return regions;
}
