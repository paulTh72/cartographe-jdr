/**
 * river-course
 * Le cours d'une rivière, case par case. Dans l'ordre :
 *   1. remonter de l'embouchure vers la source, en choisissant les affluents ;
 *   2. trouver la vraie source ;
 *   3. s'arrêter à une rivière voisine si le cours la longe ;
 *   4. mettre ses affluents dans la file des rivières à tracer ;
 *   5. dessiner chaque morceau entre deux lacs.
 */
import { toolOptions } from '../../models/editor.model.js';
import { isWater } from '../../models/terrain.model.js';
import type { RiverGen } from './river-context.js';
import { drawRiver } from './river-line.js';
import { findRiverSource, isSea } from './river-terrain.js';
import type { RiverToTrace, RiverTracing } from './river-tracing-context.js';

/** Un affluent choisi : sa première case, la case où il arrive, et le rang dans le cours de la case qui le reçoit. */
interface Tributary {
  start: number;
  end: number;
  rank: number;
}

/** Endroit où un cours rejoint une rivière déjà tracée : rang dans le cours, et case de l'autre rivière. */
interface RiverMeeting {
  rank: number;
  cell: number;
}

const LAKE = 'l';
/** Une rivière plus courte que ça (en cases, × échelle) n'est pas tracée. */
const MIN_COURSE_CELLS = 3;
/** Un affluent est « gros » à partir de cette part du débit de la rivière qu'il rejoint. */
const LARGE_TRIBUTARY_SHARE = 0.4;
/** Écart entre deux petits affluents d'une même rivière (en cases, × échelle) : en dessous, ils font un « balai ». */
const MIN_TRIBUTARY_GAP_CELLS = 5;
/** Écart entre une petite confluence et toutes les autres (en cases, × échelle) : en dessous, elles font un éventail. */
const MIN_JUNCTION_GAP_CELLS = 4;
/** Eau plus profonde que ça (× échelle) : la case est au fond d'une cuvette comblée. */
const FILLED_BASIN_DEPTH = 0.3;
/** Rayon où l'on cherche une rivière voisine (en cases, × échelle). */
const NEIGHBOR_SEARCH_CELLS = 4;
/** Deux rivières ne se longent pas à moins de cette distance (en grandes cases). */
const MIN_RIVER_GAP_CELLS = 2.2;
/** Fin du cours (en cases, × échelle) où il est normal de s'approcher de la rivière que l'on rejoint. */
const FINAL_APPROACH_CELLS = 3.5;

/** Trace une rivière et met ses affluents dans la file des rivières à tracer. */
export function traceRiverCourse(tracing: RiverTracing, river: RiverToTrace) {
  const { scale, terrainCells } = tracing.network;
  const { course, tributaries } = followRiverUpstream(tracing, river.start),
    sourceRank = findRiverSource(course, terrainCells, scale);
  // ce qui reste après une cuvette fermée est trop court pour faire une rivière
  if (sourceRank > 0 && course.length - sourceRank < MIN_COURSE_CELLS * scale) return;
  // pas de rivières parallèles : la partie qui longe une autre rivière disparaît
  const meeting = findRiverMeeting(tracing, course, sourceRank);
  // presque tout le cours longe une autre rivière : on ne la trace pas
  if (meeting && meeting.rank - sourceRank < MIN_COURSE_CELLS * scale) return;
  const endRank = meeting ? meeting.rank : course.length - 1;
  for (const { start, end, rank } of tributaries) {
    // seulement ceux qui arrivent sur la partie gardée
    if (rank > endRank || rank < sourceRank) continue;
    tracing.junctionCells.add(end);
    tracing.riversToTrace.push({ start, end, isMain: false });
  }
  drawCourseBetweenLakes(tracing, course.slice(sourceRank, endRank + 1), river, meeting);
}

/** Remonte le plus gros débit depuis la case de départ. Le cours rendu est rangé de la source vers l'aval. */
function followRiverUpstream(tracing: RiverTracing, start: number) {
  const { flow, tributariesOf } = tracing.network;
  const course = [start],
    tributaries: Tributary[] = [];
  let cell = start,
    lastJunctionLength = -Infinity; // longueur du cours quand il a reçu son dernier affluent
  for (;;) {
    const upstreamCells = tributariesOf.get(cell);
    if (!upstreamCells?.length) break;
    let mainCell = upstreamCells[0];
    for (const upstreamCell of upstreamCells) if (flow[upstreamCell] > flow[mainCell]) mainCell = upstreamCell;
    for (const upstreamCell of upstreamCells) {
      if (upstreamCell === mainCell) continue;
      const end = chooseTributaryEnd(tracing, upstreamCell, mainCell, cell, course.length - lastJunctionLength);
      if (end === null) continue;
      tracing.chosenJunctions.push(end);
      lastJunctionLength = course.length;
      tributaries.push({ start: upstreamCell, end, rank: course.length - 1 });
    }
    cell = mainCell;
    course.push(cell);
  }
  course.reverse();
  // les rangs étaient comptés depuis l'aval
  for (const tributary of tributaries) tributary.rank = course.length - 1 - tributary.rank;
  return { course, tributaries };
}

/** Case où un affluent rejoint la rivière, ou `null` s'il n'est pas gardé. */
function chooseTributaryEnd(
  tracing: RiverTracing,
  tributary: number,
  mainCell: number,
  receivingCell: number,
  cellsSinceLastJunction: number,
): number | null {
  const { network } = tracing,
    { elevation, flow, scale, waterLevel } = network;
  if (!isAbundantTributary(network, tributary)) return null;
  const end = findJunctionCell(network, receivingCell);
  if (flow[tributary] >= LARGE_TRIBUTARY_SHARE * flow[mainCell]) return end;
  // pas de « balai » : de petits affluents trop rapprochés ne sont pas tous gardés
  if (cellsSinceLastJunction < MIN_TRIBUTARY_GAP_CELLS * scale) return null;
  // dans une cuvette comblée (plaine sans pente) l'écoulement calculé rayonne en étoile
  // depuis l'exutoire : seuls les vrais gros affluents y sont gardés
  if (waterLevel[tributary] - elevation[tributary] > FILLED_BASIN_DEPTH * scale) return null;
  // pas d'éventail : une seule petite confluence par endroit, tous cours d'eau confondus
  return isNearChosenJunction(tracing, end) ? null : end;
}

/** Cet affluent a-t-il assez d'eau ? En plaine aussi, un débit de fleuve suffit, même sans relief en amont. */
function isAbundantTributary(network: RiverGen, cell: number): boolean {
  const { amountFactor, comesFromRelief, flow, onSmallIsland, riverThreshold, tributaryThreshold } = network;
  if (onSmallIsland(cell) || flow[cell] < tributaryThreshold) return false;
  return comesFromRelief(cell, 1 / amountFactor) || flow[cell] >= riverThreshold;
}

/** Affluent en Y : il rejoint la rivière une case en aval de la confluence, sauf dans un lac ou à la mer. */
function findJunctionCell({ flowsTo, terrainCells }: RiverGen, receivingCell: number): number {
  const downstreamCell = flowsTo[receivingCell];
  const staysHere = terrainCells[receivingCell] === LAKE || downstreamCell < 0 || isSea(terrainCells[downstreamCell]);
  return staysHere ? receivingCell : downstreamCell;
}

/** Y a-t-il déjà une confluence tout près de cette case ? */
function isNearChosenJunction({ network: { W, scale }, chosenJunctions }: RiverTracing, cell: number): boolean {
  const x = cell % W,
    y = (cell / W) | 0;
  return chosenJunctions.some(
    (junction) => Math.hypot((junction % W) - x, ((junction / W) | 0) - y) < MIN_JUNCTION_GAP_CELLS * scale,
  );
}

/** Premier endroit où le cours vient longer une rivière déjà tracée (ailleurs qu'à sa confluence), ou `null`. */
function findRiverMeeting(tracing: RiverTracing, course: number[], sourceRank: number): RiverMeeting | null {
  const { scale, terrainCells } = tracing.network;
  if (toolOptions.mergeCloseRivers === false) return null;
  for (let rank = sourceRank; course.length - 1 - rank >= FINAL_APPROACH_CELLS * scale; rank++) {
    if (terrainCells[course[rank]] === LAKE) continue;
    const cell = findCloseRiverCell(tracing, course[rank]);
    if (cell >= 0) return { rank, cell };
  }
  return null;
}

/** Case la plus proche d'une rivière déjà tracée, ou -1. La distance suit la rivière dessinée, méandres compris. */
function findCloseRiverCell(tracing: RiverTracing, cell: number): number {
  const { H, W, scale } = tracing.network;
  const column = cell % W,
    row = (cell / W) | 0,
    [x, y] = tracing.cellToPoint(cell),
    radius = Math.round(NEIGHBOR_SEARCH_CELLS * scale);
  let closestCell = -1,
    closestDistance = tracing.largeCellSize * MIN_RIVER_GAP_CELLS;
  for (let dy = -radius; dy <= radius; dy++)
    for (let dx = -radius; dx <= radius; dx++) {
      if (dx * dx + dy * dy > radius * radius) continue;
      if (column + dx < 0 || row + dy < 0 || column + dx >= W || row + dy >= H) continue;
      const neighborCell = (row + dy) * W + column + dx,
        drawnPoint = tracing.drawnPoints.get(neighborCell);
      if (!drawnPoint) continue;
      const distance = Math.hypot(drawnPoint[0] - x, drawnPoint[1] - y);
      if (distance >= closestDistance) continue;
      closestCell = neighborCell;
      closestDistance = distance;
    }
  return closestCell;
}

/** Dessine le cours, découpé aux lacs : la rivière entre dans le lac et en ressort. */
function drawCourseBetweenLakes(
  tracing: RiverTracing,
  course: number[],
  river: RiverToTrace,
  meeting: RiverMeeting | null,
) {
  const { terrainCells } = tracing.network;
  let cells: number[] = [];
  course.forEach((cell, rank) => {
    if (terrainCells[cell] !== LAKE) {
      if (!cells.length && rank > 0) cells.push(course[rank - 1]); // sortie du lac
      cells.push(cell);
      return;
    }
    if (cells.length) drawRiver(tracing, { cells, end: cell, into: LAKE, isMain: false });
    cells = [];
  });
  if (!cells.length) return;
  const end = meeting ? meeting.cell : river.end,
    endTerrain = terrainCells[end],
    into = end === river.end && isWater(endTerrain) ? endTerrain : undefined;
  drawRiver(tracing, { cells, end, into, isMain: river.isMain && !meeting });
}
