/**
 * map-scene
 * Dessin de la carte entière, à l'écran ou pour une image exportée. Dans l'ordre : le sol et le papier, les tracés,
 * les icônes, les noms, les annotations, le brouillard, la grille, puis le cadre et l'usure du papier.
 */
import { activeMapStyle, useStyle } from '../../core/render-style.js';
import { appState } from '../../core/state.js';
import { assetDefinition, iconScale } from '../../drawing/assets.js';
import { drawShips, paperGrain } from '../../drawing/brigandine-extras.drawing.js';
import { drawCliffStairs } from '../../drawing/city-relief/stairs.js';
import { drawRhumbLines } from '../../drawing/coast/rhumb-lines.js';
import { drawFogZonePreview } from '../../drawing/fog/fog-zone-preview.js';
import { layOutPlaceLabels } from '../../drawing/labels/place-label-layout.js';
import { drawLayout, fillHatching, paperNight, paperOld } from '../../drawing/layout.drawing.js';
import { isNameShown } from '../../drawing/name-groups.js';
import { drawNotes } from '../../drawing/notes.drawing.js';
import { drawLabel, drawText } from '../../drawing/text.drawing.js';
import { drawWornPaper } from '../../drawing/worn-paper/worn-paper.js';
import { toolOptions } from '../../models/editor.model.js';
import { currentMapLayout } from '../../models/layout.model.js';
import { visPath } from '../editing/item-picking.service.js';
import { drawFog } from '../fog/fog-layer.service.js';
import { orderIconsForDrawing } from '../icon-order.service.js';
import { drawPartyCourse, drawPartyPawn } from '../party/party-layer.service.js';
import { drawZones } from '../region.service.js';
import { terrainMipmapFor } from '../terrain-mipmaps.js';
import {
  drawUnknownLands,
  hasUnknownLands,
  isItemOnParchment,
  pathsOnParchment,
  unknownLandsOutline,
} from '../unknown-lands/unknown-lands-layer.service.js';
import { drawGesturePreview, drawNotePreview } from './gesture-preview.js';
import { drawIcons, portTownOf, type VisibilityTest } from './scene-icons.js';
import { drawPaths } from './scene-paths.js';

/** Pas de la grille affichée, en unités de carte. */
const GRID_STEP = 16;
/** Place gardée autour d'un nom pour décider s'il se voit à l'écran. */
const LABEL_MARGIN = 90;

/** Bords assombris (parchemin roussi) des styles qui le demandent. */
export function vignette(c, Wu, Hu) {
  const V = activeMapStyle.current.vignette,
    sz = Math.min(Wu, Hu) * V.size;
  const band = (x0, y0, x1, y1, rx, ry, rw, rh) => {
    const g = c.createLinearGradient(x0, y0, x1, y1);
    g.addColorStop(0, V.col + '.55)');
    g.addColorStop(0.35, V.col + '.22)');
    g.addColorStop(1, V.col + '0)');
    c.fillStyle = g;
    c.fillRect(rx, ry, rw, rh);
  };
  band(0, 0, sz, 0, 0, 0, sz, Hu);
  band(Wu, 0, Wu - sz, 0, Wu - sz, 0, sz, Hu);
  band(0, 0, 0, sz, 0, 0, Wu, sz);
  band(0, Hu, 0, Hu - sz, 0, Hu - sz, Wu, sz);
  // liseré brûlé
  c.strokeStyle = V.col + '.7)';
  c.lineWidth = Math.max(2, sz * 0.06);
  c.strokeRect(0, 0, Wu, Hu);
}

/**
 * Dessine toute la carte : le papier et le sol, ce qui est posé dessus, puis le cadre et l'usure du papier.
 * `isExport` : pour une image ou une impression, pas pour l'écran. `visibleBox` [x0, y0, x1, y1] : la partie montrée.
 */
export function drawScene(c: CanvasRenderingContext2D, isExport: boolean, visibleBox?: number[]) {
  const map = appState.currentMap,
    width = map.w * appState.cellSize,
    height = map.h * appState.cellSize;
  useStyle(map.style);
  drawGround(c, isExport, width, height);
  c.save();
  c.beginPath();
  c.rect(0, 0, width, height);
  c.clip();
  const isVisible: VisibilityTest = ({ x, y }, radius) =>
    !visibleBox ||
    (x + radius > visibleBox[0] &&
      x - radius < visibleBox[2] &&
      y + radius > visibleBox[1] &&
      y - radius < visibleBox[3]);
  drawMapContent(c, isExport, isVisible);
  drawNames(c, isExport, isVisible);
  drawPartyPawn(c, isExport);
  drawNotes(c, isExport);
  drawNotePreview(c);
  if (!isExport) drawZones(c);
  drawFog(c, isExport);
  drawFogZonePreview(c);
  if (toolOptions.showGrid && !isExport) drawGrid(c, width, height);
  c.restore();
  paperOld(c, width, height);
  drawLayout(c, width, height);
  // en dernier : les plis et les taches passent aussi sur le cadre et le cartouche, imprimés sur la même feuille
  drawWornPaper(c, width, height, currentMapLayout(), map.style || 'aquarelle', map.id, map.objs);
}

/** L'ombre de la feuille, le terrain, et les effets de papier du style. */
function drawGround(c: CanvasRenderingContext2D, isExport: boolean, width: number, height: number) {
  const isWorld = appState.currentMap.kind === 'world',
    style = activeMapStyle.current;
  if (!isExport) {
    c.fillStyle = 'rgba(0,0,0,.4)';
    c.fillRect(5, 7, width, height);
  }
  c.imageSmoothingEnabled = true;
  const screenScale = (appState.viewport.s * appState.pixelRatio) / appState.terrainScale;
  c.drawImage(isExport ? appState.terrainCanvas : terrainMipmapFor(screenScale), 0, 0, width, height);
  if (!toolOptions.hiddenLayers.lieux) drawRhumbLines(c);
  paperNight(c, width, height);
  if (style.vignette) vignette(c, width, height);
  if (style.grain && isWorld) paperGrain(c, width, height);
  if (style.ships && isWorld && !toolOptions.hiddenLayers.lieux) drawShips(c, 1);
  fillHatching(c, width, height);
}

/** Les tracés, les icônes, les terres inconnues et le trajet du groupe. */
function drawMapContent(c: CanvasRenderingContext2D, isExport: boolean, isVisible: VisibilityTest) {
  const map = appState.currentMap,
    paths = map.paths.filter(visPath),
    drawnOnParchment = pathsOnParchment(paths),
    items = orderIconsForDrawing(map.objs, (item) => portTownOf(item, map.kind)),
    hasParchment = hasUnknownLands();
  drawPaths(c, isExport, paths);
  // les escaliers descendent la falaise par-dessus les chemins qui y mènent
  drawCliffStairs(c, map);
  if (!hasParchment) drawGesturePreview(c);
  drawIcons(
    c,
    isExport,
    items.filter((item) => !isItemOnParchment(item)),
    isVisible,
  );
  drawUnknownLands(c);
  // ce qu'on a posé exprès sur les terres inconnues passe par-dessus le parchemin
  if (drawnOnParchment.size) {
    c.save();
    c.clip(unknownLandsOutline());
    drawPaths(c, isExport, [...drawnOnParchment], false);
    c.restore();
  }
  drawIcons(c, isExport, items.filter(isItemOnParchment), isVisible);
  if (hasParchment) drawGesturePreview(c);
  drawPartyCourse(c, isExport);
}

/** Les noms des lieux, puis les textes posés sur la carte. */
function drawNames(c: CanvasRenderingContext2D, isExport: boolean, isVisible: VisibilityTest) {
  const { kind, objs } = appState.currentMap,
    { lieux: hidesPlaces, textes: hidesTexts } = toolOptions.hiddenLayers;
  if (!hidesPlaces) {
    // les noms se rangent sur toute la carte, pas seulement à l'écran : ils ne bougent pas quand on la fait glisser
    for (const [place, position] of layOutPlaceLabels(c, kind, isExport, !hidesTexts)) {
      const definition = assetDefinition(place.t),
        scale = iconScale(place, definition, isExport);
      if (isVisible(position, definition.r * scale + LABEL_MARGIN))
        drawLabel(c, place, definition, kind, scale, isExport, position);
    }
  }
  if (!hidesTexts) for (const item of objs) if (item.t === 'text' && isNameShown(item)) drawText(c, item);
}

/** La grille, d'un trait toujours aussi fin à l'écran. */
function drawGrid(c: CanvasRenderingContext2D, width: number, height: number) {
  c.strokeStyle = 'rgba(40,30,20,.2)';
  c.lineWidth = 1 / appState.viewport.s;
  c.beginPath();
  for (let x = 0; x <= width; x += GRID_STEP) {
    c.moveTo(x, 0);
    c.lineTo(x, height);
  }
  for (let y = 0; y <= height; y += GRID_STEP) {
    c.moveTo(0, y);
    c.lineTo(width, y);
  }
  c.stroke();
}

/** Dessine à l'écran, ou dans une image de même échelle, la partie de la carte que `context` montre. */
export function drawVisibleScene(context: CanvasRenderingContext2D) {
  const { a: scale, e, f } = context.getTransform(),
    { width, height } = context.canvas;
  drawScene(context, false, [-e / scale, -f / scale, (width - e) / scale, (height - f) / scale]);
}
