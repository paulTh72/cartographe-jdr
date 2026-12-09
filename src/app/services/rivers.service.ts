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
import { appState } from '../core/state.js';
import { fractalNoise, randomAt, round1, newUniqueId } from '../core/utils/math.util.js';
import { NEIGHBORS_8, isWater } from '../models/terrain.model.js';
import { TOWN_RANK } from '../models/asset.model.js';
import { distanceField } from './editing.service.js';
import { generateInfrastructure } from './placement.service.js';
import { randomName } from './names.service.js';
import { toast } from '../shared/toast.service.js';
import { toolOptions } from '../models/editor.model.js';

/** Altitude de chaque terrain (sans unité). */
const ALT = { a: 10, v: 9, m: 7.5, h: 4, k: 3, n: 3, u: 1.8, t: 1.8, f: 1.4, j: 1.1, d: 1.4, s: 1, p: 0.8, c: 0.6, b: 0.2, w: 0.1, l: 0.3 };
/** Pluie reçue par case : le relief et la jungle en reçoivent beaucoup, le désert presque rien. */
const RAIN = { a: 2.2, v: 1.4, m: 2.4, h: 1.7, k: 0.35, n: 1.2, u: 0.6, t: 1.1, f: 1.3, j: 1.8, d: 0.1, s: 0.55, p: 1, c: 0.9, b: 0.4, w: 1.3, l: 1 };
const isRelief = (ch) => ch === 'h' || ch === 'm' || ch === 'a' || ch === 'v';
/** Eaux salées / ouvertes : là où les rivières finissent (les lacs, eux, sont traversés). */
const isSea = (ch) => ch !== 'l' && isWater(ch);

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
  const C = appState.currentMap.cells;
  for (const p of appState.currentMap.paths)
    if (p.auto === 'river' && Array.isArray(p.marsh))
      for (const [i, ch] of p.marsh) if (C[i] === 'w') C[i] = ch;
  const n = appState.currentMap.paths.length;
  appState.currentMap.paths = appState.currentMap.paths.filter((p) => p.auto !== 'river');
  appState.currentMap.objs = appState.currentMap.objs.filter((o) => !(o.auto === 'rivername' && !o.hand));
  return appState.currentMap.paths.length < n;
}

/** Graine du dernier réseau tracé : un réglage modifié retrace le même réseau. */
let lastSeed = 0;
/** Multiplicateur du nombre de rivières selon le réglage « Quantité » (1 à 5). */
const DENS = [0.4, 0.65, 1, 1.6, 2.5];

export function autoRivers(quiet, sameSeed = false) {
  const oldNames = appState.currentMap.objs.filter((o) => o.auto === 'rivername' && o.hand);
  clearAutoRivers();
  appState.currentMap.objs = appState.currentMap.objs.filter((o) => o.auto !== 'rivername');
  const W = appState.currentMap.w,
    H = appState.currentMap.h,
    N = W * H,
    C = appState.currentMap.cells,
    CS = appState.cellSize,
    f = Math.max(1, Math.round(16 / CS)),
    hs = distanceField(isSea),
    rs = sameSeed && lastSeed ? lastSeed : (Math.random() * 1e6) | 0,
    dens = Math.min(5, Math.max(1, Math.round(toolOptions.riverAmount ?? 3))),
    dk = DENS[dens - 1],
    // sinuosité : 0 (presque droites) à 1,5 (méandres très amples)
    sinK = Math.min(5, Math.max(0, +(toolOptions.riverWindiness ?? 3))) * 0.22,
    // longueur : 1 = petits fleuves côtiers, 5 = grands bassins qui traversent le continent
    lenK = [0, 0.6, 1.2, 1.9, 2.7][Math.min(5, Math.max(1, Math.round(toolOptions.riverLength ?? 3))) - 1];
  lastSeed = rs;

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
          // la pente vers la côte la plus proche fait des fleuves courts : elle s'efface quand
          // la longueur augmente, au profit de grandes vallées qui drainent de vastes bassins
          (hs[i] * 0.35) / (1 + lenK) +
          (fractalNoise(x / (24 * f), y / (24 * f), (rs + 71) % 9973) - 0.5) * 3.5 * f * lenK +
          fractalNoise(x / (9 * f), y / (9 * f), rs % 9973) * 2.5 * f +
          // relief fin : les cours d'eau hésitent et serpentent au lieu de filer tout droit
          (fractalNoise(x / (3.5 * f), y / (3.5 * f), (rs + 313) % 9973) - 0.5) * (0.6 + 0.6 * sinK) * f +
          randomAt(i, rs, 11) * 0.3;
  }
  // les villes attirent les rivières : elles creusent un peu le relief autour d'elles. Le creux
  // le plus profond forme un anneau à r0 du centre : la rivière longe la ville au lieu de passer
  // sous son icône (et le pont de la route ne tombe pas sur la ville).
  const R = 5 * f,
    r0 = 2 * f;
  for (const o of appState.currentMap.objs) {
    if ((TOWN_RANK[o.t] ?? -1) < 2) continue;
    const cx = Math.floor(o.x / CS),
      cy = Math.floor(o.y / CS);
    for (let dy = -R; dy <= R; dy++)
      for (let dx = -R; dx <= R; dx++) {
        const x = cx + dx,
          y = cy + dy,
          d = Math.hypot(dx, dy);
        if (x < 0 || y < 0 || x >= W || y >= H || d > R) continue;
        const i = y * W + x;
        if (!isSea(C[i]) && C[i] !== 'l')
          E[i] -= 2.5 * f * (d < r0 ? (d / r0) * (1 - r0 / R) : 1 - d / R) * (TOWN_RANK[o.t] / 5 + 0.4);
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
    for (const [dx, dy] of NEIGHBORS_8) {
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
    for (const [dx, dy] of NEIGHBORS_8) {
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

  // 3 bis. rivières trop voisines : la plus petite est détournée vers la plus grande là où elles
  // se rapprochent ; elles ne font plus qu'une rivière, plus grosse, qui prend moins de place.
  if (toolOptions.mergeCloseRivers !== false) {
    const idx = new Int32Array(N).fill(-1);
    order.forEach((c, k) => (idx[c] = k));
    const Tch = Math.max(1.2 * f * f, Math.max(3 * f * f, land / 700) / dk) * 0.6, // seuil d'un cours visible
      Rm = Math.round(2.5 * f), // distance sous laquelle deux cours d'eau fusionnent
      ridge = 0.3 * f; // dénivelé toléré entre les deux : on ne franchit pas une crête
    // ajoute v au débit de toute la descente à partir de c
    const addDown = (c: number, v: number, rv: number) => {
      for (let k = 0; c >= 0 && !isSea(C[c]) && k < N; k++, c = down[c]) {
        acc[c] += v;
        racc[c] += rv;
      }
    };
    const clear = (a: number, b: number) => {
      const ax = a % W,
        ay = (a / W) | 0,
        bx = b % W,
        by = (b / W) | 0,
        n = Math.max(Math.abs(bx - ax), Math.abs(by - ay));
      for (let s = 1; s < n; s++) {
        const c = Math.round(ay + ((by - ay) * s) / n) * W + Math.round(ax + ((bx - ax) * s) / n);
        if (isSea(C[c]) || lvl[c] > lvl[a] + ridge) return false;
      }
      return true;
    };
    // de l'amont vers l'aval : la petite rivière est détournée là où elle s'approche de la grande
    for (let k = order.length - 1; k >= 0; k--) {
      const i = order[k];
      if (acc[i] < Tch || C[i] === 'l') continue;
      const x = i % W,
        y = (i / W) | 0;
      let best = -1;
      for (let dy = -Rm; dy <= Rm; dy++)
        for (let dx = -Rm; dx <= Rm; dx++) {
          const nx = x + dx,
            ny = y + dy;
          if (nx < 0 || ny < 0 || nx >= W || ny >= H || dx * dx + dy * dy > Rm * Rm || (!dx && !dy)) continue;
          const j = ny * W + nx;
          // la grande rivière : plus abondante, plus bas dans l'ordre d'écoulement (jamais de boucle)
          if (idx[j] < 0 || idx[j] >= k || acc[j] < Tch || acc[j] < acc[i] || C[j] === 'l') continue;
          if (lvl[j] > lvl[i] || (best >= 0 && acc[j] <= acc[best])) continue;
          best = j;
        }
      if (best < 0 || !clear(i, best)) continue;
      // déjà la même rivière plus bas : rien à fusionner
      let same = false;
      for (let c = down[i], s = 0; c >= 0 && !isSea(C[c]) && s < N; c = down[c], s++)
        if (c === best) {
          same = true;
          break;
        }
      if (same) continue;
      // seulement si elles coulent côte à côte : un peu plus bas, elles sont encore toutes proches
      const walk = (c: number) => {
        for (let s = 0; s < 2 * Rm && down[c] >= 0 && !isSea(C[down[c]]); s++) c = down[c];
        return c;
      };
      const a = walk(i),
        b = walk(best);
      if (Math.hypot((a % W) - (b % W), ((a / W) | 0) - ((b / W) | 0)) > Rm * 1.4) continue;
      addDown(down[i], -acc[i], -racc[i]);
      down[i] = best;
      addDown(best, acc[i], racc[i]);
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
      for (const [dx, dy] of NEIGHBORS_8) {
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
  // T0 : débit de référence (largeurs) ; T : seuil d'un fleuve ; Tk : seuil d'un affluent, plus bas
  const T0 = Math.max(3 * f * f, land / 700),
    T = Math.max(1.2 * f * f, T0 / dk),
    Tk = T * 0.6,
    // Ts : une rivière remonte jusqu'à ce petit débit (vraie source, loin en amont)
    Ts = Math.max(f * f, Tk * 0.6),
    fromRelief = (i, k) => !hasRelief || racc[i] >= k * f * f,
    kids = new Map<number, number[]>(),
    cand: number[] = [];
  for (const i of order) {
    if (acc[i] < Ts) continue;
    const d = down[i];
    if (d < 0) continue;
    if (isSea(C[d])) {
      // un grand fleuve de plaine est gardé même s'il ne descend pas d'une montagne
      if (acc[i] >= T && (fromRelief(i, 2 / dk) || acc[i] >= 3 * T)) cand.push(i);
    } else {
      let a = kids.get(d);
      if (!a) kids.set(d, (a = []));
      a.push(i);
    }
  }
  cand.sort((a, b) => acc[b] - acc[a]);
  const perIsl = new Map<number, number>(),
    mouths: number[] = [],
    minGap = (6 * f) / Math.sqrt(dk);
  for (const m of cand) {
    const id = isl[m],
      cap = small(m) ? (dens >= 4 ? 2 : 1) : Math.max(1, Math.round((dk * islSize[id]) / (f * f) / (hasRelief ? 220 : 450)));
    if ((perIsl.get(id) || 0) >= cap) continue;
    const mx = m % W,
      my = (m / W) | 0;
    // embouchures espacées
    if (mouths.some((o) => Math.hypot((o % W) - mx, ((o / W) | 0) - my) < minGap)) continue;
    perIsl.set(id, (perIsl.get(id) || 0) + 1);
    mouths.push(m);
  }

  // 5. tracés
  const U = CS * f, // une « grande case » de 16 px
    warpS = U * 7,
    warpA = U * (0.3 + 0.25 * sinK),
    s1 = (rs + 101) % 9973,
    s2 = (rs + 577) % 9973;
  // la mer sous un point du dessin (hors carte compte comme mer)
  const seaAt = (x: number, y: number) => {
    const cx = Math.floor(x / CS),
      cy = Math.floor(y / CS);
    return cx < 0 || cy < 0 || cx >= W || cy >= H || isSea(C[cy * W + cx]);
  };
  const place = (i) => {
    const x = ((i % W) + 0.5) * CS,
      y = (((i / W) | 0) + 0.5) * CS;
    const wx = x + (fractalNoise(x / warpS, y / warpS, s1) - 0.5) * 2 * warpA,
      wy = y + (fractalNoise(x / warpS, y / warpS, s2) - 0.5) * 2 * warpA;
    // le décalage ne pousse pas une case de terre dans la mer
    return !isSea(C[i]) && seaAt(wx, wy) ? [x, y] : [wx, wy];
  };
  const S = (CS * f) / 16,
    // largeur selon le débit, resserrée : une source n'est pas un filet à peine visible, un grand
    // fleuve pas un bras de mer (écart d'environ ×3 entre amont et aval, au lieu de ×7)
    widthOf = (i) => Math.min(6, 1.3 + 0.85 * Math.log2(1 + acc[i] / T0)) * S;
  const keep = new Set<number>(), // cases à garder dans un tracé (là où un affluent arrive)
    posOf = new Map<number, number[]>(), // position finale (après méandres) de ces cases
    SUB = 4, // points intermédiaires par pas de tracé
    s3 = (rs + 919) % 9973,
    s4 = (rs + 1231) % 9973;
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
        ux = (ex - ax) / L,
        uy = (ey - ay) / L,
        extMax = CS * Math.max(1.5, f * 1.1);
      // le prolongement reste dans l'eau : il ne traverse pas une crique étroite
      // pour finir sur la rive d'en face
      let ext = 0;
      for (let s = CS / 4; s <= extMax; s += CS / 4) {
        if (!seaAt(ex + ux * s, ey + uy * s)) break;
        ext = s;
      }
      raw.push([ex + ux * ext, ey + uy * ext]);
    } else raw.push(posOf.get(end) || place(end)); // un affluent rejoint le vrai tracé de la rivière
    rw.push(rw[rw.length - 1]);
    const n = raw.length;
    // a. tracé de base densifié puis lissé : on efface l'escalier des cases
    let P: number[][] = [];
    const wd: number[] = [],
      cc: number[] = [];
    for (let k = 0; k < n - 1; k++) {
      const a = raw[k],
        b = raw[k + 1];
      for (let j = 0; j < SUB; j++) {
        const t = j / SUB;
        P.push([a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t]);
        wd.push(rw[k] + (rw[k + 1] - rw[k]) * t);
        cc.push(ks[Math.min(ks.length - 1, k + (t >= 0.5 ? 1 : 0))]);
      }
    }
    P.push(raw[n - 1].slice());
    wd.push(rw[n - 1]);
    cc.push(ks[ks.length - 1]);
    const m = P.length;
    for (let pass = 0; pass < 4; pass++) {
      const Q = P.map((q) => q.slice());
      for (let i = 1; i < m - 1; i++) {
        const a = P[Math.max(0, i - 2)],
          b = P[i - 1],
          c = P[i],
          d = P[i + 1],
          e = P[Math.min(m - 1, i + 2)];
        Q[i] = [(a[0] + 2 * b[0] + 2 * c[0] + 2 * d[0] + e[0]) / 8, (a[1] + 2 * b[1] + 2 * c[1] + 2 * d[1] + e[1]) / 8];
      }
      P = Q;
    }
    // b. méandres : une onde le long du cours, plus longue et plus ample quand la rivière grossit,
    //    presque nulle en montagne (torrent), ample en plaine et plus encore dans les marais
    const sAt = [0];
    for (let i = 1; i < m; i++) sAt.push(sAt[i - 1] + Math.hypot(P[i][0] - P[i - 1][0], P[i][1] - P[i - 1][1]));
    const Ltot = sAt[m - 1];
    // confluences reçues : la rivière y reste droite sur une courte distance, pour que l'affluent
    // arrive dans le sens du courant (et non au creux d'un méandre, en T ou à contre-courant) et
    // que le coude du tracé à cet endroit ne devienne pas une petite boucle
    const conf: number[] = [];
    for (let k = 1; k < ks.length; k++) if (keep.has(ks[k])) conf.push(sAt[Math.min(m - 1, k * SUB)]);
    const off = new Float32Array(m),
      nrm: number[][] = [];
    let ph = randomAt(cells[0], rs, 21) * Math.PI * 2,
      fl = -1;
    for (let i = 1; i < m - 1; i++) {
      const ch = C[cc[i]],
        alt = ALT[ch] ?? 1,
        flat = alt >= 7 ? 0.12 : alt >= 4 ? 0.45 : ch === 'w' ? 1.3 : 1;
      fl = fl < 0 ? flat : fl * 0.85 + flat * 0.15; // passage en douceur du torrent à la plaine
      const x = P[i][0],
        y = P[i][1],
        lam = U * (1.7 + 0.9 * (wd[i] / S)),
        nz = fractalNoise(x / (U * 6), y / (U * 6), s3),
        nz2 = fractalNoise(x / (U * 4), y / (U * 4), s4);
      ph += ((Math.PI * 2 * (sAt[i] - sAt[i - 1])) / lam) * (0.7 + 0.6 * nz);
      let env = Math.max(0, Math.min(1, sAt[i] / (0.6 * lam), (Ltot - sAt[i]) / (0.6 * lam)));
      for (const s0 of conf) env = Math.min(env, Math.abs(sAt[i] - s0) / (0.2 * lam));
      let A = Math.min(0.32 * lam, lam * 0.27 * sinK * fl * (0.5 + nz2)) * env;
      // pas plus ample que le rayon du virage du cours de base : sinon le tracé se retourne
      // sur lui-même (petite boucle, nœud)
      const a = P[Math.max(0, i - SUB)],
        b = P[i],
        c = P[Math.min(m - 1, i + SUB)],
        ux = b[0] - a[0],
        uy = b[1] - a[1],
        vx = c[0] - b[0],
        vy = c[1] - b[1],
        lu = Math.hypot(ux, uy),
        lv = Math.hypot(vx, vy),
        th = Math.acos(Math.max(-1, Math.min(1, (ux * vx + uy * vy) / (lu * lv || 1))));
      if (th > 1e-3) A = Math.min(A, (0.45 * (lu + lv)) / 2 / th);
      const tx = P[i + 1][0] - P[i - 1][0],
        ty = P[i + 1][1] - P[i - 1][1],
        tl = Math.hypot(tx, ty) || 1;
      nrm[i] = [-ty / tl, tx / tl];
      off[i] = A * (Math.sin(ph) + 0.22 * Math.sin(2 * ph + 1)); // boucles légèrement dissymétriques
    }
    // un méandre ne déborde pas sur la mer : seule l'embouchure y entre
    const wet = (i: number) => !seaAt(P[i][0], P[i][1]) && seaAt(P[i][0] + nrm[i][0] * off[i], P[i][1] + nrm[i][1] * off[i]);
    for (let i = 1; i < m - 1; i++) if (wet(i)) off[i] = 0;
    for (let pass = 0; pass < 2; pass++) {
      const o2 = Float32Array.from(off);
      for (let i = 2; i < m - 2; i++) o2[i] = (off[i - 1] + 2 * off[i] + off[i + 1]) / 4;
      off.set(o2);
    }
    for (let i = 1; i < m - 1; i++) if (wet(i)) off[i] = 0;
    const pts = P.map((q, i) => (i > 0 && i < m - 1 ? [q[0] + nrm[i][0] * off[i], q[1] + nrm[i][1] * off[i]] : q));
    // position finale de chaque sommet du tracé : un affluent y arrive pile sur la rivière dessinée
    for (let k = 0; k < ks.length; k++) posOf.set(ks[k], pts[k * SUB]);
    const p: any = {
      id: newUniqueId(),
      t: 'riviere',
      pts: pts.map(([x, y]) => [round1(x), round1(y)]),
      wd: wd.map((v) => Math.round(v * 100) / 100),
      w: Math.round((wd[wd.length - 1] / 2.7) * 100) / 100,
      auto: 'river',
      taper: true,
    };
    if (into) p.into = into;
    appState.currentMap.paths.push(p);
    made++;
    if (isMain) mains.push({ p, acc: acc[cells[cells.length - 1]], cells });
    return p;
  };

  const joins: number[] = [], // confluences déjà posées
    Rd = Math.round(4 * f), // rayon de recherche (cases)
    Dpx = U * 2.2; // deux rivières tracées ne se longent pas à moins de cette distance (pixels)
  while (queue.length) {
    const it = queue.shift();
    const seq = [it.start],
      pend: { start: number; end: number; at: number }[] = []; // affluents, posés une fois le tracé arrêté
    let cur = it.start,
      lastJoin = -1e9; // rang (dans seq) du dernier affluent reçu
    for (;;) {
      const ks = kids.get(cur);
      if (!ks || !ks.length) break;
      let main = ks[0];
      for (const k of ks) if (acc[k] > acc[main]) main = k;
      for (const k of ks) {
        // en plaine aussi, un affluent assez abondant rejoint la rivière même sans relief en amont
        if (k === main || small(k) || acc[k] < Tk || !(fromRelief(k, 1 / dk) || acc[k] >= T)) continue;
        // pas de « balai » : de petits affluents trop rapprochés ne sont pas tous gardés
        // « gros » affluent : comparable à la rivière qu'il rejoint (débit au moins 40 % du sien)
        const big = acc[k] >= 0.4 * acc[main];
        if (seq.length - lastJoin < 5 * f && !big) continue;
        // dans une cuvette comblée (plaine sans pente) l'écoulement calculé rayonne en étoile
        // depuis l'exutoire : seuls les vrais gros affluents y sont gardés
        if (lvl[k] - E[k] > 0.3 * f && !big) continue;
        // affluent en Y : il rejoint la rivière une case en aval de la confluence
        const d = down[cur],
          end = C[cur] === 'l' || d < 0 || isSea(C[d]) ? cur : d,
          ex = end % W,
          ey = (end / W) | 0;
        // pas d'éventail : une seule petite confluence par endroit, tous cours d'eau confondus
        if (!big && joins.some((j) => Math.hypot((j % W) - ex, ((j / W) | 0) - ey) < 4 * f)) continue;
        joins.push(end);
        lastJoin = seq.length;
        pend.push({ start: k, end, at: seq.length - 1 });
      }
      cur = main;
      seq.push(cur);
    }
    seq.reverse(); // source → aval
    const n = seq.length;
    // pas de rivières parallèles : si celle-ci vient longer une rivière déjà tracée (ailleurs qu'à
    // sa confluence), elle la rejoint là où elle s'en approche ; la partie parallèle disparaît
    let itEnd = it.end,
      itMain = it.main,
      cutAt = n - 1;
    for (let s = 0; s < n && toolOptions.mergeCloseRivers !== false; s++) {
      if (n - 1 - s < 3.5 * f) break; // l'approche finale, c'est la confluence normale
      const c = seq[s];
      if (C[c] === 'l') continue;
      const x = c % W,
        y = (c / W) | 0,
        [px, py] = place(c);
      let tg = -1,
        td = Infinity;
      for (let dy = -Rd; dy <= Rd; dy++)
        for (let dx = -Rd; dx <= Rd; dx++) {
          if (dx * dx + dy * dy > Rd * Rd) continue;
          const j = (y + dy) * W + x + dx;
          if (x + dx < 0 || y + dy < 0 || x + dx >= W || y + dy >= H) continue;
          const q = posOf.get(j);
          if (!q) continue;
          // distance mesurée sur la rivière telle qu'elle est dessinée (méandres compris)
          const d = Math.hypot(q[0] - px, q[1] - py);
          if (d < Dpx && d < td) {
            tg = j;
            td = d;
          }
        }
      if (tg < 0) continue;
      cutAt = s;
      itEnd = tg;
      itMain = false;
      break;
    }
    // presque tout le cours longe une autre rivière : on ne la trace pas
    if (cutAt < n - 1 && cutAt < 3 * f) continue;
    // ses propres affluents, sur la partie gardée seulement
    for (const q of pend)
      if (n - 1 - q.at <= cutAt) {
        keep.add(q.end);
        queue.push({ start: q.start, end: q.end, main: false });
      }
    const kept = seq.slice(0, cutAt + 1);
    // découpe aux lacs : la rivière entre dans le lac et en ressort
    let run: number[] = [];
    const endCh = C[itEnd],
      toLake = itEnd === it.end && C[itEnd] === 'l';
    for (let k = 0; k <= kept.length; k++) {
      const c = kept[k];
      if (k < kept.length && C[c] !== 'l') {
        if (!run.length && k > 0) run.push(kept[k - 1]); // sortie du lac
        run.push(c);
        continue;
      }
      if (run.length) {
        const last = k === kept.length;
        const end = last ? itEnd : c,
          into = last ? (itEnd !== it.end ? undefined : isWater(endCh) ? endCh : toLake ? 'l' : undefined) : 'l';
        emit(run, end, into, itMain && last);
        run = [];
      }
    }
  }

  // 5 bis. un affluent finit sur la rivière qu'il rejoint, pas à quelques pixels d'elle
  const riv = appState.currentMap.paths.filter((p) => p.auto === 'river');
  for (const p of riv) {
    if (p.into) continue;
    const e = p.pts[p.pts.length - 1];
    let best: number[] = null,
      bd = Infinity;
    for (const q of riv) {
      if (q === p) continue;
      for (let k = 1; k < q.pts.length; k++) {
        const a = q.pts[k - 1],
          b = q.pts[k],
          vx = b[0] - a[0],
          vy = b[1] - a[1],
          l2 = vx * vx + vy * vy || 1,
          t = Math.max(0, Math.min(1, ((e[0] - a[0]) * vx + (e[1] - a[1]) * vy) / l2)),
          px = a[0] + vx * t,
          py = a[1] + vy * t,
          d = Math.hypot(e[0] - px, e[1] - py);
        if (d < bd) {
          bd = d;
          best = [px, py];
        }
      }
    }
    if (best && bd > 1 && bd < 4 * CS) p.pts[p.pts.length - 1] = [round1(best[0]), round1(best[1])];
  }

  // 6. delta ou marais pour le plus grand fleuve, s'il finit en plaine
  mains.sort((a, b) => b.acc - a.acc);
  const big = mains[0];
  if (big && big.p.into && isSea(big.p.into)) {
    const cells = big.cells,
      tail = cells.slice(-4 * f),
      lowland = tail.every((c) => (ALT[C[c]] ?? 1) <= 1.5),
      r = randomAt(rs, 3, 3);
    if (lowland && cells.length > 14 * f && r < 0.5) {
      // les bras se séparent à terre, un peu en amont de la côte, et découpent la plaine
      // jusqu'à la mer en s'écartant du lit principal
      const pts = big.p.pts;
      let kc = pts.length - 1;
      while (kc > 0 && seaAt(pts[kc][0], pts[kc][1])) kc--;
      let qi = kc,
        run = 0;
      while (qi > 0 && run < 2.6 * f * CS) {
        run += Math.hypot(pts[qi][0] - pts[qi - 1][0], pts[qi][1] - pts[qi - 1][1]);
        qi--;
      }
      const Pc = pts[kc],
        Q = pts[qi],
        dx = Pc[0] - Q[0],
        dy = Pc[1] - Q[1],
        L = Math.hypot(dx, dy) || 1,
        ux = dx / L,
        uy = dy / L,
        nx = -uy,
        ny = ux,
        bw = big.p.wd[qi] * 0.5;
      for (const sg of [-1, 1]) {
        let arm: number[][] = null;
        for (const d of [1.6, 2.2, 2.8])
          for (const fw of [0.4, 0.9, 1.4]) {
            if (arm) break;
            const E2 = [Pc[0] + (nx * sg * d + ux * fw) * f * CS, Pc[1] + (ny * sg * d + uy * fw) * f * CS];
            if (!seaAt(E2[0], E2[1])) continue;
            const K = [Pc[0] + nx * sg * d * 0.55 * f * CS, Pc[1] + ny * sg * d * 0.55 * f * CS],
              a2: number[][] = [];
            for (let k = 0; k <= 8; k++) {
              const t = k / 8,
                u = 1 - t;
              a2.push([u * u * Q[0] + 2 * u * t * K[0] + t * t * E2[0], u * u * Q[1] + 2 * u * t * K[1] + t * t * E2[1]]);
            }
            // le bras traverse la terre (pas la mer) avant d'atteindre la côte
            if (a2.slice(1, 5).some((q) => seaAt(q[0], q[1]))) continue;
            arm = a2;
          }
        if (!arm) continue;
        const E2 = arm[arm.length - 1],
          ci = Math.floor(E2[1] / CS) * W + Math.floor(E2[0] / CS);
        appState.currentMap.paths.push({
          id: newUniqueId(),
          t: 'riviere',
          pts: arm.map(([x, y]) => [round1(x), round1(y)]),
          wd: arm.map((_, k) => Math.round(bw * (0.85 - (0.25 * k) / 8) * 100) / 100),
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
          if (Math.hypot(dx, dy) > rad * (0.6 + randomAt(i, rs, 17) * 0.5)) continue;
          if ((ALT[C[i]] ?? 9) > 1.5 || isWater(C[i]) || C[i] === 'b' || C[i] === 'w') continue;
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
      a = pts[Math.max(0, k - 2 * SUB)],
      b = pts[Math.min(pts.length - 1, k + 2 * SUB)];
    let ang = Math.atan2(b[1] - a[1], b[0] - a[0]);
    if (ang > Math.PI / 2) ang -= Math.PI;
    if (ang < -Math.PI / 2) ang += Math.PI;
    const size = Math.round(Math.max(10, Math.min(16, (named ? 11 : 14) * S))),
      off = (m.p.wd[k] || 2) / 2 + size * 0.75,
      x = pts[k][0] + Math.sin(ang) * off,
      y = pts[k][1] - Math.cos(ang) * off,
      prev = oldNames.find((o) => Math.hypot(o.x - x, o.y - y) < CS * 10 * f);
    appState.currentMap.objs.push({
      id: newUniqueId(),
      t: 'text',
      x: round1(x),
      y: round1(y),
      r: Math.round(ang * 100) / 100,
      text: prev ? prev.text : randomName(2),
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
  if (appState.currentMap.paths.some((p) => p.t === 'route' || p.t === 'chemin')) generateInfrastructure('pont', true);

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

export function withTemporaryMap(m, fn) {
  const pM = appState.currentMap,
    pC = appState.cellSize;
  appState.currentMap = m;
  appState.cellSize = m.cs || 16;
  try {
    fn();
  } finally {
    appState.currentMap = pM;
    appState.cellSize = pC;
  }
}
