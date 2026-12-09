/**
 * assets
 * Accès aux définitions d’icônes et taille minimale à l’écran.
 */
import { appState } from '../core/state.js';
import { CITY_ASSETS } from './city-assets.js';
import { WORLD_ASSETS } from './world-assets.js';
import { keepsTrueLength } from '../models/bridge.model.js';

export const assetDefinition = (t, k?) => ((k || (appState.currentMap && appState.currentMap.kind)) === 'city' ? CITY_ASSETS[t] || WORLD_ASSETS[t] : WORLD_ASSETS[t] || CITY_ASSETS[t]);

export const iconScale = (o, d, exp) => {
  const s = o.s || 1;
  // un pont étiré ou mis à la taille de l'eau garde sa vraie longueur, pour toujours toucher les deux rives
  if (keepsTrueLength(o)) return s;
  if (exp || !appState.currentMap || appState.currentMap.kind !== 'world') return s;
  // taille plancher à l'écran, qui diminue quand on dézoome : à 2× la vue
  // d'ensemble on garde la taille lisible, puis l'icône rétrécit doucement.
  const z = appState.viewport.s / fitScale(),
    f = Math.max(0.28, Math.min(1, Math.pow(z / 2, 0.6)));
  return Math.max(s, ((6 + d.r * 0.45) * f) / (d.r * appState.viewport.s));
};

/** Échelle de la vue « carte entière » (sans marge d'interface). */
function fitScale() {
  const w = (appState.canvas && appState.canvas.clientWidth) || 600,
    h = (appState.canvas && appState.canvas.clientHeight) || 400;
  return Math.min(w / (appState.currentMap.w * appState.cellSize), h / (appState.currentMap.h * appState.cellSize)) || 1;
}
