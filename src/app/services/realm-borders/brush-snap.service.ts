/**
 * brush-snap.service
 * Après un coup de pinceau de royaume, on range ses bords, seulement autour du trait :
 * 1. la peinture qui a débordé un peu de l'autre côté d'un fleuve est retirée ;
 * 2. les bandes de terre oubliées, trop étroites pour être voulues (le long de la côte, d'un fleuve ou d'un voisin),
 *    rejoignent le royaume ;
 * 3. les petits trous laissés au milieu aussi.
 */
import { appState } from '../../core/state.js';
import { toolOptions } from '../../models/editor.model.js';
import { naturalLines } from './natural-lines.js';
import { currentRealmGrid, isLandAt, neighborCells, NO_REALM } from './realm-lattice.js';
import type { RealmGrid } from './realm-lattice.js';

/** Une bande de terre plus étroite que ça, en pixels de carte, est un oubli : elle rejoint le royaume. */
const MIN_STRIP_PIXELS = 32;
/** Un trou de cette surface au plus, en cases, est rempli. */
const MAX_HOLE_CELLS = 24;

/** Ce qu'il faut pour ranger les bords d'un coup de pinceau. */
interface BrushSnap {
  grid: RealmGrid;
  code: string;
  /** Royaume de chaque case avant le coup de pinceau. */
  realmBefore: string[];
  /** Côté, en cases, du carré qui doit tenir dans une zone pour qu'elle soit jugée assez large. */
  windowSize: number;
  /** Arêtes longées par un fleuve : une zone ne les traverse pas. */
  riverEdges: Uint8Array;
}

/** Range les bords du royaume `code` autour du trait qui vient d'être peint. */
export function snapBrushStroke(realmBefore: string[], code: string) {
  const grid = currentRealmGrid(),
    snap: BrushSnap = {
      grid,
      code,
      realmBefore,
      windowSize: Math.max(2, Math.round(MIN_STRIP_PIXELS / appState.cellSize)),
      riverEdges: toolOptions.followNaturalBorders ? naturalLines(grid).river : new Uint8Array(grid.nodeCount * 2),
    };
  removeRiverOverflow(snap);
  const nearStroke = cellsNearStroke(snap);
  fillStrips(snap, nearStroke);
  fillHoles(snap, nearStroke);
}

const isLandCell = (grid: RealmGrid, cell: number): boolean =>
  isLandAt(grid, cell % grid.width, Math.floor(cell / grid.width));

/** Les cases à portée du trait : on ne touche jamais au reste de la carte. */
function cellsNearStroke({ grid, realmBefore, windowSize }: BrushSnap): Set<number> {
  const near = new Set<number>();
  for (let cell = 0; cell < grid.realm.length; cell++) {
    if (grid.realm[cell] === realmBefore[cell]) continue;
    const x = cell % grid.width,
      y = Math.floor(cell / grid.width);
    for (let nearY = Math.max(0, y - windowSize); nearY <= Math.min(grid.height - 1, y + windowSize); nearY++)
      for (let nearX = Math.max(0, x - windowSize); nearX <= Math.min(grid.width - 1, x + windowSize); nearX++)
        near.add(nearY * grid.width + nearX);
  }
  return near;
}

/** Vrai si un carré de `windowSize` cases, sans fleuve au travers, contient la case et tient dans la zone `belongs`. */
function isWideAt(snap: BrushSnap, cell: number, belongs: (cell: number) => boolean): boolean {
  const { grid, windowSize } = snap,
    x = cell % grid.width,
    y = Math.floor(cell / grid.width);
  for (let top = y - windowSize + 1; top <= y; top++)
    for (let left = x - windowSize + 1; left <= x; left++) if (isWholeWindow(snap, left, top, belongs)) return true;
  return false;
}

function isWholeWindow(snap: BrushSnap, left: number, top: number, belongs: (cell: number) => boolean): boolean {
  const { grid, windowSize, riverEdges } = snap;
  if (left < 0 || top < 0 || left + windowSize > grid.width || top + windowSize > grid.height) return false;
  for (let y = top; y < top + windowSize; y++)
    for (let x = left; x < left + windowSize; x++) {
      const cell = y * grid.width + x,
        corner = y * grid.nodesPerRow + x;
      if (!belongs(cell)) return false;
      if (x > left && riverEdges[corner * 2 + 1]) return false;
      if (y > top && riverEdges[corner * 2]) return false;
    }
  return true;
}

/** Regroupe les cases d'un seul tenant (un fleuve sépare deux groupes). */
function connectedGroups({ grid, riverEdges }: BrushSnap, cells: Set<number>): number[][] {
  const waiting = new Set(cells),
    groups: number[][] = [];
  for (const start of cells) {
    if (!waiting.delete(start)) continue;
    const group = [start];
    for (let i = 0; i < group.length; i++)
      for (const { cell, edge } of neighborCells(grid, group[i]))
        if (!riverEdges[edge] && waiting.delete(cell)) group.push(cell);
    groups.push(group);
  }
  return groups;
}

/** 1. Une fine bande peinte de l'autre côté du fleuve, coupée du gros du royaume, reprend son ancien royaume. */
function removeRiverOverflow(snap: BrushSnap) {
  const { grid, code, realmBefore, riverEdges } = snap,
    belongs = (cell: number) => grid.realm[cell] === code && isLandCell(grid, cell),
    overflow = new Set<number>();
  for (let cell = 0; cell < grid.realm.length; cell++)
    if (belongs(cell) && realmBefore[cell] !== code && !isWideAt(snap, cell, belongs)) overflow.add(cell);
  for (const group of connectedGroups(snap, overflow)) {
    let besideRealm = false,
      realmAcrossRiver = false;
    for (const member of group)
      for (const { cell, edge } of neighborCells(grid, member)) {
        if (!belongs(cell) || overflow.has(cell)) continue;
        if (riverEdges[edge]) realmAcrossRiver = true;
        else besideRealm = true;
      }
    if (realmAcrossRiver && !besideRealm) for (const member of group) grid.realm[member] = realmBefore[member];
  }
}

/** 2. Les bandes libres trop étroites qui touchent le royaume le rejoignent. */
function fillStrips(snap: BrushSnap, nearStroke: Set<number>) {
  const { grid, code, riverEdges } = snap,
    isFree = (cell: number) => grid.realm[cell] === NO_REALM && isLandCell(grid, cell),
    narrow = new Set([...nearStroke].filter((cell) => isFree(cell) && !isWideAt(snap, cell, isFree)));
  for (const group of connectedGroups(snap, narrow)) {
    const touchesRealm = group.some((member) =>
      neighborCells(grid, member).some(({ cell, edge }) => grid.realm[cell] === code && !riverEdges[edge]),
    );
    if (touchesRealm) for (const member of group) grid.realm[member] = code;
  }
}

/** 3. Un petit morceau d'un autre royaume (ou de terre libre) que le trait vient d'isoler rejoint le royaume. */
function fillHoles({ grid, code, realmBefore }: BrushSnap, nearStroke: Set<number>) {
  const visited = new Set<number>();
  for (const start of nearStroke) {
    const holeCode = grid.realm[start];
    if (visited.has(start) || holeCode === code || !isLandCell(grid, start)) continue;
    const hole = [start];
    let cutByStroke = false;
    visited.add(start);
    for (let i = 0; i < hole.length && hole.length <= MAX_HOLE_CELLS; i++)
      for (const { cell } of neighborCells(grid, hole[i])) {
        if (grid.realm[cell] === code && realmBefore[cell] === holeCode && isLandCell(grid, cell)) cutByStroke = true;
        if (visited.has(cell) || grid.realm[cell] !== holeCode || !isLandCell(grid, cell)) continue;
        visited.add(cell);
        hole.push(cell);
      }
    if (cutByStroke && hole.length <= MAX_HOLE_CELLS) for (const cell of hole) grid.realm[cell] = code;
  }
}
