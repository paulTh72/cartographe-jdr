/**
 * roads.service
 * Réseau de routes automatique (A*).
 */
import { appState } from '../core/state.js';
import { randomAt, round1, newUniqueId } from '../core/utils/math.util.js';
import { TOWN_RANK } from '../models/asset.model.js';
import { NEIGHBORS_8, isWater, withSingleSpeciesForests } from '../models/terrain.model.js';
import { generateInfrastructure } from './placement.service.js';
import { riverMask } from './generators/climate.js';
import { toast } from '../shared/toast.service.js';
import { toolOptions } from '../models/editor.model.js';
import { windAutomaticRoads } from './road-windiness.service.js';

const TCOST = withSingleSpeciesForests({
  o: 60,
  e: 60,
  l: 60,
  r: 60,
  g: 60,
  b: 1.3,
  p: 1,
  c: 1.1,
  s: 1.2,
  u: 1.6,
  f: 2,
  t: 2.2,
  j: 3,
  h: 2.6,
  m: 7,
  a: 14,
  v: 20,
  k: 3,
  d: 1.8,
  n: 2.6,
  w: 3.2,
});

/**
 * Coût d'une case d'eau pour le tracé automatique : assez fort pour qu'une route
 * fasse le tour d'une baie ou d'un lac par la terre plutôt que de la traverser
 * (et d'y poser un pont). Elle ne traverse que si aucun détour raisonnable n'existe.
 */
const WATER_STEP = 400;

/**
 * Surcoût d'une case de rivière : une route franchit la rivière d'un coup, par un pont,
 * au lieu de suivre son lit (et d'enchaîner les ponts).
 */
const RIVER_STEP = 6;

function astar(a, b, mask, riv?: Uint8Array) {
  const W = appState.currentMap.w,
    H = appState.currentMap.h,
    C = appState.currentMap.cells,
    N = W * H,
    g = new Float32Array(N).fill(Infinity),
    from = new Int32Array(N).fill(-1),
    closed = new Uint8Array(N),
    bx = b % W,
    by = (b / W) | 0,
    hf = (i) => Math.hypot((i % W) - bx, ((i / W) | 0) - by) * 0.5;
  const hp = [],
    push = (i, f) => {
      hp.push([f, i]);
      let k = hp.length - 1;
      while (k > 0) {
        const q = (k - 1) >> 1;
        if (hp[q][0] <= hp[k][0]) break;
        [hp[q], hp[k]] = [hp[k], hp[q]];
        k = q;
      }
    },
    pop = () => {
      const t = hp[0],
        l = hp.pop();
      if (hp.length) {
        hp[0] = l;
        let k = 0;
        for (;;) {
          const a2 = 2 * k + 1,
            b2 = a2 + 1;
          let m = k;
          if (a2 < hp.length && hp[a2][0] < hp[m][0]) m = a2;
          if (b2 < hp.length && hp[b2][0] < hp[m][0]) m = b2;
          if (m === k) break;
          [hp[m], hp[k]] = [hp[k], hp[m]];
          k = m;
        }
      }
      return t;
    };
  g[a] = 0;
  push(a, hf(a));
  while (hp.length) {
    const i = pop()[1];
    if (i === b) break;
    if (closed[i]) continue;
    closed[i] = 1;
    const x = i % W,
      y = (i / W) | 0;
    for (const [dx, dy] of NEIGHBORS_8) {
      const nx = x + dx,
        ny = y + dy;
      if (nx < 0 || ny < 0 || nx >= W || ny >= H) continue;
      const j = ny * W + nx;
      if (closed[j]) continue;
      // l'eau ne profite pas de la remise des routes déjà tracées ; un pas en diagonale
      // entre deux cases d'eau coupe la côte : il compte comme une traversée
      const wet = isWater(C[j]) || (dx && dy && isWater(C[y * W + nx]) && isWater(C[ny * W + x]));
      const ng =
        g[i] +
        (wet ? WATER_STEP : (TCOST[C[j]] || 1.5) * (mask[j] ? 0.5 : 1) + (riv && riv[j] ? RIVER_STEP : 0)) *
          (dx && dy ? 1.414 : 1);
      if (ng < g[j]) {
        g[j] = ng;
        from[j] = i;
        push(j, ng + hf(j));
      }
    }
  }
  if (a !== b && from[b] < 0) return null;
  const out = [];
  for (let i = b; i !== -1; i = from[i]) out.push(i);
  return out.reverse();
}

/**
 * Le segment p→q passe-t-il sur l'eau alors que les cases du tracé entre run[i] et run[k]
 * sont toutes à terre ? (sinon la traversée est voulue et le pont légitime)
 */
function cutsWater(p, q, run, i, k) {
  const W = appState.currentMap.w,
    H = appState.currentMap.h,
    C = appState.currentMap.cells,
    CS = appState.cellSize;
  for (let m = i; m <= k; m++) if (isWater(C[run[m]])) return false;
  const n = Math.max(1, Math.ceil(Math.hypot(q[0] - p[0], q[1] - p[1]) / (CS / 4)));
  for (let s = 1; s < n; s++) {
    const x = Math.floor((p[0] + ((q[0] - p[0]) * s) / n) / CS),
      y = Math.floor((p[1] + ((q[1] - p[1]) * s) / n) / CS);
    if (x >= 0 && y >= 0 && x < W && y < H && isWater(C[y * W + x])) return true;
  }
  return false;
}

export function autoRoads(quiet) {
  const S = appState.currentMap.objs.filter((o) => TOWN_RANK[o.t] !== undefined);
  if (S.length < 2) {
    if (!quiet) toast("Posez d'abord au moins deux lieux habités");
    return false;
  }
  appState.currentMap.paths = appState.currentMap.paths.filter((p) => p.auto !== true);
  const W = appState.currentMap.w,
    H = appState.currentMap.h,
    cell = (o) =>
      Math.min(H - 1, Math.max(0, Math.floor(o.y / appState.cellSize))) * W +
      Math.min(W - 1, Math.max(0, Math.floor(o.x / appState.cellSize))),
    d = (a, b) => Math.hypot(a.x - b.x, a.y - b.y);
  const edges = [],
    keys = new Set(),
    addE = (a, b, t) => {
      const k = [a.id, b.id].sort().join('|');
      if (a === b || keys.has(k)) return;
      keys.add(k);
      edges.push([a, b, t]);
    };
  const towns = S.filter((o) => TOWN_RANK[o.t] >= 2);
  if (towns.length > 1) {
    const inT = [towns[0]],
      rest = towns.slice(1);
    while (rest.length) {
      let best = null,
        bd = 1e18,
        bi = -1;
      for (const a of inT)
        rest.forEach((b, i) => {
          const x = d(a, b);
          if (x < bd) {
            bd = x;
            best = [a, b];
            bi = i;
          }
        });
      addE(best[0], best[1], 'route');
      inT.push(rest.splice(bi, 1)[0]);
    }
    for (const a of towns) {
      const s2 = towns.filter((b) => b !== a).sort((x, y) => d(a, x) - d(a, y));
      if (s2[1] && d(a, s2[1]) < d(a, s2[0]) * 1.5) addE(a, s2[1], 'route');
    }
  }
  for (const o of S.filter((o) => TOWN_RANK[o.t] < 2)) {
    const cand = S.filter((b) => b !== o && TOWN_RANK[b.t] > TOWN_RANK[o.t]),
      pool = cand.length ? cand : S.filter((b) => b !== o);
    let best = null,
      bd = 1e18;
    for (const b of pool) {
      const x = d(o, b);
      if (x < bd) {
        bd = x;
        best = b;
      }
    }
    if (best) addE(o, best, 'chemin');
  }
  edges.sort(
    (a, b) => (a[2] === 'route' ? 0 : 1) - (b[2] === 'route' ? 0 : 1) || d(a[0], a[1]) - d(b[0], b[1]),
  );
  const mask = new Uint8Array(W * H),
    riv = riverMask(appState.currentMap.paths, W, H, appState.cellSize),
    f = Math.max(1, Math.round(16 / appState.cellSize));
  let made = 0,
    skip = 0;
  for (const [a, b, t] of edges) {
    const path = astar(cell(a), cell(b), mask, riv);
    if (!path) {
      skip++;
      continue;
    }
    let wn = 0;
    for (const i of path) if (isWater(appState.currentMap.cells[i])) wn++;
    if (wn > 3 * f) {
      skip++;
      continue;
    }
    const runs = [];
    let cur = [];
    for (let k = 0; k < path.length; k++) {
      const i = path[k],
        onNet = mask[i] && k > 0 && k < path.length - 1;
      if (onNet) {
        if (cur.length) {
          cur.push(i);
          runs.push(cur);
          cur = [];
        }
      } else {
        if (!cur.length && k > 0) cur.push(path[k - 1]);
        cur.push(i);
      }
    }
    if (cur.length) runs.push(cur);
    const cpt = (i) => [
        round1(((i % W) + 0.5) * appState.cellSize + (randomAt(i, 0, 3) - 0.5) * appState.cellSize * 0.6),
        round1((((i / W) | 0) + 0.5) * appState.cellSize + (randomAt(i, 0, 4) - 0.5) * appState.cellSize * 0.6),
      ],
      step = 3 * f;
    let any = false;
    const snap = (q) => {
      let best = null,
        bd = appState.cellSize * f * 4;
      for (const P of appState.currentMap.paths) {
        if (P.auto !== true) continue;
        const S2 = P.pts;
        for (let k = 1; k < S2.length; k++) {
          const ax = S2[k - 1][0],
            ay = S2[k - 1][1],
            bx = S2[k][0],
            by = S2[k][1],
            dx = bx - ax,
            dy = by - ay,
            l = dx * dx + dy * dy;
          let t = l ? ((q[0] - ax) * dx + (q[1] - ay) * dy) / l : 0;
          t = Math.max(0, Math.min(1, t));
          const px = ax + dx * t,
            py = ay + dy * t,
            dd = Math.hypot(q[0] - px, q[1] - py);
          if (dd < bd) {
            bd = dd;
            best = [round1(px), round1(py)];
          }
        }
      }
      return best || q;
    };
    for (const run of runs) {
      if (run.length < 2) continue;
      const pts = [run[0] === path[0] ? [a.x, a.y] : snap(cpt(run[0]))];
      // un point toutes les `step` cases, mais plus serré là où la corde couperait l'eau
      // (une route qui longe une côte découpée ne doit pas traverser les anses)
      for (let li = 0; ; ) {
        let k = Math.min(li + step, run.length - 1);
        if (k >= run.length - 1 - step / 2) {
          k = run.length - 1;
          while (k > li + 1 && cutsWater(cpt(run[li]), cpt(run[k]), run, li, k)) k--;
          if (k === run.length - 1) break;
        } else while (k > li + 1 && cutsWater(cpt(run[li]), cpt(run[k]), run, li, k)) k--;
        pts.push(cpt(run[k]));
        li = k;
      }
      const last = run[run.length - 1];
      pts.push(last === path[path.length - 1] ? [b.x, b.y] : snap(cpt(last)));
      appState.currentMap.paths.push({ id: newUniqueId(), t, pts, w: t === 'route' ? 1.1 : 1, auto: true });
      any = true;
    }
    for (const i of path) {
      const x = i % W,
        y = (i / W) | 0;
      for (let dy = -f; dy <= f; dy++)
        for (let dx = -f; dx <= f; dx++) {
          const nx = x + dx,
            ny = y + dy;
          if (nx >= 0 && ny >= 0 && nx < W && ny < H) mask[ny * W + nx] = 1;
        }
    }
    if (any) made++;
  }
  // après le réseau entier : les routes déjà raccordées les unes aux autres gardent leurs carrefours
  windAutomaticRoads(toolOptions.roadWindiness);
  generateInfrastructure('pont', true);
  if (!quiet)
    toast(
      made +
        ' liaison' +
        (made > 1 ? 's tracées' : ' tracée') +
        (skip ? ` · ${skip} liaison${skip > 1 ? 's' : ''} impossible${skip > 1 ? 's' : ''} (mer)` : ''),
    );
  return made > 0;
}
