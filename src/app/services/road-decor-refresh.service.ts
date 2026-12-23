/**
 * road-decor-refresh.service
 * Après une modification de la carte du monde, repeint le terrain si une route a changé : les arbres et les
 * montagnes s'écartent de la nouvelle route, et reviennent là où elle ne passe plus. Les champs
 * s'ouvrent et se referment de même.
 */
import { appState } from '../core/state.js';
import { haveRoadsChanged } from './decor-roads.js';
import { requestMapRedraw } from './scene.service.js';
import { renderRegion } from './terrain-render.service.js';

/** Attente avant de repeindre, en millisecondes : un curseur qu'on fait glisser ne repeint qu'une fois arrêté. */
const REFRESH_DELAY = 200;

let refreshTimer: ReturnType<typeof setTimeout> | undefined;

/** Repeint le décor un peu plus tard, si les routes ont changé. */
export function scheduleRoadDecorRefresh() {
  clearTimeout(refreshTimer);
  refreshTimer = setTimeout(() => {
    const { currentMap } = appState;
    if (currentMap?.kind !== 'world' || !haveRoadsChanged()) return;
    renderRegion(0, 0, currentMap.w - 1, currentMap.h - 1);
    requestMapRedraw();
  }, REFRESH_DELAY);
}
