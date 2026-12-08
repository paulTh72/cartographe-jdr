/**
 * realm.service
 * Royaumes : peinture, frontières, noms, cultures.
 */
import { curveFor, zoneAxis } from './labels.service.js';
import { prev } from '../components/panel/chips.js';
import { st } from '../core/state.js';
import { lit } from '../core/utils/color.util.js';
import { r1, uid } from '../core/utils/math.util.js';
import { pc } from '../drawing/watercolor.js';
import { opt } from '../models/editor.model.js';
import { RCODES, RCOL } from '../models/realm.model.js';
import { isW } from '../models/terrain.model.js';
import { brushLine } from './editing.service.js';
import { cname, de } from './names.service.js';
import { NAMEF, autoInfra } from './placement.service.js';
import { req } from './scene.service.js';
import { renderRegion } from './terrain-render.service.js';
import { toast } from '../shared/toast.service.js';

export const realmOf = (c) => (st.M.realms || []).find((r) => r.c === c);

export function cultureAt(w) {
  if (st.M.realm) {
    const x = Math.floor(w.x / st.CS),
      y = Math.floor(w.y / st.CS);
    if (x >= 0 && y >= 0 && x < st.M.w && y < st.M.h) {
      const r = realmOf(st.M.realm[y * st.M.w + x]);
      if (r && r.cul) return r.cul;
    }
  }
  return st.M.culture || 'generique';
}

export function ensureRealm() {
  if (!st.M.realm) st.M.realm = Array(st.M.w * st.M.h).fill('0');
  if (!st.M.realms) st.M.realms = [];
}

export function addRealm() {
  ensureRealm();
  const used = new Set(st.M.realms.map((r) => r.c)),
    c = [...RCODES].find((k) => !used.has(k));
  if (!c) {
    toast('15 royaumes au maximum');
    return null;
  }
  const cul = opt.newCul || 'generique',
    pc = st.CUL;
  st.CUL = cul;
  const r = { c, name: 'Royaume ' + de(cname()), col: RCOL[st.M.realms.length % RCOL.length], cul };
  st.CUL = pc;
  st.M.realms.push(r);
  opt.realmC = c;
  return r;
}

export function realmLine(a, b) {
  ensureRealm();
  const v = opt.realmErase ? '0' : opt.realmC;
  if (!v) return;
  brushLine(
    a,
    b,
    opt.size,
    st.M.realm,
    (o) => v,
    (k) => !isW(st.M.cells[k]),
  );
}

export function realmFill(w) {
  ensureRealm();
  const v = opt.realmErase ? '0' : opt.realmC,
    W = st.M.w,
    H = st.M.h,
    x = Math.floor(w.x / st.CS),
    y = Math.floor(w.y / st.CS);
  if (!v || x < 0 || y < 0 || x >= W || y >= H || isW(st.M.cells[y * W + x])) return false;
  const R = st.M.realm,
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
      if (R[j] === from && !isW(st.M.cells[j])) {
        R[j] = v;
        stack.push(j);
      }
    }
  }
  renderRegion(0, 0, W - 1, H - 1);
  req();
  return true;
}

export function realmBorders() {
  if (!st.M.realm) {
    toast("Peignez d'abord des royaumes");
    return false;
  }
  const W = st.M.w,
    H = st.M.h,
    R = st.M.realm,
    C = st.M.cells,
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
  st.M.paths = st.M.paths.filter((p) => p.auto !== 'border');
  const L = (i) => !isW(C[i]);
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
  const f = Math.max(1, Math.round(16 / st.CS));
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
          return [x * st.CS, y * st.CS];
        });
      st.M.paths.push({ id: uid(), t: 'frontiere', pts, w: 1, auto: 'border' });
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
  if (!st.M.realm || !st.M.realms || !st.M.realms.length) {
    toast("Créez d'abord un royaume");
    return false;
  }
  st.M.objs = st.M.objs.filter((o) => o.auto !== 'realm');
  let n = 0;
  for (const r of st.M.realms) {
    const cells: number[] = [];
    for (let i = 0; i < st.M.realm.length; i++) if (st.M.realm[i] === r.c && !isW(st.M.cells[i])) cells.push(i);
    const k = cells.length;
    if (!k) continue;
    // le nom suit l'axe du royaume, un peu courbé s'il est allongé
    const A = zoneAxis(cells);
    const size = Math.max(16, Math.min(54, Math.sqrt(k) * st.CS * 0.09));
    st.M.objs.push({
      id: uid(),
      t: 'text',
      x: r1(A.x),
      y: r1(A.y),
      r: Math.round(A.angle * 0.8 * 100) / 100,
      text: r.name.replace(/^Royaume (de |d')/i, '').toUpperCase(),
      size: Math.round(size),
      font: 'titre',
      col: lit(r.col, -0.45),
      curve: curveFor(A.elong),
      auto: 'realm',
    });
    n++;
  }
  toast(n + ' nom' + (n > 1 ? 's' : '') + ' de royaume posé' + (n > 1 ? 's' : ''));
  return n > 0;
}

export function realmRename() {
  if (!st.M.realm) {
    toast("Créez d'abord des royaumes");
    return false;
  }
  let n = 0;
  for (const o of st.M.objs) {
    if (o.t === 'text' || !NAMEF[o.t]) continue;
    const x = Math.floor(o.x / st.CS),
      y = Math.floor(o.y / st.CS);
    if (x < 0 || y < 0 || x >= st.M.w || y >= st.M.h) continue;
    const r = realmOf(st.M.realm[y * st.M.w + x]);
    if (!r) continue;
    st.CUL = r.cul || 'generique';
    o.label = NAMEF[o.t]();
    n++;
  }
  st.CUL = 'generique';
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
