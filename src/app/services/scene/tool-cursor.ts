/**
 * tool-cursor
 * Les cercles qui montrent la taille du pinceau ou de la gomme.
 */
import { isFogBrushMode } from '../../components/map-canvas/gestures/fog-gesture.js';
import { activePointers } from '../../components/map-canvas/gestures/pointers.js';
import { appState } from '../../core/state.js';
import { circlePath } from '../../drawing/primitives.js';
import { toolOptions } from '../../models/editor.model.js';
import { decorationBrushRadius } from '../decoration-brush.service.js';
import { brushRadius } from '../editing/brush.service.js';
import { eraseRadius } from '../editing/eraser.service.js';
import { fogRadius } from '../fog/fog-lifting.service.js';
import { toWorld } from '../view.service.js';

/** Cercle sous la souris : la taille du pinceau, de la gomme ou du semis de décors. */
export function drawBrushCursor(c: CanvasRenderingContext2D) {
  const { handMode, hoverPoint, presentationMode } = appState,
    scale = appState.viewport.s;
  if (!hoverPoint || presentationMode || handMode || activePointers.size || !hasBrush()) return;
  const center = toWorld(hoverPoint.x, hoverPoint.y);
  circlePath(c, center.x, center.y, brushCursorRadius());
  // un trait clair puis un trait sombre plus fin : le cercle se voit sur tous les terrains
  c.strokeStyle = 'rgba(255,255,255,.85)';
  c.lineWidth = 1.5 / scale;
  c.stroke();
  c.strokeStyle = 'rgba(0,0,0,.5)';
  c.lineWidth = 0.7 / scale;
  c.stroke();
}

/** L'outil choisi agit-il sur un rond autour du doigt, avec ses réglages actuels ? */
function hasBrush(): boolean {
  switch (appState.activeTool) {
    case 'erase':
    case 'deco':
      return true;
    case 'paint':
      return !toolOptions.bucketFill;
    case 'realm':
      return toolOptions.realmDrawMode === 'brush';
    case 'trace':
      return toolOptions.pathSmoothMode;
    case 'shape':
      return toolOptions.landShapeMode === 'brush';
    default:
      return isFogBrushMode();
  }
}

/** Rayon de ce rond, en unités de carte. */
function brushCursorRadius(): number {
  const { activeTool, cellSize } = appState;
  if (activeTool === 'erase' || activeTool === 'trace') return eraseRadius();
  if (activeTool === 'deco') return decorationBrushRadius();
  if (isFogBrushMode()) return fogRadius();
  return (brushRadius(toolOptions.brushSize) + 0.6) * cellSize;
}

/** Cercle de la gomme ou du pinceau « Lisser » sous le doigt pendant le geste (écran tactile : pas de survol). */
export function drawEraserCursor(c: CanvasRenderingContext2D) {
  const gesture = appState.pointerGesture;
  if (!gesture || !gesture.last || appState.presentationMode) return;
  if (gesture.type !== 'erase' && gesture.type !== 'pathsmooth') return;
  circlePath(c, gesture.last.x, gesture.last.y, eraseRadius());
  c.fillStyle = 'rgba(224,80,60,.12)';
  c.fill();
  c.strokeStyle = 'rgba(224,80,60,.9)';
  c.lineWidth = 1.8 / appState.viewport.s;
  c.stroke();
}
