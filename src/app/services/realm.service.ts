/**
 * realm.service
 * Royaumes : peinture, frontières, noms, cultures.
 */
import { labelCurveFor, zoneMainAxis } from './labels.service.js';
import { appState } from '../core/state.js';
import { lightenOrDarken } from '../core/utils/color.util.js';
import { round1, newUniqueId } from '../core/utils/math.util.js';
import { toolOptions } from '../models/editor.model.js';
import { RCODES, REALM_COLORS } from '../models/realm.model.js';
import { isWater } from '../models/terrain.model.js';
import { brushLine } from './editing.service.js';
import { cultureName, nameWithDe } from './names.service.js';
import { NAME_BY_TYPE, generateInfrastructure } from './placement.service.js';
import { requestMapRedraw } from './scene.service.js';
import { renderRegion } from './terrain-render.service.js';
import { markMapModified } from './storage.service.js';
import { toast } from '../shared/toast.service.js';

export const realmByColor = (c) => (appState.currentMap.realms || []).find((r) => r.c === c);

export function cultureAtPoint(w) {
  if (appState.currentMap.realm) {
    const x = Math.floor(w.x / appState.cellSize),
      y = Math.floor(w.y / appState.cellSize);
    if (x >= 0 && y >= 0 && x < appState.currentMap.w && y < appState.currentMap.h) {
      const r = realmByColor(appState.currentMap.realm[y * appState.currentMap.w + x]);
      if (r && r.cul) return r.cul;
    }
  }
  return appState.currentMap.culture || 'generique';
}

function ensureRealm() {
  if (!appState.currentMap.realm) appState.currentMap.realm = Array(appState.currentMap.w * appState.currentMap.h).fill('0');
  if (!appState.currentMap.realms) appState.currentMap.realms = [];
}

export function addRealm() {
  ensureRealm();
  const used = new Set(appState.currentMap.realms.map((r) => r.c)),
    c = [...RCODES].find((k) => !used.has(k));
  if (!c) {
    toast('15 royaumes au maximum');
    return null;
  }
  const cul = toolOptions.newRealmCulture || 'generique',
    pc = appState.nameCulture;
  appState.nameCulture = cul;
  const r = { c, name: 'Royaume ' + nameWithDe(cultureName()), col: REALM_COLORS[appState.currentMap.realms.length % REALM_COLORS.length], cul };
  appState.nameCulture = pc;
  appState.currentMap.realms.push(r);
  toolOptions.realmCode = c;
  return r;
}

export function realmLine(a, b) {
  ensureRealm();
  const v = toolOptions.realmEraseMode ? '0' : toolOptions.realmCode;
  if (!v) return;
  brushLine(
    a,
    b,
    toolOptions.brushSize,
    appState.currentMap.realm,
    (o) => v,
    (k) => !isWater(appState.currentMap.cells[k]),
  );
}

export function realmFill(w) {
  ensureRealm();
  const v = toolOptions.realmEraseMode ? '0' : toolOptions.realmCode,
    W = appState.currentMap.w,
    H = appState.currentMap.h,
    x = Math.floor(w.x / appState.cellSize),
    y = Math.floor(w.y / appState.cellSize);
  if (!v || x < 0 || y < 0 || x >= W || y >= H || isWater(appState.currentMap.cells[y * W + x])) return false;
  const R = appState.currentMap.realm,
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
      if (R[j] === from && !isWater(appState.currentMap.cells[j])) {
        R[j] = v;
        stack.push(j);
      }
    }
  }
  renderRegion(0, 0, W - 1, H - 1);
  requestMapRedraw();
  return true;
}

export function realmBorders() {
  if (!appState.currentMap.realm) {
    toast("Peignez d'abord des royaumes");
    return false;
  }
  const W = appState.currentMap.w,
    H = appState.currentMap.h,
    R = appState.currentMap.realm,
    C = appState.currentMap.cells,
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
  appState.currentMap.paths = appState.currentMap.paths.filter((p) => p.auto !== 'border');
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
  const f = Math.max(1, Math.round(16 / appState.cellSize));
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
          return [x * appState.cellSize, y * appState.cellSize];
        });
      appState.currentMap.paths.push({ id: newUniqueId(), t: 'frontiere', pts, w: 1, auto: 'border' });
      n++;
    }
  }
  const np = generateInfrastructure('poste', true);
  toast(
    n ? 'Frontières tracées' + (np ? ' et postes posés aux routes' : '') : 'Aucune limite entre royaumes',
  );
  return n > 0;
}

export function realmNames() {
  if (!appState.currentMap.realm || !appState.currentMap.realms || !appState.currentMap.realms.length) {
    toast("Créez d'abord un royaume");
    return false;
  }
  appState.currentMap.objs = appState.currentMap.objs.filter((o) => o.auto !== 'realm');
  let n = 0;
  for (const r of appState.currentMap.realms) {
    const cells: number[] = [];
    for (let i = 0; i < appState.currentMap.realm.length; i++) if (appState.currentMap.realm[i] === r.c && !isWater(appState.currentMap.cells[i])) cells.push(i);
    const k = cells.length;
    if (!k) continue;
    // le nom suit l'axe du royaume, un peu courbé s'il est allongé
    const A = zoneMainAxis(cells);
    const size = Math.max(16, Math.min(54, Math.sqrt(k) * appState.cellSize * 0.09));
    appState.currentMap.objs.push({
      id: newUniqueId(),
      t: 'text',
      x: round1(A.x),
      y: round1(A.y),
      r: Math.round(A.angle * 0.8 * 100) / 100,
      text: r.name.replace(/^Royaume (de |d')/i, '').toUpperCase(),
      size: Math.round(size),
      font: 'titre',
      col: lightenOrDarken(r.col, -0.45),
      curve: labelCurveFor(A.elong),
      auto: 'realm',
    });
    n++;
  }
  toast(n + ' nom' + (n > 1 ? 's' : '') + ' de royaume posé' + (n > 1 ? 's' : ''));
  return n > 0;
}

export function realmRename() {
  if (!appState.currentMap.realm) {
    toast("Créez d'abord des royaumes");
    return false;
  }
  let n = 0;
  for (const o of appState.currentMap.objs) {
    if (o.t === 'text' || !NAME_BY_TYPE[o.t]) continue;
    const x = Math.floor(o.x / appState.cellSize),
      y = Math.floor(o.y / appState.cellSize);
    if (x < 0 || y < 0 || x >= appState.currentMap.w || y >= appState.currentMap.h) continue;
    const r = realmByColor(appState.currentMap.realm[y * appState.currentMap.w + x]);
    if (!r) continue;
    appState.nameCulture = r.cul || 'generique';
    o.label = NAME_BY_TYPE[o.t]();
    n++;
  }
  appState.nameCulture = 'generique';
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

/** Change la couleur d'un royaume : sa teinte sur la carte et ses fanions sont redessinés. */
export function setRealmColor(realmCode: string, color: string): void {
  const realm = realmByColor(realmCode);
  if (!realm) return;
  realm.col = color;
  markMapModified();
  renderRegion(0, 0, appState.currentMap.w - 1, appState.currentMap.h - 1);
  requestMapRedraw();
}
