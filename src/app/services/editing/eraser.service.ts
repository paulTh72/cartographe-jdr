/**
 * eraser.service
 * La gomme : icônes, textes, tracés, décors et annotations.
 */
import { appState } from '../../core/state.js';
import { densify, distToPolyline, newUniqueId } from '../../core/utils/math.util.js';
import { assetDefinition } from '../../drawing/assets.js';
import { WORLD_ORNAMENT_TYPES } from '../../models/catalogue.model.js';
import { DECORATION_STEP, RIVERS_STEP, toolOptions } from '../../models/editor.model.js';
import type { MapItem, MapPath } from '../../models/map.model.js';
import { TERRAIN_PATH_TYPES } from '../../models/path.model.js';
import type { MapPoint } from '../../models/pointer-gesture.model.js';
import { toast } from '../../shared/toast.service.js';
import { eraseDecorationsAt } from '../decoration-brush.service.js';
import { eraseNotes } from '../notes.service.js';
import { requestMapRedraw } from '../scene.service.js';
import { textBounds } from '../scene/text-bounds.js';

/** Ce que gomme la gomme à chaque étape d'une carte du monde (voir eraseAt). */
const WORLD_ERASE_MODE_BY_STEP: Record<string, string> = {
  [RIVERS_STEP]: 'terrainPaths',
  [DECORATION_STEP]: 'ornaments',
};

/**
 * Ce que gomme la gomme : sur une carte du monde, cela dépend de l'étape
 * (Rivières : rivières, canaux et courants ; Lieux et routes : lieux, textes, routes, frontières, notes ;
 * Décoration : navires, vagues, créatures… et décors peints). Sur un plan de ville, c'est le réglage choisi.
 * En mode Jouer, seulement les notes du MJ.
 */
function eraseModeNow() {
  if (toolOptions.isPlaying) return 'notes';
  if (appState.currentMap.kind === 'world') return WORLD_ERASE_MODE_BY_STEP[toolOptions.worldBuildStep] || 'details';
  return toolOptions.eraserTarget || (toolOptions.eraserAllLegacy ? 'all' : 'objs');
}

/** Rayon de la gomme en unités de carte : jamais plus petit qu'un doigt à l'écran (~18 px). */
export const eraseRadius = () => Math.max(toolOptions.brushSize * 16 * 0.55, 18 / appState.viewport.s);

/** Gomme le long du trait last → w, sans trou même si le doigt va vite. */
export function eraseLine(last: MapPoint, w: MapPoint, mode?: string) {
  const rad = eraseRadius(),
    d = Math.hypot(w.x - last.x, w.y - last.y),
    n = Math.max(1, Math.ceil(d / (rad * 0.5)));
  for (let k = 1; k <= n; k++)
    eraseAt({ x: last.x + ((w.x - last.x) * k) / n, y: last.y + ((w.y - last.y) * k) / n }, mode);
}

/** Les modes qui gomment les icônes et les textes, ceux qui gomment les décors peints, et ceux qui gardent les tracés. */
const ITEM_ERASE_MODES = ['objs', 'all', 'details', 'ornaments'];
const DECORATION_ERASE_MODES = ['terrain', 'deco', 'all', 'ornaments'];
const PATH_KEEPING_MODES = ['objs', 'deco', 'ornaments'];
/** Les modes qui ne gomment que les tracés du terrain (rivières, canaux…), et ceux qui les gardent. */
const TERRAIN_PATH_MODES = ['terrain', 'terrainPaths'];
const OTHER_PATH_MODES = ['details', 'detailPaths'];
/** Écart entre deux points d'un tracé quand on le coupe : plus petit, la coupe suit mieux le rond de la gomme. */
const CUT_STEP = 4;
/** Un morceau de tracé de moins de points que ça disparaît. */
const MIN_REMAINING_POINTS = 3;
/** Distance ajoutée au rayon de la gomme pour emporter le pont d'un tracé gommé. */
const BRIDGE_REACH = 6;

/**
 * Gomme au point `center`. `mode` : 'objs' (icônes et textes), 'paths' (tous les tracés), 'deco' (décors peints),
 * 'all', 'terrain', 'details', 'ornaments' ou 'notes' (voir eraseModeNow, utilisé par défaut).
 * Un tracé n'est effacé que sous le doigt : le reste est gardé.
 */
export function eraseAt(center: MapPoint, mode = eraseModeNow()) {
  if (mode === 'notes') return eraseOnlyNotes(center);
  const map = appState.currentMap,
    radius = eraseRadius(),
    erasesItems = ITEM_ERASE_MODES.includes(mode);
  // étape Décoration, ou gomme d'un plan de ville réglée sur les décors ou sur tout : les décors peints s'effacent aussi
  const hasErasedDecorations = DECORATION_ERASE_MODES.includes(mode) && eraseDecorationsAt(center, radius);
  // en gommant des tracés, les ponts posés automatiquement sur ces tracés partent avec
  const isErased = erasesItems
    ? (item: MapItem) => isItemOfMode(item, mode) && isItemUnderEraser(item, center, radius)
    : (item: MapItem) => isAutomaticBridgeUnderEraser(item, center, radius);
  const keptItems = map.objs.filter((item) => !isErased(item));
  const keptPaths = map.paths.flatMap((path) =>
    isPathErasedBy(path, mode) && distToPolyline(center.x, center.y, path.pts) <= radius
      ? cutPath(path, center, radius)
      : [path],
  );
  const hasErasedPaths = keptPaths.length !== map.paths.length || keptPaths.some((path, i) => path !== map.paths[i]);
  const hasErasedNotes = erasesItems && mode !== 'ornaments' && eraseNotes(center, radius);
  if (!hasErasedDecorations && keptItems.length === map.objs.length && !hasErasedPaths && !hasErasedNotes) {
    if (OTHER_PATH_MODES.includes(mode)) warnAboutOtherSteps(center, radius);
    return;
  }
  map.objs = keptItems;
  map.paths = keptPaths;
  forgetErasedSelection();
  if (appState.pointerGesture) appState.pointerGesture.hit = true;
  requestMapRedraw();
}

/** Gomme les notes du MJ sous le doigt, et rien d'autre. */
function eraseOnlyNotes(center: MapPoint) {
  if (!eraseNotes(center, eraseRadius())) return;
  if (appState.pointerGesture) appState.pointerGesture.hit = true;
  requestMapRedraw();
}

/** Ce mode gomme-t-il ce genre d'élément ? Les étapes Lieux et routes et Décoration gomment chacune les leurs. */
function isItemOfMode(item: MapItem, mode: string): boolean {
  if (mode === 'details') return !WORLD_ORNAMENT_TYPES.includes(item.t);
  return mode !== 'ornaments' || WORLD_ORNAMENT_TYPES.includes(item.t);
}

/** La gomme touche-t-elle cette icône ou ce texte ? */
function isItemUnderEraser(item: MapItem, center: MapPoint, radius: number): boolean {
  if (item.t === 'text') {
    const { w: width, h: height } = textBounds(item);
    return (
      Math.abs(center.x - item.x) < width / 2 + radius * 0.5 && Math.abs(center.y - item.y) < height / 2 + radius * 0.5
    );
  }
  const reach = radius + assetDefinition(item.t).r * (item.s || 1) * 0.45;
  return Math.hypot(center.x - item.x, center.y - item.y) < reach;
}

/** La gomme touche-t-elle un pont posé automatiquement ? */
const isAutomaticBridgeUnderEraser = (item: MapItem, center: MapPoint, radius: number): boolean =>
  item.auto === true && item.t === 'pont' && Math.hypot(center.x - item.x, center.y - item.y) < radius + BRIDGE_REACH;

/** Ce mode gomme-t-il ce genre de tracé ? */
function isPathErasedBy(path: MapPath, mode: string): boolean {
  if (PATH_KEEPING_MODES.includes(mode)) return false;
  const isTerrainPath = TERRAIN_PATH_TYPES.includes(path.t);
  if (TERRAIN_PATH_MODES.includes(mode)) return isTerrainPath;
  return !OTHER_PATH_MODES.includes(mode) || !isTerrainPath;
}

/** Les morceaux qui restent d'un tracé une fois enlevé ce qui est sous la gomme. */
function cutPath(path: MapPath, center: MapPoint, radius: number): MapPath[] {
  const pieces: number[][][] = [[]];
  for (const point of densify(path.pts, CUT_STEP)) {
    if (Math.hypot(point[0] - center.x, point[1] - center.y) < radius) pieces.push([]);
    else pieces[pieces.length - 1].push(point);
  }
  return pieces
    .filter((points) => points.length >= MIN_REMAINING_POINTS)
    .map((points) => ({
      ...path,
      id: newUniqueId(),
      // un point sur deux suffit : le tracé garde sa forme et la carte reste légère
      pts: points.filter((_, i) => i % 2 === 0 || i === points.length - 1),
    }));
}

/** À l'étape Lieux et routes, prévient (une fois par geste) que les décorations et les rivières se gomment à leur étape. */
function warnAboutOtherSteps(center: MapPoint, radius: number) {
  const gesture = appState.pointerGesture;
  if (!gesture || gesture.hinted) return;
  const { objs, paths } = appState.currentMap,
    isOnOrnament = objs.some((item) => isItemOfMode(item, 'ornaments') && isItemUnderEraser(item, center, radius));
  const isOnRiver = paths.some(
    (path) => TERRAIN_PATH_TYPES.includes(path.t) && distToPolyline(center.x, center.y, path.pts) <= radius,
  );
  if (!isOnRiver && !isOnOrnament) return;
  gesture.hinted = true;
  toast(
    isOnOrnament
      ? 'Les décorations se gomment à l’étape 5 · Décoration'
      : 'Les rivières se gomment à l’étape 3 · Rivières',
  );
}

/** Ferme la sélection si ce qui était sélectionné vient d'être gommé. */
function forgetErasedSelection() {
  const selection = appState.selectedItem,
    { objs, paths } = appState.currentMap;
  if (!selection) return;
  const isErased =
    (selection.kind === 'obj' && !objs.includes(selection.item)) ||
    (selection.kind === 'path' && !paths.includes(selection.path));
  if (isErased) appState.selectedItem = null;
}
