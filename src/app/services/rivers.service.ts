/**
 * rivers.service
 * Rivières automatiques.
 *
 * Simulation de l'écoulement, avec ces règles :
 *  - le relief vient du terrain posé : pics > montagnes > collines > forêts > plaines > marais ;
 *    l'eau descend toujours et passe par les vallées, jamais par-dessus un sommet ;
 *  - les sources naissent dans le relief (montagnes, collines) ; sans relief, il y a moins
 *    de rivières, qui partent des terres hautes loin de la côte ;
 *  - la pluie dépend du climat : beaucoup en montagne et en jungle, presque rien au désert ;
 *  - les rivières grossissent à chaque confluence ; les affluents arrivent en Y, dans le sens
 *    du courant ; deux rivières ne se croisent jamais (réseau en arbre) ;
 *  - torrent presque droit en montagne, méandres de plus en plus amples en plaine ;
 *  - une rivière peut traverser un lac (elle y entre et en ressort) ; un lac peut être une source ;
 *  - embouchures espacées ; une petite île a au plus un ruisseau ;
 *  - estuaire qui se fond dans la mer, delta ou marais pour un grand fleuve de plaine ;
 *  - les villes attirent les rivières ; ponts là où une route traverse ; noms des grands fleuves.
 * Une graine tirée à chaque appel donne un nouveau réseau à chaque clic.
 */
import { st } from '../core/state.js';
import { fbm, hh, r1, uid } from '../core/utils/math.util.js';
import { N8, isW } from '../models/terrain.model.js';
import { RANK } from '../models/asset.model.js';
import { distFrom } from './editing.service.js';
import { autoInfra } from './placement.service.js';
import { nm } from './names.service.js';
import { toast } from '../shared/toast.service.js';

/** Altitude de chaque terrain (sans unité). */
const ALT = { a: 10, v: 9, m: 7.5, h: 4, k: 3, n: 3, u: 1.8, t: 1.8, f: 1.4, j: 1.1, d: 1.4, s: 1, p: 0.8, c: 0.6, b: 0.2, w: 0.1, l: 0.3 };
/** Pluie reçue par case : le relief et la jungle en reçoivent beaucoup, le désert presque rien. */
const RAIN = { a: 2.2, v: 1.4, m: 2.4, h: 1.7, k: 0.35, n: 1.2, u: 0.6, t: 1.1, f: 1.3, j: 1.8, d: 0.1, s: 0.55, p: 1, c: 0.9, b: 0.4, w: 1.3, l: 1 };
const isRelief = (ch) => ch === 'h' || ch === 'm' || ch === 'a' || ch === 'v';
/** Eaux salées / ouvertes : là où les rivières finissent (les lacs, eux, sont traversés). */
const isSea = (ch) => ch !== 'l' && isW(ch);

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

/** Flou carré (rayon r) d'un champ : les massifs deviennent des dômes, les vallées des creux. */
function blur(a: Float32Array, W: number, H: number, r: number) {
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

/** Retire les rivières automatiques, leurs noms et les marais qu'elles avaient créés. */
export function clearAutoRivers() {
  const C = st.M.cells;
  for (const p of st.M.paths)
    if (p.auto === 'river' && Array.isArray(p.marsh))
      for (const [i, ch] of p.marsh) if (C[i] === 'w') C[i] = ch;
  const n = st.M.paths.length;
  st.M.paths = st.M.paths.filter((p) => p.auto !== 'river');
  st.M.objs = st.M.objs.filter((o) => !(o.auto === 'rivername' && !o.hand));
  return st.M.paths.length < n;
}

export function autoRivers(quiet) {
  const oldNames = st.M.objs.filter((o) => o.auto === 'rivername' && o.hand);
  clearAutoRivers();
  st.M.objs = st.M.objs.filter((o) => o.auto !== 'rivername');
  const W = st.M.w,
    H = st.M.h,
    N = W * H,
    C = st.M.cells,
    CS = st.CS,
    f = Math.max(1, Math.round(16 / CS)),
    hs = distFrom(isSea),
    rs = (Math.random() * 1e6) | 0;

  // 1. relief : altitude du terrain, adoucie en massifs, + distance à la mer + un peu de bruit
  const A = new Float32Array(N);
  let land = 0,
    relief = 0;
  for (let i = 0; i < N; i++) {
    if (isSea(C[i])) continue;
    land++;
    if (isRelief(C[i])) relief++;
    A[i] = ALT[C[i]] ?? 1;
  }
  if (land < 30) {
    if (!quiet) toast('Pas assez de terres pour faire couler des rivières');
    return false;
  }
  const hasRelief = relief >= 8 * f * f;
  const B = blur(blur(A, W, H, 2 * f), W, H, 2 * f);
  const E = new Float32Array(N);
  for (let i = 0; i < N; i++) {
    if (isSea(C[i])) continue;
    const x = i % W,
      y = (i / W) | 0;
    E[i] =
      C[i] === 'l'
        ? 0.2 // un lac se remplit jusqu'à son exutoire
        : B[i] * 1.6 * f +
          A[i] * 0.8 * f +
          hs[i] * 0.35 +
          fbm(x / (9 * f), y / (9 * f), rs % 9973) * 2.5 * f +
          hh(i, rs, 11) * 0.3;
  }
  // les villes attirent les rivières : elles creusent un peu le relief autour d'elles
  const R = 5 * f;
  for (const o of st.M.objs) {
    if ((RANK[o.t] ?? -1) < 2) continue;
    const cx = Math.floor(o.x / CS),
      cy = Math.floor(o.y / CS);
    for (let dy = -R; dy <= R; dy++)
      for (let dx = -R; dx <= R; dx++) {
        const x = cx + dx,
          y = cy + dy,
          d = Math.hypot(dx, dy);
        if (x < 0 || y < 0 || x >= W || y >= H || d > R) continue;
        const i = y * W + x;
        if (!isSea(C[i]) && C[i] !== 'l') E[i] -= 2.5 * f * (1 - d / R) * (RANK[o.t] / 5 + 0.4);
      }
  }

  // 2. remplissage par priorité depuis la mer : chaque case sait vers où elle s'écoule
  const down = new Int32Array(N).fill(-1),
    done = new Uint8Array(N),
    lvl = new Float32Array(N),
    heap = new Heap(),
    order: number[] = [];
  for (let i = 0; i < N; i++) {
    if (!isSea(C[i])) continue;
    done[i] = 1;
    const x = i % W,
      y = (i / W) | 0;
    for (const [dx, dy] of N8) {
      const nx = x + dx,
        ny = y + dy;
      if (nx >= 0 && ny >= 0 && nx < W && ny < H && !isSea(C[ny * W + nx])) {
        heap.push(0, i);
        break;
      }
    }
  }
  while (heap.size) {
    const i = heap.pop(),
      x = i % W,
      y = (i / W) | 0;
    if (!isSea(C[i])) order.push(i);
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

  // 3. débit cumulé (pluie) et part venue du relief
  const acc = new Float32Array(N),
    racc = new Float32Array(N);
  for (const i of order) {
    acc[i] = RAIN[C[i]] ?? 1;
    racc[i] = isRelief(C[i]) ? 1 : 0;
  }
  for (let k = order.length - 1; k >= 0; k--) {
    const i = order[k],
      d = down[i];
    if (d >= 0 && !isSea(C[d])) {
      acc[d] += acc[i];
      racc[d] += racc[i];
    }
  }

  // îles (composantes de terre) : taille, pour limiter les rivières des petites
  const isl = new Int32Array(N).fill(-1),
    islSize: number[] = [];
  for (let s = 0; s < N; s++) {
    if (isSea(C[s]) || isl[s] >= 0) continue;
    const id = islSize.length,
      q = [s];
    isl[s] = id;
    for (let h = 0; h < q.length; h++) {
      const i = q[h],
        x = i % W,
        y = (i / W) | 0;
      for (const [dx, dy] of N8) {
        const nx = x + dx,
          ny = y + dy;
        if (nx < 0 || ny < 0 || nx >= W || ny >= H) continue;
        const j = ny * W + nx;
        if (isl[j] < 0 && !isSea(C[j])) {
          isl[j] = id;
          q.push(j);
        }
      }
    }
    islSize.push(q.length);
  }
  const small = (i) => islSize[isl[i]] < 160 * f * f;

  // 4. quelles rivières garder
  const T = Math.max(3 * f * f, land / 700),
    fromRelief = (i, k) => !hasRelief || racc[i] >= k * f * f,
    kids = new Map<number, number[]>(),
    cand: number[] = [];
  for (const i of order) {
    if (acc[i] < T) continue;
    const d = down[i];
    if (d < 0) continue;
    if (isSea(C[d])) {
      if (fromRelief(i, 2)) cand.push(i);
    } else {
      let a = kids.get(d);
      if (!a) kids.set(d, (a = []));
      a.push(i);
    }
  }
  cand.sort((a, b) => acc[b] - acc[a]);
  const perIsl = new Map<number, number>(),
    mouths: number[] = [],
    minGap = 6 * f;
  for (const m of cand) {
    const id = isl[m],
      cap = small(m) ? 1 : Math.max(1, Math.round(islSize[id] / (f * f) / (hasRelief ? 220 : 450)));
    if ((perIsl.get(id) || 0) >= cap) continue;
    const mx = m % W,
      my = (m / W) | 0;
    // embouchures espacées
    if (mouths.some((o) => Math.hypot((o % W) - mx, ((o / W) | 0) - my) < minGap)) continue;
    perIsl.set(id, (perIsl.get(id) || 0) + 1);
    mouths.push(m);
  }

  // 5. tracés
  const warpS = CS * 7 * f,
    warpA = CS * f * 0.45,
    s1 = (rs + 101) % 9973,
    s2 = (rs + 577) % 9973;
  const place = (i) => {
    const x = ((i % W) + 0.5) * CS,
      y = (((i / W) | 0) + 0.5) * CS;
    return [x + (fbm(x / warpS, y / warpS, s1) - 0.5) * 2 * warpA, y + (fbm(x / warpS, y / warpS, s2) - 0.5) * 2 * warpA];
  };
  const S = (CS * f) / 16,
    widthOf = (i) => Math.min(4.6, 0.55 + 0.85 * Math.log2(1 + acc[i] / T)) * S;
  const keep = new Set<number>(); // cases à garder dans un tracé (là où un affluent arrive)
  type Item = { start: number; end: number; main: boolean };
  const queue: Item[] = mouths.map((m) => ({ start: m, end: down[m], main: true }));
  const mains: { p: any; acc: number; cells: number[] }[] = [];
  let made = 0;

  const emit = (cells: number[], end: number, into: string | undefined, isMain: boolean) => {
    if (cells.length < 3 * f) return null;
    const ks = cells.filter((c, k) => k % f === 0 || k === cells.length - 1 || keep.has(c));
    const raw = ks.map(place),
      rw = ks.map(widthOf);
    if (into && isSea(into)) {
      // embouchure : on prolonge dans la mer, au-delà du trait de côte, pour que l'estuaire s'y fonde
      const a = cells[cells.length - 1],
        ax = ((a % W) + 0.5) * CS,
        ay = (((a / W) | 0) + 0.5) * CS,
        ex = ((end % W) + 0.5) * CS,
        ey = (((end / W) | 0) + 0.5) * CS,
        L = Math.hypot(ex - ax, ey - ay) || 1,
        ext = CS * Math.max(1.5, f * 1.1);
      raw.push([ex + ((ex - ax) / L) * ext, ey + ((ey - ay) / L) * ext]);
    } else raw.push(place(end));
    rw.push(rw[rw.length - 1]);
    const pts = [raw[0]],
      wd = [rw[0]];
    for (let k = 1; k < raw.length; k++) {
      const a = raw[k - 1],
        b = raw[k],
        dx = b[0] - a[0],
        dy = b[1] - a[1],
        L = Math.hypot(dx, dy) || 1,
        t = k / raw.length,
        c = ks[Math.min(k, ks.length - 1)],
        alt = ALT[C[c]] ?? 1,
        // torrent en montagne, méandres en plaine (encore plus amples dans les marais)
        flat = alt >= 7 ? 0.08 : alt >= 4 ? 0.35 : C[c] === 'w' ? 1.3 : 1,
        side = (k % 2 ? 1 : -1) * (0.5 + hh(c, rs, 13) * 0.7),
        amp = L * 0.3 * flat * (0.35 + 0.65 * t) * side;
      if (k < raw.length - 1) {
        pts.push([(a[0] + b[0]) / 2 - (dy / L) * amp, (a[1] + b[1]) / 2 + (dx / L) * amp]);
        wd.push((rw[k - 1] + rw[k]) / 2);
      }
      pts.push(b);
      wd.push(rw[k]);
    }
    const p: any = {
      id: uid(),
      t: 'riviere',
      pts: pts.map(([x, y]) => [r1(x), r1(y)]),
      wd: wd.map((v) => Math.round(v * 100) / 100),
      w: Math.round((wd[wd.length - 1] / 2.7) * 100) / 100,
      auto: 'river',
      taper: true,
    };
    if (into) p.into = into;
    st.M.paths.push(p);
    made++;
    if (isMain) mains.push({ p, acc: acc[cells[cells.length - 1]], cells });
    return p;
  };

  while (queue.length) {
    const it = queue.shift();
    const seq = [it.start];
    let cur = it.start;
    for (;;) {
      const ks = kids.get(cur);
      if (!ks || !ks.length) break;
      let main = ks[0];
      for (const k of ks) if (acc[k] > acc[main]) main = k;
      for (const k of ks) {
        if (k === main || small(k) || !fromRelief(k, 1)) continue;
        // affluent en Y : il rejoint la rivière une case en aval de la confluence
        const d = down[cur],
          end = C[cur] === 'l' || d < 0 || isSea(C[d]) ? cur : d;
        keep.add(end);
        queue.push({ start: k, end, main: false });
      }
      cur = main;
      seq.push(cur);
    }
    seq.reverse(); // source → aval
    // découpe aux lacs : la rivière entre dans le lac et en ressort
    let run: number[] = [];
    const endCh = C[it.end];
    for (let k = 0; k <= seq.length; k++) {
      const c = seq[k];
      if (k < seq.length && C[c] !== 'l') {
        if (!run.length && k > 0) run.push(seq[k - 1]); // sortie du lac
        run.push(c);
        continue;
      }
      if (run.length) {
        const last = k === seq.length;
        const end = last ? it.end : c,
          into = last ? (isW(endCh) ? endCh : C[it.end] === 'l' ? 'l' : undefined) : 'l';
        emit(run, end, into, it.main && last);
        run = [];
      }
    }
  }

  // 6. delta ou marais pour le plus grand fleuve, s'il finit en plaine
  mains.sort((a, b) => b.acc - a.acc);
  const big = mains[0];
  if (big && big.p.into && isSea(big.p.into)) {
    const cells = big.cells,
      tail = cells.slice(-4 * f),
      lowland = tail.every((c) => (ALT[C[c]] ?? 1) <= 1.5),
      r = hh(rs, 3, 3);
    if (lowland && cells.length > 14 * f && r < 0.5) {
      const pts = big.p.pts,
        P = pts[pts.length - 1],
        qi = Math.max(0, pts.length - 7),
        Q = pts[qi],
        dx = P[0] - Q[0],
        dy = P[1] - Q[1],
        L = Math.hypot(dx, dy) || 1,
        nx = -dy / L,
        ny = dx / L,
        bw = big.p.wd[qi] * 0.5;
      for (const sg of [-1, 1]) {
        const E2 = [P[0] + nx * sg * CS * 1.8 * f + (dx / L) * CS * 0.8 * f, P[1] + ny * sg * CS * 1.8 * f + (dy / L) * CS * 0.8 * f],
          ci = Math.floor(E2[1] / CS) * W + Math.floor(E2[0] / CS);
        if (ci >= 0 && ci < N && isSea(C[ci]))
          st.M.paths.push({
            id: uid(),
            t: 'riviere',
            pts: [Q.slice(), [r1((Q[0] + E2[0]) / 2 + nx * sg * CS * 0.5), r1((Q[1] + E2[1]) / 2 + ny * sg * CS * 0.5)], [r1(E2[0]), r1(E2[1])]],
            wd: [bw, bw, bw],
            w: bw / 2.7,
            into: C[ci],
            auto: 'river',
            taper: true,
          });
      }
    } else if (lowland && cells.length > 9 * f && r < 0.85) {
      // marais autour de l'embouchure (retiré si on régénère les rivières)
      const m = cells[cells.length - 1],
        mx = m % W,
        my = (m / W) | 0,
        rad = 2.5 * f,
        changed: [number, string][] = [];
      for (let dy = -rad; dy <= rad; dy++)
        for (let dx = -rad; dx <= rad; dx++) {
          const x = mx + dx,
            y = my + dy,
            i = y * W + x;
          if (x < 0 || y < 0 || x >= W || y >= H) continue;
          if (Math.hypot(dx, dy) > rad * (0.6 + hh(i, rs, 17) * 0.5)) continue;
          if ((ALT[C[i]] ?? 9) > 1.5 || isW(C[i]) || C[i] === 'b' || C[i] === 'w') continue;
          changed.push([i, C[i]]);
          C[i] = 'w';
        }
      if (changed.length) big.p.marsh = changed;
    }
  }

  // 7. noms des grands fleuves, écrits le long de leur cours
  let named = 0;
  for (const m of mains) {
    if (named >= 3) break;
    if (m.cells.length < 8 * f) continue;
    const pts = m.p.pts,
      k = Math.round(pts.length * 0.45),
      a = pts[Math.max(0, k - 3)],
      b = pts[Math.min(pts.length - 1, k + 3)];
    let ang = Math.atan2(b[1] - a[1], b[0] - a[0]);
    if (ang > Math.PI / 2) ang -= Math.PI;
    if (ang < -Math.PI / 2) ang += Math.PI;
    const size = Math.round(Math.max(10, Math.min(16, (named ? 11 : 14) * S))),
      off = (m.p.wd[k] || 2) / 2 + size * 0.75,
      x = pts[k][0] + Math.sin(ang) * off,
      y = pts[k][1] - Math.cos(ang) * off,
      prev = oldNames.find((o) => Math.hypot(o.x - x, o.y - y) < CS * 10 * f);
    st.M.objs.push({
      id: uid(),
      t: 'text',
      x: r1(x),
      y: r1(y),
      r: Math.round(ang * 100) / 100,
      text: prev ? prev.text : nm(2),
      size,
      font: 'plume',
      col: '#2f5f7a',
      curve: 0,
      auto: 'rivername',
      ...(prev ? { hand: true } : {}),
    });
    named++;
  }

  // 8. ponts là où les routes traversent les nouvelles rivières
  if (st.M.paths.some((p) => p.t === 'route' || p.t === 'chemin')) autoInfra('pont', true);

  if (!quiet)
    toast(
      made
        ? made + ' rivière' + (made > 1 ? 's' : '') + ' tracée' + (made > 1 ? 's' : '') + (named ? ', ' + named + ' nommée' + (named > 1 ? 's' : '') : '')
        : hasRelief
          ? 'Aucun bassin assez grand pour une rivière'
          : 'Posez des montagnes ou des collines : les rivières y prennent leur source',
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
