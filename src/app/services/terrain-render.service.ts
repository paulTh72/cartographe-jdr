/**
 * terrain-render.service
 * Rendu hors-écran du terrain (couleurs, ombrage, royaumes, côtes, décor).
 */
import { coastLines, realmLines, tracePath } from './contour.service.js';
import { activeMapStyle, useStyle, worldTerrainColor } from '../core/render-style.js';
import { WORLD_TERRAINS } from '../models/terrain.model.js';
import { appState } from '../core/state.js';
import { hexToRgb } from '../core/utils/color.util.js';
import { randomAt } from '../core/utils/math.util.js';
import { decorationReach, drawDeco } from '../drawing/deco.drawing.js';
import type { PlacedDecoration } from '../models/deco.model.js';
import { CORAL_DECORATION, LAGOON_RADIUS, drawCoralLagoon } from '../drawing/coral-cluster.js';
import { forgetWaveTones } from '../drawing/sea-waves/wave-tones.js';
import { paintCityGround } from '../drawing/city-ground/city-ground.js';
import { includeWholeRosettes } from '../drawing/city-ground/city-pavings.js';
import { paintCityDistricts } from '../drawing/city-ground/city-district-wash.js';
import { paintCityRelief } from '../drawing/city-relief/city-relief.js';
import { updateMountainDepth } from '../drawing/mountains/mountain-depth.js';
import { forgetGrassRiverBlocks } from '../drawing/grass/grass-placement.js';
import { forgetRiverShoreWater } from '../drawing/rivers/river-mouth-fade.js';
import { seaUnderPackIce } from './pack-ice-ground.js';
import { biomeGroundPainter, marshGroundPainter } from './biome-ground.js';
import { BiomeLetter, isModeledBiome } from '../drawing/biomes/biome-models.js';
import { rememberPaintedRoads, terrainAroundChangedRoads } from './decor-roads.js';
import { unionOfBoxes } from './terrain-changes.js';
import { type CellBox, includeChangedLandmarks, paintWorldDecor, readDecorBlocks } from './world-decor.js';
import { paintRealmTint } from './realm-tint.js';
import { withTerrainUnderUnknownLands } from './unknown-lands/known-terrain.js';
import { repaintUnknownLands } from './unknown-lands/unknown-lands-layer.service.js';
import { tundraGroundColor, updateTundraSnowCover } from './tundra-ground.js';
import { toolOptions } from '../models/editor.model.js';
import { type MarshLetter, TERRAIN_HEIGHT, NEIGHBORS_8, isMarsh, isWater } from '../models/terrain.model.js';
import { distanceField } from './editing.service.js';
import { paintPaintedWash } from '../drawing/painted-wash/painted-wash.js';
import { meadowWetness } from '../drawing/meadow/meadow-wetness.js';
import { MeadowColoring, mixMeadowTone, readMeadowTones } from '../drawing/meadow/meadow-tones.js';
import { paintMeadowDabs } from '../drawing/meadow/meadow-dabs.js';
import { paintCanvasWeave } from '../drawing/meadow/canvas-weave.js';

const tiny = document.createElement('canvas'),
  tc = tiny.getContext('2d');

export function setupTerrainCanvas() {
  appState.terrainScale = Math.min(
    2,
    4096 / (Math.max(appState.currentMap.w, appState.currentMap.h) * appState.cellSize),
  );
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
const MEADOW = 'pc';
/** Peint une case par pixel dans `tiny`. `meadow` : humidité et tons des prairies en dégradé (DnD peint). */
function updateTiny(meadow: MeadowColoring | null) {
  const W = appState.currentMap.w,
    H = appState.currentMap.h,
    id = tc.createImageData(W, H),
    d = id.data,
    // sous la banquise, on voit la mer qui l'entoure
    C = seaUnderPackIce(appState.currentMap.cells, W),
    DEEP = { o: tcol('o'), x: tcol('x'), z: tcol('z') },
    // dans les styles à prairies en dégradé, la toundra verte reprend les verts de ces prairies
    TUNDRA_TONES = meadow ? [meadow.tones.mid, meadow.tones.lush, tcol('n')] : [tcol('u'), tcol('p'), tcol('n')];
  const biomeGrounds = new Map<BiomeLetter | MarshLetter, (cellX: number, cellY: number) => number[]>();
  updateTundraSnowCover();
  for (let y = 0; y < H; y++)
    for (let x = 0; x < W; x++) {
      const i = y * W + x,
        ch = C[i];
      // sous les champs, le sol est celui de la prairie : les parcelles apportent la couleur
      let col = tcol(ch === 'c' ? 'p' : ch);
      if (meadow && MEADOW.includes(ch)) {
        // dégradé sec → verdoyant selon l'eau et le relief (voir meadow-wetness)
        col = mixMeadowTone(meadow.tones, meadow.wetness[i]);
      }
      if (isModeledBiome(ch)) {
        if (!biomeGrounds.has(ch)) biomeGrounds.set(ch, biomeGroundPainter(ch));
        col = biomeGrounds.get(ch)(x, y);
      }
      if (isMarsh(ch)) {
        if (!biomeGrounds.has(ch)) biomeGrounds.set(ch, marshGroundPainter(ch));
        col = biomeGrounds.get(ch)(x, y);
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
  if (
    !activeMapStyle.current.dottedBorders ||
    toolOptions.hiddenLayers.royaumes ||
    !appState.currentMap.realm ||
    appState.currentMap.paths.some((p) => p.t === 'frontiere')
  )
    return;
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
    c.rect(
      -1e4,
      -1e4,
      2e4 + appState.currentMap.w * appState.cellSize,
      2e4 + appState.currentMap.h * appState.cellSize,
    );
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

/** Gestes qui déplacent la vue sans toucher au terrain. */
const VIEW_GESTURES = ['pan', 'pinch'];

/** Le terrain peint, réduit d'avance pour l'échelle `scale` ; entier pendant un geste qui peut le repeindre. */
export function terrainMipmapFor(scale: number): HTMLCanvasElement {
  const gesture = appState.pointerGesture;
  if (scale > 0.55 || (gesture && !VIEW_GESTURES.includes(gesture.type))) {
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

/**
 * Repeint le terrain sur les cases de `changed`, et autour des routes qui ont changé depuis la dernière fois.
 * Renvoie faux, sans rien peindre, s'il n'y a rien à refaire.
 */
export function repaintTerrain(changed: CellBox | null): boolean {
  const isWorld = appState.currentMap.kind === 'world',
    box = isWorld ? unionOfBoxes(changed, terrainAroundChangedRoads()) : changed;
  if (!box) return false;
  renderRegion(box.x0, box.y0, box.x1, box.y1);
  if (isWorld) rememberPaintedRoads();
  return true;
}

export function renderRegion(x0, y0, x1, y1) {
  useStyle(appState.currentMap.style);
  appState.terrainMipmapsDirty = true;
  // les grandes vagues prennent la couleur de la mer peinte sous elles
  forgetWaveTones();
  // les herbes du bord de l'eau suivent les rivières, qui ont pu bouger
  forgetGrassRiverBlocks();
  // l'eau des rivières se fond dans la couleur de la mer peinte devant leur embouchure
  forgetRiverShoreWater();
  if (appState.currentMap.kind === 'world') {
    updateMountainDepth();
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
    H = appState.currentMap.h,
    decorBlocks = appState.currentMap.kind === 'world' ? readDecorBlocks() : null;
  if (decorBlocks) ({ x0, y0, x1, y1 } = includeChangedLandmarks(decorBlocks, { x0, y0, x1, y1 }));
  // une rosace est centrée sur sa place : dès que la place change, on la redessine en entier
  if (appState.currentMap.kind === 'city') ({ x0, y0, x1, y1 } = includeWholeRosettes({ x0, y0, x1, y1 }));
  x0 = Math.max(0, x0);
  y0 = Math.max(0, y0);
  x1 = Math.min(W - 1, x1);
  y1 = Math.min(H - 1, y1);
  if (x1 < x0 || y1 < y0) return;
  if (x0 === 0 && y0 === 0 && x1 === W - 1 && y1 === H - 1) rememberPaintedRoads();
  withTerrainUnderUnknownLands(() => paintTerrainBox({ x0, y0, x1, y1 }, decorBlocks));
  repaintUnknownLands(x0, y0, x1, y1);
}

/** Peint le terrain de la carte ouverte sur les cases de `box`. */
function paintTerrainBox({ x0, y0, x1, y1 }: CellBox, decorBlocks: ReturnType<typeof readDecorBlocks> | null) {
  const W = appState.currentMap.w,
    H = appState.currentMap.h;
  appState.terrainCtx.save();
  appState.terrainCtx.setTransform(appState.terrainScale, 0, 0, appState.terrainScale, 0, 0);
  appState.terrainCtx.beginPath();
  appState.terrainCtx.rect(
    x0 * appState.cellSize,
    y0 * appState.cellSize,
    (x1 - x0 + 1) * appState.cellSize,
    (y1 - y0 + 1) * appState.cellSize,
  );
  appState.terrainCtx.clip();
  if (appState.currentMap.kind === 'world') {
    const styleMeadow = activeMapStyle.current.meadow,
      meadow = styleMeadow ? { wetness: meadowWetness(), tones: readMeadowTones(styleMeadow) } : null;
    updateTiny(meadow);
    appState.terrainCtx.imageSmoothingEnabled = true;
    appState.terrainCtx.imageSmoothingQuality = 'high';
    appState.terrainCtx.drawImage(tiny, 0, 0, W * appState.cellSize, H * appState.cellSize);
    if ('filter' in appState.terrainCtx) {
      appState.terrainCtx.filter = `blur(${(appState.cellSize * appState.terrainScale * 0.4).toFixed(1)}px)`;
      appState.terrainCtx.drawImage(tiny, 0, 0, W * appState.cellSize, H * appState.cellSize);
      appState.terrainCtx.filter = 'none';
    }
    if (meadow) paintMeadowTexture(meadow, [x0, y0, x1, y1]);
    const realmTint = toolOptions.hiddenLayers.royaumes ? null : paintRealmTint();
    if (realmTint) {
      appState.terrainCtx.save();
      appState.terrainCtx.imageSmoothingEnabled = true;
      if ('filter' in appState.terrainCtx)
        appState.terrainCtx.filter = `blur(${(appState.cellSize * appState.terrainScale * 0.45).toFixed(1)}px)`;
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
      if ('filter' in appState.terrainCtx)
        appState.terrainCtx.filter = `blur(${(appState.cellSize * appState.terrainScale * 0.7).toFixed(1)}px)`;
      appState.terrainCtx.globalAlpha = activeMapStyle.current.shade;
      appState.terrainCtx.drawImage(shadeC, 0, 0, W * appState.cellSize, H * appState.cellSize);
      appState.terrainCtx.globalAlpha = 1;
      appState.terrainCtx.filter = 'none';
      appState.terrainCtx.restore();
    }
    paintCoast(appState.terrainCtx, x0 - 1, y0 - 1, x1, y1);
    autoBorders(appState.terrainCtx);
    paintWorldDecor(appState.terrainCtx, decorBlocks, { x0, y0, x1, y1 });
  } else {
    paintCityGround(appState.terrainCtx, x0, y0, x1, y1);
    if (!toolOptions.hiddenLayers.quartiers) paintCityDistricts(appState.terrainCtx);
    paintCityRelief(appState.terrainCtx, x0, y0, x1, y1);
  }
  renderDeco(appState.terrainCtx, x0, y0, x1, y1);
  appState.terrainCtx.restore();
}

/** Dessine les décors qui touchent les cases de x0, y0 à x1, y1, du fond vers l'avant. */
function renderDeco(c: CanvasRenderingContext2D, x0: number, y0: number, x1: number, y1: number) {
  if (!appState.currentMap.deco?.length || toolOptions.hiddenLayers.details) return;
  const left = x0 * appState.cellSize,
    top = y0 * appState.cellSize,
    right = (x1 + 1) * appState.cellSize,
    bottom = (y1 + 1) * appState.cellSize;
  const visibleDecorations = (appState.currentMap.deco as PlacedDecoration[])
    .filter(([type, x, y, size]) => {
      const { side, above, below } = decorationReach(type, size);
      return x + side > left && x - side < right && y + below > top && y - above < bottom;
    })
    .sort((a, b) => a[2] - b[2]);
  drawCoralLagoon(c, coralClustersNear(x0, y0, x1, y1));
  for (const decoration of visibleDecorations) drawDeco(c, decoration);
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

/** Touches de pinceau puis grain de toile sur les prairies en dégradé (DnD peint). */
function paintMeadowTexture(meadow: MeadowColoring, cellBox: number[]) {
  const isMeadow = (terrain: string) => MEADOW.includes(terrain);
  paintMeadowDabs(appState.terrainCtx, isMeadow, meadow.wetness, meadow.tones, cellBox);
  paintCanvasWeave(appState.terrainCtx, isMeadow, cellBox);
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
