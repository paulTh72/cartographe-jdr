/**
 * border-graph.service
 * Les frontières de la carte, lues dans les cases peintes : des lignes qui vont d'une côte ou d'un carrefour de
 * royaumes à l'autre, découpées en portions par les points qu'on tire.
 * Rien n'est enregistré : les cases restent la seule vérité, et le découpage se recalcule quand elles changent.
 */
import { appState } from '../../core/state.js';
import { currentRealmGrid, edgeBetween, isBorderEdge, isShoreEdge, neighborNodes } from './realm-lattice.js';
import type { RealmGrid } from './realm-lattice.js';

/** Écart entre deux points à tirer, en pixels de carte : plus petit, plus de points. */
const HANDLE_SPACING_PIXELS = 110;
/** Une frontière fermée (royaume enclavé) garde au moins ce nombre de points. */
const MIN_LOOP_HANDLES = 3;

/** Un point à tirer. 'shore' : bout sur la côte, il glisse le long d'elle ; 'junction' : trois royaumes s'y touchent. */
export interface BorderHandle {
  node: number;
  kind: 'middle' | 'shore' | 'junction';
}

/** Un bout de frontière entre deux points à tirer (`from`, `to` : index des points). */
export interface BorderPortion {
  from: number;
  to: number;
  nodes: number[];
}

/** Toutes les frontières de la carte. */
export interface BorderGraph {
  grid: RealmGrid;
  handles: BorderHandle[];
  portions: BorderPortion[];
  /** Arêtes de toutes les frontières. */
  edges: Set<number>;
}

/** Points lâchés par l'utilisateur : ils restent où il les a mis tant que la frontière y passe. */
const placedNodes = { mapId: '', nodes: new Set<number>() };
let graphCache: { key: string; graph: BorderGraph } | null = null;

/** Retient qu'un point a été tiré de `from` à `to`. */
export function rememberPlacedNode(from: number, to: number) {
  if (placedNodes.mapId !== appState.currentMap.id) {
    placedNodes.mapId = appState.currentMap.id;
    placedNodes.nodes.clear();
  }
  placedNodes.nodes.delete(from);
  placedNodes.nodes.add(to);
  graphCache = null;
}

/** Empreinte légère des royaumes et de la côte. */
function graphKey(grid: RealmGrid): string {
  let hash = 0;
  for (let cell = 0; cell < grid.realm.length; cell++)
    hash = (Math.imul(hash, 31) + grid.realm[cell].charCodeAt(0) * 128 + grid.cells[cell].charCodeAt(0)) | 0;
  return [appState.currentMap.id, grid.width, grid.height, grid.cellSize, hash].join(':');
}

/** Les frontières de la carte ouverte, avec leurs points à tirer. */
export function currentBorderGraph(): BorderGraph {
  const grid = currentRealmGrid(),
    key = graphKey(grid);
  if (graphCache && graphCache.key === key) return graphCache.graph;
  const placed = placedNodes.mapId === appState.currentMap.id ? placedNodes.nodes : new Set<number>(),
    graph: BorderGraph = { grid, handles: [], portions: [], edges: borderEdges(grid) },
    neighbors = borderNeighbors(grid, graph.edges),
    handleByNode = new Map<number, number>();
  const handleAt = (node: number) => {
    if (!handleByNode.has(node)) {
      handleByNode.set(node, graph.handles.length);
      graph.handles.push({ node, kind: handleKind(grid, node, neighbors.get(node).length) });
    }
    return handleByNode.get(node);
  };
  for (const line of borderLines(neighbors, placed)) cutIntoPortions(graph, line, handleAt);
  graphCache = { key, graph };
  return graph;
}

/** Les lignes de frontière de la carte (suites de nœuds), d'une côte ou d'un carrefour à l'autre. */
export function currentBorderLines(): number[][] {
  const grid = currentRealmGrid();
  return borderLines(borderNeighbors(grid, borderEdges(grid)), new Set());
}

function borderEdges(grid: RealmGrid): Set<number> {
  const edges = new Set<number>();
  for (let edge = 0; edge < grid.nodeCount * 2; edge++) if (isBorderEdge(grid, edge)) edges.add(edge);
  return edges;
}

/** Pour chaque nœud d'une frontière, les nœuds suivants le long des frontières. */
function borderNeighbors(grid: RealmGrid, edges: Set<number>): Map<number, number[]> {
  const neighbors = new Map<number, number[]>();
  for (const edge of edges)
    for (const node of [edge >> 1, (edge >> 1) + (edge % 2 ? grid.nodesPerRow : 1)]) {
      if (neighbors.has(node)) continue;
      neighbors.set(
        node,
        neighborNodes(grid, node).filter((neighbor) => edges.has(edgeBetween(node, neighbor))),
      );
    }
  return neighbors;
}

/** Nature d'un point : au milieu d'une ligne, au bout sur la côte, ou à un carrefour. */
function handleKind(grid: RealmGrid, node: number, lineCount: number): BorderHandle['kind'] {
  if (lineCount === 2) return 'middle';
  const onShore = neighborNodes(grid, node).some((neighbor) => isShoreEdge(grid, edgeBetween(node, neighbor)));
  return lineCount === 1 && onShore ? 'shore' : 'junction';
}

/** Suit les frontières de bout en bout ; elles se coupent aux carrefours, aux côtes et aux nœuds `stops`. */
function borderLines(neighbors: Map<number, number[]>, stops: Set<number>): number[][] {
  const usedEdges = new Set<number>(),
    lines: number[][] = [];
  const isStop = (node: number) => neighbors.get(node).length !== 2 || stops.has(node);
  const followFrom = (start: number) => {
    for (const first of neighbors.get(start)) {
      if (usedEdges.has(edgeBetween(start, first))) continue;
      const line = [start, first];
      usedEdges.add(edgeBetween(start, first));
      for (let node = first; node !== start && !isStop(node); node = line[line.length - 1]) {
        const next = neighbors.get(node).find((candidate) => !usedEdges.has(edgeBetween(node, candidate)));
        if (next === undefined) break;
        usedEdges.add(edgeBetween(node, next));
        line.push(next);
      }
      lines.push(line);
    }
  };
  for (const node of neighbors.keys()) if (isStop(node)) followFrom(node);
  // ce qui reste, ce sont les boucles sans carrefour
  for (const node of neighbors.keys()) followFrom(node);
  return lines;
}

/** Découpe une ligne en portions à peu près égales, et crée les points entre elles. */
function cutIntoPortions(graph: BorderGraph, line: number[], handleAt: (node: number) => number) {
  const edgeCount = line.length - 1,
    isLoop = line[0] === line[edgeCount],
    wanted = Math.round((edgeCount * graph.grid.cellSize) / HANDLE_SPACING_PIXELS),
    portionCount = Math.min(edgeCount, Math.max(isLoop ? MIN_LOOP_HANDLES : 1, wanted));
  for (let i = 0; i < portionCount; i++) {
    const first = Math.round((i * edgeCount) / portionCount),
      last = Math.round(((i + 1) * edgeCount) / portionCount);
    graph.portions.push({
      from: handleAt(line[first]),
      to: handleAt(line[last]),
      nodes: line.slice(first, last + 1),
    });
  }
}
