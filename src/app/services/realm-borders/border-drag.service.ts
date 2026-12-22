/**
 * border-drag.service
 * Tirer un point d'une frontière existante. Pendant le geste, seul l'aperçu bouge ; au lâcher, les cases entre
 * l'ancienne ligne et la nouvelle changent de royaume, des deux côtés à la fois : jamais de trou entre deux voisins.
 */
import { pointInPolygon } from '../../core/utils/math.util.js';
import type { MapPoint } from '../../models/pointer-gesture.model.js';
import { currentBorderGraph, rememberPlacedNode } from './border-graph.service.js';
import type { BorderGraph } from './border-graph.service.js';
import { naturalPath, snappedNode } from './natural-path.service.js';
import { edgeBetween, isLandAt, isShoreEdge, neighborCells, neighborNodes, nodePoint } from './realm-lattice.js';
import type { RealmGrid } from './realm-lattice.js';

/** Une portion qui bouge : ses nœuds avant et après, du point fixe vers le point tiré. */
interface MovedPortion {
  before: number[];
  after: number[];
}

/** Le point tiré en ce moment. */
export interface BorderDrag {
  graph: BorderGraph;
  handleIndex: number;
  /** Où le point se trouve pour l'instant. */
  target: number;
  /** Nœuds parcourus par le point, de son départ à `target` (le long de la côte s'il est sur elle). */
  slide: number[];
  portions: MovedPortion[];
}

/**
 * Prend la frontière sous le doigt, à moins de `radius` pixels de carte : un de ses points, sinon la ligne
 * elle-même (un nouveau point y naît). Renvoie null s'il n'y a pas de frontière là.
 */
export function grabBorder(point: MapPoint, radius: number): BorderDrag | null {
  const graph = currentBorderGraph(),
    distanceTo = (node: number) => {
      const [x, y] = nodePoint(graph.grid, node);
      return Math.hypot(x - point.x, y - point.y);
    };
  let handleIndex = -1,
    bestDistance = radius;
  graph.handles.forEach((handle, index) => {
    if (distanceTo(handle.node) >= bestDistance) return;
    bestDistance = distanceTo(handle.node);
    handleIndex = index;
  });
  if (handleIndex >= 0) return startDrag(graph, handleIndex);
  let grabbed: { portionIndex: number; nodeIndex: number } | null = null;
  graph.portions.forEach((portion, portionIndex) =>
    portion.nodes.forEach((node, nodeIndex) => {
      if (distanceTo(node) >= bestDistance) return;
      bestDistance = distanceTo(node);
      grabbed = { portionIndex, nodeIndex };
    }),
  );
  return grabbed && startDrag(...withNewHandle(graph, grabbed.portionIndex, grabbed.nodeIndex));
}

/** Le même découpage avec un point de plus, au nœud `nodeIndex` de la portion ; renvoie aussi l'index du point. */
function withNewHandle(graph: BorderGraph, portionIndex: number, nodeIndex: number): [BorderGraph, number] {
  const portion = graph.portions[portionIndex],
    handleIndex = graph.handles.length,
    portions = graph.portions.slice();
  portions.splice(
    portionIndex,
    1,
    { from: portion.from, to: handleIndex, nodes: portion.nodes.slice(0, nodeIndex + 1) },
    { from: handleIndex, to: portion.to, nodes: portion.nodes.slice(nodeIndex) },
  );
  const handles = [...graph.handles, { node: portion.nodes[nodeIndex], kind: 'middle' as const }];
  return [{ ...graph, handles, portions }, handleIndex];
}

function startDrag(graph: BorderGraph, handleIndex: number): BorderDrag {
  const node = graph.handles[handleIndex].node,
    portions = graph.portions
      .filter((portion) => portion.from === handleIndex || portion.to === handleIndex)
      .map((portion) => {
        const before = portion.to === handleIndex ? portion.nodes : portion.nodes.slice().reverse();
        return { before, after: before };
      });
  return { graph, handleIndex, target: node, slide: [node], portions };
}

/** Le doigt est en `point` : le point s'accroche au plus près et les portions voisines suivent. */
export function moveBorderDrag(drag: BorderDrag, point: MapPoint, snapRadius: number) {
  const grid = drag.graph.grid,
    handle = drag.graph.handles[drag.handleIndex];
  const slide =
    handle.kind === 'shore'
      ? slideAlongShore(grid, handle.node, point)
      : [handle.node, snappedNode(grid, point.x, point.y, snapRadius)];
  const target = slide[slide.length - 1];
  if (target === drag.target) return;
  drag.target = target;
  drag.slide = slide;
  for (const portion of drag.portions) portion.after = naturalPath(grid, portion.before[0], target);
}

/** Chemin le long de la côte, de `start` au nœud côtier le plus proche du doigt : le bout d'une frontière y reste collé. */
function slideAlongShore(grid: RealmGrid, start: number, point: MapPoint): number[] {
  const previous = new Map<number, number>([[start, -1]]),
    queue = [start];
  let best = start,
    bestDistance = Infinity;
  for (let i = 0; i < queue.length; i++) {
    const node = queue[i],
      [x, y] = nodePoint(grid, node),
      distance = Math.hypot(x - point.x, y - point.y);
    if (distance < bestDistance) {
      bestDistance = distance;
      best = node;
    }
    for (const neighbor of neighborNodes(grid, node)) {
      if (previous.has(neighbor) || !isShoreEdge(grid, edgeBetween(node, neighbor))) continue;
      previous.set(neighbor, node);
      queue.push(neighbor);
    }
  }
  const slide = [best];
  while (previous.get(slide[0]) >= 0) slide.unshift(previous.get(slide[0]));
  return slide;
}

/** Le doigt est levé : les cases passées de l'autre côté changent de royaume. Renvoie false si rien n'a changé. */
export function applyBorderDrag(drag: BorderDrag): boolean {
  const { grid, handles } = drag.graph,
    startNode = handles[drag.handleIndex].node;
  if (drag.target === startNode) return false;
  const changed = spreadRealms(grid, cellsSweptBy(drag), wallsAfter(drag));
  if (changed) rememberPlacedNode(startNode, drag.target);
  return changed;
}

/** Les cases de terre entre l'ancienne ligne et la nouvelle. */
function cellsSweptBy(drag: BorderDrag): Set<number> {
  const grid = drag.graph.grid,
    swept = new Set<number>();
  for (const { before, after } of drag.portions) {
    const outline = [...before, ...drag.slide, ...after.slice().reverse()].map((node) => [
        node % grid.nodesPerRow,
        Math.floor(node / grid.nodesPerRow),
      ]),
      columns = outline.map(([x]) => x),
      rows = outline.map(([, y]) => y);
    for (let y = Math.min(...rows); y < Math.max(...rows); y++)
      for (let x = Math.min(...columns); x < Math.max(...columns); x++)
        if (isLandAt(grid, x, y) && pointInPolygon(x + 0.5, y + 0.5, outline)) swept.add(y * grid.width + x);
  }
  return swept;
}

/** Les arêtes qu'un royaume ne traverse pas : les frontières qui n'ont pas bougé, et la nouvelle ligne. */
function wallsAfter(drag: BorderDrag): Set<number> {
  const walls = new Set(drag.graph.edges);
  const eachEdge = (nodes: number[], visit: (edge: number) => void) => {
    for (let i = 1; i < nodes.length; i++) visit(edgeBetween(nodes[i - 1], nodes[i]));
  };
  for (const { before } of drag.portions) eachEdge(before, (edge) => walls.delete(edge));
  for (const { after } of drag.portions) eachEdge(after, (edge) => walls.add(edge));
  return walls;
}

/** Rend les cases balayées aux royaumes d'à côté, qui avancent case par case sans passer les murs. */
function spreadRealms(grid: RealmGrid, swept: Set<number>, walls: Set<number>): boolean {
  const waiting = new Set(swept),
    queue: number[] = [];
  let changed = false;
  for (const cell of swept)
    for (const neighbor of neighborCells(grid, cell))
      if (
        !swept.has(neighbor.cell) &&
        isLandAt(grid, neighbor.cell % grid.width, Math.floor(neighbor.cell / grid.width))
      )
        queue.push(neighbor.cell);
  for (let i = 0; i < queue.length; i++)
    for (const { cell, edge } of neighborCells(grid, queue[i])) {
      if (!waiting.has(cell) || walls.has(edge)) continue;
      waiting.delete(cell);
      if (grid.realm[cell] !== grid.realm[queue[i]]) changed = true;
      grid.realm[cell] = grid.realm[queue[i]];
      queue.push(cell);
    }
  return changed;
}
