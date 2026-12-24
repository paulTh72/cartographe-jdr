/**
 * rhumb-lines
 * Lignes de rhumb des portulans (style Pirate) : elles partent de la rose des vents et traversent toute la mer,
 * sans passer sur la terre ni sur les lacs. Elles suivent la rose quand on la déplace.
 */
import { TAU } from '../../core/constants.js';
import { activeMapStyle } from '../../core/render-style.js';
import { appState } from '../../core/state.js';
import type { MapItem } from '../../models/map.model.js';
import { coastKey, coastLines, tracePath } from '../../services/contour.service.js';
import { insideSea } from './coast-painter.js';

/** Lettre des lacs dans les cartes enregistrées. */
const LAKE = 'l';
/** Nombre de lignes, une par aire de vent, et une ligne appuyée toutes les quatre. */
const LINE_COUNT = 32;
const LINES_PER_MAIN_WIND = 4;
const LINE_WIDTH = 0.5;
const MAIN_LINE_WIDTH = 0.9;

/** Contour de la terre sans ses lacs, pour les côtes `key`. */
let landWithoutLakes: { key: string; lines: ReturnType<typeof coastLines> } | null = null;

/** Dessine les lignes de rhumb de la carte du monde ouverte, si son style en a et si elle a une rose des vents. */
export function drawRhumbLines(context: CanvasRenderingContext2D) {
  const color = activeMapStyle.current.rhumbLines,
    { objs, w, h, kind } = appState.currentMap,
    rose = objs.find((item: MapItem) => item.t === 'rose');
  if (!color || !rose || kind !== 'world') return;
  const length = Math.hypot(w, h) * appState.cellSize;
  insideSea(
    context,
    (c) => tracePath(c, outlinesWithoutLakes()),
    () => strokeWinds(context, rose, length, color),
  );
}

/** Les trente-deux lignes, de longueur `length`, autour de `center`. */
export function strokeWinds(
  context: CanvasRenderingContext2D,
  center: { x: number; y: number },
  length: number,
  color: string,
) {
  context.save();
  context.strokeStyle = color;
  context.setLineDash([]);
  for (let i = 0; i < LINE_COUNT; i++) {
    const angle = (i * TAU) / LINE_COUNT;
    context.lineWidth = i % LINES_PER_MAIN_WIND ? LINE_WIDTH : MAIN_LINE_WIDTH;
    context.beginPath();
    context.moveTo(center.x, center.y);
    context.lineTo(center.x + Math.cos(angle) * length, center.y + Math.sin(angle) * length);
    context.stroke();
  }
  context.restore();
}

function outlinesWithoutLakes() {
  const lines = coastLines(),
    key = coastKey();
  if (landWithoutLakes?.key !== key) landWithoutLakes = { key, lines: lines.filter((line) => !isLakeShore(line.pts)) };
  return landWithoutLakes.lines;
}

/** Vrai si ce contour borde un lac : son premier point touche une case de lac. */
function isLakeShore([[x, y]]: number[][]): boolean {
  const { cells, w } = appState.currentMap,
    size = appState.cellSize;
  return [-1, 0, 1].some((down) =>
    [-1, 0, 1].some((right) => cells[(Math.floor(y / size) + down) * w + Math.floor(x / size) + right] === LAKE),
  );
}
