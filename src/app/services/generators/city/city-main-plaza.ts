/**
 * city-main-plaza
 * Génération d'une ville : la grande place, un rectangle pavé près du centre.
 *
 * Sa taille change d'une ville à l'autre : le type de lieu donne une taille courante, et un tirage en fait
 * une petite place, une place ordinaire, une vaste place ou une place immense.
 * Ville organique : la place est un peu décalée du centre, et ses coins sont parfois rognés.
 */
import { appState } from '../../../core/state.js';
import type { MapData } from '../../../models/map.model.js';
import type { CityGen } from './city-context.js';
import { chooseSquarePaving } from './city-square-pavings.js';
import { ORGANIC_BLOB, STREET_TOWN } from './city-layouts.js';

/** Tailles possibles : ce qui multiplie la taille courante du type de lieu, et la chance d'être tirée. */
const PLAZA_SIZES: { factor: number; chance: number }[] = [
  { factor: 0.8, chance: 0.2 },
  { factor: 1.2, chance: 0.35 },
  { factor: 1.7, chance: 0.27 },
  { factor: 2.3, chance: 0.18 },
];
/** La largeur et la hauteur s'écartent chacune de la taille tirée d'au plus cette part : place longue ou carrée. */
const PLAZA_PROPORTION_SPREAD = 0.18;
/** Largeur et hauteur de la place, au plus, en part du rayon de la ville : il doit rester des maisons autour. */
const PLAZA_MAX_SHARE = 0.72;
/** La même limite quand l'eau ou une vieille muraille passe près du centre. */
const PLAZA_MAX_SHARE_IN_TIGHT_LAYOUT = 0.45;
/** Plus petit côté d'une place, en cases. */
const PLAZA_MIN_CELLS = 2;
/** Ville organique : décalage de la place par rapport au centre (plutôt du côté opposé à l'eau, à l'est). */
const PLAZA_SHIFT_WEST = 0.12;
const PLAZA_SHIFT_SPREAD = 0.24;
/** Un coin rogné enlève un triangle dont le côté vaut cette part du petit côté de la place. */
const CUT_CORNER_SHARE = 0.25;
/** Chance que chaque coin soit rogné. */
const CUT_CORNER_CHANCE = 0.5;

/** Pose la grande place sur la carte. Renvoie son rectangle, en unités de dessin. */
export function stampPlaza(
  c: CityGen,
  cityMap: MapData,
  rand: () => number,
  { centerX, centerY, radius }: { centerX: number; centerY: number; radius: number },
) {
  const { W, organic } = c,
    cellSize = appState.cellSize,
    { columns, rows } = choosePlazaSize(c, rand, radius / cellSize);
  const shiftX = organic ? (rand() * PLAZA_SHIFT_SPREAD - PLAZA_SHIFT_WEST) * radius : 0,
    shiftY = organic ? (rand() - 0.5) * PLAZA_SHIFT_SPREAD * radius : 0,
    firstColumn = Math.round((centerX + shiftX) / cellSize - columns / 2),
    firstRow = Math.round((centerY + shiftY) / cellSize - rows / 2);
  const cutCorners = chooseCutCorners(organic && columns > 3 && rows > 2, rand),
    paving = chooseSquarePaving(c, 'main', rand),
    cutCells = Math.max(1, Math.round(Math.min(columns, rows) * CUT_CORNER_SHARE));
  for (let row = 0; row < rows; row++)
    for (let column = 0; column < columns; column++) {
      const isRight = column >= columns / 2,
        isBottom = row >= rows / 2,
        cellsToCorner = (isRight ? columns - 1 - column : column) + (isBottom ? rows - 1 - row : row);
      if (cutCorners[(isBottom ? 2 : 0) + (isRight ? 1 : 0)] && cellsToCorner < cutCells) continue;
      cityMap.cells[(firstRow + row) * W + firstColumn + column] = paving;
    }
  return {
    x0: firstColumn * cellSize,
    y0: firstRow * cellSize,
    x1: (firstColumn + columns) * cellSize,
    y1: (firstRow + rows) * cellSize,
  };
}

/** Tire la taille de la place, en cases, sans dépasser la part permise du rayon de la ville. */
function choosePlazaSize(c: CityGen, rand: () => number, radiusInCells: number) {
  const { plazaWidth, plazaHeight } = c.profile,
    isTight = c.layout !== ORGANIC_BLOB && c.layout !== STREET_TOWN,
    maxCells = radiusInCells * (isTight ? PLAZA_MAX_SHARE_IN_TIGHT_LAYOUT : PLAZA_MAX_SHARE),
    factor = pickPlazaFactor(rand()),
    sideInCells = (usualCells: number) => {
      const proportion = 1 + (rand() * 2 - 1) * PLAZA_PROPORTION_SPREAD;
      return Math.max(PLAZA_MIN_CELLS, Math.round(Math.min(maxCells, usualCells * factor * proportion)));
    };
  return { columns: sideInCells(plazaWidth), rows: sideInCells(plazaHeight) };
}

/** Le multiplicateur de taille qui correspond à un tirage entre 0 et 1, selon les chances de PLAZA_SIZES. */
function pickPlazaFactor(draw: number): number {
  let remaining = draw;
  for (const { factor, chance } of PLAZA_SIZES) {
    remaining -= chance;
    if (remaining < 0) return factor;
  }
  return PLAZA_SIZES[PLAZA_SIZES.length - 1].factor;
}

/** Les coins à rogner (haut gauche, haut droit, bas gauche, bas droit) : aucun si la place ne s'y prête pas. */
function chooseCutCorners(canCut: boolean, rand: () => number): boolean[] {
  return [0, 1, 2, 3].map(() => canCut && rand() < CUT_CORNER_CHANCE);
}
