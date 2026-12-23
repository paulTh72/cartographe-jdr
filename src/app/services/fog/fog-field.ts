/**
 * fog-field
 * La grille du brouillard, adoucie : de 0 (caché) à 1 (levé), avec un fondu au bord au lieu de marches d'escalier.
 * Après un coup de pinceau, seule la partie touchée est recalculée.
 */

/** Un rectangle de points de la grille, bords compris. */
export interface GridArea {
  left: number;
  top: number;
  right: number;
  bottom: number;
}

/** Nombre de passages du flou, chacun d'un point de chaque côté : plus il y en a, plus le bord est doux. */
const BLUR_PASSES = 4;
/** Un point change jusqu'à cette distance quand la grille change. */
export const FIELD_REACH = BLUR_PASSES;

/** Le même rectangle, agrandi de `margin` points sans sortir de la grille. */
export const growArea = (area: GridArea, margin: number, columns: number, rows: number): GridArea => ({
  left: Math.max(0, area.left - margin),
  top: Math.max(0, area.top - margin),
  right: Math.min(columns - 1, area.right + margin),
  bottom: Math.min(rows - 1, area.bottom + margin),
});

/** Moyenne de chaque point avec ses deux voisins, à `step` places l'un de l'autre, le long de lignes de `length`. */
function blurLines(source: Float32Array, target: Float32Array, starts: number[], step: number, length: number) {
  for (const start of starts)
    for (let i = 0; i < length; i++) {
      const at = start + i * step,
        before = i ? at - step : at,
        after = i < length - 1 ? at + step : at;
      target[at] = (source[before] + source[at] + source[after]) / 3;
    }
}

/** Recalcule le fondu `field` autour du rectangle `area` de la grille `lifted`. Renvoie la partie qui a changé. */
export function softenFog(
  lifted: Uint8Array,
  field: Float32Array,
  columns: number,
  rows: number,
  area: GridArea,
): GridArea {
  const changed = growArea(area, FIELD_REACH, columns, rows),
    // le flou des bords a besoin des points un peu plus loin
    read = growArea(changed, FIELD_REACH, columns, rows),
    width = read.right - read.left + 1,
    height = read.bottom - read.top + 1,
    rowStarts = Array.from({ length: height }, (_, row) => row * width),
    columnStarts = Array.from({ length: width }, (_, column) => column),
    soft = new Float32Array(width * height),
    draft = new Float32Array(width * height);
  for (let row = 0; row < height; row++)
    for (let column = 0; column < width; column++)
      soft[row * width + column] = lifted[(read.top + row) * columns + read.left + column];
  for (let pass = 0; pass < BLUR_PASSES; pass++) {
    blurLines(soft, draft, rowStarts, 1, width);
    blurLines(draft, soft, columnStarts, width, height);
  }
  for (let row = changed.top; row <= changed.bottom; row++)
    for (let column = changed.left; column <= changed.right; column++)
      field[row * columns + column] = soft[(row - read.top) * width + column - read.left];
  return changed;
}
