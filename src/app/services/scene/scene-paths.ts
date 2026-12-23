/**
 * scene-paths
 * Les tracés de la carte, couche par couche : rivières, routes, rues, murailles…
 */
import { appState } from '../../core/state.js';
import { openMarshesToRivers } from '../../drawing/marshes/marshes.js';
import { drawPath, PATH_PASS_COUNT } from '../../drawing/paths.drawing.js';
import { cachedRiverShape } from '../../drawing/rivers/river-shape.js';
import { ROAD_MARKS } from '../../drawing/road-marks.js';
import { decorBlockSize } from '../../drawing/terrain-decor.js';
import { groundOutsideBridges } from '../../drawing/world-bridges/road-under-bridges.js';
import { toolOptions } from '../../models/editor.model.js';
import type { MapPath } from '../../models/map.model.js';
import { PATH_LAYER } from '../../models/path.model.js';
import { drawWaterLayer } from '../water-layer.service.js';

/** L'eau des marais rejoint les rivières dessinées : à faire entre leur contour et leur eau. */
function joinMarshesToRivers(c: CanvasRenderingContext2D, paths: MapPath[]) {
  const courses = paths
    .filter(({ t: type, taper, pts: points }) => type === 'riviere' && taper !== false && points?.length > 1)
    .map((river) => cachedRiverShape(river, river.w || 1));
  openMarshesToRivers(c, courses, decorBlockSize() * appState.cellSize);
}

/** Dessine un tracé ; une route ou un sentier seulement sur le sol `ground`, pour ne pas passer aussi sous les ponts. */
function drawPathOnGround(
  c: CanvasRenderingContext2D,
  path: MapPath,
  kind: string,
  pass: number,
  ground: Path2D | null,
) {
  if (!ground || !(path.t in ROAD_MARKS)) return drawPath(c, path, kind, pass);
  c.save();
  c.clip(ground, 'evenodd');
  drawPath(c, path, kind, pass);
  c.restore();
}

/** Dessine les tracés d'une même couche, passe par passe : tous les dessous, puis tous les dessus… */
function drawPathLayer(
  c: CanvasRenderingContext2D,
  paths: MapPath[],
  kind: string,
  firstPass: number,
  lastPass: number,
  ground: Path2D | null,
) {
  for (let pass = firstPass; pass <= lastPass; pass++) {
    for (const path of paths) drawPathOnGround(c, path, kind, pass, ground);
    if (pass === 0 && kind === 'world') joinMarshesToRivers(c, paths);
  }
}

/** Couche d'un tracé : les tracés d'une couche passent par-dessus ceux des couches plus basses. */
const layerOf = (path: MapPath): number => PATH_LAYER[path.t] || 0;

/** Range les tracés par couche, de la plus basse à la plus haute. */
function groupPathsByLayer(paths: MapPath[]): MapPath[][] {
  const layers: MapPath[][] = [];
  for (const path of paths.sort((a, b) => layerOf(a) - layerOf(b))) {
    const layer = layers[layers.length - 1];
    if (layer && layerOf(layer[0]) === layerOf(path)) layer.push(path);
    else layers.push([path]);
  }
  return layers;
}

/** Dessine les tracés, couche par couche ; `keepsWaterImage` : à l'écran, l'eau des rivières est gardée en image. */
export function drawPaths(c: CanvasRenderingContext2D, isExport: boolean, paths: MapPath[], keepsWaterImage = true) {
  const map = appState.currentMap,
    { cellSize } = appState;
  const groundUnderRoads = toolOptions.hiddenLayers.lieux
    ? null
    : groundOutsideBridges(map, map.w * cellSize, map.h * cellSize);
  // par couche : tous les dessous (berges, bas-côtés), puis tous les dessus, puis l'eau
  // profonde des rivières, bande par bande, pour des raccords propres
  const drawLayerPaths = (
    context: CanvasRenderingContext2D,
    layerPaths: MapPath[],
    firstPass = 0,
    lastPass = PATH_PASS_COUNT - 1,
  ) => drawPathLayer(context, layerPaths, map.kind, firstPass, lastPass, groundUnderRoads);
  for (const layer of groupPathsByLayer(paths)) {
    // à l'écran, l'eau est gardée en image : la redessiner à chaque fois ferait saccader les gestes
    if (keepsWaterImage && !isExport && !layerOf(layer[0])) drawWaterLayer(c, layer, drawLayerPaths);
    else drawLayerPaths(c, layer);
  }
}
