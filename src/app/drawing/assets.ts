/**
 * assets
 * Accès aux définitions d’icônes et taille minimale à l’écran.
 */
import { state } from '../core/state.js';
import { CITY_ASSETS } from './city-assets.js';
import { WORLD_ASSETS } from './world-assets.js';

export const assetDef = (t, k?) => ((k || (state.map && state.map.kind)) === 'city' ? CITY_ASSETS[t] || WORLD_ASSETS[t] : WORLD_ASSETS[t] || CITY_ASSETS[t]);

export const iconScale = (o, d, exp) => {
  const s = o.s || 1;
  // un pont étiré garde sa vraie longueur, pour toujours toucher les deux rives
  if (o.span > 1) return s;
  if (exp || !state.map || state.map.kind !== 'world') return s;
  // taille plancher à l'écran, qui diminue quand on dézoome : à 2× la vue
  // d'ensemble on garde la taille lisible, puis l'icône rétrécit doucement.
  const z = state.view.s / fitScale(),
    f = Math.max(0.28, Math.min(1, Math.pow(z / 2, 0.6)));
  return Math.max(s, ((6 + d.r * 0.45) * f) / (d.r * state.view.s));
};

/** Échelle de la vue « carte entière » (sans marge d'interface). */
function fitScale() {
  const w = (state.canvas && state.canvas.clientWidth) || 600,
    h = (state.canvas && state.canvas.clientHeight) || 400;
  return Math.min(w / (state.map.w * state.cellSize), h / (state.map.h * state.cellSize)) || 1;
}
