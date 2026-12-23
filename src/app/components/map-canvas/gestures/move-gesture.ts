/**
 * move-gesture
 * Le doigt glisse sur la carte : on prolonge le geste en cours (vue déplacée ou zoomée,
 * icône déplacée, coup de pinceau, tracé ou lasso qui s'allonge…).
 */
import { decorationAt } from '../../../services/decoration-brush.service.js';
import { appState } from '../../../core/state.js';
import type { PointerGesture, MapPoint } from '../../../models/pointer-gesture.model.js';
import { round1 } from '../../../core/utils/math.util.js';
import { toolOptions } from '../../../models/editor.model.js';
import {
  brushLine,
  eraseLine,
  eraseRadius,
  paintLine,
  shapeBrushEffect,
} from '../../../services/editing.service.js';
import { smoothPathsAlong } from '../../../services/path-smoothing-brush.service.js';
import { pushUndo } from '../../../services/history.service.js';
import { realmLine } from '../../../services/realm.service.js';
import { requestMapRedraw, requestViewRedraw } from '../../../services/scene.service.js';
import { clampZoom, toWorld } from '../../../services/view.service.js';
import { activePointers, pointerScreenPos } from './pointers.js';
import type { ScreenPoint } from './pointers.js';
import { dragRealmWirePoint } from './realm-wire-gesture.js';
import { extendFogStroke, isFogBrushMode } from './fog-gesture.js';
import { dragShapePoint } from './shape-gesture.js';
import { currentShapeEdit } from '../../../services/path-shape/path-shape-mode.service.js';

/** Au-delà de ce glissé (pixels), un toucher devient un déplacement de la vue : à la souris, et au doigt (moins précis). */
const MOUSE_DRAG_PIXELS = 6;
const FINGER_DRAG_PIXELS = 12;
/** Une icône ne bouge qu'après un glissé de ce nombre de pixels, pour qu'un simple toucher ne la décale pas. */
const ITEM_DRAG_PIXELS = 4;
/** Outils qui montrent le cercle du pinceau sous la souris. */
const BRUSH_PREVIEW_TOOLS = ['paint', 'erase', 'shape', 'deco', 'realm'];

/** Le pointeur bouge : on prolonge le geste en cours, ou on redessine l'aperçu du pinceau sous la souris. */
export function movePointerGesture(e: PointerEvent) {
  const screen = pointerScreenPos(e);
  if (e.pointerType === 'mouse') appState.hoverPoint = screen;
  if (!activePointers.has(e.pointerId)) {
    // souris survolant la carte : le cercle du pinceau suit le curseur
    // (et, en mode « Modifier la forme », le point survolé s'allume)
    if (
      BRUSH_PREVIEW_TOOLS.includes(appState.activeTool) ||
      isFogBrushMode() ||
      (appState.activeTool === 'trace' && toolOptions.pathSmoothMode) ||
      currentShapeEdit()
    )
      requestViewRedraw();
    return;
  }
  activePointers.set(e.pointerId, screen);
  const gesture = appState.pointerGesture;
  if (!gesture) return;
  if (gesture.type === 'pinch') return updatePinch(gesture);
  extendGesture(gesture, screen, toWorld(screen.x, screen.y), e.pointerType === 'mouse');
}

/** Prolonge le geste en cours jusqu'au point `w` de la carte (`screen` à l'écran). */
function extendGesture(gesture: PointerGesture, screen: ScreenPoint, w: MapPoint, isMouse: boolean) {
  switch (gesture.type) {
    case 'pan':
      return updatePan(gesture, screen, isMouse ? MOUSE_DRAG_PIXELS : FINGER_DRAG_PIXELS);
    case 'box':
    case 'rbox':
    case 'portionbox':
      gesture.w1 = w;
      return requestMapRedraw();
    case 'gmove':
    case 'move':
      return dragItems(gesture, w);
    case 'shapepoint':
      return dragShapePoint(gesture, w);
    case 'wirepoint':
    case 'borderpoint':
      return dragRealmWirePoint(gesture, w);
    case 'paint':
      paintLine(gesture.last, w);
      gesture.last = w;
      return;
    case 'erase':
      eraseLine(gesture.last || w, w, gesture.mode);
      gesture.last = w;
      return requestMapRedraw();
    case 'pathsmooth':
      if (smoothPathsAlong(gesture.last, w, eraseRadius())) gesture.hit = true;
      gesture.last = w;
      return requestMapRedraw();
    case 'deco':
      return decorationAt(w, false);
    case 'realm':
      realmLine(gesture.last, w);
      gesture.last = w;
      return;
    case 'acirc':
      gesture.r = round1(Math.hypot(w.x - gesture.x, w.y - gesture.y));
      return requestMapRedraw();
    case 'shapebrush':
      brushLine(gesture.last, w, toolOptions.brushSize, appState.currentMap.cells, shapeBrushEffect());
      gesture.last = w;
      return;
    case 'fog':
      return extendFogStroke(gesture, w);
    case 'annot':
    case 'fogzone':
    case 'flasso':
    case 'lasso':
      return extendFreehandLine(gesture, w, 2, 5);
    case 'trace':
      return extendFreehandLine(gesture, w, 3, 8);
  }
}

/** Zoom à deux doigts : le point de la carte sous le milieu des doigts reste sous les doigts. */
function updatePinch(gesture: PointerGesture) {
  if (activePointers.size < 2) return;
  const [a, b] = [...activePointers.values()],
    distance = Math.hypot(a.x - b.x, a.y - b.y),
    middleX = (a.x + b.x) / 2,
    middleY = (a.y + b.y) / 2,
    scale = clampZoom((gesture.v.s * distance) / gesture.d),
    worldX = (gesture.mx - gesture.v.x) / gesture.v.s,
    worldY = (gesture.my - gesture.v.y) / gesture.v.s;
  appState.viewport.s = scale;
  appState.viewport.x = middleX - worldX * scale;
  appState.viewport.y = middleY - worldY * scale;
  requestViewRedraw();
}

/** Déplace la vue, une fois que le glissé dépasse `dragPixels` (avant, c'est peut-être encore un toucher). */
function updatePan(gesture: PointerGesture, screen: ScreenPoint, dragPixels: number) {
  if (Math.hypot(screen.x - gesture.sx, screen.y - gesture.sy) > dragPixels) gesture.moved = true;
  if (gesture.moved) {
    appState.viewport.x = gesture.v.x + screen.x - gesture.sx;
    appState.viewport.y = gesture.v.y + screen.y - gesture.sy;
    requestViewRedraw();
  }
}

/** Déplace l'icône prise (`move`) ou les icônes sélectionnées (`gmove`), avec une seule étape d'annulation. */
function dragItems(gesture: PointerGesture, w: MapPoint) {
  if (!gesture.pushed) {
    if (Math.hypot(w.x - gesture.w0.x, w.y - gesture.w0.y) * appState.viewport.s < ITEM_DRAG_PIXELS) return;
    pushUndo();
    gesture.pushed = true;
  }
  const dx = w.x - gesture.w0.x,
    dy = w.y - gesture.w0.y;
  if (gesture.type === 'move') {
    gesture.o.x = round1(gesture.x0 + w.x - gesture.w0.x);
    gesture.o.y = round1(gesture.y0 + w.y - gesture.w0.y);
  } else
    for (const [item, x, y] of gesture.orig) {
      item.x = round1(x + dx);
      item.y = round1(y + dy);
    }
  requestMapRedraw();
}

/**
 * Ajoute un point au trait à main levée (tracé, lasso, annotation), s'il est assez loin du précédent :
 * `minWorld` en unités de carte, ou `minPixels` à l'écran quand on a dézoomé. Ça évite des milliers de points.
 */
function extendFreehandLine(gesture: PointerGesture, w: MapPoint, minWorld: number, minPixels: number) {
  const last = gesture.pts[gesture.pts.length - 1];
  if (Math.hypot(w.x - last[0], w.y - last[1]) > Math.max(minWorld, minPixels / appState.viewport.s)) {
    gesture.pts.push([round1(w.x), round1(w.y)]);
    requestMapRedraw();
  }
}
