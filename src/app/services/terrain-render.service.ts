/**
 * terrain-render.service
 * Rendu hors-écran du terrain (couleurs, ombrage, royaumes, côtes, décor).
 */
import { coastLines, realmLines, tracePath } from './contour.service.js';
import { RS, useStyle, worldCol } from '../core/render-style.js';
import { TW } from '../models/terrain.model.js';
import { cols } from '../components/panel/panel-ui.js';
import { st } from '../core/state.js';
import { rgb } from '../core/utils/color.util.js';
import { fbm, hh } from '../core/utils/math.util.js';
import { drawDeco } from '../drawing/deco.drawing.js';
import { cCell, updateMountDepth, wDecor } from '../drawing/terrain-decor.js';
import { wc } from '../drawing/watercolor.js';
import { opt } from '../models/editor.model.js';
import { DIST, HT, N8, RGBW, isW } from '../models/terrain.model.js';
import { distFrom } from './editing.service.js';

export const tiny = document.createElement('canvas'),
  tc = tiny.getContext('2d');

export function setupOff() {
  st.K = Math.min(2, 4096 / (Math.max(st.M.w, st.M.h) * st.CS));
  st.off.width = Math.round(st.M.w * st.CS * st.K);
  st.off.height = Math.round(st.M.h * st.CS * st.K);
  tiny.width = st.M.w;
  tiny.height = st.M.h;
  renderRegion(0, 0, st.M.w - 1, st.M.h - 1);
}

/** Couleur RVB d'un terrain du monde dans le style courant. */
function tcol(ch) {
  const t = TW[ch] || TW.o;
  return rgb(worldCol(ch in TW ? ch : 'o', t.c));
}

/** Terrains qui prennent le dégradé des prairies. */
const MEADOW = 'pcsu';

/**
 * Humidité apparente des prairies (0 sec … 1 verdoyant) : proche de l'eau, des forêts
 * et des marais on verdit ; de grandes nappes de bruit varient le reste.
 */
function meadowWetness() {
  const W = st.M.w,
    H = st.M.h,
    C = st.M.cells,
    f = Math.max(1, Math.round(16 / st.CS)),
    d = new Int16Array(W * H).fill(-1),
    q: number[] = [];
  for (let i = 0; i < W * H; i++)
    if (isW(C[i]) || 'fjwt'.includes(C[i])) {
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
  const wet = new Float32Array(W * H);
  for (let i = 0; i < W * H; i++) {
    const x = i % W,
      y = (i / W) | 0,
      near = d[i] < 0 ? 0 : Math.max(0, 1 - d[i] / (7 * f)),
      n = fbm(x / (14 * f), y / (14 * f), 404) - 0.5,
      n2 = fbm(x / (5 * f) + 9, y / (5 * f), 405) - 0.5;
    wet[i] = Math.max(0, Math.min(1, 0.32 + near * 0.6 + n * 1.1 + n2 * 0.35));
  }
  return wet;
}

export function updateTiny() {
  const W = st.M.w,
    H = st.M.h,
    id = tc.createImageData(W, H),
    d = id.data,
    C = st.M.cells,
    MD = RS.s.meadow,
    wet = MD ? meadowWetness() : null,
    dry = MD ? rgb(MD.dry) : null,
    mid = MD ? rgb(MD.mid) : null,
    lush = MD ? rgb(MD.lush) : null,
    DEEP = { o: tcol('o'), x: tcol('x'), z: tcol('z') };
  for (let y = 0; y < H; y++)
    for (let x = 0; x < W; x++) {
      const i = y * W + x,
        ch = C[i];
      let col = tcol(ch);
      if (MD && MEADOW.includes(ch)) {
        // dégradé sec → verdoyant, en passant par un vert-jaune
        const t = wet[i],
          [A, B, u] = t < 0.5 ? [dry, mid, t * 2] : [mid, lush, (t - 0.5) * 2];
        col = A.map((v, k2) => v + (B[k2] - v) * u);
        if (ch === 'c') col = col.map((v, k2) => v + (tcol('c')[k2] - v) * 0.4);
      }
      if (ch === 'o' || ch === 'x' || ch === 'z') {
        // profondeurs fondues entre elles : moyenne des teintes du large alentour
        let s0 = 0,
          s1 = 0,
          s2 = 0,
          n = 0,
          mixed = false;
        for (let dy = -2; dy <= 2; dy++)
          for (let dx = -2; dx <= 2; dx++) {
            const nx = x + dx,
              ny = y + dy;
            if (nx < 0 || ny < 0 || nx >= W || ny >= H) continue;
            const v = C[ny * W + nx];
            if (v !== 'o' && v !== 'x' && v !== 'z') continue;
            if (v !== ch) mixed = true;
            const w = 3 - Math.max(Math.abs(dx), Math.abs(dy)),
              t = DEEP[v];
            s0 += t[0] * w;
            s1 += t[1] * w;
            s2 += t[2] * w;
            n += w;
          }
        if (mixed) col = [s0 / n, s1 / n, s2 / n];
      }
      if (ch === 'o') {
        for (const [dx, dy] of N8) {
          const nx = x + dx,
            ny = y + dy;
          if (nx < 0 || ny < 0 || nx >= W || ny >= H) continue;
          if (!isW(C[ny * W + nx])) {
            const e = tcol('e');
            col = col.map((v, k) => v + (e[k] - v) * 0.55);
            break;
          }
        }
      }
      const j = (hh(x, y, 5) - 0.5) * 9,
        k = i * 4;
      d[k] = col[0] + j;
      d[k + 1] = col[1] + j;
      d[k + 2] = col[2] + j;
      d[k + 3] = 255;
    }
  tc.putImageData(id, 0, 0);
}

/**
 * Frontières automatiques en pointillés blancs (style Brigandine) : elles suivent
 * les royaumes peints, tant qu'aucune frontière n'a été tracée à la main.
 */
function autoBorders(c) {
  if (!RS.s.dottedBorders || opt.hide.royaumes || !st.M.realm || st.M.paths.some((p) => p.t === 'frontiere')) return;
  const lines = realmLines();
  if (!lines.length) return;
  c.save();
  c.lineCap = 'round';
  c.lineJoin = 'round';
  c.strokeStyle = 'rgba(30,30,30,.25)';
  c.lineWidth = 4;
  c.beginPath();
  tracePath(c, lines);
  c.stroke();
  c.strokeStyle = '#ffffff';
  c.lineWidth = 2.1;
  c.setLineDash([0.1, 4.4]);
  c.beginPath();
  tracePath(c, lines);
  c.stroke();
  c.restore();
}

/** Couleur (texte) d'un terrain du monde dans le style courant. */
const worldColStr = (ch) => worldCol(ch, TW[ch].c);

export function coast(c, x0, y0, x1, y1) {
  // côtes lissées et découpées, calculées sur toute la carte (pas de raccord visible entre zones)
  const lines = coastLines();
  if (!lines.length) return;
  const run = (col, lw) => {
    c.strokeStyle = col;
    c.lineWidth = lw;
    c.lineCap = 'round';
    c.lineJoin = 'round';
    c.beginPath();
    tracePath(c, lines);
    c.stroke();
  };
  const S = RS.s.coast;
  if (S.ripples) {
    // lignes d'eau parallèles à la côte, côté mer seulement (la terre est retirée du masque)
    c.save();
    c.beginPath();
    c.rect(-1e4, -1e4, 2e4 + st.M.w * st.CS, 2e4 + st.M.h * st.CS);
    tracePath(c, lines);
    c.clip('evenodd');
    for (let k = S.ripples.n; k >= 1; k--) {
      run(S.ripples.col, k * S.ripples.gap * 2 + 1);
      run(worldColStr('o'), k * S.ripples.gap * 2 - 0.4);
    }
    c.restore();
  }
  run(S.halo[0], S.halo[1]);
  run(S.line[0], S.line[1]);
}

export function mipFor(scale) {
  if (scale > 0.55 || st.g) {
    return st.off;
  }
  if (st.mipDirty) {
    st.mips = [];
    st.mipDirty = false;
  }
  let src = st.off,
    l = 0,
    s2 = scale;
  while (s2 <= 0.55 && l < 3) {
    if (!st.mips[l]) {
      const m = document.createElement('canvas');
      m.width = Math.max(1, src.width >> 1);
      m.height = Math.max(1, src.height >> 1);
      const mc = m.getContext('2d');
      mc.imageSmoothingEnabled = true;
      mc.imageSmoothingQuality = 'high';
      mc.drawImage(src, 0, 0, m.width, m.height);
      st.mips[l] = m;
    }
    src = st.mips[l];
    l++;
    s2 *= 2;
  }
  return src;
}

/** Terrains couverts d'arbres : pas d'arbre dessiné là où passe une rivière. */
const TREES = 'ftj';

/**
 * Blocs de décor (de côté B pixels) traversés par une rivière : on n'y dessine pas d'arbres,
 * sinon la rivière les coupe ou les cache à moitié.
 */
function riverBlocks(B: number, nx: number) {
  const out = new Set<number>();
  for (const p of st.M.paths) {
    if (p.t !== 'riviere' || !p.pts || p.pts.length < 2) continue;
    const P = p.pts,
      wd = Array.isArray(p.wd) && p.wd.length === P.length ? p.wd : null;
    for (let i = 1; i < P.length; i++) {
      const a = P[i - 1],
        b = P[i],
        half = (wd ? wd[i] : 2.7 * (p.w || 1)) / 2 + B * 0.3,
        L = Math.hypot(b[0] - a[0], b[1] - a[1]),
        n = Math.max(1, Math.ceil(L / (B / 3)));
      for (let k = 0; k <= n; k++) {
        const x = a[0] + ((b[0] - a[0]) * k) / n,
          y = a[1] + ((b[1] - a[1]) * k) / n;
        for (let by = Math.floor((y - half) / B); by <= Math.floor((y + half) / B); by++)
          for (let bx = Math.floor((x - half) / B); bx <= Math.floor((x + half) / B); bx++) out.add(by * nx + bx);
      }
    }
  }
  return out;
}

export function renderRegion(x0, y0, x1, y1) {
  useStyle(st.M.style);
  st.mipDirty = true;
  if (st.M.kind === 'world') {
    updateMountDepth();
    // la hauteur d'une montagne dépend de ses voisines : on redessine un peu plus large
    if (st.M.relief !== 'plat') {
      const g = Math.round(64 / st.CS);
      x0 -= g;
      y0 -= g;
      x1 += g;
      y1 += g;
    }
  }
  const W = st.M.w,
    H = st.M.h;
  x0 = Math.max(0, x0);
  y0 = Math.max(0, y0);
  x1 = Math.min(W - 1, x1);
  y1 = Math.min(H - 1, y1);
  if (x1 < x0 || y1 < y0) return;
  st.oc.save();
  st.oc.setTransform(st.K, 0, 0, st.K, 0, 0);
  st.oc.beginPath();
  st.oc.rect(x0 * st.CS, y0 * st.CS, (x1 - x0 + 1) * st.CS, (y1 - y0 + 1) * st.CS);
  st.oc.clip();
  if (st.M.kind === 'world') {
    updateTiny();
    st.oc.imageSmoothingEnabled = true;
    st.oc.imageSmoothingQuality = 'high';
    st.oc.drawImage(tiny, 0, 0, W * st.CS, H * st.CS);
    if ('filter' in st.oc) {
      st.oc.filter = `blur(${(st.CS * st.K * 0.4).toFixed(1)}px)`;
      st.oc.drawImage(tiny, 0, 0, W * st.CS, H * st.CS);
      st.oc.filter = 'none';
    }
    if (!opt.hide.royaumes && updateRealmTint()) {
      st.oc.save();
      st.oc.imageSmoothingEnabled = true;
      if ('filter' in st.oc) st.oc.filter = `blur(${(st.CS * st.K * 0.45).toFixed(1)}px)`;
      st.oc.drawImage(realmTint, 0, 0, W * st.CS, H * st.CS);
      st.oc.filter = 'none';
      st.oc.restore();
    }
    if (st.M.shade !== false) {
      updateShade();
      st.oc.save();
      st.oc.imageSmoothingEnabled = true;
      if ('filter' in st.oc) st.oc.filter = `blur(${(st.CS * st.K * 0.7).toFixed(1)}px)`;
      st.oc.globalAlpha = RS.s.shade;
      st.oc.drawImage(shadeC, 0, 0, W * st.CS, H * st.CS);
      st.oc.globalAlpha = 1;
      st.oc.filter = 'none';
      st.oc.restore();
    }
    coast(st.oc, x0 - 1, y0 - 1, x1, y1);
    autoBorders(st.oc);
    if (st.CS >= 16) {
      const rb = riverBlocks(st.CS, W + 2);
      for (let y = Math.max(0, y0 - 1); y <= Math.min(H - 1, y1 + 1); y++)
        for (let x = Math.max(0, x0 - 1); x <= Math.min(W - 1, x1 + 1); x++) {
          const ch = st.M.cells[y * W + x];
          if (TREES.includes(ch) && rb.has(y * (W + 2) + x)) continue;
          wDecor(st.oc, ch, x, y);
        }
    } else {
      const ds = st.M.dscale || 1,
        f = Math.max(1, Math.round((16 * ds) / st.CS)),
        C = st.M.cells,
        nbx = Math.ceil(W / f) + 2,
        rb = riverBlocks(f * st.CS, nbx);
      for (
        let by = Math.max(0, Math.floor(y0 / f) - 1);
        by <= Math.min(Math.ceil(H / f) - 1, Math.floor(y1 / f) + 1);
        by++
      )
        for (
          let bx = Math.max(0, Math.floor(x0 / f) - 1);
          bx <= Math.min(Math.ceil(W / f) - 1, Math.floor(x1 / f) + 1);
          bx++
        ) {
          let wc = 0,
            n = 0,
            ch = null;
          for (let dy = 0; dy < f; dy++)
            for (let dx = 0; dx < f; dx++) {
              const x = bx * f + dx,
                y = by * f + dy;
              if (x >= W || y >= H) continue;
              const v = C[y * W + x];
              n++;
              if (isW(v)) wc++;
              if (ch === null || (dx === f - 1 && dy === f - 1)) ch = v;
            }
          if (!n) continue;
          if (!isW(ch) && wc * 2 >= n) continue;
          if (isW(ch) && wc * 2 < n) continue;
          if (TREES.includes(ch) && rb.has(by * nbx + bx)) continue;
          if (ds !== 1) {
            st.oc.save();
            st.oc.scale((f * st.CS) / 16, (f * st.CS) / 16);
            wDecor(st.oc, ch, bx, by);
            st.oc.restore();
          } else wDecor(st.oc, ch, bx, by);
        }
    }
  } else {
    const C = st.M.cells,
      D = st.M.dist;
    for (let y = y0; y <= y1; y++) for (let x = x0; x <= x1; x++) cCell(st.oc, C[y * W + x], x, y);
    st.oc.strokeStyle = '#4b7a8c';
    st.oc.lineWidth = 1.2;
    st.oc.beginPath();
    for (let y = y0; y <= y1; y++)
      for (let x = x0; x <= x1; x++) {
        if (C[y * W + x] !== 'e') continue;
        const X = x * st.CS,
          Y = y * st.CS;
        if (y > 0 && C[(y - 1) * W + x] !== 'e') {
          st.oc.moveTo(X, Y);
          st.oc.lineTo(X + st.CS, Y);
        }
        if (y < H - 1 && C[(y + 1) * W + x] !== 'e') {
          st.oc.moveTo(X, Y + st.CS);
          st.oc.lineTo(X + st.CS, Y + st.CS);
        }
        if (x > 0 && C[y * W + x - 1] !== 'e') {
          st.oc.moveTo(X, Y);
          st.oc.lineTo(X, Y + st.CS);
        }
        if (x < W - 1 && C[y * W + x + 1] !== 'e') {
          st.oc.moveTo(X + st.CS, Y);
          st.oc.lineTo(X + st.CS, Y + st.CS);
        }
      }
    st.oc.stroke();
    for (let y = y0; y <= y1; y++)
      for (let x = x0; x <= x1; x++) {
        const d = D[y * W + x];
        if (d === '0' || opt.hide.quartiers) continue;
        const X = x * st.CS,
          Y = y * st.CS,
          col = DIST[d].c;
        st.oc.globalAlpha = 0.24;
        st.oc.fillStyle = col;
        st.oc.fillRect(X, Y, st.CS, st.CS);
        st.oc.globalAlpha = 0.9;
        st.oc.strokeStyle = col;
        st.oc.lineWidth = 1.6;
        st.oc.setLineDash([4, 3]);
        st.oc.beginPath();
        const nb = (xx, yy) => (xx < 0 || yy < 0 || xx >= W || yy >= H ? '0' : D[yy * W + xx]);
        if (nb(x, y - 1) !== d) {
          st.oc.moveTo(X, Y + 0.8);
          st.oc.lineTo(X + st.CS, Y + 0.8);
        }
        if (nb(x, y + 1) !== d) {
          st.oc.moveTo(X, Y + st.CS - 0.8);
          st.oc.lineTo(X + st.CS, Y + st.CS - 0.8);
        }
        if (nb(x - 1, y) !== d) {
          st.oc.moveTo(X + 0.8, Y);
          st.oc.lineTo(X + 0.8, Y + st.CS);
        }
        if (nb(x + 1, y) !== d) {
          st.oc.moveTo(X + st.CS - 0.8, Y);
          st.oc.lineTo(X + st.CS - 0.8, Y + st.CS);
        }
        st.oc.stroke();
        st.oc.setLineDash([]);
        st.oc.globalAlpha = 1;
      }
  }
  renderDeco(st.oc, x0, y0, x1, y1);
  st.oc.restore();
}

export function renderDeco(c, x0, y0, x1, y1) {
  if (!st.M.deco || !st.M.deco.length || opt.hide.details) return;
  const X0 = x0 * st.CS - 14,
    Y0 = y0 * st.CS - 14,
    X1 = (x1 + 1) * st.CS + 14,
    Y1 = (y1 + 1) * st.CS + 14;
  const L = st.M.deco
    .filter((d) => d[1] > X0 && d[1] < X1 && d[2] > Y0 && d[2] < Y1)
    .sort((a, b) => a[2] - b[2]);
  for (const d of L) drawDeco(c, d);
}

export function heightField() {
  const W = st.M.w,
    H = st.M.h,
    C = st.M.cells,
    dw = distFrom(isW),
    f = 16 / st.CS,
    h = new Float32Array(W * H);
  for (let i = 0; i < W * H; i++) {
    if (isW(C[i])) {
      h[i] = -1;
      continue;
    }
    h[i] = Math.min(dw[i] / f, 10) * 0.35 + (HT[C[i]] || 0) + hh(i, 0, 91) * 0.08;
  }
  const o = new Float32Array(W * H);
  for (let y = 0; y < H; y++)
    for (let x = 0; x < W; x++) {
      let s = 0,
        n = 0;
      for (let dy = -1; dy <= 1; dy++)
        for (let dx = -1; dx <= 1; dx++) {
          const nx = x + dx,
            ny = y + dy;
          if (nx < 0 || ny < 0 || nx >= W || ny >= H) continue;
          s += h[ny * W + nx];
          n++;
        }
      o[y * W + x] = s / n;
    }
  return boxSmooth(o, W, H);
}

/** Second lissage 3×3 : adoucit les marches entre cases (ombrage moins « taché »). */
function boxSmooth(h: Float32Array, W: number, H: number) {
  const o = new Float32Array(W * H);
  for (let y = 0; y < H; y++)
    for (let x = 0; x < W; x++) {
      let s = 0,
        n = 0;
      for (let dy = -1; dy <= 1; dy++)
        for (let dx = -1; dx <= 1; dx++) {
          const nx = x + dx,
            ny = y + dy;
          if (nx < 0 || ny < 0 || nx >= W || ny >= H) continue;
          s += h[ny * W + nx];
          n++;
        }
      o[y * W + x] = s / n;
    }
  return o;
}

export const shadeC = document.createElement('canvas'),
  shc = shadeC.getContext('2d');

export function updateShade() {
  const W = st.M.w,
    H = st.M.h;
  shadeC.width = W;
  shadeC.height = H;
  const id = shc.createImageData(W, H),
    d = id.data,
    h = heightField(),
    f = 16 / st.CS,
    C = st.M.cells;
  for (let y = 1; y < H - 1; y++)
    for (let x = 1; x < W - 1; x++) {
      const i = y * W + x;
      if (isW(C[i])) continue;
      const v = (h[i - W - 1] - h[i + W + 1]) * (1.6 / f),
        k = i * 4;
      if (v > 0) {
        d[k] = 255;
        d[k + 1] = 248;
        d[k + 2] = 228;
        d[k + 3] = Math.min(150, v * 55);
      } else {
        d[k] = 45;
        d[k + 1] = 32;
        d[k + 2] = 22;
        d[k + 3] = Math.min(170, -v * 70);
      }
    }
  shc.putImageData(id, 0, 0);
}

export const realmTint = document.createElement('canvas'),
  rtc = realmTint.getContext('2d');

export function updateRealmTint() {
  const W = st.M.w,
    H = st.M.h;
  realmTint.width = W;
  realmTint.height = H;
  if (!st.M.realm) return false;
  const id = rtc.createImageData(W, H),
    d = id.data,
    R = st.M.realm,
    C = st.M.cells,
    cols = {};
  for (const r of st.M.realms || []) cols[r.c] = rgb(r.col);
  let any = false;
  for (let y = 0; y < H; y++)
    for (let x = 0; x < W; x++) {
      const i = y * W + x,
        c = R[i];
      if (c === '0' || isW(C[i]) || !cols[c]) continue;
      any = true;
      let edge = false;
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
        if (R[j] !== c && !isW(C[j])) {
          edge = true;
          break;
        }
      }
      const k = i * 4,
        col = cols[c];
      d[k] = col[0];
      d[k + 1] = col[1];
      d[k + 2] = col[2];
      d[k + 3] = edge ? RS.s.realm[1] : RS.s.realm[0];
    }
  rtc.putImageData(id, 0, 0);
  return any;
}
