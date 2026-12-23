/**
 * city-fill.service
 * Remplissage d'une zone d'un plan de ville, entourée au doigt : un bois, une ferme ou des maisons.
 *
 * Chaque remplissage tire des places au hasard dans la zone et garde celles qui sont libres.
 */
import { TAU } from '../core/constants.js';
import { appState } from '../core/state.js';
import {
  distToPolyline,
  distToSegment,
  randomAt,
  pointInPolygon,
  round1,
  newUniqueId,
} from '../core/utils/math.util.js';
import { assetDefinition } from '../drawing/assets.js';
import { FOOTPATH, STREET_PATHS } from '../models/city-automation.model.js';
import { toolOptions } from '../models/editor.model.js';
import type { MapPath } from '../models/map.model.js';
import { pushUndo, updateUndoButtons } from './history.service.js';
import { requestMapRedraw } from './scene.service.js';
import { markMapModified } from './storage.service.js';
import { renderRegion } from './terrain-render.service.js';
import { toast } from '../shared/toast.service.js';

/** Un bâtiment possible : son type, la place qu'il lui faut (rayon), et sa part parmi les autres. */
interface BuildingChoice {
  type: string;
  radius: number;
  share: number;
}

/** La zone à remplir : son contour, et le rectangle qui la contient. */
interface FillZone {
  outline: number[][];
  left: number;
  top: number;
  right: number;
  bottom: number;
}

/** Demi-largeur de chaque type de tracé : on ne bâtit pas dessus. */
const PATH_HALF_WIDTHS: Record<string, number> = {
  rue: 8.5,
  ruelle: 4.5,
  sente: 2.5,
  rempart: 6,
  palissade: 2,
  riviere: 15,
  quai: 7,
  ponton: 4.5,
};
const DEFAULT_PATH_HALF_WIDTH = 4;
/** Part du rayon d'un élément tenue à l'écart des tracés, et des autres éléments : plus bas, plus serré. */
const PATH_CLEARANCE = 0.72;
const ITEM_CLEARANCE = 0.8;
/** Un bâtiment ne s'aligne pas sur ces tracés. */
const UNALIGNED_PATHS = ['riviere', 'rempart', 'palissade'];

/** Bois : nombre d'essais, part d'arbres (le reste en buissons). */
const WOOD_ATTEMPTS = 600;
const WOOD_TREE_SHARE = 0.85;
/** Ferme : nombre de bâtiments au plus, essais, et part de granges ; puis essais d'arbres et part gardée. */
const MAX_FARM_BUILDINGS = 3;
const FARM_BUILDING_ATTEMPTS = 80;
const FARM_BUILDING_RADIUS = 20;
const FARM_BARN_SHARE = 0.6;
const FARM_TREE_ATTEMPTS = 120;
const FARM_TREE_SHARE = 0.5;
/** Part des champs d'une ferme qui prend l'autre culture. */
const SECOND_CROP_SHARE = 0.15;
/** Quartier : essais de maisons hors des rues, et d'arbres dans un quartier riche. */
const HOUSE_ATTEMPTS = 700;
const GARDEN_TREE_ATTEMPTS = 80;
/** Le long d'une rue : première maison, puis écart entre deux maisons, et recul de la façade. */
const FIRST_HOUSE_DISTANCE = 11;
const HOUSE_SPACING = 21;
const HOUSE_SETBACK = 10;
const MANSION_SETBACK = 18;
const SETBACK_VARIATION = 3;
/** Une maison n'est jamais tout à fait droite : écart d'angle au plus (radians), sur la rue puis ailleurs. */
const STREET_HOUSE_TILT = 0.12;
const HOUSE_TILT = 0.15;

const RICH_BUILDINGS: BuildingChoice[] = [
  { type: 'demeure', radius: 22, share: 0.45 },
  { type: 'maison', radius: 12, share: 0.35 },
  { type: 'maisonL', radius: 15, share: 0.2 },
];
const COMMON_BUILDINGS: BuildingChoice[] = [
  { type: 'maison', radius: 12, share: 0.62 },
  { type: 'maisonL', radius: 15, share: 0.28 },
  { type: 'taverne', radius: 15, share: 0.03 },
  { type: 'forge', radius: 13, share: 0.07 },
];

/** Remplit la zone entourée avec ce qui est choisi dans l'outil, en une étape d'annulation. */
export function fillZone(outline: number[][]) {
  const map = appState.currentMap,
    itemCount = map.objs.length,
    zone = measureZone(outline);
  pushUndo();
  let hasSownFields = false;
  if (toolOptions.cityFillKind === 'bois') plantWood(zone);
  else if (toolOptions.cityFillKind === 'ferme') {
    hasSownFields = sowFields(zone);
    buildFarm(zone);
  } else buildDistrict(zone, toolOptions.cityFillKind === 'riche');
  if (hasSownFields) renderRegion(0, 0, map.w - 1, map.h - 1);
  reportFilling(map.objs.length - itemCount, hasSownFields);
  requestMapRedraw();
}

/** Garde le remplissage et dit ce qui a été ajouté ; si rien n'a changé, retire l'étape d'annulation. */
function reportFilling(addedCount: number, hasSownFields: boolean) {
  if (!addedCount && !hasSownFields) {
    appState.undoStack.pop();
    updateUndoButtons();
    toast('Pas de place libre dans cette zone');
    return;
  }
  markMapModified();
  const plural = addedCount > 1 ? 's' : '';
  toast(`${addedCount} élément${plural} ajouté${plural}${hasSownFields ? ' et champs semés' : ''}`);
}

function measureZone(outline: number[][]): FillZone {
  const columns = outline.map(([x]) => x),
    rows = outline.map(([, y]) => y);
  return {
    outline,
    left: Math.min(...columns),
    top: Math.min(...rows),
    right: Math.max(...columns),
    bottom: Math.max(...rows),
  };
}

/** Tire une place au hasard dans le rectangle de la zone. */
const pickPlace = ({ left, top, right, bottom }: FillZone): [number, number] => [
  left + Math.random() * (right - left),
  top + Math.random() * (bottom - top),
];

/** Y a-t-il la place, ici, pour un élément de ce rayon : dans la zone, hors des tracés et des autres éléments ? */
function isPlaceFree({ outline }: FillZone, x: number, y: number, radius: number): boolean {
  const { cellSize, currentMap: map } = appState;
  if (!pointInPolygon(x, y, outline)) return false;
  if (x < radius || y < radius || x > map.w * cellSize - radius || y > map.h * cellSize - radius) return false;
  const isOnPath = map.paths.some((path) => distToPolyline(x, y, path.pts) < pathReach(path) + radius * PATH_CLEARANCE);
  if (isOnPath) return false;
  return !map.objs.some((item) => {
    const definition = item.t !== 'text' && assetDefinition(item.t);
    if (!definition) return false;
    return Math.hypot(x - item.x, y - item.y) < (definition.r * (item.s || 1) + radius) * ITEM_CLEARANCE;
  });
}

/** Demi-largeur d'un tracé, épaisseur comprise. */
const pathReach = (path: MapPath) => (PATH_HALF_WIDTHS[path.t] || DEFAULT_PATH_HALF_WIDTH) * (path.w || 1);

function addItem(type: string, x: number, y: number, angle: number, scale: number) {
  appState.currentMap.objs.push({
    id: newUniqueId(),
    t: type,
    x: round1(x),
    y: round1(y),
    r: angle,
    s: scale,
    v: Math.random(),
    label: '',
    note: '',
  });
}

/** Un angle au hasard, dans un sens ou dans l'autre, de `tilt` au plus en tout. */
const pickTilt = (tilt: number) => (Math.random() - 0.5) * tilt;

/** Angle du morceau de rue le plus proche, pour y aligner un bâtiment ; au hasard s'il n'y en a pas. */
function angleOfNearestStreet(x: number, y: number): number {
  let shortestDistance = Infinity,
    angle = Math.random() * TAU;
  for (const { pts: points, t: type } of appState.currentMap.paths) {
    if (UNALIGNED_PATHS.includes(type)) continue;
    for (let i = 1; i < points.length; i++) {
      const [startX, startY] = points[i - 1],
        [endX, endY] = points[i],
        distance = distToSegment(x, y, startX, startY, endX, endY);
      if (distance >= shortestDistance) continue;
      shortestDistance = distance;
      angle = Math.atan2(endY - startY, endX - startX);
    }
  }
  return angle;
}

/** Tire un bâtiment, selon la part de chacun. */
function pickBuilding(buildings: BuildingChoice[]): BuildingChoice {
  let remainder = Math.random();
  for (const building of buildings) {
    remainder -= building.share;
    if (remainder <= 0) return building;
  }
  return buildings[0];
}

function plantWood(zone: FillZone) {
  for (let attempt = 0; attempt < WOOD_ATTEMPTS; attempt++) {
    const [x, y] = pickPlace(zone),
      scale = 0.7 + Math.random() * 0.6;
    if (!isPlaceFree(zone, x, y, 7 * scale)) continue;
    addItem(Math.random() < WOOD_TREE_SHARE ? 'arbre' : 'buisson', x, y, Math.random() * TAU, scale);
  }
}

/** Change le sol de la zone en champs, sauf l'eau ; renvoie false si aucune case n'a changé. */
function sowFields({ outline, left, top, right, bottom }: FillZone): boolean {
  const { cellSize, currentMap: map } = appState;
  let hasSownFields = false;
  for (let y = Math.max(0, Math.floor(top / cellSize)); y <= Math.min(map.h - 1, Math.floor(bottom / cellSize)); y++)
    for (
      let x = Math.max(0, Math.floor(left / cellSize));
      x <= Math.min(map.w - 1, Math.floor(right / cellSize));
      x++
    ) {
      const cell = y * map.w + x;
      if (!pointInPolygon((x + 0.5) * cellSize, (y + 0.5) * cellSize, outline) || map.cells[cell] === 'e') continue;
      // la culture change par carrés de quatre cases, pour dessiner des parcelles
      map.cells[cell] = randomAt(x >> 2, y >> 2, 5) < SECOND_CROP_SHARE ? 'k' : 'f';
      hasSownFields = true;
    }
  return hasSownFields;
}

/** Quelques bâtiments de ferme, puis des arbres épars. */
function buildFarm(zone: FillZone) {
  let buildingCount = 0;
  for (let attempt = 0; attempt < FARM_BUILDING_ATTEMPTS && buildingCount < MAX_FARM_BUILDINGS; attempt++) {
    const [x, y] = pickPlace(zone);
    if (!isPlaceFree(zone, x, y, FARM_BUILDING_RADIUS)) continue;
    addItem(Math.random() < FARM_BARN_SHARE ? 'grange' : 'maisonL', x, y, angleOfNearestStreet(x, y), 1);
    buildingCount++;
  }
  for (let attempt = 0; attempt < FARM_TREE_ATTEMPTS; attempt++) {
    const [x, y] = pickPlace(zone);
    if (isPlaceFree(zone, x, y, 8) && Math.random() < FARM_TREE_SHARE) addItem('arbre', x, y, Math.random() * TAU, 0.8);
  }
}

/** Des maisons le long des rues, puis dans les vides, et des arbres dans un quartier riche. */
function buildDistrict(zone: FillZone, isRich: boolean) {
  const buildings = isRich ? RICH_BUILDINGS : COMMON_BUILDINGS;
  for (const path of appState.currentMap.paths)
    if ([...STREET_PATHS, FOOTPATH].includes(path.t)) lineStreetWithHouses(zone, path, buildings);
  for (let attempt = 0; attempt < HOUSE_ATTEMPTS; attempt++) {
    const [x, y] = pickPlace(zone),
      { type, radius } = pickBuilding(buildings);
    if (isPlaceFree(zone, x, y, radius)) addItem(type, x, y, angleOfNearestStreet(x, y) + pickTilt(HOUSE_TILT), 1);
  }
  if (!isRich) return;
  for (let attempt = 0; attempt < GARDEN_TREE_ATTEMPTS; attempt++) {
    const [x, y] = pickPlace(zone);
    if (isPlaceFree(zone, x, y, 7)) addItem('arbre', x, y, Math.random() * TAU, 0.7);
  }
}

/** Pose des maisons des deux côtés d'une rue, tournées vers elle. */
function lineStreetWithHouses(zone: FillZone, street: MapPath, buildings: BuildingChoice[]) {
  const streetHalfWidth = PATH_HALF_WIDTHS[street.t] * (street.w || 1);
  for (let i = 1; i < street.pts.length; i++) {
    const [startX, startY] = street.pts[i - 1],
      [endX, endY] = street.pts[i],
      length = Math.hypot(endX - startX, endY - startY),
      angle = Math.atan2(endY - startY, endX - startX);
    for (let distance = FIRST_HOUSE_DISTANCE; distance < length; distance += HOUSE_SPACING) {
      const streetX = startX + ((endX - startX) * distance) / length,
        streetY = startY + ((endY - startY) * distance) / length;
      for (const side of [-1, 1]) {
        const { type, radius } = pickBuilding(buildings),
          setback = type === 'demeure' ? MANSION_SETBACK : HOUSE_SETBACK,
          offset = streetHalfWidth + setback + Math.random() * SETBACK_VARIATION,
          x = streetX - Math.sin(angle) * side * offset,
          y = streetY + Math.cos(angle) * side * offset;
        if (isPlaceFree(zone, x, y, radius)) addItem(type, x, y, angle + pickTilt(STREET_HOUSE_TILT), 1);
      }
    }
  }
}
