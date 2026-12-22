/**
 * city-orientation
 * Génération d'une ville : tourner le plan pour que l'eau soit du même côté que sur la carte du monde.
 *
 * Les étapes de la génération posent toujours l'eau à l'est (la rivière coule du nord au sud).
 * Quand la carte du monde dit où est l'eau, on génère la ville sur une carte carrée plus grande,
 * puis on la tourne autour de son centre et on garde le cadre de la carte demandée :
 * la mer, le lac ou la rivière se retrouvent dans la même direction que sur le monde.
 *
 * Deux temps : prepareTurn (avant la carte vide) agrandit la carte de travail,
 * turnTowardWater (à la fin) tourne tout et découpe le cadre final.
 */
import { NO_DISTRICT } from '../../../models/city-automation.model.js';
import { appState } from '../../../core/state.js';
import { round1 } from '../../../core/utils/math.util.js';
import type { CityGen } from './city-context.js';

/** Marges entre la ville et le bord de la carte, en unités de dessin. La marge du haut laisse la place au nom. */
const SIDE_MARGIN = 30;
const TOP_MARGIN = 96;
/** Le centre de la ville est décalé de cette part de la carte, à l'opposé de l'eau, pour laisser la place à l'eau. */
const CENTER_SHIFT_FROM_WATER = 0.05;
/** Hauteur du centre de la ville, en part de la hauteur de la carte (un peu bas, pour laisser la place au nom). */
const CENTER_HEIGHT_SHARE = 0.53;
/** Part de la carte de travail entre le centre de la ville et son bord le plus proche (voir startCityMap). */
const WORK_MAP_CENTER_SHARE = 0.45;
/** Tracés gardés un peu au-delà du bord, en unités de dessin, pour qu'ils sortent bien de la carte. */
const PATH_OVERFLOW = 40;
/** Écart entre le haut de la ville et le nom de la ville, et distance minimale du nom au bord du haut. */
const TITLE_GAP = 44;
const TITLE_MIN_Y = 34;

/** Plan tourné : direction de l'eau, et cadre de la carte finale. */
export interface CityTurn {
  /** Direction de l'eau vue de la ville (angle en radians, 0 = est, π/2 = sud). */
  angle: number;
  /** Taille de la carte finale, en cases. */
  width: number;
  height: number;
  /** Centre de la ville sur la carte finale, en unités de dessin. */
  centerX: number;
  centerY: number;
}

/** Si la direction de l'eau est connue, agrandit la carte de travail pour que le plan tourné couvre tout le cadre final. */
export function prepareTurn(c: CityGen) {
  const angle = c.opts.waterAngle;
  if (angle === undefined || c.water === 'aucune') {
    c.turn = null;
    return;
  }
  const { W, H } = c,
    cellSize = appState.cellSize,
    centerX = (0.5 - CENTER_SHIFT_FROM_WATER * Math.cos(angle)) * W * cellSize,
    centerY = (CENTER_HEIGHT_SHARE - CENTER_SHIFT_FROM_WATER * Math.sin(angle)) * H * cellSize;
  // Coin du cadre final le plus loin du centre : la carte de travail tournée doit encore le couvrir.
  const farthestCorner = Math.max(
    ...[0, W * cellSize].flatMap((x) => [0, H * cellSize].map((y) => Math.hypot(x - centerX, y - centerY))),
  );
  const workSize = Math.ceil(farthestCorner / WORK_MAP_CENTER_SHARE / cellSize) + 2;
  c.turn = { angle, width: W, height: H, centerX, centerY };
  c.W = workSize;
  c.H = workSize;
}

/** Position sur la carte finale d'un point de la carte de travail. */
function toFinalMap(c: CityGen, x: number, y: number): [number, number] {
  const { angle, centerX, centerY } = c.turn,
    dx = x - c.centerX,
    dy = y - c.centerY;
  return [centerX + dx * Math.cos(angle) - dy * Math.sin(angle), centerY + dx * Math.sin(angle) + dy * Math.cos(angle)];
}

/** Position sur la carte de travail d'un point de la carte finale. */
function toWorkMap(c: CityGen, x: number, y: number): [number, number] {
  const { angle, centerX, centerY } = c.turn,
    dx = x - centerX,
    dy = y - centerY;
  return [
    c.centerX + dx * Math.cos(angle) + dy * Math.sin(angle),
    c.centerY - dx * Math.sin(angle) + dy * Math.cos(angle),
  ];
}

/** Ce point est-il trop près du bord de la carte (finale, si le plan est tourné) pour que la ville s'y étende ? */
export function isNearMapEdge(c: CityGen, x: number, y: number): boolean {
  let width = c.widthPx,
    height = c.heightPx;
  if (c.turn) {
    [x, y] = toFinalMap(c, x, y);
    width = c.turn.width * appState.cellSize;
    height = c.turn.height * appState.cellSize;
  }
  return x < SIDE_MARGIN || x > width - SIDE_MARGIN || y < TOP_MARGIN || y > height - SIDE_MARGIN;
}

/** Tourne le plan vers l'eau et le découpe au cadre final : cases, éléments, tracés, décor, puis le nom en haut. */
export function turnTowardWater(c: CityGen) {
  resampleCells(c);
  turnItems(c);
  placeTitleOnTop(c);
  c.cityMap.objs = c.cityMap.objs.filter((item) => isInsideFinalMap(c, item.x, item.y));
  turnPaths(c);
  turnDecorations(c);
  turnRelief(c);
}

/** Cases et quartiers de la carte finale, lus sur la carte de travail tournée. */
function resampleCells(c: CityGen) {
  const { cityMap } = c,
    { width, height } = c.turn,
    cellSize = appState.cellSize,
    cells: string[] = [],
    districts: string[] = [],
    automaticDistricts: string[] = [];
  for (let y = 0; y < height; y++)
    for (let x = 0; x < width; x++) {
      const [workX, workY] = toWorkMap(c, (x + 0.5) * cellSize, (y + 0.5) * cellSize),
        column = Math.min(c.W - 1, Math.max(0, Math.floor(workX / cellSize))),
        row = Math.min(c.H - 1, Math.max(0, Math.floor(workY / cellSize)));
      cells.push(cityMap.cells[row * c.W + column]);
      districts.push(cityMap.dist[row * c.W + column]);
      automaticDistricts.push(cityMap.automaticDistricts?.[row * c.W + column] ?? NO_DISTRICT);
    }
  Object.assign(cityMap, { w: width, h: height, cells, dist: districts, automaticDistricts });
}

/** Le point est-il dans le cadre final, avec une marge (positive : au-delà du bord) ? */
function isInsideFinalMap(c: CityGen, x: number, y: number, margin = 0): boolean {
  const width = c.turn.width * appState.cellSize,
    height = c.turn.height * appState.cellSize;
  return x >= -margin && y >= -margin && x <= width + margin && y <= height + margin;
}

/** Éléments tournés avec le plan ; les textes restent droits. */
function turnItems(c: CityGen) {
  const { angle } = c.turn;
  for (const item of c.cityMap.objs) {
    [item.x, item.y] = toFinalMap(c, item.x, item.y).map(round1);
    if (item.t !== 'text') item.r = Math.round(((item.r || 0) + angle) * 1000) / 1000;
  }
}

/** Tracés tournés, sans les morceaux qui sortent loin du cadre (les routes partent jusqu'au bord de la carte de travail). */
function turnPaths(c: CityGen) {
  const { cityMap } = c;
  for (const path of cityMap.paths) {
    const points = path.pts.map(([x, y]) => toFinalMap(c, x, y).map(round1));
    const isInside = points.map(([x, y]) => isInsideFinalMap(c, x, y, PATH_OVERFLOW));
    const first = isInside.indexOf(true),
      last = isInside.lastIndexOf(true);
    // On garde un point de plus de chaque côté, pour que le tracé touche le bord.
    path.pts = first < 0 ? [] : points.slice(Math.max(0, first - 1), Math.min(points.length, last + 2));
  }
  cityMap.paths = cityMap.paths.filter((path) => path.pts.length > 1);
}

/** Le relief tourné avec le plan (ses lignes peuvent dépasser du cadre : le dessin s'arrête au bord). */
function turnRelief(c: CityGen) {
  const relief = c.cityMap.cityRelief;
  if (!relief) return;
  relief.line = relief.line.map(([x, y]) => toFinalMap(c, x, y).map(round1));
  if (relief.low) relief.low = toFinalMap(c, relief.low[0], relief.low[1]).map(round1);
}

/** Roseaux, rochers et herbes tournés avec le plan, sans ceux qui tombent hors du cadre. */
function turnDecorations(c: CityGen) {
  const { cityMap } = c;
  if (!cityMap.deco) return;
  for (const decoration of cityMap.deco) {
    const [x, y] = toFinalMap(c, decoration[1], decoration[2]);
    decoration[1] = round1(x);
    decoration[2] = round1(y);
  }
  cityMap.deco = cityMap.deco.filter((decoration) => isInsideFinalMap(c, decoration[1], decoration[2]));
}

/** Le nom de la ville, au-dessus de la ville sur la carte finale (il a tourné avec le plan). */
function placeTitleOnTop(c: CityGen) {
  const { radius, wallRadius } = c,
    { angle, centerX, centerY } = c.turn,
    title = c.cityMap.objs.find((item) => item.t === 'text' && item.font === 'titre');
  if (!title) return;
  // Direction, sur la carte de travail, de ce qui se retrouve en haut de la carte finale.
  const upOnWorkMap = -Math.PI / 2 - angle;
  title.x = round1(centerX);
  title.y = round1(Math.max(TITLE_MIN_Y, centerY - Math.max(wallRadius(upOnWorkMap), radius) - TITLE_GAP));
}
