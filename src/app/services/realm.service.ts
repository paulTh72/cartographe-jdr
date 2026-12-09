/**
 * realm.service
 * Royaumes : peinture, frontières, noms, cultures.
 */
import { curveFor, zoneAxis } from './labels.service.js';
import { state } from '../core/state.js';
import { shade } from '../core/utils/color.util.js';
import { round1, newId } from '../core/utils/math.util.js';
import { options } from '../models/editor.model.js';
import { RCODES, REALM_COLORS } from '../models/realm.model.js';
import { isWater } from '../models/terrain.model.js';
import { brushLine } from './editing.service.js';
import { cultureName, withDe } from './names.service.js';
import { NAME_BY_TYPE, autoInfra } from './placement.service.js';
import { requestRedraw } from './scene.service.js';
import { renderRegion } from './terrain-render.service.js';
import { toast } from '../shared/toast.service.js';

export const realmOf = (c) => (state.map.realms || []).find((r) => r.c === c);

export function cultureAt(w) {
  if (state.map.realm) {
    const x = Math.floor(w.x / state.cellSize),
      y = Math.floor(w.y / state.cellSize);
    if (x >= 0 && y >= 0 && x < state.map.w && y < state.map.h) {
      const r = realmOf(state.map.realm[y * state.map.w + x]);
      if (r && r.cul) return r.cul;
    }
  }
  return state.map.culture || 'generique';
}

function ensureRealm() {
  if (!state.map.realm) state.map.realm = Array(state.map.w * state.map.h).fill('0');
  if (!state.map.realms) state.map.realms = [];
}

export function addRealm() {
  ensureRealm();
  const used = new Set(state.map.realms.map((r) => r.c)),
    c = [...RCODES].find((k) => !used.has(k));
  if (!c) {
    toast('15 royaumes au maximum');
    return null;
  }
  const cul = options.newCul || 'generique',
    pc = state.culture;
  state.culture = cul;
  const r = { c, name: 'Royaume ' + withDe(cultureName()), col: REALM_COLORS[state.map.realms.length % REALM_COLORS.length], cul };
  state.culture = pc;
  state.map.realms.push(r);
  options.realmC = c;
  return r;
}

export function realmLine(a, b) {
  ensureRealm();
  const v = options.realmErase ? '0' : options.realmC;
  if (!v) return;
  brushLine(
    a,
    b,
    options.size,
    state.map.realm,
    (o) => v,
    (k) => !isWater(state.map.cells[k]),
  );
}

export function realmFill(w) {
  ensureRealm();
  const v = options.realmErase ? '0' : options.realmC,
    W = state.map.w,
    H = state.map.h,
    x = Math.floor(w.x / state.cellSize),
    y = Math.floor(w.y / state.cellSize);
  if (!v || x < 0 || y < 0 || x >= W || y >= H || isWater(state.map.cells[y * W + x])) return false;
  const R = state.map.realm,
    from = R[y * W + x];
  if (from === v) return false;
  const stack = [y * W + x];
  R[y * W + x] = v;
  while (stack.length) {
    const k = stack.pop(),
      cx = k % W,
      cy = (k / W) | 0;
    for (const [dx, dy] of [
      [1, 0],
      [-1, 0],
      [0, 1],
      [0, -1],
    ]) {
      const nx = cx + dx,
        ny = cy + dy;
      if (nx < 0 || ny < 0 || nx >= W || ny >= H) continue;
      const j = ny * W + nx;
      if (R[j] === from && !isWater(state.map.cells[j])) {
        R[j] = v;
        stack.push(j);
      }
    }
  }
  renderRegion(0, 0, W - 1, H - 1);
  requestRedraw();
  return true;
}

export function realmBorders() {
  if (!state.map.realm) {
    toast("Peignez d'abord des royaumes");
    return false;
  }
  const W = state.map.w,
    H = state.map.h,
    R = state.map.realm,
    C = state.map.cells,
    adj = new Map(),
    key = (x, y) => x + ',' + y,
    addE = (a, b) => {
      for (const [p, q] of [
        [a, b],
        [b, a],
      ]) {
        if (!adj.has(p)) adj.set(p, []);
        adj.get(p).push(q);
      }
    };
  state.map.paths = state.map.paths.filter((p) => p.auto !== 'border');
  const L = (i) => !isWater(C[i]);
  for (let y = 0; y < H; y++)
    for (let x = 0; x < W; x++) {
      const i = y * W + x;
      if (!L(i)) continue;
      if (x < W - 1) {
        const j = i + 1;
        if (L(j) && R[i] !== R[j]) addE(key(x + 1, y), key(x + 1, y + 1));
      }
      if (y < H - 1) {
        const j = i + W;
        if (L(j) && R[i] !== R[j]) addE(key(x, y + 1), key(x + 1, y + 1));
      }
    }
  const used = new Set(),
    ek = (a, b) => (a < b ? a + '|' + b : b + '|' + a);
  let n = 0;
  const f = Math.max(1, Math.round(16 / state.cellSize));
  for (const [start, ns] of adj) {
    for (const nx of ns) {
      if (used.has(ek(start, nx))) continue;
      const chain = [start, nx];
      used.add(ek(start, nx));
      for (const dir of [1, -1]) {
        let cur = dir === 1 ? chain[chain.length - 1] : chain[0],
          prev = dir === 1 ? chain[chain.length - 2] : chain[1];
        for (;;) {
          const opts2 = (adj.get(cur) || []).filter((q) => q !== prev && !used.has(ek(cur, q)));
          if (adj.get(cur).length !== 2 || !opts2.length) break;
          const q = opts2[0];
          used.add(ek(cur, q));
          if (dir === 1) chain.push(q);
          else chain.unshift(q);
          prev = cur;
          cur = q;
        }
      }
      if (chain.length < 3) continue;
      const pts = chain
        .filter((k, i) => i % f === 0 || i === chain.length - 1)
        .map((k) => {
          const [x, y] = k.split(',').map(Number);
          return [x * state.cellSize, y * state.cellSize];
        });
      state.map.paths.push({ id: newId(), t: 'frontiere', pts, w: 1, auto: 'border' });
      n++;
    }
  }
  const np = autoInfra('poste', true);
  toast(
    n ? 'Frontières tracées' + (np ? ' et postes posés aux routes' : '') : 'Aucune limite entre royaumes',
  );
  return n > 0;
}

export function realmNames() {
  if (!state.map.realm || !state.map.realms || !state.map.realms.length) {
    toast("Créez d'abord un royaume");
    return false;
  }
  state.map.objs = state.map.objs.filter((o) => o.auto !== 'realm');
  let n = 0;
  for (const r of state.map.realms) {
    const cells: number[] = [];
    for (let i = 0; i < state.map.realm.length; i++) if (state.map.realm[i] === r.c && !isWater(state.map.cells[i])) cells.push(i);
    const k = cells.length;
    if (!k) continue;
    // le nom suit l'axe du royaume, un peu courbé s'il est allongé
    const A = zoneAxis(cells);
    const size = Math.max(16, Math.min(54, Math.sqrt(k) * state.cellSize * 0.09));
    state.map.objs.push({
      id: newId(),
      t: 'text',
      x: round1(A.x),
      y: round1(A.y),
      r: Math.round(A.angle * 0.8 * 100) / 100,
      text: r.name.replace(/^Royaume (de |d')/i, '').toUpperCase(),
      size: Math.round(size),
      font: 'titre',
      col: shade(r.col, -0.45),
      curve: curveFor(A.elong),
      auto: 'realm',
    });
    n++;
  }
  toast(n + ' nom' + (n > 1 ? 's' : '') + ' de royaume posé' + (n > 1 ? 's' : ''));
  return n > 0;
}

export function realmRename() {
  if (!state.map.realm) {
    toast("Créez d'abord des royaumes");
    return false;
  }
  let n = 0;
  for (const o of state.map.objs) {
    if (o.t === 'text' || !NAME_BY_TYPE[o.t]) continue;
    const x = Math.floor(o.x / state.cellSize),
      y = Math.floor(o.y / state.cellSize);
    if (x < 0 || y < 0 || x >= state.map.w || y >= state.map.h) continue;
    const r = realmOf(state.map.realm[y * state.map.w + x]);
    if (!r) continue;
    state.culture = r.cul || 'generique';
    o.label = NAME_BY_TYPE[o.t]();
    n++;
  }
  state.culture = 'generique';
  toast(
    n
      ? n +
          ' lieu' +
          (n > 1 ? 'x' : '') +
          ' renommé' +
          (n > 1 ? 's' : '') +
          ' selon la culture de leur royaume'
      : 'Aucun lieu dans un royaume',
  );
  return n > 0;
}
