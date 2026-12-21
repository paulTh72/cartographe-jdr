/**
 * layout.service
 * Modification de la mise en page.
 */
import { appState } from '../core/state.js';
import { currentMapLayout, MAX_GRASS_AMOUNT } from '../models/layout.model.js';
import type { NameKind } from '../models/name-colors.model.js';
import { pushUndo } from './history.service.js';
import { requestMapRedraw } from './scene.service.js';
import { markMapModified } from './storage.service.js';
import { renderRegion } from './terrain-render.service.js';

export function setLayoutOption(k2, v) {
  if (!appState.currentMap.lay) appState.currentMap.lay = {};
  pushUndo();
  appState.currentMap.lay[k2] = v;
  markMapModified();
  requestMapRedraw();
}

/** Règle la quantité d'herbes des plaines et des marais, de 0 à `MAX_GRASS_AMOUNT`. */
export function setGrassAmount(grassAmount: number): void {
  setLayoutOption('grassAmount', Math.max(0, Math.min(MAX_GRASS_AMOUNT, grassAmount)));
  // les herbes sont peintes dans l'image du terrain : il faut la repeindre en entier
  renderRegion(0, 0, appState.currentMap.w - 1, appState.currentMap.h - 1);
}

/** Donne une couleur à tous les noms d'un type (mers, forêts…), ou leur rend celle du style avec `null`. */
export function setNameKindColor(nameKind: NameKind, color: string | null): void {
  const nameColors = { ...currentMapLayout().nameColors };
  if (color) nameColors[nameKind] = color;
  else delete nameColors[nameKind];
  setLayoutOption('nameColors', nameColors);
}
