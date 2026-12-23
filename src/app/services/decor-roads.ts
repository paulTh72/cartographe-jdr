/**
 * decor-roads
 * Où passent les routes et les sentiers de la carte du monde, pour que le décor (arbres, montagnes, repères des
 * biomes) leur laisse la place : le décor est peint sous les routes, qui passeraient sinon sur les arbres.
 * Les champs aussi s'ouvrent sur leur passage : une route longe toujours deux parcelles.
 * Retient aussi les routes du dernier rendu, pour savoir si le décor est à refaire après une modification.
 */
import { appState } from '../core/state.js';
import type { RoadPointsIn } from '../drawing/biomes/biome-landmarks.js';
import { smoothPts } from '../drawing/paths.drawing.js';
import { BLOCK_UNITS, FieldRoad } from '../drawing/world-fields/field-roads.js';
import { changedAround, wholeMap } from './terrain-changes.js';
import type { CellBox } from './world-decor.js';

/** Les tracés de terre que le décor évite. */
const ROAD_TYPES = ['route', 'chemin'];
/** Largeur laissée libre entre les champs pour un tracé d'épaisseur 1, en pixels de la carte : la route et son herbe. */
const FIELD_GAP_WIDTHS: Record<string, number> = { route: 6.2, chemin: 4.2 };
/** Écart entre deux points relevés le long d'une route, en unités de dessin : plus petit qu'un tronc de baobab. */
const POINT_SPACING = 2;
/** Vide gardé entre le milieu d'une route et un dessin, en unités de dessin : la demi-largeur d'une route. */
const ROAD_CLEARANCE = 2;

/** Les routes peintes avec chaque terrain : le canevas de l'écran, et celui d'un export. */
const paintedRoads = new WeakMap<HTMLCanvasElement, string>();

const currentRoads = () =>
  appState.currentMap.paths.filter(({ t: type, pts: points }) => ROAD_TYPES.includes(type) && points?.length > 1);

/** Des points serrés le long de la ligne, telle qu'elle est dessinée (virages arrondis). */
function pointsAlong(line: number[][], unitsPerPixel: number): number[][] {
  const corners: number[][] = smoothPts(line).map(([x, y]) => [x * unitsPerPixel, y * unitsPerPixel]),
    points = [corners[0]];
  for (let i = 1; i < corners.length; i++) {
    const [startX, startY] = corners[i - 1],
      [endX, endY] = corners[i],
      steps = Math.max(1, Math.ceil(Math.hypot(endX - startX, endY - startY) / POINT_SPACING));
    for (let step = 1; step <= steps; step++)
      points.push([startX + ((endX - startX) * step) / steps, startY + ((endY - startY) * step) / steps]);
  }
  return points;
}

/** Relève les routes de la carte ouverte, dont un bloc de décor fait `blockSize` pixels ; dit ensuite lesquelles touchent un rectangle. */
export function readRoadPoints(blockSize: number): RoadPointsIn {
  const pointsByBlock = new Map<string, number[][]>(),
    blockOf = (position: number) => Math.floor(position / BLOCK_UNITS);
  for (const { pts: line } of currentRoads())
    for (const point of pointsAlong(line, BLOCK_UNITS / blockSize)) {
      const key = `${blockOf(point[0])},${blockOf(point[1])}`,
        blockPoints = pointsByBlock.get(key);
      if (blockPoints) blockPoints.push(point);
      else pointsByBlock.set(key, [point]);
    }
  return (box) => {
    const left = box.left - ROAD_CLEARANCE,
      right = box.right + ROAD_CLEARANCE,
      top = box.top - ROAD_CLEARANCE,
      bottom = box.bottom + ROAD_CLEARANCE,
      found: number[][] = [];
    for (let blockY = blockOf(top); blockY <= blockOf(bottom); blockY++)
      for (let blockX = blockOf(left); blockX <= blockOf(right); blockX++)
        for (const point of pointsByBlock.get(`${blockX},${blockY}`) ?? [])
          if (point[0] >= left && point[0] <= right && point[1] >= top && point[1] <= bottom) found.push(point);
    return found;
  };
}

/** Les routes de la carte ouverte telles que les champs les voient ; un bloc de décor fait `blockSize` pixels. */
export function readFieldRoads(blockSize: number): FieldRoad[] {
  const unitsPerPixel = BLOCK_UNITS / blockSize;
  return currentRoads().map(({ t: type, pts: line, w: thickness }) => ({
    points: smoothPts(line).map(([x, y]: number[]) => ({ x: x * unitsPerPixel, y: y * unitsPerPixel })),
    gapWidth: FIELD_GAP_WIDTHS[type] * (thickness || 1) * unitsPerPixel,
  }));
}

/** Toutes les routes, en un texte : il change dès qu'une route est ajoutée, déplacée, élargie ou effacée. */
const roadsAsText = () =>
  JSON.stringify(currentRoads().map(({ t: type, pts: points, w: thickness }) => [type, points, thickness]));

/** À appeler quand le terrain vient d'être repeint partout où il le fallait : son décor évite les routes actuelles. */
export function rememberPaintedRoads() {
  paintedRoads.set(appState.terrainCanvas, roadsAsText());
}

/** Une route telle que la note `roadsAsText` : son type, ses points, son épaisseur. */
type RoadNote = [string, number[][], number?];

/** Cases où le décor est à refaire parce qu'une route a changé depuis qu'il a été peint ; null si aucune n'a changé. */
export function terrainAroundChangedRoads(): CellBox | null {
  const painted = paintedRoads.get(appState.terrainCanvas),
    current = roadsAsText();
  if (painted === current) return null;
  if (painted === undefined) return wholeMap();
  return changedAround<RoadNote>(JSON.parse(painted), JSON.parse(current), ([, points]) => points);
}
