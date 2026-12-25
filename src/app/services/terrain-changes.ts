/**
 * terrain-changes
 * Quelle partie du terrain peint est à refaire quand la carte passe d'un état à un autre (annuler, rétablir, route
 * modifiée, bouton du panneau, fin d'un geste). Repeindre toute la carte prend une seconde ou plus : on ne repeint que
 * là où quelque chose a changé.
 */
import { activeMapStyle } from '../core/render-style.js';
import { appState } from '../core/state.js';
import { decorationReach } from '../drawing/deco.drawing.js';
import { NO_DISTRICT } from '../models/city-automation.model.js';
import type { PlacedDecoration } from '../models/deco.model.js';
import type { MapData, MapItem, MapPath } from '../models/map.model.js';
import { isPackIce, isWater } from '../models/terrain.model.js';
import type { CellBox } from './world-decor.js';

/** Repeint autour d'un changement, en unités de carte : les décors poussés par une route, l'humidité des prairies. */
const CHANGE_REACH = 96;
/** Là où l'eau gagne ou recule : l'ombrage des terres dépend de la distance à l'eau, jusqu'à 160 unités, puis lissé. */
const SHORE_CHANGE_REACH = 192;

/** Ce qui se dessine par-dessus le terrain, ou ne se voit pas dessus : le changer ne demande pas de le repeindre. */
const FIELDS_WITHOUT_TERRAIN = [
  'name',
  'icons',
  'lettering',
  'notes',
  'zones',
  'culture',
  'fog',
  'party',
  'terrainUnderFields',
  'terrainUnderWater',
  'terrainUnderSquares',
  'automaticDistricts',
  'cityCenter',
  'blockRoofColor',
  'houseRoof',
  'districtRoofs',
];
/** Ce qui se compare à part ; tout autre changement (style, relief…) touche la carte entière. */
const LOCAL_FIELDS = ['cells', 'realm', 'dist', 'deco', 'objs', 'paths', 'realms', 'lay'];
/** Les seuls réglages de mise en page qui changent le terrain ou le parchemin des terres inconnues. */
const TERRAIN_LAYOUT_FIELDS = ['grassAmount', 'whitePaper', 'waterLines', 'realmOpacity', 'paper'];
/** Sur une carte du monde, le décor s'écarte de ces tracés ; les autres passent par-dessus sans rien y changer. */
const PATHS_SHAPING_WORLD = ['riviere', 'route', 'chemin'];
/** Tant qu'aucun tracé de ce type n'existe, certains styles dessinent eux-mêmes les frontières des royaumes. */
const DRAWN_BORDER = 'frontiere';

/** Rectangle en unités de carte, agrandi à chaque changement trouvé ; vide au départ. */
class ChangedArea {
  private left = Infinity;
  private top = Infinity;
  private right = -Infinity;
  private bottom = -Infinity;

  /** Ajoute un point, et ce que son changement peut toucher autour de lui, à `reach` près. */
  add(x: number, y: number, reach = CHANGE_REACH) {
    this.left = Math.min(this.left, x - reach);
    this.top = Math.min(this.top, y - reach);
    this.right = Math.max(this.right, x + reach);
    this.bottom = Math.max(this.bottom, y + reach);
  }

  /** Les cases à repeindre ; null si rien n'a changé. */
  toCells(): CellBox | null {
    if (this.right < this.left) return null;
    const { cellSize } = appState;
    return {
      x0: Math.floor(this.left / cellSize),
      y0: Math.floor(this.top / cellSize),
      x1: Math.ceil(this.right / cellSize),
      y1: Math.ceil(this.bottom / cellSize),
    };
  }
}

/** Toutes les cases de la carte ouverte. */
export const wholeMap = (): CellBox => ({ x0: 0, y0: 0, x1: appState.currentMap.w - 1, y1: appState.currentMap.h - 1 });

/** Ajoute les cases qui diffèrent entre deux couches. Faux si on ne peut pas les comparer case par case. */
function addChangedCells(area: ChangedArea, before: ArrayLike<unknown> | null, after: ArrayLike<unknown> | null) {
  if (!before && !after) return true;
  if (!before || !after || before.length !== after.length) return false;
  const { currentMap, cellSize } = appState,
    // sur un plan de ville, l'eau n'ombre pas ses alentours, et la lettre d'une banquise désigne l'herbe
    isWorld = currentMap.kind === 'world',
    hasShoreMoved = (i: number) => isWorld && isWater(before[i] as string) !== isWater(after[i] as string);
  for (let i = 0; i < before.length; i++) {
    if (before[i] === after[i]) continue;
    // la mer sous la banquise dépend de l'eau qui l'entoure, même loin
    if (isWorld && (isPackIce(before[i] as string) || isPackIce(after[i] as string))) return false;
    const reach = hasShoreMoved(i) ? SHORE_CHANGE_REACH : CHANGE_REACH;
    area.add(((i % currentMap.w) + 0.5) * cellSize, (Math.floor(i / currentMap.w) + 0.5) * cellSize, reach);
  }
  return true;
}

/** Appelle `addToArea` pour chaque élément qui n'est que dans l'une des deux listes. */
function forEachChanged<T>(before: T[], after: T[], addToArea: (element: T) => void) {
  const textsBefore = new Set(before.map((element) => JSON.stringify(element))),
    textsAfter = new Set(after.map((element) => JSON.stringify(element)));
  for (const element of before) if (!textsAfter.has(JSON.stringify(element))) addToArea(element);
  for (const element of after) if (!textsBefore.has(JSON.stringify(element))) addToArea(element);
}

/** Tout ce qui touche la carte entière : les réglages généraux, la couleur des royaumes et la mise en page. */
const globalFields = (map: Partial<MapData>, fields: string[]) =>
  JSON.stringify([
    fields
      .filter((field) => !LOCAL_FIELDS.includes(field) && !FIELDS_WITHOUT_TERRAIN.includes(field))
      .map((field) => map[field] ?? null),
    TERRAIN_LAYOUT_FIELDS.map((field) => map.lay?.[field] ?? null),
  ]);

/**
 * Les cases des royaumes, chacune avec la couleur de son royaume : renommer un royaume ne change rien, changer sa
 * couleur change ses cases.
 */
function realmTintCodes({ cells, realm, realms }: Partial<MapData>): string[] {
  if (!realm) return cells.map(() => '');
  const tints = new Map((realms ?? []).map(({ c: code, col: color }) => [code, code + color]));
  return realm.map((code) => tints.get(code) ?? '');
}

/** Le style ouvert dessine-t-il lui-même les frontières des royaumes de cette carte ? */
function hasAutomaticBorders({ realm, paths }: Partial<MapData>): boolean {
  const { dottedBorders, borderMark } = activeMapStyle.current;
  return !!(dottedBorders || borderMark) && !!realm && !paths?.some(({ t: type }) => type === DRAWN_BORDER);
}

/** Les pointillés d'une frontière automatique se recalent sur toute sa longueur dès qu'elle bouge. */
function haveAutomaticBordersMoved(before: Partial<MapData>, after: Partial<MapData>): boolean {
  if (!hasAutomaticBorders(before) && !hasAutomaticBorders(after)) return false;
  return (
    hasAutomaticBorders(before) !== hasAutomaticBorders(after) ||
    before.realm?.join('') !== after.realm?.join('') ||
    before.cells?.join('') !== after.cells?.join('')
  );
}

/** Une rue déplacée peut changer le quartier de tout un pâté de maisons, même loin d'elle. */
function haveDistrictsMoved(before: Partial<MapData>, after: Partial<MapData>): boolean {
  if (!after.dist?.some((code) => code !== NO_DISTRICT)) return false;
  return JSON.stringify(before.paths) !== JSON.stringify(after.paths);
}

/**
 * Cases du terrain à repeindre quand la carte ouverte passe de `before` à `after` (les champs restaurés seulement) ;
 * null si le terrain ne change pas.
 */
export function changedTerrain(before: Partial<MapData>, after: Partial<MapData>): CellBox | null {
  const fields = Object.keys(after),
    area = new ChangedArea();
  if (globalFields(before, fields) !== globalFields(after, fields)) return wholeMap();
  if (haveAutomaticBordersMoved(before, after) || haveDistrictsMoved(before, after)) return wholeMap();
  const isWorld = appState.currentMap.kind === 'world';
  const areCellsComparable =
    addChangedCells(area, before.cells, after.cells) &&
    addChangedCells(area, realmTintCodes(before), realmTintCodes(after)) &&
    addChangedCells(area, before.dist, after.dist);
  if (!areCellsComparable) return wholeMap();
  forEachChanged((before.deco ?? []) as PlacedDecoration[], (after.deco ?? []) as PlacedDecoration[], (decoration) => {
    const [type, x, y, size] = decoration,
      { side, above, below } = decorationReach(type, size);
    area.add(x, y, CHANGE_REACH + Math.max(side, above, below));
  });
  // le décor d'un monde s'écarte des lieux ; le sol d'une ville, lui, ne dépend pas de ses bâtiments
  if (isWorld) forEachChanged(before.objs as MapItem[], after.objs as MapItem[], ({ x, y }) => area.add(x, y));
  forEachChanged(before.paths as MapPath[], after.paths as MapPath[], ({ t: type, pts: points }) => {
    if (isWorld && !PATHS_SHAPING_WORLD.includes(type)) return;
    for (const [x, y] of points ?? []) area.add(x, y);
  });
  return area.toCells();
}

/** Cases à repeindre autour des éléments qui ne sont que dans l'une des deux listes ; null s'il n'y en a pas. */
export function changedAround<T>(before: T[], after: T[], pointsOf: (element: T) => number[][]): CellBox | null {
  const area = new ChangedArea();
  forEachChanged(before, after, (element) => pointsOf(element).forEach(([x, y]) => area.add(x, y)));
  return area.toCells();
}

/** Cases à repeindre autour de celles pour lesquelles `hasChanged` est vrai ; null s'il n'y en a pas. */
export function boxAroundCells(hasChanged: (cell: number) => boolean): CellBox | null {
  const area = new ChangedArea(),
    { currentMap, cellSize } = appState;
  for (let cell = 0; cell < currentMap.w * currentMap.h; cell++)
    if (hasChanged(cell))
      area.add(((cell % currentMap.w) + 0.5) * cellSize, (Math.floor(cell / currentMap.w) + 0.5) * cellSize);
  return area.toCells();
}

/** Le plus petit rectangle qui contient les deux. */
export function unionOfBoxes(first: CellBox | null, second: CellBox | null): CellBox | null {
  if (!first || !second) return first ?? second;
  return {
    x0: Math.min(first.x0, second.x0),
    y0: Math.min(first.y0, second.y0),
    x1: Math.max(first.x1, second.x1),
    y1: Math.max(first.y1, second.y1),
  };
}

/** Le rectangle agrandi de `margin` cases de chaque côté, sans sortir de la carte. */
export const growBox = ({ x0, y0, x1, y1 }: CellBox, margin: number): CellBox => ({
  x0: Math.max(0, x0 - margin),
  y0: Math.max(0, y0 - margin),
  x1: Math.min(appState.currentMap.w - 1, x1 + margin),
  y1: Math.min(appState.currentMap.h - 1, y1 + margin),
});
