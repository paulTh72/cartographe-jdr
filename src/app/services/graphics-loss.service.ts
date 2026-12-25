/**
 * graphics-loss.service
 * Redessine la carte quand la puce graphique a perdu ses images : elle manque de place, elle a redémarré, ou
 * l'onglet est resté longtemps caché. Sans cela, l'écran reste vide jusqu'au rechargement de la page.
 */
import { appState } from '../core/state.js';
import { TERRAIN_STAYS_IN_MEMORY } from '../core/utils/canvas.util.js';
import { runBehindLoadingScreen } from '../shared/loading-screen.service.js';
import { forgetPaintedMap } from './kept-terrains.js';
import { requestMapRedraw } from './scene.service.js';
import { renderRegion } from './terrain-render.service.js';

/** Attente (ms) après la dernière image rendue par le navigateur : il les rend une par une, et il les faut toutes. */
const RECOVERY_DELAY_MS = 300;

let recoveryTimer: ReturnType<typeof setTimeout> | undefined;

/** Repeint ce qui a été perdu : le terrain s'il était dans la puce graphique, et dans tous les cas l'écran. */
function redrawLostMap() {
  const map = appState.currentMap;
  if (!map) return;
  if (TERRAIN_STAYS_IN_MEMORY) requestMapRedraw();
  else
    runBehindLoadingScreen('La carte se redessine…', () => {
      renderRegion(0, 0, map.w - 1, map.h - 1);
      requestMapRedraw();
    });
}

/** Surveille l'image de l'écran et celle du terrain. */
export function redrawAfterGraphicsLoss() {
  for (const canvas of [appState.canvas, appState.terrainCanvas])
    canvas.addEventListener('contextrestored', () => {
      forgetPaintedMap();
      clearTimeout(recoveryTimer);
      recoveryTimer = setTimeout(redrawLostMap, RECOVERY_DELAY_MS);
    });
}
