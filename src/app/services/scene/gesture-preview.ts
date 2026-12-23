/**
 * gesture-preview
 * Ce que montre un geste en cours avant qu'on lève le doigt : tracé, lasso, annotation, cadre.
 */
import { INK } from '../../core/constants.js';
import { appState } from '../../core/state.js';
import { drawNote } from '../../drawing/notes.drawing.js';
import { drawPath } from '../../drawing/paths.drawing.js';
import { toolOptions } from '../../models/editor.model.js';
import { currentPathType } from '../editing/tool-choice.js';

const LASSO_COLORS = { fill: 'rgba(224,150,60,.35)', addLand: 'rgba(179,204,132,.55)', addSea: 'rgba(70,120,150,.55)' };
/** Contour des cadres et de ce qui est sélectionné. */
export const SELECTION_COLOR = '#e0503c';

/** Le tracé ou le lasso en cours sous le doigt. */
export function drawGesturePreview(c: CanvasRenderingContext2D) {
  const gesture = appState.pointerGesture;
  if (!gesture) return;
  if (gesture.type === 'trace' && gesture.pts.length > 1) drawTracedPath(c, gesture.pts);
  if ((gesture.type === 'lasso' || gesture.type === 'flasso') && gesture.pts.length > 1)
    drawLasso(c, gesture.pts, lassoColor(gesture.type === 'flasso'));
}

/** Le tracé en cours, déjà dessiné comme il sera sur la carte. */
function drawTracedPath(c: CanvasRenderingContext2D, points: number[][]) {
  const type = currentPathType();
  const path = {
    t: type,
    pts: points,
    w: toolOptions.pathWidth,
    quayKind: toolOptions.quayKinds[type],
    crossingKind: toolOptions.crossingKind,
  };
  drawPath(c, path, appState.currentMap.kind);
}

/** Couleur du lasso : remplissage d'une zone de ville, terre ajoutée ou mer ajoutée. */
function lassoColor(fillsCityZone: boolean): string {
  if (fillsCityZone) return LASSO_COLORS.fill;
  return toolOptions.landShapeAdds ? LASSO_COLORS.addLand : LASSO_COLORS.addSea;
}

/** Une zone entourée au doigt ; le trait qui la ferme est en pointillés. */
function drawLasso(c: CanvasRenderingContext2D, points: number[][], fillColor: string) {
  const scale = appState.viewport.s,
    first = points[0],
    last = points[points.length - 1];
  c.beginPath();
  c.moveTo(first[0], first[1]);
  for (const [x, y] of points) c.lineTo(x, y);
  c.closePath();
  c.fillStyle = fillColor;
  c.fill();
  c.lineJoin = 'round';
  c.strokeStyle = INK;
  c.lineWidth = 2 / scale;
  c.setLineDash([]);
  c.stroke();
  c.setLineDash([6 / scale, 5 / scale]);
  c.strokeStyle = '#fff';
  c.beginPath();
  c.moveTo(last[0], last[1]);
  c.lineTo(first[0], first[1]);
  c.stroke();
  c.setLineDash([]);
}

/** L'annotation en cours sous le doigt : flèche, zone ou cercle. */
export function drawNotePreview(c: CanvasRenderingContext2D) {
  const gesture = appState.pointerGesture;
  if (!gesture) return;
  if (gesture.type === 'annot' && gesture.pts.length > 1)
    drawNote(c, { t: toolOptions.annotationType, pts: gesture.pts, col: toolOptions.annotationColor });
  if (gesture.type === 'acirc' && gesture.r > 0)
    drawNote(c, { t: 'circle', x: gesture.x, y: gesture.y, r: gesture.r, col: toolOptions.annotationColor });
}

/** Le cadre tiré à la souris ou au doigt : sélection, nouvelle région ou partie d'un tracé. */
export function drawBoxPreview(c: CanvasRenderingContext2D) {
  const gesture = appState.pointerGesture,
    scale = appState.viewport.s;
  if (!gesture || !['box', 'rbox', 'portionbox'].includes(gesture.type)) return;
  const { w0: start, w1: end } = gesture,
    left = Math.min(start.x, end.x),
    top = Math.min(start.y, end.y),
    width = Math.abs(end.x - start.x),
    height = Math.abs(end.y - start.y);
  c.setLineDash([6 / scale, 4 / scale]);
  c.strokeStyle = SELECTION_COLOR;
  c.lineWidth = 1.6 / scale;
  c.fillStyle = 'rgba(224,80,60,.08)';
  c.fillRect(left, top, width, height);
  c.strokeRect(left, top, width, height);
  c.setLineDash([]);
}
