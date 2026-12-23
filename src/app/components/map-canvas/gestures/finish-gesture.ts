/**
 * finish-gesture
 * Fin d'un geste sur la carte (doigt levé, bouton de souris relâché ou geste annulé) :
 * on enregistre ce que le geste a fait, selon son type (tracé, coup de pinceau, lasso, cadre…).
 */
import { WOODY_DECORATIONS } from '../../../models/deco.model.js';
import { SEA_ROUTE } from '../../../models/sea-crossing.model.js';
import { QUAY_PATH_TYPES } from '../../../models/quay.model.js';
import { giveChosenStreetKinds } from '../../../services/city-automation/automatic-street-kinds.js';
import { turnQuayTowardWater } from '../../../services/quay-side.service.js';
import { finishTrace } from '../../../services/junctions.service.js';
import { hideFiche, showFiche } from '../../fiche/fiche.component.js';
import { renderOptionsPanel } from '../../panel/panel.component.js';
import { selectPathPortion } from '../../panel/panel-actions/selection-actions.js';
import { appState } from '../../../core/state.js';
import type { PointerGesture } from '../../../models/pointer-gesture.model.js';
import { distToSegment, newUniqueId } from '../../../core/utils/math.util.js';
import { renderRegion } from '../../../services/terrain-render.service.js';
import { toolOptions } from '../../../models/editor.model.js';
import { fillZone } from '../../../services/city-fill.service.js';
import { currentPathType } from '../../../services/editing/tool-choice.js';
import { fillLasso } from '../../../services/editing/brush.service.js';
import { itemAt, pathAt, isItemVisible } from '../../../services/editing/item-picking.service.js';
import { pushUndo, updateUndoButtons } from '../../../services/history.service.js';
import { openMap } from '../../../services/maps.service.js';
import { SNAP_TO_PATHS, snapItemToPath, handleMapTap } from '../../../services/placement.service.js';
import { pruneRangeLabels } from '../../../services/labels.service.js';
import { createRegion, zoneLabelHit } from '../../../services/region.service.js';
import { eraseUnderNewUnknownLands } from '../../../services/unknown-lands/unknown-lands-eraser.service.js';
import { requestMapRedraw, requestViewRedraw } from '../../../services/scene.service.js';
import { markMapModified } from '../../../services/storage.service.js';
import { toast } from '../../../shared/toast.service.js';
import { activePointers } from './pointers.js';
import type { MapPath } from '../../../models/map.model.js';
import { snapBrushStroke } from '../../../services/realm-borders/brush-snap.service.js';
import { keepReshapedRealms } from '../../../services/realm.service.js';
import { refreshBorderPaths } from '../../../services/realm-borders/border-paths.service.js';
import { finishRealmWireGesture, isRealmWireMode, tapRealmWire } from './realm-wire-gesture.js';
import { finishFogGesture, tapFog } from './fog-gesture.js';
import { finishPartyDrag, tapParty } from './party-gesture.js';
import { isUnderFog } from '../../../services/fog/fog-lifting.service.js';
import { finishShapePointGesture } from './shape-gesture.js';
import { runBehindLoadingScreen } from '../../../shared/loading-screen.service.js';

/** Un cadre plus petit que ce nombre de pixels à l'écran compte comme un simple toucher. */
const TINY_BOX_PIXELS = 6;

/** Le doigt est levé (ou le geste annulé, `cancel`) : on termine le geste en cours. */
export function finishPointerGesture(e: PointerEvent, cancel: boolean) {
  if (!activePointers.has(e.pointerId)) return;
  activePointers.delete(e.pointerId);
  const gesture = appState.pointerGesture;
  if (!gesture) return;
  if (gesture.type === 'pinch') {
    if (activePointers.size < 2) appState.pointerGesture = null;
    return;
  }
  if (gesture.type === 'pan' && !gesture.moved && !gesture.free && !cancel) {
    if (finishTap(gesture)) return;
  } else if (gesture.type === 'trace') finishTraceGesture(gesture, cancel);
  else if (gesture.type === 'flasso') finishCityFillLasso(gesture, cancel);
  else if (gesture.type === 'lasso') finishShapeLasso(gesture, cancel);
  else if (gesture.type === 'move' || gesture.type === 'gmove') finishItemMove(gesture);
  else if (gesture.type === 'shapepoint') finishShapePointGesture(gesture);
  else if (gesture.type === 'rbox') finishRegionBox(gesture, cancel);
  else if (gesture.type === 'box' && !cancel) finishSelectionBox(gesture);
  else if (gesture.type === 'portionbox' && !cancel) finishPortionBox(gesture);
  else if (gesture.type === 'annot') finishAnnotationLine(gesture, cancel);
  else if (gesture.type === 'acirc') finishAnnotationCircle(gesture, cancel);
  else if (gesture.type === 'wirepoint' || gesture.type === 'borderpoint') finishRealmWireGesture(gesture, cancel);
  else if (gesture.type === 'fogzone') finishFogGesture(gesture, cancel);
  else if (gesture.type === 'party') finishPartyDrag(gesture, cancel);
  else finishBrushStroke(gesture);
  appState.pointerGesture = null;
  // un simple déplacement de la vue n'a rien changé à la carte
  if (gesture.type === 'pan' && gesture.moved) requestViewRedraw();
  else requestMapRedraw();
}

/** Fin d'un coup de pinceau ou de gomme, quel que soit l'outil ; ne fait rien pour un autre geste. */
export function finishBrushStroke(gesture: PointerGesture) {
  if (gesture.type === 'paint' || gesture.type === 'shapebrush') finishPaintStroke(gesture);
  else if (gesture.type === 'realm') finishRealmStroke(gesture);
  else if (gesture.type === 'fog') finishFogGesture(gesture, false);
  else if (gesture.type === 'erase' || gesture.type === 'deco' || gesture.type === 'pathsmooth')
    finishEraseOrDecoration(gesture);
}

/** Fin du déplacement d'une icône ou de la sélection : un pont se cale sur son tracé, puis la carte est enregistrée. */
export function finishItemMove(gesture: PointerGesture) {
  if (!gesture.pushed) return;
  if (gesture.type === 'move' && SNAP_TO_PATHS[gesture.o.t]) snapItemToPath(gesture.o, true);
  markMapModified();
}

/**
 * Un toucher sans glisser. Renvoie true si le geste est déjà entièrement traité.
 * Selon l'outil : sélectionner l'icône touchée, ouvrir une région, afficher une fiche, poser un élément…
 */
function finishTap(gesture: PointerGesture): boolean {
  if (gesture.fillOnTap) {
    gesture.fillOnTap();
    return false;
  }
  if (gesture.hold) {
    // toucher une icône avec l'outil Placer : on la sélectionne au lieu d'en poser une autre dessus
    appState.selectedItem = { kind: 'obj', item: gesture.hold };
    appState.pointerGesture = null;
    renderOptionsPanel();
    requestMapRedraw();
    return true;
  }
  if (gesture.fogTap) {
    tapFog(gesture.w);
    return false;
  }
  if (gesture.partyTap) {
    tapParty(gesture.w);
    return false;
  }
  // en présentation, ce que cache le brouillard ne s'ouvre pas : ce serait le révéler
  if (gesture.pres && isUnderFog(gesture.w)) {
    hideFiche();
    return false;
  }
  const regionLabel = !gesture.tap && zoneLabelHit(gesture.w);
  if (regionLabel) {
    const regionMap = appState.savedMaps.find((m) => m.id === regionLabel.link);
    if (regionMap) {
      openMap(regionMap);
      appState.pointerGesture = null;
      requestMapRedraw();
      return true;
    }
  }
  if (gesture.pres) {
    const item = itemAt(gesture.w);
    if (item && item.t !== 'text' && !isUnderFog(item)) showFiche(item);
    else hideFiche();
  } else if (gesture.tap && isRealmWireMode()) tapRealmWire(gesture.w);
  else if (gesture.tap) handleMapTap(gesture.w);
  else if (appState.activeTool === 'main') {
    const path = pathAt(gesture.w),
      shapeEdit = appState.selectedItem && appState.selectedItem.shapeEdit;
    // toucher le tracé qu'on remodèle le laisse en mode « Modifier la forme »
    if (!shapeEdit || shapeEdit.path !== path) appState.selectedItem = path ? { kind: 'path', path } : null;
    renderOptionsPanel();
    requestMapRedraw();
  }
  return false;
}

/** Garde l'étape d'annulation si le geste a changé la carte, sinon la retire. */
export function keepUndoStepIfChanged(changed: boolean) {
  if (changed) markMapModified();
  else {
    appState.undoStack.pop();
    updateUndoButtons();
  }
}

/** Fin d'un coup de pinceau de royaume : ses bords se calent sur la côte et les fleuves. */
function finishRealmStroke(gesture: PointerGesture) {
  if (gesture.hit) {
    if (!toolOptions.realmEraseMode) snapBrushStroke(gesture.realmBefore, toolOptions.realmCode);
    keepReshapedRealms(gesture.realmBefore);
    refreshBorderPaths();
    renderRegion(0, 0, appState.currentMap.w - 1, appState.currentMap.h - 1);
  }
  keepUndoStepIfChanged(gesture.hit);
}

/** Ajoute le tracé dessiné (route, rivière, rempart…) et le raccorde aux tracés voisins. */
function finishTraceGesture(gesture: PointerGesture, cancel: boolean) {
  if (!cancel && gesture.pts.length >= 2) {
    pushUndo();
    const path: MapPath = { id: newUniqueId(), t: currentPathType(), pts: gesture.pts, w: toolOptions.pathWidth },
      message = finishTrace(path);
    if (QUAY_PATH_TYPES.includes(path.t)) path.quayKind = toolOptions.quayKinds[path.t];
    giveChosenStreetKinds([path]);
    if (path.t === SEA_ROUTE && toolOptions.crossingKind) path.crossingKind = toolOptions.crossingKind;
    if (path.t === 'quai') turnQuayTowardWater(path, appState.currentMap);
    appState.currentMap.paths.push(path);
    if (path.t === 'riviere') {
      clearTreesUnder(path);
      // le terrain se redessine sans les arbres de forêt qui tombaient dans le lit
      renderRegion(0, 0, appState.currentMap.w - 1, appState.currentMap.h - 1);
    }
    markMapModified();
    if (message) toast(message.charAt(0).toUpperCase() + message.slice(1));
  }
  requestMapRedraw();
}

/** Retire les arbres et buissons posés à la main qui tombent dans le lit d'une rivière. */
function clearTreesUnder(river: MapPath) {
  if (!appState.currentMap.deco || !appState.currentMap.deco.length) return;
  const points = river.pts,
    widths = Array.isArray(river.wd) && river.wd.length === points.length ? river.wd : null;
  appState.currentMap.deco = appState.currentMap.deco.filter((d) => {
    if (!WOODY_DECORATIONS.has(d[0])) return true;
    for (let i = 1; i < points.length; i++) {
      const halfWidth = (widths ? widths[i] : 2.7 * (river.w || 1)) / 2 + 5;
      if (distToSegment(d[1], d[2], points[i - 1][0], points[i - 1][1], points[i][0], points[i][1]) < halfWidth)
        return false;
    }
    return true;
  });
}

/** Fin d'un coup de pinceau (terrain ou forme des terres). */
function finishPaintStroke(gesture: PointerGesture) {
  if (gesture.hit) {
    if (gesture.cellsBefore) eraseUnderNewUnknownLands(gesture.cellsBefore);
    pruneRangeLabels();
    markMapModified();
  } else {
    appState.undoStack.pop();
    updateUndoButtons();
  }
}

/** Plan de ville : remplit de bâtiments la zone entourée. */
function finishCityFillLasso(gesture: PointerGesture, cancel: boolean) {
  toolOptions.cityFillMode = false;
  if (!cancel && gesture.pts.length >= 3) fillZone(gesture.pts);
  renderOptionsPanel();
}

/** Outil Forme en mode lasso : la zone entourée devient terre ou mer. */
function finishShapeLasso(gesture: PointerGesture, cancel: boolean) {
  if (cancel || gesture.pts.length < 3) return;
  pushUndo();
  if (fillLasso(gesture.pts)) {
    pruneRangeLabels();
    markMapModified();
  } else {
    appState.undoStack.pop();
    updateUndoButtons();
  }
}

/** Cadre tracé pour créer une carte de région détaillée. */
function finishRegionBox(gesture: PointerGesture, cancel: boolean) {
  toolOptions.regionDrawMode = false;
  renderOptionsPanel();
  if (cancel) return;
  runBehindLoadingScreen('Création de la région…', () =>
    createRegion(
      Math.min(gesture.w0.x, gesture.w1.x),
      Math.min(gesture.w0.y, gesture.w1.y),
      Math.max(gesture.w0.x, gesture.w1.x),
      Math.max(gesture.w0.y, gesture.w1.y),
    ),
  );
}

/** Cadre de sélection multiple : sélectionne les éléments visibles à l'intérieur (ou l'élément touché). */
function finishSelectionBox(gesture: PointerGesture) {
  const x0 = Math.min(gesture.w0.x, gesture.w1.x),
    x1 = Math.max(gesture.w0.x, gesture.w1.x),
    y0 = Math.min(gesture.w0.y, gesture.w1.y),
    y1 = Math.max(gesture.w0.y, gesture.w1.y);
  if ((x1 - x0) * appState.viewport.s < TINY_BOX_PIXELS && (y1 - y0) * appState.viewport.s < TINY_BOX_PIXELS) {
    const item = itemAt(gesture.w0);
    appState.selectedItem = item
      ? { kind: 'multi', items: [item], rect: [item.x - 10, item.y - 10, item.x + 10, item.y + 10] }
      : null;
  } else {
    const items = appState.currentMap.objs.filter(
      (o) => isItemVisible(o) && o.x >= x0 && o.x <= x1 && o.y >= y0 && o.y <= y1,
    );
    appState.selectedItem = { kind: 'multi', items, rect: [x0, y0, x1, y1] };
  }
  renderOptionsPanel();
}

/**
 * Cadre tracé en mode « Une partie » : choisit la partie du tracé sélectionné que la sinuosité modifiera.
 * Un simple toucher sélectionne le tracé touché, comme d'habitude.
 */
function finishPortionBox(gesture: PointerGesture) {
  const width = Math.abs(gesture.w1.x - gesture.w0.x) * appState.viewport.s,
    height = Math.abs(gesture.w1.y - gesture.w0.y) * appState.viewport.s;
  if (width < TINY_BOX_PIXELS && height < TINY_BOX_PIXELS) {
    const path = pathAt(gesture.w0);
    appState.selectedItem = path ? { kind: 'path', path } : null;
    renderOptionsPanel();
    return;
  }
  const box = [
    Math.min(gesture.w0.x, gesture.w1.x),
    Math.min(gesture.w0.y, gesture.w1.y),
    Math.max(gesture.w0.x, gesture.w1.x),
    Math.max(gesture.w0.y, gesture.w1.y),
  ];
  if (!selectPathPortion(box)) toast('Le cadre doit entourer un bout du tracé sélectionné');
  renderOptionsPanel();
}

/** Annotation MJ dessinée à main levée (ligne, flèche ou zone). */
function finishAnnotationLine(gesture: PointerGesture, cancel: boolean) {
  if (!cancel && gesture.pts.length >= (toolOptions.annotationType === 'zone' ? 3 : 2)) {
    pushUndo();
    if (!appState.currentMap.notes) appState.currentMap.notes = [];
    appState.currentMap.notes.push({
      id: newUniqueId(),
      t: toolOptions.annotationType,
      pts: gesture.pts,
      col: toolOptions.annotationColor,
    });
    markMapModified();
  }
  requestMapRedraw();
}

/** Annotation MJ en cercle, si le cercle est assez grand pour avoir été voulu. */
function finishAnnotationCircle(gesture: PointerGesture, cancel: boolean) {
  if (!cancel && gesture.r * appState.viewport.s > TINY_BOX_PIXELS) {
    pushUndo();
    if (!appState.currentMap.notes) appState.currentMap.notes = [];
    appState.currentMap.notes.push({
      id: newUniqueId(),
      t: 'circle',
      x: gesture.x,
      y: gesture.y,
      r: gesture.r,
      col: toolOptions.annotationColor,
    });
    markMapModified();
  }
  requestMapRedraw();
}

/** Fin d'un coup de gomme, de pinceau de décor ou de pinceau « Lisser » : gardé dans l'historique s'il a changé la carte. */
function finishEraseOrDecoration(gesture: PointerGesture) {
  if (gesture.hit) {
    // une rivière gommée : les arbres de la forêt repoussent à sa place
    if (gesture.type === 'erase' && /paths/i.test(gesture.mode || ''))
      renderRegion(0, 0, appState.currentMap.w - 1, appState.currentMap.h - 1);
    markMapModified();
  } else {
    appState.undoStack.pop();
    updateUndoButtons();
  }
}
