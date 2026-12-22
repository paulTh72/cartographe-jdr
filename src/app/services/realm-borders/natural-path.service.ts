/**
 * natural-path.service
 * Le « fil » entre deux points d'une frontière : à peu près droit en plaine, il se cale sur le fleuve ou la crête
 * de montagnes qui passe tout près. C'est un plus court chemin sur les coins de cases, où longer un obstacle
 * naturel coûte moins cher (voir natural-lines), cherché dans un couloir autour de la ligne droite.
 */
import { distToSegment } from '../../core/utils/math.util.js';
import { toolOptions } from '../../models/editor.model.js';
import { naturalLines, PLAIN_EFFORT } from './natural-lines.js';
import { edgeBetween, nearestNode, neighborNodes, nodePoint } from './realm-lattice.js';
import type { RealmGrid } from './realm-lattice.js';

/** Écart maximal du fil à la ligne droite : une part de la longueur, et jamais plus que ce nombre de pixels de carte. */
const DETOUR_SHARE = 0.35;
const MAX_DETOUR_PIXELS = 130;
/** Le couloir garde toujours cette demi-largeur, en cases, pour qu'un chemin y existe. */
const MIN_DETOUR_CELLS = 1.5;
/** Coût d'un pas, plus un supplément par case d'écart à la ligne droite : sans lui, le fil ferait un grand angle droit. */
const STEP_COST = 10;
const DEVIATION_COST = 2;
/** Effort le long d'une frontière déjà tracée : deux royaumes voisins partagent la même ligne. */
const EXISTING_BORDER_EFFORT = 20;

/** Suite de nœuds de `start` à `end`. `existingBorders` : arêtes des frontières à longer, s'il y en a. */
export function naturalPath(grid: RealmGrid, start: number, end: number, existingBorders?: Set<number>): number[] {
  if (start === end) return [start];
  const [startX, startY] = nodePoint(grid, start),
    [endX, endY] = nodePoint(grid, end),
    length = Math.hypot(endX - startX, endY - startY),
    maxDetour = Math.max(Math.min(length * DETOUR_SHARE, MAX_DETOUR_PIXELS) / grid.cellSize, MIN_DETOUR_CELLS),
    effort = toolOptions.followNaturalBorders ? naturalLines(grid).effort : null;
  const stepCost = (from: number, to: number) => {
    const [x, y] = nodePoint(grid, to),
      deviation = distToSegment(x, y, startX, startY, endX, endY) / grid.cellSize;
    if (deviation > maxDetour) return Infinity;
    const edge = edgeBetween(from, to),
      edgeEffort = existingBorders?.has(edge) ? EXISTING_BORDER_EFFORT : effort ? effort[edge] : PLAIN_EFFORT;
    return Math.max(1, Math.round(((STEP_COST + DEVIATION_COST * deviation) * edgeEffort) / PLAIN_EFFORT));
  };
  return cheapestPath(grid, start, end, stepCost);
}

/** Plus court chemin de Dijkstra ; les coûts sont de petits entiers, donc une liste par coût remplace la file triée. */
function cheapestPath(
  grid: RealmGrid,
  start: number,
  end: number,
  stepCost: (from: number, to: number) => number,
): number[] {
  const bestCost = new Map<number, number>([[start, 0]]),
    previous = new Map<number, number>(),
    nodesByCost: number[][] = [[start]];
  for (let cost = 0; cost < nodesByCost.length; cost++) {
    const nodes = nodesByCost[cost] || [];
    for (const node of nodes) {
      if (bestCost.get(node) !== cost) continue;
      if (node === end) return pathBackFrom(end, previous);
      for (const neighbor of neighborNodes(grid, node)) {
        const neighborCost = cost + stepCost(node, neighbor);
        if (neighborCost >= (bestCost.get(neighbor) ?? Infinity)) continue;
        bestCost.set(neighbor, neighborCost);
        previous.set(neighbor, node);
        (nodesByCost[neighborCost] ||= []).push(neighbor);
      }
    }
  }
  return [start, end];
}

/** Remonte le chemin trouvé, de l'arrivée au départ, et le rend dans le bon sens. */
function pathBackFrom(end: number, previous: Map<number, number>): number[] {
  const path = [end];
  while (previous.has(path[path.length - 1])) path.push(previous.get(path[path.length - 1]));
  return path.reverse();
}

/** Le nœud visé par le doigt : un fleuve, une crête ou une frontière à moins de `radius` (pixels de carte), sinon le plus proche. */
export function snappedNode(
  grid: RealmGrid,
  x: number,
  y: number,
  radius: number,
  existingBorders?: Set<number>,
): number {
  const nearest = nearestNode(grid, x, y),
    attractive = toolOptions.followNaturalBorders ? naturalLines(grid).attractive : null,
    reach = Math.ceil(radius / grid.cellSize),
    column = nearest % grid.nodesPerRow,
    row = Math.floor(nearest / grid.nodesPerRow);
  let best = nearest,
    bestDistance = radius;
  for (let nodeY = Math.max(0, row - reach); nodeY <= Math.min(grid.height, row + reach); nodeY++)
    for (let nodeX = Math.max(0, column - reach); nodeX <= Math.min(grid.width, column + reach); nodeX++) {
      const node = nodeY * grid.nodesPerRow + nodeX,
        distance = Math.hypot(nodeX * grid.cellSize - x, nodeY * grid.cellSize - y);
      if (distance >= bestDistance) continue;
      const onBorder =
        existingBorders &&
        neighborNodes(grid, node).some((neighbor) => existingBorders.has(edgeBetween(node, neighbor)));
      if (!onBorder && !attractive?.[node]) continue;
      best = node;
      bestDistance = distance;
    }
  return best;
}
