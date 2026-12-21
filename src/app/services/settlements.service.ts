/**
 * settlements.service
 * Peuplement automatique d'une carte du monde existante (dessinée ou générée) :
 * villes, bourgs, villages et hameaux posés là où l'on s'installe vraiment,
 * près de l'eau et des routes, jamais en mer ni en haute montagne, avec des champs autour si on le veut.
 */
import { appState } from '../core/state.js';
import { round1, newUniqueId } from '../core/utils/math.util.js';
import { TOWN_RANK } from '../models/asset.model.js';
import { toolOptions } from '../models/editor.model.js';
import { isWater, withSingleSpeciesForests } from '../models/terrain.model.js';
import { riverMask } from './generators/climate.js';
import { NAME_BY_TYPE } from './placement.service.js';
import { cultureAtPoint } from './realm.service.js';
import { autoRoads } from './roads.service.js';
import { clearSownFields, sowFieldsAround } from './settlement-fields.service.js';
import { toast } from '../shared/toast.service.js';

/** Marque des lieux posés par cet outil (relancer ne remplace qu'eux). */
export const AUTO_SETTLEMENT = 'lieu';

/** Attrait de chaque terrain pour s'y installer (absent = inhabitable). */
const HABITABLE = withSingleSpeciesForests({
  p: 1,
  c: 1,
  b: 0.45,
  s: 0.7,
  h: 0.65,
  f: 0.45,
  u: 0.35,
  t: 0.35,
  j: 0.3,
  k: 0.3,
  d: 0.15,
  w: 0.2,
});
/** Terrains qui repoussent les habitations voisines. */
const HOSTILE = new Set(['m', 'a', 'v', 'n']);

/** Rasterise les tracés de ces types sur la grille des cases. */
export function pathMask(types: string[], W: number, H: number, CS: number) {
  const m = new Uint8Array(W * H);
  for (const p of appState.currentMap.paths) {
    if (!types.includes(p.t) || !p.pts) continue;
    for (let i = 1; i < p.pts.length; i++) {
      const [ax, ay] = p.pts[i - 1],
        [bx, by] = p.pts[i],
        n = Math.max(1, Math.ceil(Math.hypot(bx - ax, by - ay) / (CS / 2)));
      for (let k = 0; k <= n; k++) {
        const x = Math.floor((ax + ((bx - ax) * k) / n) / CS),
          y = Math.floor((ay + ((by - ay) * k) / n) / CS);
        if (x >= 0 && y >= 0 && x < W && y < H) m[y * W + x] = 1;
      }
    }
  }
  return m;
}

/** Distance (en cases, 8 voisins) à la case marquée la plus proche, plafonnée à `cap`. */
function distanceTo(src: Uint8Array, W: number, H: number, cap: number) {
  const d = new Uint16Array(W * H).fill(cap),
    q = [];
  for (let i = 0; i < W * H; i++)
    if (src[i]) {
      d[i] = 0;
      q.push(i);
    }
  for (let h = 0; h < q.length; h++) {
    const i = q[h],
      x = i % W,
      y = (i / W) | 0,
      nd = d[i] + 1;
    if (nd >= cap) continue;
    for (let dy = -1; dy <= 1; dy++)
      for (let dx = -1; dx <= 1; dx++) {
        const nx = x + dx,
          ny = y + dy;
        if (nx < 0 || ny < 0 || nx >= W || ny >= H) continue;
        const j = ny * W + nx;
        if (d[j] > nd) {
          d[j] = nd;
          q.push(j);
        }
      }
  }
  return d;
}

/**
 * Pose des lieux habités sur la carte courante. Relancer remplace seulement
 * les lieux posés par cet outil ; ceux posés à la main sont gardés et évités.
 */
export function autoSettlements(quiet?: boolean) {
  const M = appState.currentMap;
  if (!M || M.kind !== 'world') return false;
  // le terrain d'avant les champs revient d'abord : c'est lui qui dit où l'on peut s'installer
  const hasClearedPrevious = clearAutoSettlements();
  const W = M.w,
    H = M.h,
    C = M.cells,
    CS = appState.cellSize,
    f = Math.max(1, Math.round(16 / CS)),
    cap = 8 * f;
  const riv = riverMask(M.paths, W, H, CS),
    fresh = new Uint8Array(W * H),
    sea = new Uint8Array(W * H),
    hostile = new Uint8Array(W * H);
  let land = 0;
  for (let i = 0; i < W * H; i++) {
    if (riv[i] || C[i] === 'l') fresh[i] = 1;
    else if (isWater(C[i])) sea[i] = 1;
    if (!isWater(C[i])) land++;
    if (HOSTILE.has(C[i])) hostile[i] = 1;
  }
  const dFresh = distanceTo(fresh, W, H, cap),
    dSea = distanceTo(sea, W, H, cap),
    dRoad = distanceTo(pathMask(['route', 'chemin'], W, H, CS), W, H, cap),
    dHostile = distanceTo(hostile, W, H, cap);

  // cases candidates, notées
  const mg = 2 * f,
    cand: { x: number; y: number; s: number; k: number }[] = [];
  for (let y = mg; y < H - mg; y++)
    for (let x = mg; x < W - mg; x++) {
      const i = y * W + x,
        base = HABITABLE[C[i]];
      if (!base || riv[i]) continue;
      const dw = Math.min(dFresh[i], dSea[i]);
      let s = base;
      // l'eau douce (rivière, lac) attire le plus, la côte un peu moins
      const df = dFresh[i],
        ds = dSea[i];
      s *= Math.max(
        df <= f ? 2.4 : df <= 3 * f ? 1.8 : df <= 5 * f ? 1.2 : 0.75,
        ds <= f ? 1.6 : ds <= 3 * f ? 1.3 : 0.75,
      );
      // au désert, seulement près de l'eau (oasis)
      if (C[i] === 'd' && dw > 2 * f) s *= 0.2;
      if (dRoad[i] <= f) s *= 1.5;
      else if (dRoad[i] <= 3 * f) s *= 1.2;
      if (dHostile[i] <= f) s *= 0.35;
      else if (dHostile[i] <= 2 * f) s *= 0.7;
      s *= 0.55 + Math.random() * 0.9;
      cand.push({ x, y, s, k: 0 });
    }
  // villes et bourgs prennent les meilleurs sites ; villages et hameaux sont tirés au sort
  // selon l'attrait (tirage pondéré), pour se répartir sur toute la carte
  const best = [...cand].sort((a, b) => b.s - a.s);
  for (const c of cand) c.k = Math.random() ** (1 / (c.s * c.s));
  const spread = cand.sort((a, b) => b.k - a.k);

  // lieux déjà présents : les habités espacent selon leur taille, les autres juste un peu
  const placed = M.objs
    .filter((o) => o.x !== undefined)
    .map((o) => ({ x: o.x / CS, y: o.y / CS, rank: TOWN_RANK[o.t] ?? -1 }));
  const dens = [0, 0.55, 1, 1.7][toolOptions.settleDensity] || 1,
    units = land / (f * f),
    hasCity = placed.some((p) => p.rank >= 3);
  const plan: [string, number, number][] = [];
  if (toolOptions.settleTowns) {
    plan.push(['ville', Math.max(hasCity ? 0 : 1, Math.round((units / 1800) * dens)), 12]);
    plan.push(['bourg', Math.round((units / 1000) * dens), 8]);
  }
  plan.push(['village', Math.max(1, Math.round((units / 300) * dens)), 5]);
  plan.push(['hameau', Math.round((units / 450) * dens), 3.5]);

  let made = 0;
  for (const [t, n, spacing] of plan) {
    const rank = TOWN_RANK[t];
    let c = 0;
    for (const k of rank >= 2 ? best : spread) {
      if (c >= n) break;
      const ok = placed.every((p) => {
        // deux lieux habités : l'écart dépend du plus grand des deux
        const need = p.rank < 0 ? 2.5 : p.rank >= rank ? spacing : Math.max(3, spacing * 0.8);
        return Math.hypot(p.x - k.x, p.y - k.y) >= need * f;
      });
      if (!ok) continue;
      const x = round1((k.x + 0.5) * CS),
        y = round1((k.y + 0.5) * CS);
      appState.nameCulture = toolOptions.placeNameCulture === 'auto' ? cultureAtPoint({ x, y }) : toolOptions.placeNameCulture;
      const label = NAME_BY_TYPE[t]();
      appState.nameCulture = 'generique';
      M.objs.push({ id: newUniqueId(), t, x, y, r: 0, s: 1, v: Math.random(), label, note: '', auto: AUTO_SETTLEMENT });
      placed.push({ x: k.x, y: k.y, rank });
      c++;
      made++;
    }
  }
  if (made && toolOptions.settleRoads) autoRoads(true);
  // après les routes, parce que l'on cultive d'abord le long d'elles
  const hasFields =
    made > 0 &&
    toolOptions.settleFields &&
    sowFieldsAround(
      M.objs.filter((item) => item.auto === AUTO_SETTLEMENT),
      AUTO_SETTLEMENT,
    );
  if (!quiet)
    toast(
      made
        ? made +
            ' lieu' +
            (made > 1 ? 'x habités posés' : ' habité posé') +
            (toolOptions.settleRoads ? ', reliés par des routes' : '') +
            (hasFields ? ', avec leurs champs' : '')
        : 'Plus de place libre et habitable sur cette carte',
    );
  return made > 0 || hasClearedPrevious;
}

/** Retire les lieux posés par « Peupler la carte », leurs moulins, leurs fermes et leurs champs. */
export function clearAutoSettlements() {
  const n = appState.currentMap.objs.length;
  appState.currentMap.objs = appState.currentMap.objs.filter((o) => o.auto !== AUTO_SETTLEMENT);
  const hasClearedFields = clearSownFields();
  return hasClearedFields || appState.currentMap.objs.length < n;
}
