/**
 * land-shape.service
 * Forme des terres : distance aux côtes, côtes adoucies ou redécoupées, nouvelle forme au hasard.
 */
import { appState } from '../../core/state.js';
import { fractalNoise } from '../../core/utils/math.util.js';
import { isWater } from '../../models/terrain.model.js';

/** Distance (en cases, sans diagonale) de chaque case de la carte ouverte à la plus proche dont `src` accepte le terrain ; -1 s'il n'y en a pas. */
export function distanceField(src) {
  const W = appState.currentMap.w,
    H = appState.currentMap.h,
    d = new Int16Array(W * H).fill(-1),
    q = [];
  for (let i = 0; i < W * H; i++)
    if (src(appState.currentMap.cells[i])) {
      d[i] = 0;
      q.push(i);
    }
  for (let h = 0; h < q.length; h++) {
    const i = q[h],
      x = i % W,
      y = (i / W) | 0;
    for (const [dx, dy] of [
      [1, 0],
      [-1, 0],
      [0, 1],
      [0, -1],
    ]) {
      const nx = x + dx,
        ny = y + dy;
      if (nx < 0 || ny < 0 || nx >= W || ny >= H) continue;
      const j = ny * W + nx;
      if (d[j] < 0) {
        d[j] = d[i] + 1;
        q.push(j);
      }
    }
  }
  return d;
}

/** Adoucit les côtes : une case prend l'avis de ses voisines (`strong` : plus fort). Renvoie false si rien ne change. */
export function smoothTerrainByMajority(strong) {
  const W = appState.currentMap.w,
    H = appState.currentMap.h,
    C = appState.currentMap.cells,
    N = [...C];
  let ch = false;
  for (let y = 0; y < H; y++)
    for (let x = 0; x < W; x++) {
      let n = 0;
      for (let dy = -1; dy <= 1; dy++)
        for (let dx = -1; dx <= 1; dx++) {
          const nx = x + dx,
            ny = y + dy;
          if (nx >= 0 && ny >= 0 && nx < W && ny < H && !isWater(C[ny * W + nx])) n++;
        }
      const i = y * W + x,
        land = !isWater(C[i]);
      if (!land && n >= (strong ? 5 : 6)) {
        N[i] = 'p';
        ch = true;
      } else if (land && n <= (strong ? 4 : 3)) {
        N[i] = 'o';
        ch = true;
      }
    }
  appState.currentMap.cells = N;
  return ch;
}

/** Redécoupe les côtes au hasard ; renvoie false si rien ne change. */
export function roughenCoasts() {
  const W = appState.currentMap.w,
    H = appState.currentMap.h,
    C = appState.currentMap.cells,
    dw = distanceField(isWater),
    dl = distanceField((c) => !isWater(c)),
    sd = (Math.random() * 1e5) | 0,
    N = [...C],
    f = 16 / appState.cellSize;
  let ch = false;
  for (let y = 0; y < H; y++)
    for (let x = 0; x < W; x++) {
      const i = y * W + x,
        land = !isWater(C[i]),
        s = land ? (dw[i] < 0 ? 99 : dw[i]) - 0.5 : -((dl[i] < 0 ? 99 : dl[i]) - 0.5);
      if (Math.abs(s) > 4 * f) continue;
      const n =
          ((fractalNoise(x / (5 * f), y / (5 * f), sd) - 0.5) * 9 +
            (fractalNoise(x / (2 * f), y / (2 * f), sd + 5) - 0.5) * 3) *
          f,
        nl = s + n > 0;
      if (nl !== land) {
        N[i] = nl ? 'p' : 'o';
        ch = true;
      }
    }
  appState.currentMap.cells = N;
  smoothTerrainByMajority(false);
  return ch;
}

/** Tire au hasard une nouvelle forme de terres. */
export function generateLandShape() {
  const W = appState.currentMap.w,
    H = appState.currentMap.h,
    sd = (Math.random() * 1e5) | 0,
    f = 16 / appState.cellSize;
  for (let y = 0; y < H; y++)
    for (let x = 0; x < W; x++) {
      const dx = (x / W - 0.5) * 2,
        dy = (y / H - 0.5) * 2,
        d = Math.hypot(dx * 0.9, dy),
        e = fractalNoise(x / (15 * f), y / (15 * f), sd) + 0.13 - 0.46 * d * d;
      appState.currentMap.cells[y * W + x] = e >= 0.5 ? 'p' : 'o';
    }
  return true;
}
