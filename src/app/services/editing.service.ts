/**
 * editing.service
 * Édition : pinceaux, formes, relief, gomme, sélection.
 */
import { applyClimate, riverMask } from './generators/climate.js';
import { TAU } from '../core/constants.js';
import { state } from '../core/state.js';
import { densify, distToPolyline, fractalNoise, hash2, pointInPolygon, round1, newId } from '../core/utils/math.util.js';
import { assetDef, iconScale } from '../drawing/assets.js';
import { options } from '../models/editor.model.js';
import { CITY_PATH_TYPES, WORLD_PATH_TYPES } from '../models/path.model.js';
import { isWater } from '../models/terrain.model.js';
import { pushUndo, updUndo } from './history.service.js';
import { eraseNotes } from './notes.service.js';
import { requestRedraw, textBox } from './scene.service.js';
import { markModified } from './storage.service.js';
import { renderRegion } from './terrain-render.service.js';
import { toast } from '../shared/toast.service.js';
import { SEA_PATHS, WATER_PATHS } from '../models/path.model.js';

export function decoAt(w, first) {
  const rad = options.size * 16 * 0.5;
  if (!state.map.deco) state.map.deco = [];
  if (options.decoErase) {
    const n = state.map.deco.length;
    state.map.deco = state.map.deco.filter((d) => Math.hypot(d[1] - w.x, d[2] - w.y) > rad);
    if (state.map.deco.length !== n) {
      state.gesture && (state.gesture.hit = true);
      const c0 = Math.floor((w.x - rad) / state.cellSize),
        r0 = Math.floor((w.y - rad) / state.cellSize),
        c1 = Math.floor((w.x + rad) / state.cellSize),
        r1b = Math.floor((w.y + rad) / state.cellSize);
      renderRegion(c0 - 1, r0 - 1, c1 + 1, r1b + 1);
      requestRedraw();
    }
    return;
  }
  if (!first && state.gesture.lastD && Math.hypot(w.x - state.gesture.lastD.x, w.y - state.gesture.lastD.y) < rad * 0.6) return;
  if (state.gesture) state.gesture.lastD = w;
  if (state.map.deco.length > 6000) {
    toast("Beaucoup de détails déjà : effacez-en avant d'en ajouter");
    return;
  }
  const n = Math.max(1, Math.round(options.decoDens * (0.4 + options.size * 0.35)));
  for (let k = 0; k < n; k++) {
    const a = Math.random() * TAU,
      r = Math.sqrt(Math.random()) * rad,
      x = w.x + Math.cos(a) * r,
      y = w.y + Math.sin(a) * r;
    if (x < 0 || y < 0 || x > state.map.w * state.cellSize || y > state.map.h * state.cellSize) continue;
    state.map.deco.push([
      options.decoT,
      round1(x),
      round1(y),
      round1(options.decoSc * (0.8 + Math.random() * 0.4)),
      Math.round(Math.random() * 1000) / 1000,
    ]);
  }
  state.gesture && (state.gesture.hit = true);
  const c0 = Math.floor((w.x - rad) / state.cellSize),
    r0 = Math.floor((w.y - rad) / state.cellSize),
    c1 = Math.floor((w.x + rad) / state.cellSize),
    r1b = Math.floor((w.y + rad) / state.cellSize);
  renderRegion(c0 - 1, r0 - 1, c1 + 1, r1b + 1);
  requestRedraw();
}

export const curPath = () => (state.map.kind === 'world' ? options.pathW : options.pathC);

export const curAsset = () => (state.map.kind === 'world' ? options.assetW : options.assetC);

function layerArr() {
  return state.map.kind === 'city' && options.layer === 'quartiers' ? state.map.dist : state.map.cells;
}

function layerVal() {
  return state.map.kind === 'world' ? options.terrW : options.layer === 'quartiers' ? options.dist : options.terrC;
}

export const brushR = (size) => Math.max(0, Math.round(((size - 1) * 16) / state.cellSize));

export function brushLine(a, b, size, arr, f, okc?) {
  const W = state.map.w,
    H = state.map.h,
    r = brushR(size),
    n = Math.max(1, Math.ceil(Math.hypot(b.x - a.x, b.y - a.y) / (state.cellSize * 0.5)));
  let bx0 = 1e9,
    by0 = 1e9,
    bx1 = -1,
    by1 = -1,
    ch = false;
  for (let i = 0; i <= n; i++) {
    const px = a.x + ((b.x - a.x) * i) / n,
      py = a.y + ((b.y - a.y) * i) / n,
      cx = Math.floor(px / state.cellSize),
      cy = Math.floor(py / state.cellSize);
    for (let dy = -r; dy <= r; dy++)
      for (let dx = -r; dx <= r; dx++) {
        if (dx * dx + dy * dy > r * r + r * 0.8) continue;
        const x = cx + dx,
          y = cy + dy;
        if (x < 0 || y < 0 || x >= W || y >= H) continue;
        const k = y * W + x;
        if (okc && !okc(k)) continue;
        const nv = f(arr[k]);
        if (nv !== undefined && arr[k] !== nv) {
          arr[k] = nv;
          ch = true;
          if (x < bx0) bx0 = x;
          if (y < by0) by0 = y;
          if (x > bx1) bx1 = x;
          if (y > by1) by1 = y;
        }
      }
  }
  if (ch) {
    renderRegion(bx0 - 2, by0 - 2, bx1 + 2, by1 + 2);
    requestRedraw();
    state.gesture && (state.gesture.hit = true);
  }
}

function paintF() {
  const v = layerVal();
  return state.map.kind === 'world' && options.landOnly && !isWater(v) ? (o) => (isWater(o) ? undefined : v) : () => v;
}

export const shapeF = () => (options.shapeAdd ? (o) => (isWater(o) ? 'p' : undefined) : (o) => (isWater(o) ? undefined : 'o'));

export function paintLine(a, b) {
  brushLine(a, b, options.size, layerArr(), paintF());
}

export function fillLasso(pts) {
  const f = shapeF(),
    W = state.map.w,
    H = state.map.h,
    C = state.map.cells;
  let x0 = 1e9,
    y0 = 1e9,
    x1 = -1e9,
    y1 = -1e9;
  for (const [p, q] of pts) {
    x0 = Math.min(x0, p);
    y0 = Math.min(y0, q);
    x1 = Math.max(x1, p);
    y1 = Math.max(y1, q);
  }
  const cx0 = Math.max(0, Math.floor(x0 / state.cellSize)),
    cy0 = Math.max(0, Math.floor(y0 / state.cellSize)),
    cx1 = Math.min(W - 1, Math.floor(x1 / state.cellSize)),
    cy1 = Math.min(H - 1, Math.floor(y1 / state.cellSize));
  let ch = false;
  for (let y = cy0; y <= cy1; y++)
    for (let x = cx0; x <= cx1; x++) {
      if (!pointInPolygon((x + 0.5) * state.cellSize, (y + 0.5) * state.cellSize, pts)) continue;
      const k = y * W + x,
        nv = f(C[k]);
      if (nv !== undefined && C[k] !== nv) {
        C[k] = nv;
        ch = true;
      }
    }
  if (ch) renderRegion(cx0 - 2, cy0 - 2, cx1 + 2, cy1 + 2);
  requestRedraw();
  return ch;
}

export function distFrom(src) {
  const W = state.map.w,
    H = state.map.h,
    d = new Int16Array(W * H).fill(-1),
    q = [];
  for (let i = 0; i < W * H; i++)
    if (src(state.map.cells[i])) {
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

export function majority(strong) {
  const W = state.map.w,
    H = state.map.h,
    C = state.map.cells,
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
  state.map.cells = N;
  return ch;
}

export function roughen() {
  const W = state.map.w,
    H = state.map.h,
    C = state.map.cells,
    dw = distFrom(isWater),
    dl = distFrom((c) => !isWater(c)),
    sd = (Math.random() * 1e5) | 0,
    N = [...C],
    f = 16 / state.cellSize;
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
  state.map.cells = N;
  majority(false);
  return ch;
}

export function genShape() {
  const W = state.map.w,
    H = state.map.h,
    sd = (Math.random() * 1e5) | 0,
    f = 16 / state.cellSize;
  for (let y = 0; y < H; y++)
    for (let x = 0; x < W; x++) {
      const dx = (x / W - 0.5) * 2,
        dy = (y / H - 0.5) * 2,
        d = Math.hypot(dx * 0.9, dy),
        e = fractalNoise(x / (15 * f), y / (15 * f), sd) + 0.13 - 0.46 * d * d;
      state.map.cells[y * W + x] = e >= 0.5 ? 'p' : 'o';
    }
  return true;
}

export function autoTerrain() {
  const W = state.map.w,
    H = state.map.h,
    C = state.map.cells,
    dw = distFrom(isWater),
    sd = (Math.random() * 1e5) | 0,
    f = 16 / state.cellSize,
    E = new Float32Array(W * H),
    // chaque clic tire son propre caractère : poids de l'intérieur des terres,
    // nombre et orientation des chaînes de montagnes
    inland = 0.08 + Math.random() * 0.1,
    rough = 0.3 + Math.random() * 0.15,
    ridgeK = 0.45 + Math.random() * 0.35,
    ang = Math.random() * Math.PI,
    ca = Math.cos(ang),
    sa = Math.sin(ang),
    stretch = 1.5 + Math.random() * 1.5;
  let any = false;
  for (let y = 0; y < H; y++)
    for (let x = 0; x < W; x++) {
      const i = y * W + x;
      if (isWater(C[i])) continue;
      any = true;
      // coordonnées tournées et étirées : les crêtes s'alignent dans une direction tirée au hasard
      const u = (x * ca + y * sa) / (16 * f),
        v = ((-x * sa + y * ca) / (16 * f)) * stretch,
        ridge = 1 - Math.abs(2 * fractalNoise(u, v, sd + 77) - 1),
        d = dw[i] < 0 ? 99 : dw[i] / f,
        e =
          0.52 +
          (Math.min(d, 16) / 16) * inland +
          (fractalNoise(x / (9 * f), y / (9 * f), sd) - 0.5) * rough +
          Math.max(0, ridge - 0.72) * ridgeK * Math.min(1, d / 3);
      E[i] = e;
      C[i] = d <= 1 && hash2(x, y, sd) < 0.45 ? 'b' : 'p';
    }
  if (any) applyClimate({ C, E, W, H, f, sd, river: riverMask(state.map.paths, W, H, state.cellSize), keepBeach: true });
  if (!any) toast("Dessinez d'abord des terres (étape 1)");
  return any;
}

export function applyEdit(fn, msg) {
  pushUndo();
  const ch = fn();
  if (ch === false) {
    state.undoStack.pop();
    updUndo();
    requestRedraw();
    return;
  }
  renderRegion(0, 0, state.map.w - 1, state.map.h - 1);
  markModified();
  requestRedraw();
  if (msg) toast(msg);
}

export function fillAt(w) {
  const arr = layerArr(),
    v = layerVal(),
    W = state.map.w,
    H = state.map.h,
    x = Math.floor(w.x / state.cellSize),
    y = Math.floor(w.y / state.cellSize);
  if (x < 0 || y < 0 || x >= W || y >= H) return false;
  const from = arr[y * W + x];
  if (from === v) return false;
  if (state.map.kind === 'world' && options.landOnly && isWater(from) && !isWater(v)) {
    toast("C'est la mer : dessinez la forme à l'étape 1");
    return false;
  }
  const stack = [y * W + x];
  arr[y * W + x] = v;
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
      if (arr[j] === from) {
        arr[j] = v;
        stack.push(j);
      }
    }
  }
  renderRegion(0, 0, W - 1, H - 1);
  requestRedraw();
  return true;
}

/** Tracés qui appartiennent au terrain (étape 2) ; les autres sont des détails (étape 3). */
const TERRAIN_PATHS = ['riviere', 'canal', 'courant'];

/**
 * Ce que gomme la gomme : sur une carte du monde, cela dépend de l'étape
 * (Terrain : rivières, canaux, courants et détails de terrain ; Détails : lieux,
 * textes, routes, frontières, notes). Sur un plan de ville, c'est le réglage choisi.
 */
function eraseModeNow() {
  if (state.map.kind === 'world') return options.step === 'terrain' ? 'terrain' : 'details';
  return options.eraseMode || (options.eraseAll ? 'all' : 'objs');
}

/**
 * Gomme au point w. `mode` : 'objs' (icônes et textes), 'paths' (tous les tracés),
 * 'all', 'terrain' ou 'details' (voir eraseModeNow, utilisé par défaut).
 * Un tracé n'est effacé que sous le doigt : le reste est gardé.
 */
/** Rayon de la gomme en unités de carte : jamais plus petit qu'un doigt à l'écran (~18 px). */
export const eraseRadius = () => Math.max(options.size * 16 * 0.55, 18 / state.view.s);

/** Gomme le long du trait last → w, sans trou même si le doigt va vite. */
export function eraseLine(last, w, mode?: string) {
  const rad = eraseRadius(),
    d = Math.hypot(w.x - last.x, w.y - last.y),
    n = Math.max(1, Math.ceil(d / (rad * 0.5)));
  for (let k = 1; k <= n; k++) eraseAt({ x: last.x + ((w.x - last.x) * k) / n, y: last.y + ((w.y - last.y) * k) / n }, mode);
}

export function eraseAt(w, mode?: string) {
  const rad = eraseRadius(),
    md = mode || eraseModeNow(),
    objs = md === 'objs' || md === 'all' || md === 'details',
    paths = md !== 'objs',
    pathOk = (p) =>
      md === 'terrain' || md === 'terrainPaths'
        ? TERRAIN_PATHS.includes(p.t)
        : md === 'details' || md === 'detailPaths'
          ? !TERRAIN_PATHS.includes(p.t)
          : true;
  let ch = false;
  // étape Terrain : les détails de terrain (rochers, roseaux…) s'effacent aussi
  if (md === 'terrain' && state.map.deco && state.map.deco.length) {
    const n = state.map.deco.length;
    state.map.deco = state.map.deco.filter((d) => Math.hypot(d[1] - w.x, d[2] - w.y) > rad);
    if (state.map.deco.length !== n) {
      ch = true;
      renderRegion(Math.floor((w.x - rad) / state.cellSize) - 1, Math.floor((w.y - rad) / state.cellSize) - 1, Math.floor((w.x + rad) / state.cellSize) + 1, Math.floor((w.y + rad) / state.cellSize) + 1);
    }
  }
  const keep = state.map.objs.filter((o) => {
    // en gommant des tracés, les ponts posés automatiquement sur ces tracés partent avec
    if (!objs) {
      if (o.auto === true && (o.t === 'pont' || o.t === 'gue') && Math.hypot(w.x - o.x, w.y - o.y) < rad + 6) {
        ch = true;
        return false;
      }
      return true;
    }
    if (o.t === 'text') {
      const b = textBox(o);
      if (Math.abs(w.x - o.x) < b.w / 2 + rad * 0.5 && Math.abs(w.y - o.y) < b.h / 2 + rad * 0.5) {
        ch = true;
        return false;
      }
      return true;
    }
    const d = assetDef(o.t);
    if (Math.hypot(w.x - o.x, w.y - o.y) < rad + d.r * (o.s || 1) * 0.45) {
      ch = true;
      return false;
    }
    return true;
  });
  const np = [];
  for (const p of state.map.paths) {
    if (!paths || !pathOk(p)) {
      np.push(p);
      continue;
    }
    if (distToPolyline(w.x, w.y, p.pts) > rad) {
      np.push(p);
      continue;
    }
    ch = true;
    const dp = densify(p.pts, 4);
    let run = [];
    const flush = () => {
      if (run.length > 2) {
        const th = run.filter((q, i) => i % 2 === 0 || i === run.length - 1);
        np.push({ ...p, id: newId(), pts: th });
      }
      run = [];
    };
    for (const q of dp) {
      if (Math.hypot(q[0] - w.x, q[1] - w.y) < rad) flush();
      else run.push(q);
    }
    flush();
  }
  if (objs && eraseNotes(w, rad)) ch = true;
  // à l'étape Détails, on prévient si le doigt passe sur une rivière (elle se gomme à l'étape Terrain)
  if (!ch && state.gesture && !state.gesture.hinted && (md === 'details' || md === 'detailPaths')) {
    const riv = state.map.paths.some((p) => TERRAIN_PATHS.includes(p.t) && distToPolyline(w.x, w.y, p.pts) <= rad);
    if (riv) {
      state.gesture.hinted = true;
      toast('Les rivières se gomment à l’étape 2 · Terrain');
    }
  }
  if (ch) {
    state.map.objs = keep;
    state.map.paths = np;
    if (state.selection && ((state.selection.k === 'obj' && !keep.includes(state.selection.o)) || (state.selection.k === 'path' && !np.includes(state.selection.p))))
      state.selection = null;
    state.gesture && (state.gesture.hit = true);
    requestRedraw();
  }
}

export const visObj = (o) => (o.t === 'text' ? !options.hide.textes : !options.hide.lieux),
  visPath = (p) => (WATER_PATHS.includes(p.t) || SEA_PATHS.includes(p.t) ? !options.hide.rivieres : !options.hide.routes);

export function hitObj(w) {
  const objs = state.map.objs;
  for (let i = objs.length - 1; i >= 0; i--) {
    const o = objs[i];
    if (o.t !== 'text' || !visObj(o)) continue;
    const b = textBox(o),
      dx = w.x - o.x,
      dy = w.y - o.y,
      a = -(o.r || 0),
      lx = dx * Math.cos(a) - dy * Math.sin(a),
      ly = dx * Math.sin(a) + dy * Math.cos(a);
    if (Math.abs(lx) < b.w / 2 + 4 && Math.abs(ly) < b.h * 0.6 + 4) return o;
  }
  for (let i = objs.length - 1; i >= 0; i--) {
    const o = objs[i];
    if (o.t === 'text' || !visObj(o)) continue;
    const d = assetDef(o.t);
    if (o.span > 1) {
      // pont étiré : test dans son rectangle, dans l'axe du pont
      const k = iconScale(o, d, false),
        dx = w.x - o.x,
        dy = w.y - o.y,
        a = -(o.r || 0),
        lx = dx * Math.cos(a) - dy * Math.sin(a),
        ly = dx * Math.sin(a) + dy * Math.cos(a);
      if (Math.abs(lx) < (12 * o.span + 3) * k + 4 / state.view.s && Math.abs(ly) < 7 * k + 6 / state.view.s) return o;
      continue;
    }
    if (d && Math.hypot(w.x - o.x, w.y - o.y) < Math.max(d.r * iconScale(o, d, false) + 6 / state.view.s, 16 / state.view.s)) return o;
  }
  return null;
}

export function hitPath(w) {
  const T = state.map.kind === 'world' ? WORLD_PATH_TYPES : CITY_PATH_TYPES;
  for (let i = state.map.paths.length - 1; i >= 0; i--) {
    const p = state.map.paths[i];
    if (!visPath(p)) continue;
    if (distToPolyline(w.x, w.y, p.pts) < Math.max((T[p.t] ? T[p.t].hw : 4) * (p.w || 1), 9 / state.view.s)) return p;
  }
  return null;
}
