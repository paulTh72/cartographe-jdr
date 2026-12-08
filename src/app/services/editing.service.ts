/**
 * editing.service
 * Édition : pinceaux, formes, relief, gomme, sélection.
 */
import { applyClimate, riverMask } from './generators/climate.js';
import { TAU } from '../core/constants.js';
import { st } from '../core/state.js';
import { densify, distPoly, fbm, hh, pip, r1, uid } from '../core/utils/math.util.js';
import { defOf, vsc } from '../drawing/assets.js';
import { opt } from '../models/editor.model.js';
import { PC, PW } from '../models/path.model.js';
import { isW } from '../models/terrain.model.js';
import { pushUndo, updUndo } from './history.service.js';
import { eraseNotes } from './notes.service.js';
import { req, textBox } from './scene.service.js';
import { touch } from './storage.service.js';
import { renderRegion } from './terrain-render.service.js';
import { toast } from '../shared/toast.service.js';
import { SEA_PATHS, WATER_PATHS } from '../models/path.model.js';

export function decoAt(w, first) {
  const rad = opt.size * 16 * 0.5;
  if (!st.M.deco) st.M.deco = [];
  if (opt.decoErase) {
    const n = st.M.deco.length;
    st.M.deco = st.M.deco.filter((d) => Math.hypot(d[1] - w.x, d[2] - w.y) > rad);
    if (st.M.deco.length !== n) {
      st.g && (st.g.hit = true);
      const c0 = Math.floor((w.x - rad) / st.CS),
        r0 = Math.floor((w.y - rad) / st.CS),
        c1 = Math.floor((w.x + rad) / st.CS),
        r1b = Math.floor((w.y + rad) / st.CS);
      renderRegion(c0 - 1, r0 - 1, c1 + 1, r1b + 1);
      req();
    }
    return;
  }
  if (!first && st.g.lastD && Math.hypot(w.x - st.g.lastD.x, w.y - st.g.lastD.y) < rad * 0.6) return;
  if (st.g) st.g.lastD = w;
  if (st.M.deco.length > 6000) {
    toast("Beaucoup de détails déjà : effacez-en avant d'en ajouter");
    return;
  }
  const n = Math.max(1, Math.round(opt.decoDens * (0.4 + opt.size * 0.35)));
  for (let k = 0; k < n; k++) {
    const a = Math.random() * TAU,
      r = Math.sqrt(Math.random()) * rad,
      x = w.x + Math.cos(a) * r,
      y = w.y + Math.sin(a) * r;
    if (x < 0 || y < 0 || x > st.M.w * st.CS || y > st.M.h * st.CS) continue;
    st.M.deco.push([
      opt.decoT,
      r1(x),
      r1(y),
      r1(opt.decoSc * (0.8 + Math.random() * 0.4)),
      Math.round(Math.random() * 1000) / 1000,
    ]);
  }
  st.g && (st.g.hit = true);
  const c0 = Math.floor((w.x - rad) / st.CS),
    r0 = Math.floor((w.y - rad) / st.CS),
    c1 = Math.floor((w.x + rad) / st.CS),
    r1b = Math.floor((w.y + rad) / st.CS);
  renderRegion(c0 - 1, r0 - 1, c1 + 1, r1b + 1);
  req();
}

export const curPath = () => (st.M.kind === 'world' ? opt.pathW : opt.pathC);

export const curAsset = () => (st.M.kind === 'world' ? opt.assetW : opt.assetC);

export function layerArr() {
  return st.M.kind === 'city' && opt.layer === 'quartiers' ? st.M.dist : st.M.cells;
}

export function layerVal() {
  return st.M.kind === 'world' ? opt.terrW : opt.layer === 'quartiers' ? opt.dist : opt.terrC;
}

export const brushR = (size) => Math.max(0, Math.round(((size - 1) * 16) / st.CS));

export function brushLine(a, b, size, arr, f, okc?) {
  const W = st.M.w,
    H = st.M.h,
    r = brushR(size),
    n = Math.max(1, Math.ceil(Math.hypot(b.x - a.x, b.y - a.y) / (st.CS * 0.5)));
  let bx0 = 1e9,
    by0 = 1e9,
    bx1 = -1,
    by1 = -1,
    ch = false;
  for (let i = 0; i <= n; i++) {
    const px = a.x + ((b.x - a.x) * i) / n,
      py = a.y + ((b.y - a.y) * i) / n,
      cx = Math.floor(px / st.CS),
      cy = Math.floor(py / st.CS);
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
    req();
    st.g && (st.g.hit = true);
  }
}

export function paintF() {
  const v = layerVal();
  return st.M.kind === 'world' && opt.landOnly && !isW(v) ? (o) => (isW(o) ? undefined : v) : () => v;
}

export const shapeF = () => (opt.shapeAdd ? (o) => (isW(o) ? 'p' : undefined) : (o) => (isW(o) ? undefined : 'o'));

export function paintLine(a, b) {
  brushLine(a, b, opt.size, layerArr(), paintF());
}

export function fillLasso(pts) {
  const f = shapeF(),
    W = st.M.w,
    H = st.M.h,
    C = st.M.cells;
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
  const cx0 = Math.max(0, Math.floor(x0 / st.CS)),
    cy0 = Math.max(0, Math.floor(y0 / st.CS)),
    cx1 = Math.min(W - 1, Math.floor(x1 / st.CS)),
    cy1 = Math.min(H - 1, Math.floor(y1 / st.CS));
  let ch = false;
  for (let y = cy0; y <= cy1; y++)
    for (let x = cx0; x <= cx1; x++) {
      if (!pip((x + 0.5) * st.CS, (y + 0.5) * st.CS, pts)) continue;
      const k = y * W + x,
        nv = f(C[k]);
      if (nv !== undefined && C[k] !== nv) {
        C[k] = nv;
        ch = true;
      }
    }
  if (ch) renderRegion(cx0 - 2, cy0 - 2, cx1 + 2, cy1 + 2);
  req();
  return ch;
}

export function distFrom(src) {
  const W = st.M.w,
    H = st.M.h,
    d = new Int16Array(W * H).fill(-1),
    q = [];
  for (let i = 0; i < W * H; i++)
    if (src(st.M.cells[i])) {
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
  const W = st.M.w,
    H = st.M.h,
    C = st.M.cells,
    N = [...C];
  let ch = false;
  for (let y = 0; y < H; y++)
    for (let x = 0; x < W; x++) {
      let n = 0;
      for (let dy = -1; dy <= 1; dy++)
        for (let dx = -1; dx <= 1; dx++) {
          const nx = x + dx,
            ny = y + dy;
          if (nx >= 0 && ny >= 0 && nx < W && ny < H && !isW(C[ny * W + nx])) n++;
        }
      const i = y * W + x,
        land = !isW(C[i]);
      if (!land && n >= (strong ? 5 : 6)) {
        N[i] = 'p';
        ch = true;
      } else if (land && n <= (strong ? 4 : 3)) {
        N[i] = 'o';
        ch = true;
      }
    }
  st.M.cells = N;
  return ch;
}

export function roughen() {
  const W = st.M.w,
    H = st.M.h,
    C = st.M.cells,
    dw = distFrom(isW),
    dl = distFrom((c) => !isW(c)),
    sd = (Math.random() * 1e5) | 0,
    N = [...C],
    f = 16 / st.CS;
  let ch = false;
  for (let y = 0; y < H; y++)
    for (let x = 0; x < W; x++) {
      const i = y * W + x,
        land = !isW(C[i]),
        s = land ? (dw[i] < 0 ? 99 : dw[i]) - 0.5 : -((dl[i] < 0 ? 99 : dl[i]) - 0.5);
      if (Math.abs(s) > 4 * f) continue;
      const n =
          ((fbm(x / (5 * f), y / (5 * f), sd) - 0.5) * 9 +
            (fbm(x / (2 * f), y / (2 * f), sd + 5) - 0.5) * 3) *
          f,
        nl = s + n > 0;
      if (nl !== land) {
        N[i] = nl ? 'p' : 'o';
        ch = true;
      }
    }
  st.M.cells = N;
  majority(false);
  return ch;
}

export function genShape() {
  const W = st.M.w,
    H = st.M.h,
    sd = (Math.random() * 1e5) | 0,
    f = 16 / st.CS;
  for (let y = 0; y < H; y++)
    for (let x = 0; x < W; x++) {
      const dx = (x / W - 0.5) * 2,
        dy = (y / H - 0.5) * 2,
        d = Math.hypot(dx * 0.9, dy),
        e = fbm(x / (15 * f), y / (15 * f), sd) + 0.13 - 0.46 * d * d;
      st.M.cells[y * W + x] = e >= 0.5 ? 'p' : 'o';
    }
  return true;
}

export function autoTerrain() {
  const W = st.M.w,
    H = st.M.h,
    C = st.M.cells,
    dw = distFrom(isW),
    sd = (Math.random() * 1e5) | 0,
    f = 16 / st.CS,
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
      if (isW(C[i])) continue;
      any = true;
      // coordonnées tournées et étirées : les crêtes s'alignent dans une direction tirée au hasard
      const u = (x * ca + y * sa) / (16 * f),
        v = ((-x * sa + y * ca) / (16 * f)) * stretch,
        ridge = 1 - Math.abs(2 * fbm(u, v, sd + 77) - 1),
        d = dw[i] < 0 ? 99 : dw[i] / f,
        e =
          0.52 +
          (Math.min(d, 16) / 16) * inland +
          (fbm(x / (9 * f), y / (9 * f), sd) - 0.5) * rough +
          Math.max(0, ridge - 0.72) * ridgeK * Math.min(1, d / 3);
      E[i] = e;
      C[i] = d <= 1 && hh(x, y, sd) < 0.45 ? 'b' : 'p';
    }
  if (any) applyClimate({ C, E, W, H, f, sd, river: riverMask(st.M.paths, W, H, st.CS), keepBeach: true });
  if (!any) toast("Dessinez d'abord des terres (étape 1)");
  return any;
}

export function op(fn, msg) {
  pushUndo();
  const ch = fn();
  if (ch === false) {
    st.undoS.pop();
    updUndo();
    req();
    return;
  }
  renderRegion(0, 0, st.M.w - 1, st.M.h - 1);
  touch();
  req();
  if (msg) toast(msg);
}

export function fillAt(w) {
  const arr = layerArr(),
    v = layerVal(),
    W = st.M.w,
    H = st.M.h,
    x = Math.floor(w.x / st.CS),
    y = Math.floor(w.y / st.CS);
  if (x < 0 || y < 0 || x >= W || y >= H) return false;
  const from = arr[y * W + x];
  if (from === v) return false;
  if (st.M.kind === 'world' && opt.landOnly && isW(from) && !isW(v)) {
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
  req();
  return true;
}

/** Tracés qui appartiennent au terrain (étape 2) ; les autres sont des détails (étape 3). */
export const TERRAIN_PATHS = ['riviere', 'canal', 'courant'];

/**
 * Ce que gomme la gomme : sur une carte du monde, cela dépend de l'étape
 * (Terrain : rivières, canaux, courants et détails de terrain ; Détails : lieux,
 * textes, routes, frontières, notes). Sur un plan de ville, c'est le réglage choisi.
 */
export function eraseModeNow() {
  if (st.M.kind === 'world') return opt.step === 'terrain' ? 'terrain' : 'details';
  return opt.eraseMode || (opt.eraseAll ? 'all' : 'objs');
}

/**
 * Gomme au point w. `mode` : 'objs' (icônes et textes), 'paths' (tous les tracés),
 * 'all', 'terrain' ou 'details' (voir eraseModeNow, utilisé par défaut).
 * Un tracé n'est effacé que sous le doigt : le reste est gardé.
 */
/** Rayon de la gomme en unités de carte : jamais plus petit qu'un doigt à l'écran (~18 px). */
export const eraseRadius = () => Math.max(opt.size * 16 * 0.55, 18 / st.view.s);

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
  if (md === 'terrain' && st.M.deco && st.M.deco.length) {
    const n = st.M.deco.length;
    st.M.deco = st.M.deco.filter((d) => Math.hypot(d[1] - w.x, d[2] - w.y) > rad);
    if (st.M.deco.length !== n) {
      ch = true;
      renderRegion(Math.floor((w.x - rad) / st.CS) - 1, Math.floor((w.y - rad) / st.CS) - 1, Math.floor((w.x + rad) / st.CS) + 1, Math.floor((w.y + rad) / st.CS) + 1);
    }
  }
  const keep = st.M.objs.filter((o) => {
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
    const d = defOf(o.t);
    if (Math.hypot(w.x - o.x, w.y - o.y) < rad + d.r * (o.s || 1) * 0.45) {
      ch = true;
      return false;
    }
    return true;
  });
  const np = [];
  for (const p of st.M.paths) {
    if (!paths || !pathOk(p)) {
      np.push(p);
      continue;
    }
    if (distPoly(w.x, w.y, p.pts) > rad) {
      np.push(p);
      continue;
    }
    ch = true;
    const dp = densify(p.pts, 4);
    let run = [];
    const flush = () => {
      if (run.length > 2) {
        const th = run.filter((q, i) => i % 2 === 0 || i === run.length - 1);
        np.push({ ...p, id: uid(), pts: th });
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
  if (!ch && st.g && !st.g.hinted && (md === 'details' || md === 'detailPaths')) {
    const riv = st.M.paths.some((p) => TERRAIN_PATHS.includes(p.t) && distPoly(w.x, w.y, p.pts) <= rad);
    if (riv) {
      st.g.hinted = true;
      toast('Les rivières se gomment à l’étape 2 · Terrain');
    }
  }
  if (ch) {
    st.M.objs = keep;
    st.M.paths = np;
    if (st.sel && ((st.sel.k === 'obj' && !keep.includes(st.sel.o)) || (st.sel.k === 'path' && !np.includes(st.sel.p))))
      st.sel = null;
    st.g && (st.g.hit = true);
    req();
  }
}

export const visObj = (o) => (o.t === 'text' ? !opt.hide.textes : !opt.hide.lieux),
  visPath = (p) => (WATER_PATHS.includes(p.t) || SEA_PATHS.includes(p.t) ? !opt.hide.rivieres : !opt.hide.routes);

export function hitObj(w) {
  const objs = st.M.objs;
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
    const d = defOf(o.t);
    if (o.span > 1) {
      // pont étiré : test dans son rectangle, dans l'axe du pont
      const k = vsc(o, d, false),
        dx = w.x - o.x,
        dy = w.y - o.y,
        a = -(o.r || 0),
        lx = dx * Math.cos(a) - dy * Math.sin(a),
        ly = dx * Math.sin(a) + dy * Math.cos(a);
      if (Math.abs(lx) < (12 * o.span + 3) * k + 4 / st.view.s && Math.abs(ly) < 7 * k + 6 / st.view.s) return o;
      continue;
    }
    if (d && Math.hypot(w.x - o.x, w.y - o.y) < Math.max(d.r * vsc(o, d, false) + 6 / st.view.s, 16 / st.view.s)) return o;
  }
  return null;
}

export function hitPath(w) {
  const T = st.M.kind === 'world' ? PW : PC;
  for (let i = st.M.paths.length - 1; i >= 0; i--) {
    const p = st.M.paths[i];
    if (!visPath(p)) continue;
    if (distPoly(w.x, w.y, p.pts) < Math.max((T[p.t] ? T[p.t].hw : 4) * (p.w || 1), 9 / st.view.s)) return p;
  }
  return null;
}
