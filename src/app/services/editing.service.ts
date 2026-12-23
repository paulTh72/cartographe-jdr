/**
 * editing.service
 * Édition : pinceaux, formes, relief, gomme, sélection.
 */
import { applyClimate, riverMask } from './generators/climate.js';
import { appState } from '../core/state.js';
import { densify, distToPolyline, fractalNoise, randomAt, pointInPolygon, newUniqueId } from '../core/utils/math.util.js';
import { assetDefinition, iconScale } from '../drawing/assets.js';
import { RIVERS_STEP, toolOptions } from '../models/editor.model.js';
import { CITY_PATH_TYPES, WORLD_PATH_TYPES } from '../models/path.model.js';
import { UNKNOWN_LAND, isWater } from '../models/terrain.model.js';
import { bridgeFrameOf, keepsTrueLength } from '../models/bridge.model.js';
import { pushUndo, updateUndoButtons } from './history.service.js';
import { eraseNotes } from './notes.service.js';
import { requestMapRedraw, requestTerrainRedraw, textBounds } from './scene.service.js';
import { isNameShown } from '../drawing/name-groups.js';
import { markMapModified } from './storage.service.js';
import { renderRegion } from './terrain-render.service.js';
import { eraseDecorationsAt } from './decoration-brush.service.js';
import { withUnknownLandsProtected } from './unknown-lands/unknown-lands-eraser.service.js';
import { toast } from '../shared/toast.service.js';
import { SEA_PATHS, TERRAIN_PATH_TYPES, WATER_PATHS } from '../models/path.model.js';

export const currentPathType = () => (appState.currentMap.kind === 'world' ? toolOptions.worldPathType : toolOptions.cityPathType);

export const currentAssetType = () => (appState.currentMap.kind === 'world' ? toolOptions.worldAssetType : toolOptions.cityAssetType);

/** Les cases que peint l'outil Peindre : le sol, ou les quartiers d'un plan de ville. */
export function paintedLayer() {
  return appState.currentMap.kind === 'city' && toolOptions.cityPaintLayer === 'quartiers' ? appState.currentMap.dist : appState.currentMap.cells;
}

/** Le code (terrain ou quartier) choisi pour l'outil Peindre. */
export function chosenPaintCode() {
  return appState.currentMap.kind === 'world' ? toolOptions.worldTerrain : toolOptions.cityPaintLayer === 'quartiers' ? toolOptions.cityDistrict : toolOptions.cityTerrain;
}

export const brushRadius = (size) => Math.max(0, Math.round(((size - 1) * 16) / appState.cellSize));

export function brushLine(a, b, size, arr, f, okc?) {
  const W = appState.currentMap.w,
    H = appState.currentMap.h,
    r = brushRadius(size),
    n = Math.max(1, Math.ceil(Math.hypot(b.x - a.x, b.y - a.y) / (appState.cellSize * 0.5)));
  let bx0 = 1e9,
    by0 = 1e9,
    bx1 = -1,
    by1 = -1,
    ch = false;
  for (let i = 0; i <= n; i++) {
    const px = a.x + ((b.x - a.x) * i) / n,
      py = a.y + ((b.y - a.y) * i) / n,
      cx = Math.floor(px / appState.cellSize),
      cy = Math.floor(py / appState.cellSize);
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
    requestTerrainRedraw(renderRegion(bx0 - 2, by0 - 2, bx1 + 2, by1 + 2));
    appState.pointerGesture && (appState.pointerGesture.hit = true);
  }
}

/** Avec « Ne peindre que sur les terres », ce terrain laisse-t-il la mer ? L'inconnu, lui, couvre tout. */
export const protectsSea = (terrain: string) => !isWater(terrain) && terrain !== UNKNOWN_LAND;

function paintF() {
  const v = chosenPaintCode();
  return appState.currentMap.kind === 'world' && toolOptions.paintLandOnly && protectsSea(v) ? (o) => (isWater(o) ? undefined : v) : () => v;
}

export const shapeBrushEffect = () => (toolOptions.landShapeAdds ? (o) => (isWater(o) ? 'p' : undefined) : (o) => (isWater(o) ? undefined : 'o'));

export function paintLine(a, b) {
  brushLine(a, b, toolOptions.brushSize, paintedLayer(), paintF());
}

export function fillLasso(pts) {
  const f = shapeBrushEffect(),
    W = appState.currentMap.w,
    H = appState.currentMap.h,
    C = appState.currentMap.cells;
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
  const cx0 = Math.max(0, Math.floor(x0 / appState.cellSize)),
    cy0 = Math.max(0, Math.floor(y0 / appState.cellSize)),
    cx1 = Math.min(W - 1, Math.floor(x1 / appState.cellSize)),
    cy1 = Math.min(H - 1, Math.floor(y1 / appState.cellSize));
  let ch = false;
  for (let y = cy0; y <= cy1; y++)
    for (let x = cx0; x <= cx1; x++) {
      if (!pointInPolygon((x + 0.5) * appState.cellSize, (y + 0.5) * appState.cellSize, pts)) continue;
      const k = y * W + x,
        nv = f(C[k]);
      if (nv !== undefined && C[k] !== nv) {
        C[k] = nv;
        ch = true;
      }
    }
  if (ch) renderRegion(cx0 - 2, cy0 - 2, cx1 + 2, cy1 + 2);
  requestMapRedraw();
  return ch;
}

export function distanceField(src) {
  const W = appState.currentMap.w,
    H = appState.currentMap.h,
    d = new Int16Array(W * H).fill(-1),
    q = [];
  for (let i = 0; i < W * H; i++)
    if (src(appState.currentMap.cells[i])) {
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

export function smoothTerrainByMajority(strong) {
  const W = appState.currentMap.w,
    H = appState.currentMap.h,
    C = appState.currentMap.cells,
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
  appState.currentMap.cells = N;
  return ch;
}

export function roughenCoasts() {
  const W = appState.currentMap.w,
    H = appState.currentMap.h,
    C = appState.currentMap.cells,
    dw = distanceField(isWater),
    dl = distanceField((c) => !isWater(c)),
    sd = (Math.random() * 1e5) | 0,
    N = [...C],
    f = 16 / appState.cellSize;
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
  appState.currentMap.cells = N;
  smoothTerrainByMajority(false);
  return ch;
}

export function generateLandShape() {
  const W = appState.currentMap.w,
    H = appState.currentMap.h,
    sd = (Math.random() * 1e5) | 0,
    f = 16 / appState.cellSize;
  for (let y = 0; y < H; y++)
    for (let x = 0; x < W; x++) {
      const dx = (x / W - 0.5) * 2,
        dy = (y / H - 0.5) * 2,
        d = Math.hypot(dx * 0.9, dy),
        e = fractalNoise(x / (15 * f), y / (15 * f), sd) + 0.13 - 0.46 * d * d;
      appState.currentMap.cells[y * W + x] = e >= 0.5 ? 'p' : 'o';
    }
  return true;
}

export function generateTerrain() {
  const W = appState.currentMap.w,
    H = appState.currentMap.h,
    C = appState.currentMap.cells,
    dw = distanceField(isWater),
    sd = (Math.random() * 1e5) | 0,
    f = 16 / appState.cellSize,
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
      C[i] = d <= 1 && randomAt(x, y, sd) < 0.45 ? 'b' : 'p';
    }
  if (any) applyClimate({ C, E, W, H, f, sd, river: riverMask(appState.currentMap.paths, W, H, appState.cellSize), keepBeach: true });
  if (!any) toast("Dessinez d'abord des terres (étape 1)");
  return any;
}

/**
 * Change la carte avec `fn`, en gardant une étape d'annulation, puis affiche `msg`. Les terres inconnues restent
 * vierges, sauf si `startsOver` est vrai (la carte est refaite depuis le début).
 */
export function editMapWithUndo(fn, msg, startsOver = false) {
  pushUndo();
  const ch = startsOver ? fn() : withUnknownLandsProtected(fn);
  if (ch === false) {
    appState.undoStack.pop();
    updateUndoButtons();
    requestMapRedraw();
    return;
  }
  renderRegion(0, 0, appState.currentMap.w - 1, appState.currentMap.h - 1);
  markMapModified();
  requestMapRedraw();
  if (msg) toast(msg);
}

/** Ce que gomme la gomme à chaque étape d'une carte du monde (voir eraseAt). */
const WORLD_ERASE_MODE_BY_STEP: Record<string, string> = { terrain: 'deco', [RIVERS_STEP]: 'terrainPaths' };

/**
 * Ce que gomme la gomme : sur une carte du monde, cela dépend de l'étape
 * (Relief : décors ; Rivières : rivières, canaux et courants ; Lieux et routes : lieux,
 * textes, routes, frontières, notes). Sur un plan de ville, c'est le réglage choisi.
 */
function eraseModeNow() {
  if (appState.currentMap.kind === 'world') return WORLD_ERASE_MODE_BY_STEP[toolOptions.worldBuildStep] || 'details';
  return toolOptions.eraserTarget || (toolOptions.eraserAllLegacy ? 'all' : 'objs');
}

/**
 * Gomme au point w. `mode` : 'objs' (icônes et textes), 'paths' (tous les tracés), 'deco' (décors peints),
 * 'all', 'terrain' ou 'details' (voir eraseModeNow, utilisé par défaut).
 * Un tracé n'est effacé que sous le doigt : le reste est gardé.
 */
/** Rayon de la gomme en unités de carte : jamais plus petit qu'un doigt à l'écran (~18 px). */
export const eraseRadius = () => Math.max(toolOptions.brushSize * 16 * 0.55, 18 / appState.viewport.s);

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
    paths = md !== 'objs' && md !== 'deco',
    pathOk = (p) =>
      md === 'terrain' || md === 'terrainPaths'
        ? TERRAIN_PATH_TYPES.includes(p.t)
        : md === 'details' || md === 'detailPaths'
          ? !TERRAIN_PATH_TYPES.includes(p.t)
          : true;
  let ch = false;
  // étape Relief, ou gomme d'un plan de ville réglée sur les décors ou sur tout : les décors peints s'effacent aussi
  if ((md === 'terrain' || md === 'deco' || md === 'all') && eraseDecorationsAt(w, rad)) ch = true;
  const keep = appState.currentMap.objs.filter((o) => {
    // en gommant des tracés, les ponts posés automatiquement sur ces tracés partent avec
    if (!objs) {
      if (o.auto === true && o.t === 'pont' && Math.hypot(w.x - o.x, w.y - o.y) < rad + 6) {
        ch = true;
        return false;
      }
      return true;
    }
    if (o.t === 'text') {
      const b = textBounds(o);
      if (Math.abs(w.x - o.x) < b.w / 2 + rad * 0.5 && Math.abs(w.y - o.y) < b.h / 2 + rad * 0.5) {
        ch = true;
        return false;
      }
      return true;
    }
    const d = assetDefinition(o.t);
    if (Math.hypot(w.x - o.x, w.y - o.y) < rad + d.r * (o.s || 1) * 0.45) {
      ch = true;
      return false;
    }
    return true;
  });
  const np = [];
  for (const p of appState.currentMap.paths) {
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
        np.push({ ...p, id: newUniqueId(), pts: th });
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
  // à l'étape Lieux et routes, on prévient si le doigt passe sur une rivière (elle se gomme à l'étape Rivières)
  if (!ch && appState.pointerGesture && !appState.pointerGesture.hinted && (md === 'details' || md === 'detailPaths')) {
    const riv = appState.currentMap.paths.some((p) => TERRAIN_PATH_TYPES.includes(p.t) && distToPolyline(w.x, w.y, p.pts) <= rad);
    if (riv) {
      appState.pointerGesture.hinted = true;
      toast('Les rivières se gomment à l’étape 3 · Rivières');
    }
  }
  if (ch) {
    appState.currentMap.objs = keep;
    appState.currentMap.paths = np;
    if (appState.selectedItem && ((appState.selectedItem.kind === 'obj' && !keep.includes(appState.selectedItem.item)) || (appState.selectedItem.kind === 'path' && !np.includes(appState.selectedItem.path))))
      appState.selectedItem = null;
    appState.pointerGesture && (appState.pointerGesture.hit = true);
    requestMapRedraw();
  }
}

// un nom d'une famille masquée (bouton « Noms ») ne se sélectionne plus, comme s'il n'était pas sur la carte
export const isItemVisible = (o) =>
    o.t === 'text' ? !toolOptions.hiddenLayers.textes && isNameShown(o) : !toolOptions.hiddenLayers.lieux,
  visPath = (p) => (WATER_PATHS.includes(p.t) || SEA_PATHS.includes(p.t) ? !toolOptions.hiddenLayers.rivieres : !toolOptions.hiddenLayers.routes);

export function itemAt(w) {
  const objs = appState.currentMap.objs;
  for (let i = objs.length - 1; i >= 0; i--) {
    const o = objs[i];
    if (o.t !== 'text' || !isItemVisible(o)) continue;
    const b = textBounds(o),
      dx = w.x - o.x,
      dy = w.y - o.y,
      a = -(o.r || 0),
      lx = dx * Math.cos(a) - dy * Math.sin(a),
      ly = dx * Math.sin(a) + dy * Math.cos(a);
    if (Math.abs(lx) < b.w / 2 + 4 && Math.abs(ly) < b.h * 0.6 + 4) return o;
  }
  for (let i = objs.length - 1; i >= 0; i--) {
    const o = objs[i];
    if (o.t === 'text' || !isItemVisible(o)) continue;
    const d = assetDefinition(o.t);
    if (keepsTrueLength(o)) {
      // pont étiré : test dans son rectangle, dans l'axe du pont
      const k = iconScale(o, d, false),
        frame = bridgeFrameOf(o, appState.currentMap.kind === 'city'),
        dx = w.x - o.x,
        dy = w.y - o.y,
        a = -(o.r || 0),
        lx = dx * Math.cos(a) - dy * Math.sin(a),
        ly = dx * Math.sin(a) + dy * Math.cos(a);
      if (Math.abs(lx) < frame.halfLength * k + 4 / appState.viewport.s && Math.abs(ly) < (frame.halfWidth + 1) * k + 6 / appState.viewport.s) return o;
      continue;
    }
    if (d && Math.hypot(w.x - o.x, w.y - o.y) < Math.max(d.r * iconScale(o, d, false) + 6 / appState.viewport.s, 16 / appState.viewport.s)) return o;
  }
  return null;
}

/** Un tracé se prend à moins de cette distance à l'écran (pixels) : plus large au doigt, moins précis que la souris. */
const PATH_TOUCH_PIXELS = window.matchMedia('(pointer:coarse)').matches ? 14 : 9;

/** Tracé visible sous le point `w` de la carte, ou null. */
export function pathAt(w) {
  const T = appState.currentMap.kind === 'world' ? WORLD_PATH_TYPES : CITY_PATH_TYPES;
  for (let i = appState.currentMap.paths.length - 1; i >= 0; i--) {
    const p = appState.currentMap.paths[i];
    if (!visPath(p)) continue;
    if (distToPolyline(w.x, w.y, p.pts) < Math.max((T[p.t] ? T[p.t].hw : 4) * (p.w || 1), PATH_TOUCH_PIXELS / appState.viewport.s)) return p;
  }
  return null;
}
