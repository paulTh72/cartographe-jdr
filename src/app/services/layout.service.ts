/**
 * layout.service
 * Modification de la mise en page.
 */
import { appState } from '../core/state.js';
import { currentMapLayout } from '../models/layout.model.js';
import type { NameKind } from '../models/name-colors.model.js';
import { pushUndo } from './history.service.js';
import { requestMapRedraw } from './scene.service.js';
import { markMapModified } from './storage.service.js';

export function setLayoutOption(k2, v) {
  if (!appState.currentMap.lay) appState.currentMap.lay = {};
  pushUndo();
  appState.currentMap.lay[k2] = v;
  markMapModified();
  requestMapRedraw();
}

/** Donne une couleur à tous les noms d'un type (mers, forêts…), ou leur rend celle du style avec `null`. */
export function setNameKindColor(nameKind: NameKind, color: string | null): void {
  const nameColors = { ...currentMapLayout().nameColors };
  if (color) nameColors[nameKind] = color;
  else delete nameColors[nameKind];
  setLayoutOption('nameColors', nameColors);
}
