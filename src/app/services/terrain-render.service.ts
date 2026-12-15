/**
 * terrain-render.service
 * Rendu hors-écran du terrain (couleurs, ombrage, royaumes, côtes, décor).
 */
import { coastLines, realmLines, tracePath } from './contour.service.js';
import { activeMapStyle, useStyle, worldTerrainColor } from '../core/render-style.js';
import { WORLD_TERRAINS } from '../models/terrain.model.js';
import { appState } from '../core/state.js';
import { hexToRgb } from '../core/utils/color.util.js';
import { fractalNoise, randomAt } from '../core/utils/math.util.js';
import { drawDeco } from '../drawing/deco.drawing.js';
import { CORAL_DECORATION, LAGOON_RADIUS, drawCoralLagoon } from '../drawing/coral-cluster.js';
import { forgetWaveTones } from '../drawing/sea-waves/wave-tones.js';
import { drawCityCell, updateMountDepth, drawWorldCellDecor } from '../drawing/terrain-decor.js';
import { forgetGrassRiverBlocks } from '../drawing/grass/grass-placement.js';
import { tundraGroundColor, updateTundraSnowCover } from './tundra-ground.js';
import { toolOptions } from '../models/editor.model.js';
import { DISTRICTS, TERRAIN_HEIGHT, NEIGHBORS_8, SINGLE_SPECIES_FORESTS, isWater } from '../models/terrain.model.js';
import { distanceField } from './editing.service.js';
import { paintPaintedWash } from '../drawing/painted-wash/painted-wash.js';

const tiny = document.createElement('canvas'),
  tc = tiny.getContext('2d');

export function setupTerrainCanvas() {
  appState.terrainScale = Math.min(2, 4096 / (Math.max(appState.currentMap.w, appState.currentMap.h) * appState.cellSize));
  appState.terrainCanvas.width = Math.round(appState.currentMap.w * appState.cellSize * appState.terrainScale);
  appState.terrainCanvas.height = Math.round(appState.currentMap.h * appState.cellSize * appState.terrainScale);
  tiny.width = appState.currentMap.w;
  tiny.height = appState.currentMap.h;
  renderRegion(0, 0, appState.currentMap.w - 1, appState.currentMap.h - 1);
}

/** Couleur RVB d'un terrain du monde dans le style courant. */
function tcol(ch) {
  const t = WORLD_TERRAINS[ch] || WORLD_TERRAINS.o;
  return hexToRgb(worldTerrainColor(ch in WORLD_TERRAINS ? ch : 'o', t.c));
}

/** Terrains qui prennent le dégradé des prairies (la toundra a ses plaques de neige, voir tundra-ground). */
const MEADOW = 'pcs';
/** Terrains qui font verdir les prairies voisines : bois et marais. */
const WOODS_AND_MARSHES = 'fjwt' + SINGLE_SPECIES_FORESTS.join('');

/**
 * Humidité apparente des prairies (0 sec … 1 verdoyant) : proche de l'eau, des forêts
 * et des marais on verdit ; de grandes nappes de bruit varient le reste.
 */
function meadowWetness() {
  const W = appState.currentMap.w,
    H = appState.currentMap.h,
    C = appState.currentMap.cells,
    f = Math.max(1, Math.round(16 / appState.cellSize)),
    d = new Int16Array(W * H).fill(-1),
    q: number[] = [];
  for (let i = 0; i < W * H; i++)
    if (isWater(C[i]) || WOODS_AND_MARSHES.includes(C[i])) {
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
      n = fractalNoise(x / (14 * f), y / (14 * f), 404) - 0.5,
      n2 = fractalNoise(x / (5 * f) + 9, y / (5 * f), 405) - 0.5;
    wet[i] = Math.max(0, Math.min(1, 0.32 + near * 0.6 + n * 1.1 + n2 * 0.35));
  }
  return wet;
}

function updateTiny() {
  const W = appState.currentMap.w,
    H = appState.currentMap.h,
    id = tc.createImageData(W, H),
    d = id.data,
    C = appState.currentMap.cells,
    MD = activeMapStyle.current.meadow,
    wet = MD ? meadowWetness() : null,
    dry = MD ? hexToRgb(MD.dry) : null,
    mid = MD ? hexToRgb(MD.mid) : null,
    lush = MD ? hexToRgb(MD.lush) : null,
    DEEP = { o: tcol('o'), x: tcol('x'), z: tcol('z') },
    // dans les styles à prairies en dégradé, la toundra verte reprend les verts de ces prairies
    TUNDRA_TONES = MD ? [mid, lush, tcol('n')] : [tcol('u'), tcol('p'), tcol('n')];
  updateTundraSnowCover();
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
      if (ch === 'u') col = tundraGroundColor(i, TUNDRA_TONES[0], TUNDRA_TONES[1], TUNDRA_TONES[2]);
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
        for (const [dx, dy] of NEIGHBORS_8) {
          const nx = x + dx,
            ny = y + dy;
          if (nx < 0 || ny < 0 || nx >= W || ny >= H) continue;
          if (!isWater(C[ny * W + nx])) {
            const e = tcol('e');
            col = col.map((v, k) => v + (e[k] - v) * 0.55);
            break;
          }
        }
      }
      const j = (randomAt(x, y, 5) - 0.5) * 9,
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
  if (!activeMapStyle.current.dottedBorders || toolOptions.hiddenLayers.royaumes || !appState.currentMap.realm || appState.currentMap.paths.some((p) => p.t === 'frontiere')) return;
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
const worldColStr = (ch) => worldTerrainColor(ch, WORLD_TERRAINS[ch].c);

export function paintCoast(c, x0, y0, x1, y1) {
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
  const S = activeMapStyle.current.coast;
  if (S.ripples) {
    // lignes d'eau parallèles à la côte, côté mer seulement (la terre est retirée du masque)
    c.save();
    c.beginPath();
    c.rect(-1e4, -1e4, 2e4 + appState.currentMap.w * appState.cellSize, 2e4 + appState.currentMap.h * appState.cellSize);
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

export function terrainMipmapFor(scale) {
  if (scale > 0.55 || appState.pointerGesture) {
    return appState.terrainCanvas;
  }
  if (appState.terrainMipmapsDirty) {
    appState.terrainMipmaps = [];
    appState.terrainMipmapsDirty = false;
  }
  let src = appState.terrainCanvas,
    l = 0,
    s2 = scale;
  while (s2 <= 0.55 && l < 3) {
    if (!appState.terrainMipmaps[l]) {
      const m = document.createElement('canvas');
      m.width = Math.max(1, src.width >> 1);
      m.height = Math.max(1, src.height >> 1);
      const mc = m.getContext('2d');
      mc.imageSmoothingEnabled = true;
      mc.imageSmoothingQuality = 'high';
      mc.drawImage(src, 0, 0, m.width, m.height);
      appState.terrainMipmaps[l] = m;
    }
    src = appState.terrainMipmaps[l];
    l++;
    s2 *= 2;
  }
  return src;
}

/** Terrains couverts d'arbres : pas d'arbre dessiné là où passe une rivière. */
const TREES = 'ftj' + SINGLE_SPECIES_FORESTS.join('');

/**
 * Blocs de décor (de côté B pixels) traversés par une rivière : on n'y dessine pas d'arbres,
 * sinon la rivière les coupe ou les cache à moitié.
 */
function riverBlocks(B: number, nx: number) {
  const out = new Set<number>();
  for (const p of appState.currentMap.paths) {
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
  useStyle(appState.currentMap.style);
  appState.terrainMipmapsDirty = true;
  // les grandes vagues prennent la couleur de la mer peinte sous elles
  forgetWaveTones();
  // les herbes du bord de l'eau suivent les rivières, qui ont pu bouger
  forgetGrassRiverBlocks();
  if (appState.currentMap.kind === 'world') {
    updateMountDepth();
    // la hauteur d'une montagne dépend de ses voisines : on redessine un peu plus large
    if (appState.currentMap.relief !== 'plat') {
      const g = Math.round(64 / appState.cellSize);
      x0 -= g;
      y0 -= g;
      x1 += g;
      y1 += g;
    }
  }
  const W = appState.currentMap.w,
    H = appState.currentMap.h;
  x0 = Math.max(0, x0);
  y0 = Math.max(0, y0);
  x1 = Math.min(W - 1, x1);
  y1 = Math.min(H - 1, y1);
  if (x1 < x0 || y1 < y0) return;
  appState.terrainCtx.save();
  appState.terrainCtx.setTransform(appState.terrainScale, 0, 0, appState.terrainScale, 0, 0);
  appState.terrainCtx.beginPath();
  appState.terrainCtx.rect(x0 * appState.cellSize, y0 * appState.cellSize, (x1 - x0 + 1) * appState.cellSize, (y1 - y0 + 1) * appState.cellSize);
  appState.terrainCtx.clip();
  if (appState.currentMap.kind === 'world') {
    updateTiny();
    appState.terrainCtx.imageSmoothingEnabled = true;
    appState.terrainCtx.imageSmoothingQuality = 'high';
    appState.terrainCtx.drawImage(tiny, 0, 0, W * appState.cellSize, H * appState.cellSize);
    if ('filter' in appState.terrainCtx) {
      appState.terrainCtx.filter = `blur(${(appState.cellSize * appState.terrainScale * 0.4).toFixed(1)}px)`;
      appState.terrainCtx.drawImage(tiny, 0, 0, W * appState.cellSize, H * appState.cellSize);
      appState.terrainCtx.filter = 'none';
    }
    if (!toolOptions.hiddenLayers.royaumes && updateRealmTint()) {
      appState.terrainCtx.save();
      appState.terrainCtx.imageSmoothingEnabled = true;
      if ('filter' in appState.terrainCtx) appState.terrainCtx.filter = `blur(${(appState.cellSize * appState.terrainScale * 0.45).toFixed(1)}px)`;
      appState.terrainCtx.drawImage(realmTint, 0, 0, W * appState.cellSize, H * appState.cellSize);
      appState.terrainCtx.filter = 'none';
      appState.terrainCtx.restore();
    }
    if (appState.currentMap.shade !== false && activeMapStyle.current.paintedWash) {
      paintPaintedWash(appState.terrainCtx, heightField(), paintedWashBox(x0, y0, x1, y1));
    } else if (appState.currentMap.shade !== false) {
      updateShade();
      appState.terrainCtx.save();
      appState.terrainCtx.imageSmoothingEnabled = true;
      if ('filter' in appState.terrainCtx) appState.terrainCtx.filter = `blur(${(appState.cellSize * appState.terrainScale * 0.7).toFixed(1)}px)`;
      appState.terrainCtx.globalAlpha = activeMapStyle.current.shade;
      appState.terrainCtx.drawImage(shadeC, 0, 0, W * appState.cellSize, H * appState.cellSize);
      appState.terrainCtx.globalAlpha = 1;
      appState.terrainCtx.filter = 'none';
      appState.terrainCtx.restore();
    }
    paintCoast(appState.terrainCtx, x0 - 1, y0 - 1, x1, y1);
    autoBorders(appState.terrainCtx);
    if (appState.cellSize >= 16) {
      const rb = riverBlocks(appState.cellSize, W + 2);
      for (let y = Math.max(0, y0 - 1); y <= Math.min(H - 1, y1 + 1); y++)
        for (let x = Math.max(0, x0 - 1); x <= Math.min(W - 1, x1 + 1); x++) {
          const ch = appState.currentMap.cells[y * W + x];
          if (TREES.includes(ch) && rb.has(y * (W + 2) + x)) continue;
          drawWorldCellDecor(appState.terrainCtx, ch, x, y);
        }
    } else {
      const ds = appState.currentMap.dscale || 1,
        f = Math.max(1, Math.round((16 * ds) / appState.cellSize)),
        C = appState.currentMap.cells,
        nbx = Math.ceil(W / f) + 2,
        rb = riverBlocks(f * appState.cellSize, nbx);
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
              if (isWater(v)) wc++;
              if (ch === null || (dx === f - 1 && dy === f - 1)) ch = v;
            }
          if (!n) continue;
          if (!isWater(ch) && wc * 2 >= n) continue;
          if (isWater(ch) && wc * 2 < n) continue;
          if (TREES.includes(ch) && rb.has(by * nbx + bx)) continue;
          if (ds !== 1) {
            appState.terrainCtx.save();
            appState.terrainCtx.scale((f * appState.cellSize) / 16, (f * appState.cellSize) / 16);
            drawWorldCellDecor(appState.terrainCtx, ch, bx, by);
            appState.terrainCtx.restore();
          } else drawWorldCellDecor(appState.terrainCtx, ch, bx, by);
        }
    }
  } else {
    const C = appState.currentMap.cells,
      D = appState.currentMap.dist;
    for (let y = y0; y <= y1; y++) for (let x = x0; x <= x1; x++) drawCityCell(appState.terrainCtx, C[y * W + x], x, y);
    appState.terrainCtx.strokeStyle = '#4b7a8c';
    appState.terrainCtx.lineWidth = 1.2;
    appState.terrainCtx.beginPath();
    for (let y = y0; y <= y1; y++)
      for (let x = x0; x <= x1; x++) {
        if (C[y * W + x] !== 'e') continue;
        const X = x * appState.cellSize,
          Y = y * appState.cellSize;
        if (y > 0 && C[(y - 1) * W + x] !== 'e') {
          appState.terrainCtx.moveTo(X, Y);
          appState.terrainCtx.lineTo(X + appState.cellSize, Y);
        }
        if (y < H - 1 && C[(y + 1) * W + x] !== 'e') {
          appState.terrainCtx.moveTo(X, Y + appState.cellSize);
          appState.terrainCtx.lineTo(X + appState.cellSize, Y + appState.cellSize);
        }
        if (x > 0 && C[y * W + x - 1] !== 'e') {
          appState.terrainCtx.moveTo(X, Y);
          appState.terrainCtx.lineTo(X, Y + appState.cellSize);
        }
        if (x < W - 1 && C[y * W + x + 1] !== 'e') {
          appState.terrainCtx.moveTo(X + appState.cellSize, Y);
          appState.terrainCtx.lineTo(X + appState.cellSize, Y + appState.cellSize);
        }
      }
    appState.terrainCtx.stroke();
    for (let y = y0; y <= y1; y++)
      for (let x = x0; x <= x1; x++) {
        const d = D[y * W + x];
        if (d === '0' || toolOptions.hiddenLayers.quartiers) continue;
        const X = x * appState.cellSize,
          Y = y * appState.cellSize,
          col = DISTRICTS[d].c;
        appState.terrainCtx.globalAlpha = 0.24;
        appState.terrainCtx.fillStyle = col;
        appState.terrainCtx.fillRect(X, Y, appState.cellSize, appState.cellSize);
        appState.terrainCtx.globalAlpha = 0.9;
        appState.terrainCtx.strokeStyle = col;
        appState.terrainCtx.lineWidth = 1.6;
        appState.terrainCtx.setLineDash([4, 3]);
        appState.terrainCtx.beginPath();
        const nb = (xx, yy) => (xx < 0 || yy < 0 || xx >= W || yy >= H ? '0' : D[yy * W + xx]);
        if (nb(x, y - 1) !== d) {
          appState.terrainCtx.moveTo(X, Y + 0.8);
          appState.terrainCtx.lineTo(X + appState.cellSize, Y + 0.8);
        }
        if (nb(x, y + 1) !== d) {
          appState.terrainCtx.moveTo(X, Y + appState.cellSize - 0.8);
          appState.terrainCtx.lineTo(X + appState.cellSize, Y + appState.cellSize - 0.8);
        }
        if (nb(x - 1, y) !== d) {
          appState.terrainCtx.moveTo(X + 0.8, Y);
          appState.terrainCtx.lineTo(X + 0.8, Y + appState.cellSize);
        }
        if (nb(x + 1, y) !== d) {
          appState.terrainCtx.moveTo(X + appState.cellSize - 0.8, Y);
          appState.terrainCtx.lineTo(X + appState.cellSize - 0.8, Y + appState.cellSize);
        }
        appState.terrainCtx.stroke();
        appState.terrainCtx.setLineDash([]);
        appState.terrainCtx.globalAlpha = 1;
      }
  }
  renderDeco(appState.terrainCtx, x0, y0, x1, y1);
  appState.terrainCtx.restore();
}

function renderDeco(c, x0, y0, x1, y1) {
  if (!appState.currentMap.deco || !appState.currentMap.deco.length || toolOptions.hiddenLayers.details) return;
  const X0 = x0 * appState.cellSize - 14,
    Y0 = y0 * appState.cellSize - 14,
    X1 = (x1 + 1) * appState.cellSize + 14,
    Y1 = (y1 + 1) * appState.cellSize + 14;
  const L = appState.currentMap.deco
    .filter((d) => d[1] > X0 && d[1] < X1 && d[2] > Y0 && d[2] < Y1)
    .sort((a, b) => a[2] - b[2]);
  drawCoralLagoon(c, coralClustersNear(x0, y0, x1, y1));
  for (const d of L) drawDeco(c, d);
}

/** Plus grande taille d'un détail (curseur « Taille » au maximum, avec sa petite variation). */
const LARGEST_DECORATION_SIZE = 3;

/** Amas de coraux dont le lagon touche les cases de x0, y0 à x1, y1 : [x, y, taille]. */
function coralClustersNear(x0: number, y0: number, x1: number, y1: number): [number, number, number][] {
  const margin = LAGOON_RADIUS * LARGEST_DECORATION_SIZE,
    left = x0 * appState.cellSize - margin,
    top = y0 * appState.cellSize - margin,
    right = (x1 + 1) * appState.cellSize + margin,
    bottom = (y1 + 1) * appState.cellSize + margin;
  return appState.currentMap.deco
    .filter((d) => d[0] === CORAL_DECORATION && d[1] > left && d[1] < right && d[2] > top && d[2] < bottom)
    .map((d): [number, number, number] => [d[1], d[2], d[3]]);
}

function heightField() {
  const W = appState.currentMap.w,
    H = appState.currentMap.h,
    C = appState.currentMap.cells,
    dw = distanceField(isWater),
    f = 16 / appState.cellSize,
    h = new Float32Array(W * H);
  for (let i = 0; i < W * H; i++) {
    if (isWater(C[i])) {
      h[i] = -1;
      continue;
    }
    h[i] = Math.min(dw[i] / f, 10) * 0.35 + (TERRAIN_HEIGHT[C[i]] || 0) + randomAt(i, 0, 91) * 0.08;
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

/** Les touches du lavis peint débordent de leur case : on peint un peu au-delà de la zone redessinée. */
const PAINTED_WASH_MARGIN = 40;

/** Rectangle à peindre au lavis (unités de carte) pour les cases de x0, y0 à x1, y1. */
function paintedWashBox(x0: number, y0: number, x1: number, y1: number) {
  const size = appState.cellSize;
  return [
    x0 * size - PAINTED_WASH_MARGIN,
    y0 * size - PAINTED_WASH_MARGIN,
    (x1 + 1) * size + PAINTED_WASH_MARGIN,
    (y1 + 1) * size + PAINTED_WASH_MARGIN,
  ];
}

const shadeC = document.createElement('canvas'),
  shc = shadeC.getContext('2d');

function updateShade() {
  const W = appState.currentMap.w,
    H = appState.currentMap.h;
  shadeC.width = W;
  shadeC.height = H;
  const id = shc.createImageData(W, H),
    d = id.data,
    h = heightField(),
    f = 16 / appState.cellSize,
    C = appState.currentMap.cells;
  for (let y = 1; y < H - 1; y++)
    for (let x = 1; x < W - 1; x++) {
      const i = y * W + x;
      if (isWater(C[i])) continue;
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

const realmTint = document.createElement('canvas'),
  rtc = realmTint.getContext('2d');

function updateRealmTint() {
  const W = appState.currentMap.w,
    H = appState.currentMap.h;
  realmTint.width = W;
  realmTint.height = H;
  if (!appState.currentMap.realm) return false;
  const id = rtc.createImageData(W, H),
    d = id.data,
    R = appState.currentMap.realm,
    C = appState.currentMap.cells,
    cols = {};
  for (const r of appState.currentMap.realms || []) cols[r.c] = hexToRgb(r.col);
  let any = false;
  for (let y = 0; y < H; y++)
    for (let x = 0; x < W; x++) {
      const i = y * W + x,
        c = R[i];
      if (c === '0' || isWater(C[i]) || !cols[c]) continue;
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
        if (R[j] !== c && !isWater(C[j])) {
          edge = true;
          break;
        }
      }
      const k = i * 4,
        col = cols[c];
      d[k] = col[0];
      d[k + 1] = col[1];
      d[k + 2] = col[2];
      d[k + 3] = edge ? activeMapStyle.current.realm[1] : activeMapStyle.current.realm[0];
    }
  rtc.putImageData(id, 0, 0);
  return any;
}
