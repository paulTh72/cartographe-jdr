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
import { brushLine, paintLine, shapeBrushEffect } from '../../../services/editing/brush.service.js';
import { eraseAt, eraseRadius } from '../../../services/editing/eraser.service.js';
import { itemAt } from '../../../services/editing/item-picking.service.js';
import { pushUndo } from '../../../services/history.service.js';
import { smoothPathsAt } from '../../../services/path-smoothing-brush.service.js';
import { pruneRangeLabels } from '../../../services/labels.service.js';
import { ensureRealm, realmFill, realmLine } from '../../../services/realm.service.js';
import { requestMapRedraw, requestViewRedraw } from '../../../services/scene.service.js';
import { eraseUnderNewUnknownLands } from '../../../services/unknown-lands/unknown-lands-eraser.service.js';
import { toWorld } from '../../../services/view.service.js';
import { toast } from '../../../shared/toast.service.js';
import { activePointers, keyboardHand, pointerScreenPos } from './pointers.js';
import type { MapPoint, PointerGesture } from '../../../models/pointer-gesture.model.js';
import type { MapItem } from '../../../models/map.model.js';
import type { ScreenPoint } from './pointers.js';
import { keepUndoStepIfChanged } from './finish-gesture.js';
import { startPinch } from './pinch-gesture.js';
import { startRealmWireGesture } from './realm-wire-gesture.js';
import { startFogGesture } from './fog-gesture.js';
import { startPartyDrag } from './party-gesture.js';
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
  const isHandWanted = e.button !== 0 || keyboardHand.spaceHeld,
    liftsFogForPlayers = appState.presentationMode && appState.liftsFogInPresentation && !isHandWanted;
  if (!liftsFogForPlayers && (appState.presentationMode || appState.handMode || isHandWanted)) {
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
  const startToolGesture = liftsFogForPlayers ? startFogOrPan : TOOL_GESTURES[appState.activeTool] || startPlaceGesture;
  startToolGesture(w, screen, e);
  if (appState.pointerGesture) appState.pointerGesture.startedAt = performance.now();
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

/** Commence à déplacer l'icône touchée, et la sélectionne. */
function startMovingItem(item: MapItem, w: MapPoint) {
  appState.selectedItem = { kind: 'obj', item };
  appState.pointerGesture = { type: 'move', o: item, w0: w, x0: item.x, y0: item.y, pushed: false };
}

/** Outil Choisir (choisir et modifier) : cadre (région, partie de tracé, sélection multiple), collage, déplacement. */
function startSelectionGesture(w: MapPoint, screen: ScreenPoint, e: PointerEvent) {
  // pendant la partie, un lieu se touche pour lire ses notes : il ne doit pas bouger par accident
  if (toolOptions.isPlaying) return startPan(screen, w);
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
    requestViewRedraw();
  } else startPan(screen, w);
}

/** Outil Peindre : seau (remplit au toucher) ou pinceau. */
function startPaintGesture(w: MapPoint, screen: ScreenPoint) {
  if (toolOptions.bucketFill) return startPan(screen, w, { fillOnTap: () => fillTerrainZone(w) });
  pushUndo();
  appState.pointerGesture = { type: 'paint', last: w, hit: false, cellsBefore: appState.currentMap.cells.slice() };
  paintLine(w, w);
}

/** Seau de terrain : remplit la zone touchée, en une étape d'annulation. */
function fillTerrainZone(w: MapPoint) {
  pushUndo();
  const cellsBefore = appState.currentMap.cells.slice(),
    changed = fillZoneAt(w);
  if (changed) {
    eraseUnderNewUnknownLands(cellsBefore);
    pruneRangeLabels();
  }
  keepUndoStepIfChanged(changed);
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
  if (toolOptions.realmDrawMode === 'bucket') return startPan(screen, w, { fillOnTap: () => fillRealmZone(w) });
  pushUndo();
  ensureRealm();
  appState.pointerGesture = { type: 'realm', last: w, hit: false, realmBefore: appState.currentMap.realm.slice() };
  realmLine(w, w);
}

/** Seau de royaume : donne la zone touchée au royaume choisi, en une étape d'annulation. */
function fillRealmZone(w: MapPoint) {
  pushUndo();
  keepUndoStepIfChanged(realmFill(w));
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
    requestViewRedraw();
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
    requestViewRedraw();
  }, LONG_PRESS_MS);
}

/** Outil Groupe : tirer le pion ; ailleurs, un toucher le fait avancer et glisser déplace la vue. */
function startPartyOrPan(w: MapPoint, screen: ScreenPoint) {
  if (!startPartyDrag(w)) startPan(screen, w, { tap: true, partyTap: true });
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
  party: startPartyOrPan,
  shape: startShapeGesture,
  trace: startTraceGesture,
};
