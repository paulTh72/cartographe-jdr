/**
 * city-flagstones
 * Dalles des places d'un plan de ville, posées en rangs décalés comme un vrai dallage : les joints se suivent
 * d'une case à l'autre et ne retombent jamais sur la grille des cases.
 */
import { randomAt } from '../../core/utils/math.util.js';

/** Rangs de dalles dans la hauteur d'une case. */
const ROWS_PER_CELL = 3;
/** Longueur moyenne d'une dalle, en unités de dessin. */
const FLAGSTONE_LENGTH = 7;
/** Écart de longueur entre deux dalles, en unités de dessin. */
const FLAGSTONE_LENGTH_SPREAD = 3;
/** Couleur des joints. */
const JOINT_COLOR = 'rgba(90,80,60,.25)';
/** Graines des tirages (décalage d'un rang, longueur de chaque dalle). */
const ROW_OFFSET_SEED = 61;
const FLAGSTONE_SEED = 62;

/** Abscisses des joints d'un rang entre `left` et `right` : elles ne dépendent que du rang, pas de la case. */
function jointsOfRow(row: number, left: number, right: number): number[] {
  const step = FLAGSTONE_LENGTH;
  const firstStone = Math.floor(left / step) - 1,
    joints: number[] = [];
  for (let stone = firstStone; stone * step <= right + step; stone++) {
    const joint =
      stone * step +
      (randomAt(row, stone, FLAGSTONE_SEED) - 0.5) * FLAGSTONE_LENGTH_SPREAD +
      randomAt(row, 0, ROW_OFFSET_SEED) * step;
    if (joint > left && joint < right) joints.push(joint);
  }
  return joints;
}

/** Dessine les dalles de la case (x, y), de côté `cellSize`. */
export function drawFlagstones(context: CanvasRenderingContext2D, x: number, y: number, cellSize: number) {
  const left = x * cellSize,
    top = y * cellSize,
    rowHeight = cellSize / ROWS_PER_CELL;
  context.strokeStyle = JOINT_COLOR;
  context.beginPath();
  for (let k = 0; k < ROWS_PER_CELL; k++) {
    const row = y * ROWS_PER_CELL + k,
      rowTop = top + k * rowHeight;
    context.moveTo(left, rowTop);
    context.lineTo(left + cellSize, rowTop);
    for (const joint of jointsOfRow(row, left, left + cellSize)) {
      context.moveTo(joint, rowTop);
      context.lineTo(joint, rowTop + rowHeight);
    }
  }
  context.stroke();
}
