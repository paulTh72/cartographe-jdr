/**
 * sea.service
 * Profondeurs de la mer : étage automatiquement océan → haute mer → abysses
 * en s'éloignant des côtes, avec des contours irréguliers (bruit).
 */
import { fractalNoise } from '../core/utils/math.util.js';
import { isWater } from '../models/terrain.model.js';

/** Cases de mer que l'étagement a le droit de modifier (ni côtes, ni lacs, ni récifs, ni glaces). */
const OPEN = 'oxz';

/**
 * Distance (en cases, voisinage 8) de chaque case à la terre la plus proche ;
 * -1 s'il n'y a aucune terre.
 */
function landDist(C: string[], W: number, H: number) {
  const d = new Int16Array(W * H).fill(-1),
    q: number[] = [];
  for (let i = 0; i < W * H; i++)
    if (!isWater(C[i])) {
      d[i] = 0;
      q.push(i);
    }
  for (let h = 0; h < q.length; h++) {
    const i = q[h],
      x = i % W,
      y = (i / W) | 0;
    for (let dy = -1; dy <= 1; dy++)
      for (let dx = -1; dx <= 1; dx++) {
        const nx = x + dx,
          ny = y + dy;
        if ((!dx && !dy) || nx < 0 || ny < 0 || nx >= W || ny >= H) continue;
        const j = ny * W + nx;
        if (d[j] < 0) {
          d[j] = d[i] + 1;
          q.push(j);
        }
      }
  }
  return d;
}

/**
 * Répartit la mer ouverte en océan / haute mer / abysses selon l'éloignement
 * des terres. Les eaux côtières, lacs, récifs et glaces ne bougent pas.
 * `cs` : taille d'une case en pixels (les seuils sont exprimés en pixels de carte).
 * Renvoie vrai si une case a changé.
 */
export function autoDepths(C: string[], W: number, H: number, cs: number, seed = (Math.random() * 1e5) | 0) {
  const f = 16 / cs,
    d = landDist(C, W, H);
  let maxD = 0;
  for (let i = 0; i < W * H; i++) if (OPEN.includes(C[i])) maxD = Math.max(maxD, d[i] < 0 ? 1e4 : d[i]);
  if (!maxD) return false;
  // seuils en cases, réduits sur les petites cartes pour que les trois niveaux restent visibles
  const tX = Math.min(9 * f, maxD * 0.3),
    tZ = Math.min(20 * f, maxD * 0.62);
  let ch = false;
  for (let i = 0; i < W * H; i++) {
    if (!OPEN.includes(C[i])) continue;
    const x = i % W,
      y = (i / W) | 0,
      // contours ondulés à grande échelle, petites indentations en plus
      n = (fractalNoise(x / (9 * f), y / (9 * f), seed) - 0.5) * 1.6 + (fractalNoise(x / (3 * f), y / (3 * f), seed + 17) - 0.5) * 0.5,
      v = (d[i] < 0 ? 1e4 : d[i]) * (1 + n * 0.55);
    const nv = v >= tZ ? 'z' : v >= tX ? 'x' : 'o';
    if (nv !== C[i]) {
      C[i] = nv;
      ch = true;
    }
  }
  return ch;
}
