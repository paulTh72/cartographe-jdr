/**
 * river-line
 * La ligne d'une rivière, dessinée le long de ses cases. Dans l'ordre :
 *   1. un point et une largeur par case, puis la fin de la rivière (prolongée dans la mer à une embouchure) ;
 *   2. des points ajoutés entre les cases, puis lissés pour effacer l'escalier des cases ;
 *   3. les méandres (`river-meanders.ts`) ;
 *   4. l'enregistrement dans la carte.
 */
import { appState } from '../../core/state.js';
import { newUniqueId, round1 } from '../../core/utils/math.util.js';
import type { MapPath } from '../../models/map.model.js';
import { addMeanders } from './river-meanders.js';
import { isSea } from './river-terrain.js';
import {
  cellCenter,
  POINTS_PER_CELL_STEP,
  type Point,
  type RiverLine,
  type RiverTracing,
} from './river-tracing-context.js';

/** Un morceau de rivière à dessiner, de l'amont vers l'aval. */
export interface RiverSection {
  cells: number[];
  /** Case où le morceau finit, juste après ses propres cases. */
  end: number;
  /** Eau où il se jette (lettre de terrain) ; absent quand il rejoint une rivière. */
  into?: string;
  isMain: boolean;
}

/** Un morceau de rivière plus court que ça (en cases, × échelle) n'est pas dessiné. */
const MIN_SECTION_CELLS = 3;
/** Nombre de lissages : plus il y en a, moins on devine les cases. */
const SMOOTHING_PASSES = 4;
/**
 * Largeur d'une rivière : celle d'une source, ce qu'elle gagne quand le débit grossit, et son maximum.
 * L'écart reste d'environ ×3 entre l'amont et l'aval : une source n'est pas un filet à peine visible,
 * un grand fleuve pas un bras de mer.
 */
const SOURCE_WIDTH = 1.3;
const WIDTH_GAIN = 0.85;
const MAX_WIDTH = 6;
/** Largeur dessinée quand l'épaisseur du tracé vaut 1. */
const WIDTH_OF_NORMAL_PATH = 2.7;
/** Prolongement d'une embouchure dans la mer : au moins 1,5 case, ou 1,1 grande case. */
const MIN_MOUTH_EXTENSION_CELLS = 1.5;
const MOUTH_EXTENSION_LARGE_CELLS = 1.1;
/** Précision (en part de case) avec laquelle on vérifie que ce prolongement reste dans l'eau. */
const MOUTH_STEPS_PER_CELL = 4;

/** Dessine un morceau de rivière et l'ajoute à la carte ouverte. */
export function drawRiver(tracing: RiverTracing, section: RiverSection) {
  const { cells } = section,
    { scale } = tracing.network;
  if (cells.length < MIN_SECTION_CELLS * scale) return;
  const keptCells = cells.filter(
    (cell, rank) => rank % scale === 0 || rank === cells.length - 1 || tracing.junctionCells.has(cell),
  );
  const line = buildRiverLine(tracing, section, keptCells);
  line.points = smoothPoints(line.points);
  // rangs, dans la ligne, des points où arrive un affluent
  const junctionRanks: number[] = [];
  for (let k = 1; k < keptCells.length; k++)
    if (tracing.junctionCells.has(keptCells[k])) junctionRanks.push(k * POINTS_PER_CELL_STEP);
  line.points = addMeanders(tracing, line, junctionRanks, cells[0]);
  // un affluent arrivera pile sur la rivière dessinée
  keptCells.forEach((cell, k) => tracing.drawnPoints.set(cell, line.points[k * POINTS_PER_CELL_STEP]));
  saveRiver(tracing, section, line);
}

/** Ligne brute : un point par case et la fin de la rivière, avec des points ajoutés entre eux. */
function buildRiverLine(tracing: RiverTracing, section: RiverSection, keptCells: number[]): RiverLine {
  const corners = [...keptCells.map(tracing.cellToPoint), findRiverEnd(tracing, section)],
    cornerWidths = keptCells.map((cell) => riverWidthAt(tracing, cell)),
    lastRank = corners.length - 1;
  cornerWidths.push(cornerWidths[lastRank - 1]);
  const line: RiverLine = { points: [], widths: [], cells: [] };
  for (let k = 0; k < lastRank; k++) {
    const from = corners[k],
      to = corners[k + 1];
    for (let j = 0; j < POINTS_PER_CELL_STEP; j++) {
      const share = j / POINTS_PER_CELL_STEP;
      line.points.push([from[0] + (to[0] - from[0]) * share, from[1] + (to[1] - from[1]) * share]);
      line.widths.push(cornerWidths[k] + (cornerWidths[k + 1] - cornerWidths[k]) * share);
      line.cells.push(keptCells[Math.min(keptCells.length - 1, k + (share >= 0.5 ? 1 : 0))]);
    }
  }
  line.points.push(corners[lastRank].slice());
  line.widths.push(cornerWidths[lastRank]);
  line.cells.push(keptCells[keptCells.length - 1]);
  return line;
}

/** Largeur d'une rivière dans cette case, selon son débit. */
function riverWidthAt({ network: { flow, refFlow }, drawScale }: RiverTracing, cell: number): number {
  return Math.min(MAX_WIDTH, SOURCE_WIDTH + WIDTH_GAIN * Math.log2(1 + flow[cell] / refFlow)) * drawScale;
}

/** Dernier point de la rivière : dans la mer, ou sur le vrai tracé de la rivière qu'elle rejoint. */
function findRiverEnd(tracing: RiverTracing, { cells, end, into }: RiverSection): Point {
  if (into && isSea(into)) return extendIntoSea(tracing, cells[cells.length - 1], end);
  return tracing.drawnPoints.get(end) || tracing.cellToPoint(end);
}

/** Prolonge une embouchure dans la mer, au-delà du trait de côte, pour que l'estuaire s'y fonde. */
function extendIntoSea({ network, seaAt }: RiverTracing, lastCell: number, seaCell: number): Point {
  const { cellPx, scale } = network;
  const [lastX, lastY] = cellCenter(network, lastCell),
    [seaX, seaY] = cellCenter(network, seaCell),
    length = Math.hypot(seaX - lastX, seaY - lastY) || 1,
    directionX = (seaX - lastX) / length,
    directionY = (seaY - lastY) / length,
    maxExtension = cellPx * Math.max(MIN_MOUTH_EXTENSION_CELLS, scale * MOUTH_EXTENSION_LARGE_CELLS),
    step = cellPx / MOUTH_STEPS_PER_CELL;
  // le prolongement reste dans l'eau : il ne traverse pas une crique étroite
  // pour finir sur la rive d'en face
  let extension = 0;
  for (let distance = step; distance <= maxExtension; distance += step) {
    if (!seaAt(seaX + directionX * distance, seaY + directionY * distance)) break;
    extension = distance;
  }
  return [seaX + directionX * extension, seaY + directionY * extension];
}

/** Efface l'escalier des cases : chaque point prend la moyenne de ses voisins. Les deux bouts ne bougent pas. */
function smoothPoints(points: Point[]): Point[] {
  const last = points.length - 1;
  let smoothed = points;
  for (let pass = 0; pass < SMOOTHING_PASSES; pass++) {
    const previous = smoothed;
    smoothed = previous.map((point, i) => {
      if (i === 0 || i === last) return point;
      const neighbors = [
        previous[Math.max(0, i - 2)],
        previous[i - 1],
        point,
        previous[i + 1],
        previous[Math.min(last, i + 2)],
      ];
      return [weightedMean(neighbors, 0), weightedMean(neighbors, 1)];
    });
  }
  return smoothed;
}

/** Moyenne de cinq points qui se suivent, sur un axe (0 : x, 1 : y) ; les deux bouts comptent moitié moins. */
const weightedMean = ([a, b, c, d, e]: Point[], axis: number) =>
  (a[axis] + 2 * b[axis] + 2 * c[axis] + 2 * d[axis] + e[axis]) / 8;

/** Ajoute la rivière aux tracés de la carte ouverte. */
function saveRiver(tracing: RiverTracing, { cells, into, isMain }: RiverSection, { points, widths }: RiverLine) {
  const river: MapPath = {
    id: newUniqueId(),
    t: 'riviere',
    pts: points.map(([x, y]) => [round1(x), round1(y)]),
    wd: widths.map(roundToHundredth),
    w: roundToHundredth(widths[widths.length - 1] / WIDTH_OF_NORMAL_PATH),
    auto: 'river',
    taper: true,
  };
  if (into) river.into = into;
  appState.currentMap.paths.push(river);
  tracing.riversMade++;
  if (isMain) tracing.mainRivers.push({ p: river, acc: tracing.network.flow[cells[cells.length - 1]], cells });
}

const roundToHundredth = (width: number) => Math.round(width * 100) / 100;
