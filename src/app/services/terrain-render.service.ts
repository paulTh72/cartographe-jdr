/**
 * terrain-render.service
 * Rendu hors-écran du terrain (couleurs, ombrage, royaumes, côtes, décor).
 */
import { includeWholeGardens } from '../drawing/city-gardens/city-gardens.js';
import { realmLines, tracePath } from './contour.service.js';
import { activeMapStyle, useStyle } from '../core/render-style.js';
import { drawBorderMark } from '../drawing/border-marks.js';
import { paintCoast } from '../drawing/coast/coast-painter.js';
import { appState } from '../core/state.js';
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
import { rememberPaintedMap, restoreKeptTerrain } from './kept-terrains.js';
import { rememberPaintedRoads, terrainAroundChangedRoads } from './decor-roads.js';
import { growBox, unionOfBoxes, wholeMap } from './terrain-changes.js';
import { MEADOW, paintGroundColors } from './terrain-ground.js';
import { forgetTerrainMipmaps, refreshTerrainMipmaps } from './terrain-mipmaps.js';
import { paintShade, smoothedHeights } from './terrain-shade.js';
import { type CellBox, includeChangedLandmarks, paintWorldDecor, readDecorBlocks } from './world-decor.js';
import { paintRealmTint } from './realm-tint.js';
import { withTerrainUnderUnknownLands } from './unknown-lands/known-terrain.js';
import { repaintUnknownLands } from './unknown-lands/unknown-lands-layer.service.js';
import { toolOptions } from '../models/editor.model.js';
import { paintPaintedWash } from '../drawing/painted-wash/painted-wash.js';
import { meadowWetness } from '../drawing/meadow/meadow-wetness.js';
import { MeadowColoring, readMeadowTones } from '../drawing/meadow/meadow-tones.js';
import { paintMeadowDabs } from '../drawing/meadow/meadow-dabs.js';
import { paintCanvasWeave } from '../drawing/meadow/canvas-weave.js';

/** Le sol et l'ombrage sont flous : on les calcule jusqu'à ce nombre de cases autour de la partie repeinte. */
const BLURRED_CELLS_MARGIN = 6;

export function setupTerrainCanvas() {
  appState.terrainScale = Math.min(
    2,
    4096 / (Math.max(appState.currentMap.w, appState.currentMap.h) * appState.cellSize),
  );
  appState.terrainCanvas.width = Math.round(appState.currentMap.w * appState.cellSize * appState.terrainScale);
  appState.terrainCanvas.height = Math.round(appState.currentMap.h * appState.cellSize * appState.terrainScale);
  if (!reopenKeptTerrain()) renderRegion(0, 0, appState.currentMap.w - 1, appState.currentMap.h - 1);
}

/** Repose le terrain gardé d'une carte déjà ouverte, et y repeint ce qui a changé. Faux s'il n'a pas été gardé. */
function reopenKeptTerrain(): boolean {
  const changed = restoreKeptTerrain();
  if (changed === undefined) return false;
  const { currentMap } = appState;
  useStyle(currentMap.style);
  forgetTerrainMipmaps();
  if (currentMap.kind === 'world') {
    // les montagnes, les repères et la banquise en mémoire sont peut-être ceux d'une autre carte
    updateMountainDepth();
    includeChangedLandmarks(readDecorBlocks(), wholeMap());
    rememberPaintedRoads();
    repaintUnknownLands(0, 0, currentMap.w - 1, currentMap.h - 1);
  }
  if (changed) renderRegion(changed.x0, changed.y0, changed.x1, changed.y1);
  return true;
}

/**
 * Frontières automatiques des styles sans couleur de royaume : pointillés blancs de Brigandine, points ou hachures
 * des styles à l'encre. Elles suivent les royaumes peints, tant qu'aucune frontière n'a été tracée.
 */
function autoBorders(c) {
  const { dottedBorders, borderMark } = activeMapStyle.current;
  if (
    !(dottedBorders || borderMark) ||
    toolOptions.hiddenLayers.royaumes ||
    !appState.currentMap.realm ||
    appState.currentMap.paths.some((p) => p.t === 'frontiere')
  )
    return;
  const lines = realmLines();
  if (!lines.length) return;
  if (borderMark) {
    for (const { pts } of lines) drawBorderMark(c, pts, borderMark, 1);
    return;
  }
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

/** Peint le terrain sur les cases de x0, y0 à x1, y1, et plus loin si un repère y a changé ; renvoie les cases changées. */
export function renderRegion(x0: number, y0: number, x1: number, y1: number): CellBox | null {
  useStyle(appState.currentMap.style);
  // les grandes vagues prennent la couleur de la mer peinte sous elles
  forgetWaveTones();
  // les herbes du bord de l'eau suivent les rivières, qui ont pu bouger
  forgetGrassRiverBlocks();
  // l'eau des rivières se fond dans la couleur de la mer peinte devant leur embouchure
  forgetRiverShoreWater();
  if (appState.currentMap.kind === 'world') {
    updateMountainDepth();
    // la hauteur d'une montagne dépend de ses voisines, et les traits de la mer gravée partent loin des côtes :
    // on redessine un peu plus large
    if (appState.currentMap.relief !== 'plat' || activeMapStyle.current.coast.engravedSea) {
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
  // une rosace est centrée sur sa place : dès que la place change, on la redessine en entier ; un jardin aussi
  if (appState.currentMap.kind === 'city')
    ({ x0, y0, x1, y1 } = includeWholeGardens(includeWholeRosettes({ x0, y0, x1, y1 })));
  x0 = Math.max(0, x0);
  y0 = Math.max(0, y0);
  x1 = Math.min(W - 1, x1);
  y1 = Math.min(H - 1, y1);
  if (x1 < x0 || y1 < y0) return null;
  const isWholeMap = x0 === 0 && y0 === 0 && x1 === W - 1 && y1 === H - 1;
  if (isWholeMap) rememberPaintedRoads();
  withTerrainUnderUnknownLands(() => paintTerrainBox({ x0, y0, x1, y1 }, decorBlocks));
  if (isWholeMap) forgetTerrainMipmaps();
  else refreshTerrainMipmaps({ x0, y0, x1, y1 });
  if (isWholeMap) rememberPaintedMap();
  return repaintUnknownLands(x0, y0, x1, y1);
}

/** Peint le terrain de la carte ouverte sur les cases de `box`. */
function paintTerrainBox({ x0, y0, x1, y1 }: CellBox, decorBlocks: ReturnType<typeof readDecorBlocks> | null) {
  const W = appState.currentMap.w,
    H = appState.currentMap.h,
    nearbyCells = growBox({ x0, y0, x1, y1 }, BLURRED_CELLS_MARGIN);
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
    const ground = paintGroundColors(meadow, nearbyCells);
    appState.terrainCtx.imageSmoothingEnabled = true;
    appState.terrainCtx.imageSmoothingQuality = 'high';
    appState.terrainCtx.drawImage(ground, 0, 0, W * appState.cellSize, H * appState.cellSize);
    if ('filter' in appState.terrainCtx) {
      appState.terrainCtx.filter = `blur(${(appState.cellSize * appState.terrainScale * 0.4).toFixed(1)}px)`;
      appState.terrainCtx.drawImage(ground, 0, 0, W * appState.cellSize, H * appState.cellSize);
      appState.terrainCtx.filter = 'none';
    }
    if (meadow) paintMeadowTexture(meadow, [x0, y0, x1, y1]);
    const realmTint = toolOptions.hiddenLayers.royaumes ? null : paintRealmTint(nearbyCells);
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
      paintPaintedWash(appState.terrainCtx, smoothedHeights(wholeMap()), paintedWashBox(x0, y0, x1, y1));
    } else if (appState.currentMap.shade !== false) {
      const shade = paintShade(nearbyCells);
      appState.terrainCtx.save();
      appState.terrainCtx.imageSmoothingEnabled = true;
      if ('filter' in appState.terrainCtx)
        appState.terrainCtx.filter = `blur(${(appState.cellSize * appState.terrainScale * 0.7).toFixed(1)}px)`;
      appState.terrainCtx.globalAlpha = activeMapStyle.current.shade;
      appState.terrainCtx.drawImage(shade, 0, 0, W * appState.cellSize, H * appState.cellSize);
      appState.terrainCtx.globalAlpha = 1;
      appState.terrainCtx.filter = 'none';
      appState.terrainCtx.restore();
    }
    paintCoast(appState.terrainCtx, y0 * appState.cellSize, (y1 + 1) * appState.cellSize);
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

/** Touches de pinceau puis grain de toile sur les prairies en dégradé (DnD peint). */
function paintMeadowTexture(meadow: MeadowColoring, cellBox: number[]) {
  const isMeadow = (terrain: string) => MEADOW.includes(terrain);
  paintMeadowDabs(appState.terrainCtx, isMeadow, meadow.wetness, meadow.tones, cellBox);
  paintCanvasWeave(appState.terrainCtx, isMeadow, cellBox);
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
