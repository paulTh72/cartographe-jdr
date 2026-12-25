/**
 * grid.util
 * Calculs sur la grille des cases d'une carte : distance à des cases données, cases traversées par des tracés.
 */

/** Les quatre voisines d'une case. */
const NEIGHBOR_STEPS = [
  [1, 0],
  [-1, 0],
  [0, 1],
  [0, -1],
];

/**
 * Nombre de pas (sans diagonale) de chaque case à la plus proche de celles que `isSource` accepte ; -1 partout s'il
 * n'y en a aucune.
 */
export function stepsToNearestCell(width: number, height: number, isSource: (cell: number) => boolean): Int16Array {
  const steps = new Int16Array(width * height).fill(-1),
    queue: number[] = [];
  for (let cell = 0; cell < width * height; cell++)
    if (isSource(cell)) {
      steps[cell] = 0;
      queue.push(cell);
    }
  // la file s'allonge pendant qu'on la lit : les cases sont vues de la plus proche à la plus lointaine
  for (let rank = 0; rank < queue.length; rank++) {
    const cell = queue[rank],
      x = cell % width,
      y = (cell / width) | 0;
    for (const [dx, dy] of NEIGHBOR_STEPS) {
      const nextX = x + dx,
        nextY = y + dy,
        next = nextY * width + nextX;
      if (nextX < 0 || nextY < 0 || nextX >= width || nextY >= height || steps[next] >= 0) continue;
      steps[next] = steps[cell] + 1;
      queue.push(next);
    }
  }
  return steps;
}

/** Marque d'un 1 les cases traversées par ces lignes, dont les points sont en unités de dessin. */
export function markCrossedCells(lines: number[][][], width: number, height: number, cellSize: number): Uint8Array {
  const crossed = new Uint8Array(width * height);
  for (const points of lines)
    for (let i = 1; i < points.length; i++) {
      const [startX, startY] = points[i - 1],
        [endX, endY] = points[i],
        // un point toutes les demi-cases, pour n'en sauter aucune
        stepCount = Math.max(1, Math.ceil(Math.hypot(endX - startX, endY - startY) / (cellSize / 2)));
      for (let step = 0; step <= stepCount; step++) {
        const x = Math.floor((startX + ((endX - startX) * step) / stepCount) / cellSize),
          y = Math.floor((startY + ((endY - startY) * step) / stepCount) / cellSize);
        if (x >= 0 && y >= 0 && x < width && y < height) crossed[y * width + x] = 1;
      }
    }
  return crossed;
}
