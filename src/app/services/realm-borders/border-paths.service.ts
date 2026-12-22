/**
 * border-paths.service
 * Les tracés « Frontière » posés par le bouton « Tracer les frontières et les postes » : ils suivent les royaumes,
 * et sont retracés quand un territoire change pour ne jamais rester en arrière.
 */
import { appState } from '../../core/state.js';
import { newUniqueId, round1 } from '../../core/utils/math.util.js';
import { currentBorderLines } from './border-graph.service.js';
import { currentRealmGrid, softenedLine } from './realm-lattice.js';

/** Écart entre deux points du tracé, en pixels de carte. */
const PATH_POINT_SPACING_PIXELS = 16;
/** Une frontière d'une seule arête est trop courte pour être tracée. */
const MIN_LINE_NODES = 3;

/** Remplace les frontières automatiques par celles des royaumes actuels. Renvoie leur nombre. */
export function traceBorderPaths(): number {
  const grid = currentRealmGrid(),
    keepEvery = Math.max(1, Math.round(PATH_POINT_SPACING_PIXELS / grid.cellSize)),
    lines = currentBorderLines().filter((line) => line.length >= MIN_LINE_NODES);
  appState.currentMap.paths = appState.currentMap.paths.filter((path) => path.auto !== 'border');
  for (const line of lines)
    appState.currentMap.paths.push({
      id: newUniqueId(),
      t: 'frontiere',
      pts: softenedLine(grid, line)
        .filter((_, index) => index % keepEvery === 0 || index === line.length - 1)
        .map(([x, y]) => [round1(x), round1(y)]),
      w: 1,
      auto: 'border',
    });
  return lines.length;
}

/** Retrace les frontières automatiques, s'il y en a sur la carte. */
export function refreshBorderPaths() {
  if (appState.currentMap.paths.some((path) => path.auto === 'border')) traceBorderPaths();
}
