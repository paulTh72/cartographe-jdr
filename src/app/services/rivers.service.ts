/**
 * rivers.service
 * Rivières automatiques.
 *
 * Simulation simple de l'écoulement :
 *  1. un relief est déduit de la carte (distance à la mer + montagnes + vallées bruitées) ;
 *  2. un « remplissage par priorité » depuis les eaux donne à chaque case de terre la case
 *     vers laquelle elle s'écoule (pas de cuvette : toute l'eau finit à la mer ou dans un lac) ;
 *  3. on cumule le débit vers l'aval : là où il dépasse un seuil, il y a une rivière.
 * On obtient de vrais bassins versants : des affluents qui se rejoignent, un fleuve
 * qui s'élargit vers l'embouchure, des méandres en plaine.
 * Une graine tirée à chaque appel donne un nouveau réseau à chaque clic.
 */
import { st } from '../core/state.js';
import { fbm, hh, r1, uid } from '../core/utils/math.util.js';
import { HT, N8, isW } from '../models/terrain.model.js';
import { distFrom } from './editing.service.js';
import { toast } from '../shared/toast.service.js';

/** Tas binaire minimal (clé, case). */
class Heap {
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

export function autoRivers(quiet) {
  const W = st.M.w,
    H = st.M.h,
    N = W * H,
    C = st.M.cells,
    CS = st.CS,
    f = Math.max(1, Math.round(16 / CS)),
    h = distFrom(isW),
    rs = (Math.random() * 1e6) | 0;
  st.M.paths = st.M.paths.filter((p) => p.auto !== 'river');

  // 1. relief
  const E = new Float32Array(N);
  let land = 0;
  for (let i = 0; i < N; i++) {
    if (isW(C[i])) continue;
    land++;
    const x = i % W,
      y = (i / W) | 0;
    E[i] =
      h[i] +
      (HT[C[i]] || 0) * 0.9 * f +
      fbm(x / (9 * f), y / (9 * f), rs % 9973) * 7 * f +
      hh(i, rs, 11) * 0.4;
  }
  if (land < 30) {
    if (!quiet) toast("Pas assez de terres pour faire couler des rivières");
    return false;
  }

  // 2. remplissage par priorité depuis les eaux qui touchent la terre
  const down = new Int32Array(N).fill(-1),
    done = new Uint8Array(N),
    lvl = new Float32Array(N),
    heap = new Heap(),
    order: number[] = [];
  for (let i = 0; i < N; i++) {
    if (!isW(C[i])) continue;
    done[i] = 1;
    const x = i % W,
      y = (i / W) | 0;
    for (const [dx, dy] of N8) {
      const nx = x + dx,
        ny = y + dy;
      if (nx >= 0 && ny >= 0 && nx < W && ny < H && !isW(C[ny * W + nx])) {
        heap.push(0, i);
        break;
      }
    }
  }
  while (heap.size) {
    const i = heap.pop(),
      x = i % W,
      y = (i / W) | 0;
    if (!isW(C[i])) order.push(i);
    for (const [dx, dy] of N8) {
      const nx = x + dx,
        ny = y + dy;
      if (nx < 0 || ny < 0 || nx >= W || ny >= H) continue;
      const j = ny * W + nx;
      if (done[j]) continue;
      done[j] = 1;
      down[j] = i;
      lvl[j] = Math.max(E[j], lvl[i] + 0.01 * (dx && dy ? 1.41 : 1));
      heap.push(lvl[j], j);
    }
  }

  // 3. débit cumulé (plus de pluie sur les reliefs)
  const acc = new Float32Array(N);
  for (const i of order) acc[i] = 1 + Math.min(1, (HT[C[i]] || 0) / 7);
  for (let k = order.length - 1; k >= 0; k--) {
    const i = order[k],
      d = down[i];
    if (d >= 0 && !isW(C[d])) acc[d] += acc[i];
  }

  // seuil : quelques grands bassins, pas une forêt de ruisseaux
  const T = Math.max(6 * f * f, land / 350);
  const kids = new Map<number, number[]>();
  const mouths: number[] = [];
  for (const i of order) {
    if (acc[i] < T) continue;
    const d = down[i];
    if (d < 0) continue;
    if (isW(C[d])) mouths.push(i);
    else {
      let a = kids.get(d);
      if (!a) kids.set(d, (a = []));
      a.push(i);
    }
  }
  mouths.sort((a, b) => acc[b] - acc[a]);
  // on ne garde que les plus grands bassins
  mouths.length = Math.min(mouths.length, Math.max(3, Math.round(land / (f * f) / 220)));

  // 4. tracés : chaque rivière remonte par son affluent principal ; les autres partent en affluents
  const warpS = CS * 7 * f,
    warpA = CS * f * 0.55,
    s1 = (rs + 101) % 9973,
    s2 = (rs + 577) % 9973;
  const place = (i) => {
    const x = ((i % W) + 0.5) * CS,
      y = (((i / W) | 0) + 0.5) * CS;
    return [
      x + (fbm(x / warpS, y / warpS, s1) - 0.5) * 2 * warpA,
      y + (fbm(x / warpS, y / warpS, s2) - 0.5) * 2 * warpA,
    ];
  };
  const wOf = (a) => Math.min(1.9, Math.max(0.5, 0.5 + 0.32 * Math.log2(a / T)));
  let made = 0,
    biggest = null;
  const queue: [number, number][] = mouths.map((m) => [m, down[m]]); // [case aval de la rivière, point d'arrivée]
  const minLen = 3 * f;
  while (queue.length) {
    const [start, end] = queue.shift();
    const seq = [start],
      joins = new Set<number>();
    let cur = start;
    for (;;) {
      const ks = kids.get(cur);
      if (!ks || !ks.length) break;
      let main = ks[0];
      for (const k of ks) if (acc[k] > acc[main]) main = k;
      for (const k of ks)
        if (k !== main) {
          queue.push([k, cur]);
          joins.add(cur);
        }
      cur = main;
      seq.push(cur);
    }
    if (seq.length < minLen) continue;
    seq.reverse(); // source → aval
    // un point toutes les f cases, en gardant les confluences pour que les affluents tombent pile dessus
    const cells = seq.filter((c, k) => k % f === 0 || k === seq.length - 1 || joins.has(c));
    const raw = cells.map(place);
    raw.push(place(end));
    // méandres : un point intermédiaire décalé de part et d'autre, plus marqué en plaine
    const pts = [raw[0]];
    for (let k = 1; k < raw.length; k++) {
      const a = raw[k - 1],
        b = raw[k],
        dx = b[0] - a[0],
        dy = b[1] - a[1],
        L = Math.hypot(dx, dy) || 1,
        t = k / raw.length,
        c = cells[Math.min(k, cells.length - 1)],
        flat = (HT[C[c]] || 0) >= 7 ? 0.25 : 1,
        side = (k % 2 ? 1 : -1) * (0.5 + hh(c, rs, 13) * 0.7),
        amp = L * 0.28 * flat * (0.4 + 0.6 * t) * side;
      if (k < raw.length - 1) pts.push([(a[0] + b[0]) / 2 - (dy / L) * amp, (a[1] + b[1]) / 2 + (dx / L) * amp]);
      pts.push(b);
    }
    const w = wOf(acc[start]);
    const p = {
      id: uid(),
      t: 'riviere',
      pts: pts.map(([x, y]) => [r1(x), r1(y)]),
      w,
      auto: 'river',
      taper: true,
    };
    st.M.paths.push(p);
    made++;
    if (isW(C[end]) && (!biggest || acc[start] > biggest.a)) biggest = { a: acc[start], p, len: seq.length };
  }

  // delta pour le plus grand fleuve, s'il est long
  if (biggest && biggest.len > 22 * f && hh(rs, 3, 3) < 0.6) {
    const pts = biggest.p.pts,
      P = pts[pts.length - 1],
      Q = pts[Math.max(0, pts.length - 7)],
      dx = P[0] - Q[0],
      dy = P[1] - Q[1],
      L = Math.hypot(dx, dy) || 1,
      nx = -dy / L,
      ny = dx / L;
    for (const sg of [-1, 1]) {
      const E2 = [P[0] + nx * sg * CS * 1.8 * f + (dx / L) * CS * 0.8 * f, P[1] + ny * sg * CS * 1.8 * f + (dy / L) * CS * 0.8 * f],
        ci = Math.floor(E2[1] / CS) * W + Math.floor(E2[0] / CS);
      if (ci >= 0 && ci < N && isW(C[ci]))
        st.M.paths.push({
          id: uid(),
          t: 'riviere',
          pts: [
            Q.slice(),
            [r1((Q[0] + E2[0]) / 2 + nx * sg * CS * 0.5), r1((Q[1] + E2[1]) / 2 + ny * sg * CS * 0.5)],
            [r1(E2[0]), r1(E2[1])],
          ],
          w: biggest.p.w * 0.45,
          auto: 'river',
          taper: true,
        });
    }
  }

  if (!quiet)
    toast(
      made
        ? made + ' rivière' + (made > 1 ? 's' : '') + ' tracée' + (made > 1 ? 's' : '') + ' (affluents compris)'
        : "Pas assez de relief pour faire couler des rivières",
    );
  return made > 0;
}

export function withMap(m, fn) {
  const pM = st.M,
    pC = st.CS;
  st.M = m;
  st.CS = m.cs || 16;
  try {
    fn();
  } finally {
    st.M = pM;
    st.CS = pC;
  }
}
