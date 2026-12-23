/**
 * start-gesture
 * Début d'un geste sur la carte (doigt posé, bouton de souris enfoncé) : selon l'outil actif,
 * on commence un tracé, un coup de pinceau, un déplacement d'icône, un cadre, ou on déplace la vue.
 */
import { decorationAt } from '../../../services/decoration-brush.service.js';
import { renderOptionsPanel } from '../../panel/panel.component.js';
import { appState } from '../../../core/state.js';
import { round1 } from '../../../core/utils/math.util.js';
import { toolOptions } from '../../../models/editor.model.js';
import { fillZoneAt } from '../../../services/bucket-fill.service.js';
import {
  brushLine,
  eraseAt,
  eraseRadius,
  itemAt,
  paintLine,
  shapeBrushEffect,
} from '../../../services/editing.service.js';
import { pushUndo, updateUndoButtons } from '../../../services/history.service.js';
import { smoothPathsAt } from '../../../services/path-smoothing-brush.service.js';
import { pruneRangeLabels } from '../../../services/labels.service.js';
import { ensureRealm, realmFill, realmLine } from '../../../services/realm.service.js';
import { requestMapRedraw } from '../../../services/scene.service.js';
import { eraseUnderNewUnknownLands } from '../../../services/unknown-lands/unknown-lands-eraser.service.js';
import { markMapModified } from '../../../services/storage.service.js';
import { toWorld } from '../../../services/view.service.js';
import { toast } from '../../../shared/toast.service.js';
import { activePointers, keyboardHand, pointerScreenPos } from './pointers.js';
import type { MapPoint, PointerGesture } from '../../../models/pointer-gesture.model.js';
import type { MapItem } from '../../../models/map.model.js';
import type { ScreenPoint } from './pointers.js';
import { startRealmWireGesture } from './realm-wire-gesture.js';
import { finishFogGesture, startFogGesture } from './fog-gesture.js';
import { startShapePointGesture } from './shape-gesture.js';
import { currentShapeEdit } from '../../../services/path-shape/path-shape-mode.service.js';

/** Outil Placer : un appui plus long que ce délai (ms) sur une icône la prend pour la déplacer. */
const LONG_PRESS_MS = 380;

/** Un doigt est posé sur la carte : on commence le geste qui correspond à l'outil actif. */
export function startPointerGesture(e: PointerEvent) {
  if (!appState.currentMap) return;
  try {
    appState.canvas.setPointerCapture(e.pointerId);
  } catch (_) {}
  const screen = pointerScreenPos(e);
  activePointers.set(e.pointerId, screen);
  if (activePointers.size === 2) return startPinch();
  if (activePointers.size > 2) return;
  const w = toWorld(screen.x, screen.y);
  const isHandWanted = e.button !== 0 || keyboardHand.spaceHeld;
  if (appState.presentationMode && appState.liftsFogInPresentation && !isHandWanted) return startFogOrPan(w, screen);
  if (appState.presentationMode || e.button === 1 || e.button === 2 || appState.handMode || keyboardHand.spaceHeld) {
    appState.pointerGesture = {
      type: 'pan',
      sx: screen.x,
      sy: screen.y,
      v: { ...appState.viewport },
      moved: false,
      free: !appState.presentationMode,
      pres: appState.presentationMode,
      w,
    };
    return;
  }
  const startToolGesture = TOOL_GESTURES[appState.activeTool] || startPlaceGesture;
  startToolGesture(w, screen, e);
}

/** Geste qui déplace la vue ; `tap` : s'il n'y a pas de glissé, c'est un toucher que l'outil utilise. */
function startPan(screen: ScreenPoint, w: MapPoint, extra: Partial<PointerGesture> = {}) {
  appState.pointerGesture = {
    type: 'pan',
    sx: screen.x,
    sy: screen.y,
    v: { ...appState.viewport },
    moved: false,
    w,
    ...extra,
  };
}

/** Deuxième doigt posé : on termine proprement le coup de pinceau en cours, puis on zoome à deux doigts. */
function startPinch() {
  const gesture = appState.pointerGesture;
  if (
    gesture &&
    (gesture.type === 'paint' || gesture.type === 'erase' || gesture.type === 'shapebrush') &&
    gesture.hit
  ) {
    if (gesture.type !== 'erase') pruneRangeLabels();
    markMapModified();
    // pendant le geste, seule la partie repeinte était redessinée : le reste s'accorde maintenant au terrain
    requestMapRedraw();
  }
  if (gesture && gesture.type === 'fog') finishFogGesture(gesture, false);
  if (gesture && gesture.type === 'pathsmooth' && gesture.hit) markMapModified();
  if (gesture && gesture.type === 'shapepoint' && gesture.pushed) markMapModified();
  if (gesture && (gesture.type === 'erase' || gesture.type === 'pathsmooth') && !gesture.hit) {
    appState.undoStack.pop();
    updateUndoButtons();
  }
  const [a, b] = [...activePointers.values()];
  appState.pointerGesture = {
    type: 'pinch',
    d: Math.hypot(a.x - b.x, a.y - b.y) || 1,
    mx: (a.x + b.x) / 2,
    my: (a.y + b.y) / 2,
    v: { ...appState.viewport },
  };
}

/** Commence à déplacer l'icône touchée, et la sélectionne. */
function startMovingItem(item: MapItem, w: MapPoint) {
  appState.selectedItem = { kind: 'obj', item };
  appState.pointerGesture = { type: 'move', o: item, w0: w, x0: item.x, y0: item.y, pushed: false };
}

/** Outil Choisir (choisir et modifier) : cadre (région, partie de tracé, sélection multiple), collage, déplacement. */
function startSelectionGesture(w: MapPoint, screen: ScreenPoint, e: PointerEvent) {
  if (toolOptions.regionDrawMode) {
    appState.pointerGesture = { type: 'rbox', w0: w, w1: w };
    return;
  }
  if (toolOptions.pasteMode) return startPan(screen, w, { tap: true });
  // mode « Modifier la forme » : on tire un point du tracé, sinon on déplace la vue (les icônes ne se prennent pas)
  if (currentShapeEdit()) {
    if (!startShapePointGesture(w)) startPan(screen, w);
    return;
  }
  if (appState.selectedItem && appState.selectedItem.kind === 'path' && appState.selectedItem.portionMode) {
    appState.pointerGesture = { type: 'portionbox', w0: w, w1: w };
    return;
  }
  if (toolOptions.multiSelect || e.shiftKey) {
    if (appState.selectedItem && appState.selectedItem.kind === 'multi') {
      const item = itemAt(w);
      if (item && appState.selectedItem.items.includes(item)) {
        appState.pointerGesture = {
          type: 'gmove',
          w0: w,
          orig: appState.selectedItem.items.map((q) => [q, q.x, q.y]),
          pushed: false,
        };
        return;
      }
    }
    appState.pointerGesture = { type: 'box', w0: w, w1: w };
    return;
  }
  const item = itemAt(w);
  if (item) {
    startMovingItem(item, w);
    renderOptionsPanel();
    requestMapRedraw();
  } else startPan(screen, w);
}

/** Outil Peindre : seau (remplit d'un coup) ou pinceau. */
function startPaintGesture(w: MapPoint) {
  pushUndo();
  const cellsBefore = appState.currentMap.cells.slice();
  if (toolOptions.bucketFill) {
    if (fillZoneAt(w)) {
      eraseUnderNewUnknownLands(cellsBefore);
      pruneRangeLabels();
      markMapModified();
    } else {
      appState.undoStack.pop();
      updateUndoButtons();
    }
    appState.pointerGesture = null;
  } else {
    appState.pointerGesture = { type: 'paint', last: w, hit: false, cellsBefore };
    paintLine(w, w);
  }
}

/** Outil Gomme. */
function startEraseGesture(w: MapPoint) {
  pushUndo();
  appState.pointerGesture = { type: 'erase', hit: false, last: w };
  eraseAt(w);
}

/** Outil Décor : pinceau d'arbres, de rochers… */
function startDecorationGesture(w: MapPoint) {
  pushUndo();
  appState.pointerGesture = { type: 'deco', hit: false };
  decorationAt(w, true);
}

/** Outil Royaumes : fil de fer, seau ou pinceau du royaume choisi. */
function startRealmGesture(w: MapPoint, screen: ScreenPoint) {
  if (toolOptions.realmDrawMode === 'wire') {
    if (!startRealmWireGesture(w)) startPan(screen, w, { tap: true });
    return;
  }
  if (!toolOptions.realmEraseMode && !(appState.currentMap.realms || []).some((r) => r.c === toolOptions.realmCode)) {
    toast("Créez ou choisissez d'abord un royaume");
    appState.pointerGesture = null;
    return;
  }
  pushUndo();
  if (toolOptions.realmDrawMode === 'bucket') {
    if (realmFill(w)) markMapModified();
    else {
      appState.undoStack.pop();
      updateUndoButtons();
    }
    appState.pointerGesture = null;
  } else {
    ensureRealm();
    appState.pointerGesture = { type: 'realm', last: w, hit: false, realmBefore: appState.currentMap.realm.slice() };
    realmLine(w, w);
  }
}

/** Outil Annotations MJ : note (un toucher), cercle, ou trait à main levée. */
function startAnnotationGesture(w: MapPoint, screen: ScreenPoint) {
  if (toolOptions.annotationType === 'note') return startPan(screen, w, { tap: true });
  if (toolOptions.annotationType === 'circle') {
    appState.pointerGesture = { type: 'acirc', x: round1(w.x), y: round1(w.y), r: 0 };
    return;
  }
  appState.pointerGesture = { type: 'annot', pts: [[round1(w.x), round1(w.y)]] };
}

/** Outil Brouillard : pinceau ou zone ; pour un lieu ou une route, un toucher (glisser déplace la vue). */
function startFogOrPan(w: MapPoint, screen: ScreenPoint) {
  if (!startFogGesture(w)) startPan(screen, w, { tap: true, fogTap: true });
}

/** Outil Forme : lasso ou pinceau qui ajoute de la terre ou de la mer. */
function startShapeGesture(w: MapPoint) {
  if (toolOptions.landShapeMode === 'lasso')
    appState.pointerGesture = { type: 'lasso', pts: [[round1(w.x), round1(w.y)]] };
  else {
    pushUndo();
    appState.pointerGesture = { type: 'shapebrush', last: w, hit: false };
    brushLine(w, w, toolOptions.brushSize, appState.currentMap.cells, shapeBrushEffect());
  }
}

/** Outil Tracer (Rivières, Routes) : nouveau tracé, ou pinceau « Lisser ». La gomme à tracés est l'outil Gomme. */
function startTraceGesture(w: MapPoint) {
  if (toolOptions.pathSmoothMode) {
    pushUndo();
    const hit = smoothPathsAt(w.x, w.y, eraseRadius());
    appState.pointerGesture = { type: 'pathsmooth', hit, last: w };
    return requestMapRedraw();
  }
  appState.pointerGesture = { type: 'trace', pts: [[round1(w.x), round1(w.y)]] };
}

/** Outil Placer (et outil Texte) : lasso de remplissage d'un plan de ville, icône touchée, ou toucher pour poser. */
function startPlaceGesture(w: MapPoint, screen: ScreenPoint) {
  if (appState.activeTool === 'place' && toolOptions.cityFillMode && appState.currentMap.kind === 'city') {
    appState.pointerGesture = { type: 'flasso', pts: [[round1(w.x), round1(w.y)]] };
    return;
  }
  const item = itemAt(w);
  if (item && appState.activeTool === 'place') return startHoldOnItem(item, w, screen);
  if (item) {
    startMovingItem(item, w);
    requestMapRedraw();
    return;
  }
  startPan(screen, w, { tap: true });
}

/** Outil Placer sur une icône : glisser déplace la vue ; un appui long prend l'icône ; un toucher la sélectionne. */
function startHoldOnItem(item: MapItem, w: MapPoint, screen: ScreenPoint) {
  startPan(screen, w, { tap: true, hold: item });
  const gesture = appState.pointerGesture;
  setTimeout(() => {
    if (appState.pointerGesture !== gesture || gesture.moved) return;
    startMovingItem(item, w);
    if (navigator.vibrate) navigator.vibrate(15);
    renderOptionsPanel();
    requestMapRedraw();
  }, LONG_PRESS_MS);
}

/** Pour chaque outil, le geste qui commence quand on pose le doigt. Les autres outils font comme Placer. */
const TOOL_GESTURES: Record<string, (w: MapPoint, screen: ScreenPoint, e: PointerEvent) => void> = {
  main: startSelectionGesture,
  paint: startPaintGesture,
  erase: startEraseGesture,
  deco: startDecorationGesture,
  realm: startRealmGesture,
  measure: (w, screen) => startPan(screen, w, { tap: true }),
  annot: startAnnotationGesture,
  fog: startFogOrPan,
  shape: startShapeGesture,
  trace: startTraceGesture,
};
