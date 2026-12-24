/**
 * layout.service
 * Modification de la mise en page.
 */
import { appState } from '../core/state.js';
import { currentMapLayout, MAX_GRASS_AMOUNT } from '../models/layout.model.js';
import type { NameKind } from '../models/name-colors.model.js';
import { pushUndo } from './history.service.js';
import type { RealmOpacity } from './realm-tint.js';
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

/** Règle la quantité d'herbes des plaines et de l'herbe rase des marais, de 0 à `MAX_GRASS_AMOUNT`. */
export function setGrassAmount(grassAmount: number): void {
  setLayoutOption('grassAmount', Math.max(0, Math.min(MAX_GRASS_AMOUNT, grassAmount)));
  repaintTerrain();
}

/** Repeint toute l'image du terrain : les herbes et les royaumes sont peints dedans. */
function repaintTerrain(): void {
  renderRegion(0, 0, appState.currentMap.w - 1, appState.currentMap.h - 1);
}

/** Passe la carte sur papier blanc à l'encre noire, ou lui rend le parchemin de son style. */
export function setWhitePaper(isWhite: boolean): void {
  setLayoutOption('whitePaper', isWhite);
  repaintTerrain();
}

/** Remet les lignes d'eau parallèles aux côtes, ou rend à la mer le dessin de son style. */
export function setWaterLines(isShown: boolean): void {
  setLayoutOption('waterLines', isShown);
  repaintTerrain();
}

/** Règle l'opacité du fond ou du bord des royaumes, en pourcentage. */
export function setRealmOpacity(part: keyof RealmOpacity, opacity: number): void {
  setLayoutOption('realmOpacity', { ...currentMapLayout().realmOpacity, [part]: opacity });
  repaintTerrain();
}

/** Rend aux royaumes l'opacité prévue par le style de la carte. */
export function resetRealmOpacity(): void {
  setLayoutOption('realmOpacity', {});
  repaintTerrain();
}

/** Donne une couleur à tous les noms d'un type (mers, forêts…), ou leur rend celle du style avec `null`. */
export function setNameKindColor(nameKind: NameKind, color: string | null): void {
  const nameColors = { ...currentMapLayout().nameColors };
  if (color) nameColors[nameKind] = color;
  else delete nameColors[nameKind];
  setLayoutOption('nameColors', nameColors);
}
