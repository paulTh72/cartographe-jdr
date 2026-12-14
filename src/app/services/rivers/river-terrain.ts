/**
 * river-terrain
 * Ce que les rivières savent du terrain : altitude, pluie, mer, et deux outils de calcul.
 */
import { isWater, withSingleSpeciesForests } from '../../models/terrain.model.js';

/** Altitude de chaque terrain (sans unité). */
export const ALT = withSingleSpeciesForests({
  a: 10,
  v: 9,
  m: 7.5,
  h: 4,
  k: 3,
  n: 3,
  u: 1.8,
  t: 1.8,
  f: 1.4,
  j: 1.1,
  d: 1.4,
  s: 1,
  p: 0.8,
  c: 0.6,
  b: 0.2,
  w: 0.1,
  l: 0.3,
});
/** Pluie reçue par case : le relief et la jungle en reçoivent beaucoup, le désert presque rien. */
export const RAIN = withSingleSpeciesForests({
  a: 2.2,
  v: 1.4,
  m: 2.4,
  h: 1.7,
  k: 0.35,
  n: 1.2,
  u: 0.6,
  t: 1.1,
  f: 1.3,
  j: 1.8,
  d: 0.1,
  s: 0.55,
  p: 1,
  c: 0.9,
  b: 0.4,
  w: 1.3,
  l: 1,
});
export const isRelief = (ch) => ch === 'h' || ch === 'm' || ch === 'a' || ch === 'v';
/**
 * Plaine en amont (en cases, × échelle) au-delà de laquelle une montée dans le relief n'est plus
 * un simple fond de vallée : c'est une cuvette fermée par des collines ou des montagnes.
 */
const ENCLOSED_BASIN_MIN_CELLS = 2;

/**
 * Rang de la case où naît une rivière, dans son cours rangé de la source vers l'aval.
 * Une rivière qui coule en plaine puis remonte dans les collines ou les montagnes sortait d'une
 * cuvette fermée en coupant le relief : elle naît plutôt dans ce relief, et la cuvette reste
 * sans rivière (ou garde son lac, d'où la rivière sort).
 */
export function findRiverSource(course: number[], terrainCells: string[], scale: number): number {
  let source = 0,
    plainCells = 0;
  for (let k = 0; k < course.length; k++) {
    if (!isRelief(terrainCells[course[k]])) {
      plainCells++;
      continue;
    }
    if (plainCells >= ENCLOSED_BASIN_MIN_CELLS * scale) source = terrainCells[course[k - 1]] === 'l' ? k - 1 : k;
    plainCells = 0;
  }
  return source;
}
/** Eaux salées / ouvertes : là où les rivières finissent (les lacs, eux, sont traversés). */
export const isSea = (ch) => ch !== 'l' && isWater(ch);

/** Tas binaire minimal (clé, case). */
export class Heap {
  k: number[] = [];
  v: number[] = [];
  get size() {
    return this.k.length;
  }
  push(key: number, val: number) {
    const k = this.k,
      v = this.v;
    let i = k.length;
    k.push(key);
    v.push(val);
    while (i > 0) {
      const p = (i - 1) >> 1;
      if (k[p] <= key) break;
      k[i] = k[p];
      v[i] = v[p];
      i = p;
    }
    k[i] = key;
    v[i] = val;
  }
  pop(): number {
    const k = this.k,
      v = this.v,
      top = v[0],
      lk = k.pop(),
      lv = v.pop();
    const n = k.length;
    if (n) {
      let i = 0;
      for (;;) {
        let c = 2 * i + 1;
        if (c >= n) break;
        if (c + 1 < n && k[c + 1] < k[c]) c++;
        if (k[c] >= lk) break;
        k[i] = k[c];
        v[i] = v[c];
        i = c;
      }
      k[i] = lk;
      v[i] = lv;
    }
    return top;
  }
}

/** Flou carré (rayon r) d'un champ : les massifs deviennent des dômes, les vallées des creux. */
export function blur(a: Float32Array, W: number, H: number, r: number) {
  const t = new Float32Array(a.length),
    o = new Float32Array(a.length);
  for (let y = 0; y < H; y++) {
    let s = 0;
    for (let x = -r; x <= r; x++) s += a[y * W + Math.min(W - 1, Math.max(0, x))];
    for (let x = 0; x < W; x++) {
      t[y * W + x] = s / (2 * r + 1);
      s += a[y * W + Math.min(W - 1, x + r + 1)] - a[y * W + Math.max(0, x - r)];
    }
  }
  for (let x = 0; x < W; x++) {
    let s = 0;
    for (let y = -r; y <= r; y++) s += t[Math.min(H - 1, Math.max(0, y)) * W + x];
    for (let y = 0; y < H; y++) {
      o[y * W + x] = s / (2 * r + 1);
      s += t[Math.min(H - 1, y + r + 1) * W + x] - t[Math.max(0, y - r) * W + x];
    }
  }
  return o;
}

/** Multiplicateur du nombre de rivières selon le réglage « Quantité » (1 à 5). */
export const DENS = [0.4, 0.65, 1, 1.6, 2.5];
