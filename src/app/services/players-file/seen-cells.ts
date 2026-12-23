/**
 * seen-cells
 * Les cases que gardent les joueurs. Une case cachée prend le contenu de la case visible la plus proche : le fichier
 * ne dit rien d'elle, et aucune fausse côte ne se dessine au bord du brouillard.
 */
import type { MapData } from '../../models/map.model.js';
import { type FogSight, isCellSeen } from './fog-sight.js';

/** Case sans modèle : rien n'est visible sur la carte. */
const NO_CELL = -1;

/** Pour chaque case, le numéro de la case visible la plus proche (elle-même si on la voit), de proche en proche. */
export function nearestSeenCells(map: MapData, sight: FogSight): Int32Array {
  const { w: columns, h: rows } = map,
    models = new Int32Array(columns * rows).fill(NO_CELL),
    queue: number[] = [];
  const reach = (cell: number, model: number) => {
    if (models[cell] !== NO_CELL) return;
    models[cell] = model;
    queue.push(cell);
  };
  for (let cell = 0; cell < models.length; cell++)
    if (isCellSeen(map, sight, cell % columns, Math.floor(cell / columns))) reach(cell, cell);
  for (let i = 0; i < queue.length; i++) {
    const cell = queue[i],
      column = cell % columns;
    if (column > 0) reach(cell - 1, models[cell]);
    if (column < columns - 1) reach(cell + 1, models[cell]);
    if (cell >= columns) reach(cell - columns, models[cell]);
    if (cell < models.length - columns) reach(cell + columns, models[cell]);
  }
  return models;
}

/** Une grille de la carte (terrain, quartiers, royaumes) sans ses cases cachées ; `blank` si on ne voit rien du tout. */
export const keepSeenCells = (letters: string[], models: Int32Array, blank: string): string[] =>
  Array.from(models, (model) => (model === NO_CELL ? blank : letters[model]));
