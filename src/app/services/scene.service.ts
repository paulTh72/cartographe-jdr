/**
 * scene.service
 * Boucle de rendu : demande une nouvelle image quand quelque chose a changé, et la compose.
 * Le dessin de la carte et de ce que montrent les outils est dans `scene/`.
 */
import { syncNamesButton } from '../components/header/header.component.js';
import { activePointers } from '../components/map-canvas/gestures/pointers.js';
import { isRealmWireMode, WIRE_SNAP_PIXELS } from '../components/map-canvas/gestures/realm-wire-gesture.js';
import { syncFogViewButton } from '../components/map-canvas/fog-view-button.js';
import { syncPresentationFogButton } from '../components/map-canvas/presentation-fog-button.js';
import { syncPlayersBar } from '../components/players-bar/players-bar.component.js';
import { updateSelectionBar } from '../components/selection-bar/selection-bar.component.js';
import { useStyle } from '../core/render-style.js';
import { appState } from '../core/state.js';
import { drawMeasure } from '../drawing/measure.drawing.js';
import { drawBorderWires, drawWire } from '../drawing/realm-wire.drawing.js';
import { isWaitAnnounced, runWithLoadingBadge } from '../shared/loading-badge.service.js';
import { mapCanvasFilter } from './map-canvas-filter.js';
import { schedulePlayersRefresh } from './players-window/players-window.service.js';
import { currentBorderGraph } from './realm-borders/border-graph.service.js';
import { currentWire, wirePreview } from './realm-borders/realm-wire.service.js';
import {
  drawSceneFromSnapshot,
  drawSceneInSnapshot,
  forgetSceneSnapshot,
  markSnapshotCells,
} from './scene-snapshot.service.js';
import { drawBoxPreview } from './scene/gesture-preview.js';
import { drawVisibleScene } from './scene/map-scene.js';
import { drawSelectionOutline } from './scene/selection-outline.js';
import { drawBrushCursor, drawEraserCursor } from './scene/tool-cursor.js';
import { fitCanvasToScreen, toWorld } from './view.service.js';
import type { CellBox } from './world-decor.js';

/** Dessine une image à l'écran : la carte, puis ce que l'outil en cours montre par-dessus. */
export function renderFrame() {
  appState.redrawPending = false;
  updateInterface();
  fitCanvasToScreen();
  const { canvas, canvasCtx: c, pixelRatio, viewport } = appState;
  c.setTransform(pixelRatio, 0, 0, pixelRatio, 0, 0);
  c.clearRect(0, 0, canvas.clientWidth, canvas.clientHeight);
  if (!appState.currentMap) return;
  if (hasMapChanged) measureMapDrawing();
  c.save();
  c.translate(viewport.x, viewport.y);
  c.scale(viewport.s, viewport.s);
  // pendant un geste, la carte change à chaque image : la garder ne servirait à rien
  if (hasMapChanged && appState.pointerGesture) drawVisibleScene(c);
  else if (hasMapChanged) drawSceneInSnapshot(c, drawVisibleScene);
  else drawSceneFromSnapshot(c, drawVisibleScene, requestViewRedraw);
  hasMapChanged = false;
  if (appState.activeTool === 'measure' || appState.travelSteps?.length) drawMeasure(c);
  if (isRealmWireMode() && !appState.presentationMode) drawRealmWireMode();
  drawSelectionOutline(c);
  drawBoxPreview(c);
  drawBrushCursor(c);
  drawEraserCursor(c);
  c.restore();
}

/** Met à jour les boutons et les barres qui dépendent de la carte, et le filtre de couleur de son style. */
function updateInterface() {
  updateSelectionBar();
  syncNamesButton();
  syncFogViewButton();
  syncPresentationFogButton();
  syncPlayersBar();
  if (!appState.currentMap) return;
  useStyle(appState.currentMap.style);
  const filter = mapCanvasFilter();
  // changer le filtre, même pour le même, oblige le navigateur à recomposer la page
  if (appState.canvas.style.filter !== filter) appState.canvas.style.filter = filter;
}

/** Mode « Fil de fer » des royaumes : les frontières à tirer, ou le fil en cours et son bout élastique. */
function drawRealmWireMode() {
  const context = appState.canvasCtx,
    scale = appState.viewport.s,
    gesture = appState.pointerGesture,
    wire = currentWire(),
    graph = currentBorderGraph();
  drawBorderWires(context, graph, (gesture && gesture.borderDrag) || null, !wire, scale);
  if (!wire) return;
  const hover =
    appState.hoverPoint && !activePointers.size ? toWorld(appState.hoverPoint.x, appState.hoverPoint.y) : null;
  drawWire(context, graph.grid, wire, hover ? wirePreview(hover, WIRE_SNAP_PIXELS / scale) : [], scale);
}

/** La carte a changé depuis la dernière image : il faut la redessiner en entier. */
let hasMapChanged = true;

/** Au-delà de cette durée (ms), redessiner la carte se remarque : on l'annonce avec la pastille de chargement. */
const NOTICEABLE_DRAWING_MS = 100;
/** Temps pris par le dernier dessin de toute la carte (ms), jusqu'à l'image suivante. Il dépend de l'appareil et de la carte. */
let lastMapDrawingMs = 0;

/** À appeler au début d'un dessin de toute la carte, pour savoir combien de temps il prend. */
function measureMapDrawing() {
  const startedAt = performance.now();
  requestAnimationFrame(() => (lastMapDrawingMs = performance.now() - startedAt));
}

/** Dessine l'image demandée. Si la carte est longue à redessiner, la pastille le dit d'abord, sauf pendant un geste. */
function renderRequestedFrame() {
  const isSlow = hasMapChanged && lastMapDrawingMs > NOTICEABLE_DRAWING_MS;
  if (isSlow && !appState.pointerGesture && !isWaitAnnounced()) runWithLoadingBadge(renderFrame);
  else renderFrame();
}

/** Redessine toute la carte à la prochaine image : à appeler dès que quelque chose y a changé. */
export const requestMapRedraw = () => {
  hasMapChanged = true;
  forgetSceneSnapshot();
  schedulePlayersRefresh();
  requestViewRedraw();
};

/** Redessine à la prochaine image la partie de la carte dont le terrain vient d'être repeint, sans toucher au reste. */
export const requestTerrainRedraw = (box: CellBox | null) => {
  if (box) markSnapshotCells(box);
  schedulePlayersRefresh();
  requestViewRedraw();
};

/**
 * Redessine la vue à la prochaine image, sans redessiner la carte : pour un déplacement, un zoom, ou ce qui se
 * dessine par-dessus (sélection, cercle du pinceau, point survolé). Bien plus rapide que requestMapRedraw.
 */
export const requestViewRedraw = () => {
  if (!appState.redrawPending) {
    appState.redrawPending = true;
    requestAnimationFrame(renderRequestedFrame);
  }
};
