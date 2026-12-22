/**
 * city-streets-automation.service
 * Génération automatique de l'étape « Rues et rempart » d'un plan de ville existant, une partie à la fois ou en entier.
 *
 * Les étapes du générateur de villes travaillent sur un brouillon (city-draft), puis ce qu'elles ont ajouté est posé
 * sur la carte avec sa marque. Étapes : lire la carte, effacer ce qu'on refait, le contour et l'enceinte, les rues,
 * les places, les portes et les tours, les ponts, puis ôter les maisons automatiques qui gênent.
 * Ce qui dépend des rues (places, portes, ponts) est refait avec elles s'il existait déjà.
 */
import { appState } from '../../core/state.js';
import { distToPolyline, newUniqueId, round1 } from '../../core/utils/math.util.js';
import {
  CITY_MARKS,
  CITY_STREET_PARTS,
  type CityStreetPart,
  NO_SQUARE,
  STREET_PATHS,
  WALL_PATHS,
} from '../../models/city-automation.model.js';
import { toolOptions } from '../../models/editor.model.js';
import type { MapData, MapItem, MapPath } from '../../models/map.model.js';
import { toast } from '../../shared/toast.service.js';
import { placeGatesAndTowers } from '../generators/city/city-buildings.js';
import { cutStreetsAtCliff } from '../generators/city/city-cliff-streets.js';
import { stampPlaza } from '../generators/city/city-main-plaza.js';
import { furnishPlaza } from '../generators/city/city-plaza.js';
import { cutStreetsAtSquares } from '../generators/city/city-square-streets.js';
import { addSquares } from '../generators/city/city-squares.js';
import { growSideStreets } from '../generators/city/city-street-network.js';
import { buildRamparts, chooseMainAxes, shapeOutline, traceStreets } from '../generators/city/city-streets.js';
import { breachesFrom, breakWalls } from '../generators/city/city-wall-variety.js';
import {
  type CityDraft,
  copyMapIntoDraft,
  followTracedWall,
  groundRadiusOf,
  hasCentralPlaza,
  startCityDraft,
} from './city-draft.js';
import { clearAutomaticPart, hasAutomaticPart } from './clear-street-parts.js';
import { placeMissingBridges } from './street-bridges.js';
import { piecesClearOfObstacles, removeBuildingsInTheWay } from './street-obstacles.js';

/** Une nouvelle enceinte passe au moins à cette distance des rues secondaires déjà tracées. */
const WALL_DISTANCE_FROM_STREETS = 26;
/** Au-delà de cette part du rayon de la ville, une rue sort de la ville : l'enceinte ne l'entoure pas. */
const MAX_SURROUNDED_SHARE = 1.4;
/** Marge que le générateur garde autour d'une place : on la retire pour ne compter que la place elle-même. */
const SQUARE_WALL_MARGIN = 16;
/** Il faut au moins ce nombre de points pour faire une rue ou un mur. */
const SHORTEST_PATH_POINTS = 2;

/** Génère ces parties sur la carte ouverte. Renvoie faux si rien n'a changé. */
export function generateStreetParts(requested: CityStreetPart[]): boolean {
  const { cityMap, draft, parts } = prepare(requested);
  if (!parts.size) {
    toast('Votre enceinte tracée à la main est gardée : effacez-la pour en construire une autre');
    return false;
  }
  for (const part of parts) clearAutomaticPart(cityMap, part);
  copyMapIntoDraft(draft, cityMap);
  const { c } = draft;
  if (!c.axes.length) chooseMainAxes(c);
  shapeCity(draft, requested.includes('wall'));
  const wall = parts.has('wall') ? buildWall(draft) : [];
  if (parts.has('streets')) traceNewStreets(draft);
  if (parts.has('squares')) placeSquares(draft);
  if (parts.has('wall')) finishWall(draft, wall);
  markNewItems(c.items, CITY_MARKS.wall);
  if (parts.has('bridges')) placeMissingBridges(draft, cityMap);
  markNewItems(c.items, CITY_MARKS.bridge);
  mergeDraft(draft, cityMap, parts);
  return true;
}

/** Efface ces parties automatiques de la carte ouverte. Renvoie faux s'il n'y avait rien à effacer. */
export function clearStreetParts(parts: CityStreetPart[]): boolean {
  const cityMap: MapData = appState.currentMap,
    cleared = parts.filter((part) => clearAutomaticPart(cityMap, part));
  // plus rien d'automatique : la prochaine génération choisira de nouveau son centre
  if (!CITY_STREET_PARTS.some((part) => hasAutomaticPart(cityMap, part))) delete cityMap.cityCenter;
  if (!cleared.length) toast("Rien d'automatique à effacer ici");
  return cleared.length > 0;
}

/** Lit la carte, et complète les parties demandées par celles qui dépendent des rues et existent déjà. */
function prepare(requested: CityStreetPart[]) {
  const cityMap: MapData = appState.currentMap,
    draft = startCityDraft(cityMap),
    parts = new Set(requested);
  if (parts.has('streets')) for (const part of CITY_STREET_PARTS) if (hasAutomaticPart(cityMap, part)) parts.add(part);
  // refaire les rues garde la sorte d'enceinte déjà construite
  const wall = cityMap.paths.find((path) => path.auto === CITY_MARKS.wall);
  if (wall && !requested.includes('wall'))
    draft.c.profile = { ...draft.c.profile, walls: wall.t === 'palissade' ? 'palisade' : 'rampart' };
  if (draft.handmadeWalls.length) parts.delete('wall');
  return { cityMap, draft, parts };
}

/** Le contour de la ville : celui de l'enceinte déjà tracée, ou un nouveau qui entoure les rues existantes. */
function shapeCity(draft: CityDraft, wantsNewWall: boolean) {
  const { c } = draft,
    keepsWall = draft.tracedWallRadius && (!wantsNewWall || draft.handmadeWalls.length > 0);
  shapeOutline(c);
  if (keepsWall) followTracedWall(draft);
  else surroundStreetsAndSquares(c);
  c.insideWalls = (x, y, margin = 0) =>
    Math.hypot(x - c.centerX, y - c.centerY) < c.wallRadius(c.angleFromCenter(x, y)) - margin;
}

/** Le milieu de chaque case de place. */
const squarePoints = ({ squareCells, W }: CityDraft['c']) =>
  [...squareCells].map((cell) => [
    ((cell % W) + 0.5) * appState.cellSize,
    (Math.floor(cell / W) + 0.5) * appState.cellSize,
  ]);

/** Écarte le contour là où une rue secondaire ou une place déjà tracée irait plus loin que lui. */
function surroundStreetsAndSquares(c: CityDraft['c']) {
  const outline = c.wallRadius,
    points = [...c.streets.slice(c.axes.length).flatMap((street) => street.pts), ...squarePoints(c)],
    reaches = points
      .map(([x, y]) => ({ angle: c.angleFromCenter(x, y), distance: Math.hypot(x - c.centerX, y - c.centerY) }))
      .filter(({ angle, distance }) => distance < c.radius * MAX_SURROUNDED_SHARE);
  c.wallRadius = (angle) =>
    reaches.reduce(
      (radius, reach) =>
        c.angleDiff(angle, reach.angle) < WALL_DISTANCE_FROM_STREETS / reach.distance
          ? Math.max(radius, reach.distance + WALL_DISTANCE_FROM_STREETS)
          : radius,
      outline(angle),
    );
}

/** Trace l'enceinte dans le brouillon, et la met de côté : les rues et les places ne doivent pas la voir comme un obstacle. */
function buildWall({ c }: CityDraft): MapPath[] {
  buildRamparts(c);
  return c.paths.splice(
    c.paths.findIndex((path) => WALL_PATHS.includes(path.t)),
    1,
  );
}

/** Grandes rues et rues secondaires ; si des rues pavées sont déjà tracées à la main, seulement des rues autour d'elles. */
function traceNewStreets(draft: CityDraft) {
  const { c } = draft,
    existingCount = c.streets.length;
  if (existingCount) {
    growSideStreets(c, c.streets);
    for (const street of c.streets.slice(existingCount)) c.paths.push({ id: newUniqueId(), ...street });
  } else traceStreets(c);
  cutStreetsAtCliff(c);
  cutStreetsAtSquares(c);
}

/** La grande place au centre, si elle manque, puis les autres places le long des rues. */
function placeSquares(draft: CityDraft) {
  const { c, keptBuildings } = draft,
    { insideWalls, centerX, centerY, radius } = c,
    pavedPoints = squarePoints(c);
  // le générateur ne connaît pas les bâtiments et les places déjà là : on lui dit que leur emplacement est hors de la ville
  c.insideWalls = (x, y, margin = 0) =>
    insideWalls(x, y, margin) &&
    keptBuildings.every(
      (item) => Math.hypot(item.x - x, item.y - y) > groundRadiusOf(item) + margin - SQUARE_WALL_MARGIN,
    ) &&
    pavedPoints.every(([pavedX, pavedY]) => Math.hypot(pavedX - x, pavedY - y) > margin);
  if (!hasCentralPlaza(c)) stampCentralPlaza(draft, { centerX, centerY, radius });
  addSquares(c);
  c.insideWalls = insideWalls;
  markNewItems(c.items, CITY_MARKS.square);
}

/** Pave et aménage la place centrale, sauf si un bâtiment à garder s'y trouve. */
function stampCentralPlaza(draft: CityDraft, spot: { centerX: number; centerY: number; radius: number }) {
  const { c, keptBuildings } = draft,
    cellsBefore = c.cityMap.cells.slice();
  // place ni décalée ni rognée : les grandes rues partent de son centre
  c.organic = false;
  const plaza = stampPlaza(c, c.cityMap, c.rand, spot);
  c.organic = true;
  const isTaken = keptBuildings.some((item) => {
    const reach = groundRadiusOf(item);
    return (
      item.x > plaza.x0 - reach && item.x < plaza.x1 + reach && item.y > plaza.y0 - reach && item.y < plaza.y1 + reach
    );
  });
  if (isTaken) {
    c.cityMap.cells = cellsBefore;
    return;
  }
  c.plaza = plaza;
  furnishPlaza(c, {
    x: (plaza.x0 + plaza.x1) / 2,
    y: (plaza.y0 + plaza.y1) / 2,
    halfWidth: (plaza.x1 - plaza.x0) / 2,
    halfHeight: (plaza.y1 - plaza.y0) / 2,
  });
}

/** Remet l'enceinte, pose ses portes et ses tours, puis l'ouvre au bord de l'eau et aux brèches d'une ruine. */
function finishWall({ c }: CityDraft, wall: MapPath[]) {
  c.paths.push(...wall);
  placeGatesAndTowers(c);
  if (toolOptions.cityWallRuined) c.breaches = breachesFrom([c.rand(), c.rand(), c.rand()]);
  breakWalls(c);
}

/** Marque les éléments que la dernière étape vient de poser. */
function markNewItems(items: MapItem[], mark: string) {
  for (const item of items) item.auto ??= mark;
}

/** Pose sur la carte ce que le brouillon a de nouveau, et ôte les maisons automatiques qui gênent. */
function mergeDraft(draft: CityDraft, cityMap: MapData, parts: Set<CityStreetPart>) {
  const { c, existingStreets } = draft,
    handmadeLines = cityMap.paths.filter((path) => STREET_PATHS.includes(path.t) && !path.auto).map((path) => path.pts),
    handmadeStreets = existingStreets.filter((street) => !street.auto),
    handmadeIds = new Set(handmadeStreets.map((street) => street.id)),
    mainStreets = new Set(c.streets.slice(0, c.axes.length).map((street) => street.pts));
  for (const path of c.paths)
    path.auto = WALL_PATHS.includes(path.t)
      ? CITY_MARKS.wall
      : mainStreets.has(path.pts)
        ? CITY_MARKS.mainStreet
        : CITY_MARKS.street;
  const newPaths = c.paths
    .filter((path) => !handmadeIds.has(path.id) && path.pts.length >= SHORTEST_PATH_POINTS)
    // le brouillon coupe aussi sa copie des rues faites à la main : ces morceaux ne vont pas sur la carte
    .filter((path) => !handmadeLines.some((line) => isPieceOf(path.pts, line)))
    .flatMap((path) => piecesClearOfObstacles(draft, path));
  const replacedIds = new Set(existingStreets.map((street) => street.id));
  cityMap.paths = [
    ...cityMap.paths.filter((path) => handmadeIds.has(path.id) || !replacedIds.has(path.id)),
    ...newPaths,
  ];
  const newSquareCells = parts.has('squares') ? mergeSquareCells(c.cityMap.cells, cityMap) : new Set<number>();
  removeBuildingsInTheWay(cityMap, newPaths, newSquareCells);
  cityMap.objs.push(...c.items);
  cityMap.cityCenter = [round1(c.centerX), round1(c.centerY)];
}

/** Tous les points de ce morceau sont-ils sur cette ligne ? */
const isPieceOf = (piece: number[][], line: number[][]) => piece.every(([x, y]) => distToPolyline(x, y, line) < 1);

/** Pave sur la carte les cases des nouvelles places, et retient le sol qu'il y avait dessous. */
function mergeSquareCells(draftCells: string[], cityMap: MapData): Set<number> {
  const newSquareCells = new Set<number>();
  cityMap.terrainUnderSquares = cityMap.cells.map((soil, cell) => {
    if (draftCells[cell] === soil) return NO_SQUARE;
    newSquareCells.add(cell);
    return soil;
  });
  cityMap.cells = draftCells;
  return newSquareCells;
}
