/**
 * item-picking.service
 * Trouver ce qui est sous le doigt ou la souris, parmi ce qui est affiché.
 */
import { appState } from '../../core/state.js';
import { distToPolyline } from '../../core/utils/math.util.js';
import { assetDefinition, iconScale } from '../../drawing/assets.js';
import { isNameShown } from '../../drawing/name-groups.js';
import { bridgeFrameOf, keepsTrueLength } from '../../models/bridge.model.js';
import { toolOptions } from '../../models/editor.model.js';
import { SETTLE } from '../../models/asset.model.js';
import type { MapItem, MapPath } from '../../models/map.model.js';
import { CITY_PATH_TYPES, SEA_PATHS, WATER_PATHS, WORLD_PATH_TYPES } from '../../models/path.model.js';
import type { MapPoint } from '../../models/pointer-gesture.model.js';
import { textBounds } from '../scene/text-bounds.js';

/** Marges, en pixels à l'écran, où l'on prend encore un pont (dans sa longueur, dans sa largeur) ou une icône. */
const BRIDGE_END_PIXELS = 4;
const BRIDGE_SIDE_PIXELS = 6;
const ICON_PIXELS = 6;
/** Une icône se prend au moins à cette distance de son centre, en pixels à l'écran : assez pour un doigt. */
const MIN_ICON_PIXELS = 16;
/**
 * Un toucher du doigt prend encore une ville à cette distance de son dessin, et au moins à cette distance de son
 * centre, en pixels à l'écran. Plus grand, les routes deviennent difficiles à prendre près des villes.
 */
const FINGER_MARGIN_PIXELS = 16;
const MIN_FINGER_REACH_PIXELS = 28;

/** L'icône ou le texte est-il affiché ? Un nom d'une famille masquée (bouton « Noms ») ne se sélectionne plus. */
export const isItemVisible = (item: MapItem) =>
  item.t === 'text' ? !toolOptions.hiddenLayers.textes && isNameShown(item) : !toolOptions.hiddenLayers.lieux;

/** Le tracé est-il affiché ? */
export const visPath = (path: MapPath) =>
  WATER_PATHS.includes(path.t) || SEA_PATHS.includes(path.t)
    ? !toolOptions.hiddenLayers.rivieres
    : !toolOptions.hiddenLayers.routes;

/** L'élément visible sous le point de la carte, ou null : les textes d'abord, puis les icônes, du dessus vers le dessous. */
export function itemAt(point: MapPoint): MapItem | null {
  const visibleItems = appState.currentMap.objs.filter(isItemVisible).reverse();
  return (
    visibleItems.find((item) => item.t === 'text' && isOnText(item, point)) ??
    visibleItems.find((item) => item.t !== 'text' && isOnIcon(item, point)) ??
    null
  );
}

/** Le point, dans le repère de l'élément (rotation comprise). */
function toItemFrame(item: MapItem, point: MapPoint): MapPoint {
  const dx = point.x - item.x,
    dy = point.y - item.y,
    angle = -(item.r || 0);
  return { x: dx * Math.cos(angle) - dy * Math.sin(angle), y: dx * Math.sin(angle) + dy * Math.cos(angle) };
}

function isOnText(text: MapItem, point: MapPoint): boolean {
  const { w: width, h: height } = textBounds(text),
    { x, y } = toItemFrame(text, point);
  return Math.abs(x) < width / 2 + 4 && Math.abs(y) < height * 0.6 + 4;
}

function isOnIcon(item: MapItem, point: MapPoint): boolean {
  const definition = assetDefinition(item.t),
    screenScale = appState.viewport.s;
  if (keepsTrueLength(item)) {
    // pont étiré : test dans son rectangle, dans l'axe du pont
    const scale = iconScale(item, definition, false),
      frame = bridgeFrameOf(item, appState.currentMap.kind === 'city'),
      { x, y } = toItemFrame(item, point);
    return (
      Math.abs(x) < frame.halfLength * scale + BRIDGE_END_PIXELS / screenScale &&
      Math.abs(y) < (frame.halfWidth + 1) * scale + BRIDGE_SIDE_PIXELS / screenScale
    );
  }
  if (!definition) return false;
  const reach = Math.max(
    definition.r * iconScale(item, definition, false) + ICON_PIXELS / screenScale,
    MIN_ICON_PIXELS / screenScale,
  );
  return Math.hypot(point.x - item.x, point.y - item.y) < reach;
}

/** La ville (ou le village…) visible la plus proche d'un toucher du doigt, si elle est à sa portée, ou null. */
export function settlementNearFinger(point: MapPoint): MapItem | null {
  const screenScale = appState.viewport.s;
  let nearest: MapItem | null = null,
    nearestDistance = Infinity;
  for (const item of appState.currentMap.objs) {
    if (!SETTLE.includes(item.t) || !isItemVisible(item)) continue;
    const definition = assetDefinition(item.t),
      drawnRadius = definition.r * iconScale(item, definition, false) * screenScale,
      reach = Math.max(drawnRadius + FINGER_MARGIN_PIXELS, MIN_FINGER_REACH_PIXELS),
      distance = Math.hypot(point.x - item.x, point.y - item.y) * screenScale;
    if (distance < reach && distance < nearestDistance) {
      nearest = item;
      nearestDistance = distance;
    }
  }
  return nearest;
}

/** Un tracé se prend à moins de cette distance à l'écran (pixels) : plus large au doigt, moins précis que la souris. */
const PATH_TOUCH_PIXELS = window.matchMedia('(pointer:coarse)').matches ? 14 : 9;

/** Tracé visible sous le point `w` de la carte, ou null. */
export function pathAt(w: MapPoint) {
  const T = appState.currentMap.kind === 'world' ? WORLD_PATH_TYPES : CITY_PATH_TYPES;
  for (let i = appState.currentMap.paths.length - 1; i >= 0; i--) {
    const p = appState.currentMap.paths[i];
    if (!visPath(p)) continue;
    if (
      distToPolyline(w.x, w.y, p.pts) <
      Math.max((T[p.t] ? T[p.t].hw : 4) * (p.w || 1), PATH_TOUCH_PIXELS / appState.viewport.s)
    )
      return p;
  }
  return null;
}
