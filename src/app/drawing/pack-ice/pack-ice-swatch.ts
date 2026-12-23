/**
 * pack-ice-swatch
 * La vignette d'une banquise (boutons du panneau) : un petit morceau de banquise au milieu de la mer.
 */
import type { PackIceLetter } from '../../models/terrain.model.js';
import { BLOCK_UNITS } from '../marshes/marsh-planting.js';
import { iceTones } from './ice-tones.js';
import { createIceZone, paintIceZones } from './pack-ice.js';

/** Finesse du bord de la banquise dessinée, en cases par bloc. */
const CELLS_PER_BLOCK = 2;

/** Dessine une vignette de `columns` × `rows` blocs de la banquise `letter`, le coin en (0, 0). */
export function drawPackIceSwatch(c: CanvasRenderingContext2D, letter: PackIceLetter, columns: number, rows: number) {
  const width = columns * CELLS_PER_BLOCK,
    height = rows * CELLS_PER_BLOCK,
    // de la glace jusqu'aux bords, sauf en bas à droite, où l'on voit son bord et la mer
    isIce = (cellX: number, cellY: number) => cellX + cellY * 1.5 < width * 1.35,
    zone = createIceZone({
      letter,
      firstColumn: -1,
      firstRow: -1,
      columns: width + 2,
      rows: height + 2,
      cellUnits: BLOCK_UNITS / CELLS_PER_BLOCK,
      contains: isIce,
      containsAnyIce: isIce,
    });
  paintIceZones(c, [zone], { left: 0, top: 0, right: columns * BLOCK_UNITS, bottom: rows * BLOCK_UNITS }, iceTones());
}
