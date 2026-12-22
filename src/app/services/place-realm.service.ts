/**
 * place-realm.service
 * Le royaume où se trouve un lieu de la carte ouverte.
 */
import { appState } from '../core/state.js';
import type { MapItem } from '../models/map.model.js';

/** Couleur du royaume sous un lieu, ou null s'il n'y en a pas. */
export function realmColorAt(place: MapItem): string | null {
  const { realm, realms, w: columns, h: rows } = appState.currentMap;
  if (!realm || !realms) return null;
  const column = Math.floor(place.x / appState.cellSize),
    row = Math.floor(place.y / appState.cellSize);
  if (column < 0 || row < 0 || column >= columns || row >= rows) return null;
  const code = realm[row * columns + column];
  return realms.find((candidate) => candidate.c === code)?.col ?? null;
}
