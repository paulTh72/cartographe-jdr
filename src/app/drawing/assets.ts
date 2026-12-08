/**
 * assets
 * Accès aux définitions d’icônes et taille minimale à l’écran.
 */
import { st } from '../core/state.js';
import { AC } from './city-assets.js';
import { AW } from './world-assets.js';

export const defOf = (t, k?) => ((k || (st.M && st.M.kind)) === 'city' ? AC[t] || AW[t] : AW[t] || AC[t]);

export const vsc = (o, d, exp) => {
  const s = o.s || 1;
  // un pont étiré garde sa vraie longueur, pour toujours toucher les deux rives
  if (o.span > 1) return s;
  if (exp || !st.M || st.M.kind !== 'world') return s;
  // taille plancher à l'écran, qui diminue quand on dézoome : à 2× la vue
  // d'ensemble on garde la taille lisible, puis l'icône rétrécit doucement.
  const z = st.view.s / fitScale(),
    f = Math.max(0.28, Math.min(1, Math.pow(z / 2, 0.6)));
  return Math.max(s, ((6 + d.r * 0.45) * f) / (d.r * st.view.s));
};

/** Échelle de la vue « carte entière » (sans marge d'interface). */
export function fitScale() {
  const w = (st.cv && st.cv.clientWidth) || 600,
    h = (st.cv && st.cv.clientHeight) || 400;
  return Math.min(w / (st.M.w * st.CS), h / (st.M.h * st.CS)) || 1;
}
