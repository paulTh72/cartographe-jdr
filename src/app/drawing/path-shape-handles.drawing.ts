/**
 * path-shape-handles.drawing
 * Dessin du mode « Modifier la forme » d'un tracé : ses points qu'on tire (ronds aux deux bouts, carrés entre les
 * deux) et, quand on en tient ou survole un, la partie du tracé qu'il fait bouger, en orange.
 * Les tailles sont en pixels d'écran : elles ne changent pas avec le zoom.
 */
import type { PathShapeEdit } from '../services/path-shape/path-shape-edit.service.js';
import { controlPointPositions, portionMovedBy } from '../services/path-shape/path-shape-edit.service.js';
import { tracePolyline } from './paths.drawing.js';
import { circlePath } from './primitives.js';

/** Rayon d'un point rond (bout du tracé), et demi-côté d'un point carré, en pixels. */
const END_POINT_RADIUS_PIXELS = 6;
const MIDDLE_POINT_HALF_SIDE_PIXELS = 5;
/** Le point tenu ou survolé est agrandi de ce facteur. */
const ACTIVE_POINT_GROWTH = 1.4;
/** Épaisseur du trait orange sous la partie qui bouge, en pixels. */
const MOVED_PORTION_WIDTH_PIXELS = 12;
const MOVED_PORTION_COLOR = 'rgba(240,140,40,0.45)';
const ACTIVE_POINT_COLOR = '#f08c28';
const END_POINT_COLOR = '#ffffff';
const MIDDLE_POINT_COLOR = '#555555';
const POINT_OUTLINE_COLOR = '#2a2522';

/** Dessine les points du mode « Modifier la forme » ; `activeIndex` : point tenu ou survolé (-1 : aucun). */
export function drawShapeHandles(
  context: CanvasRenderingContext2D,
  edit: PathShapeEdit,
  activeIndex: number,
  viewScale: number,
) {
  context.save();
  context.setLineDash([]);
  if (activeIndex >= 0) {
    const portion = portionMovedBy(edit, activeIndex);
    if (portion.length > 1) {
      context.strokeStyle = MOVED_PORTION_COLOR;
      context.lineWidth = MOVED_PORTION_WIDTH_PIXELS / viewScale;
      context.lineCap = 'round';
      context.lineJoin = 'round';
      tracePolyline(context, portion);
      context.stroke();
    }
  }
  context.lineWidth = 2 / viewScale;
  context.strokeStyle = POINT_OUTLINE_COLOR;
  controlPointPositions(edit).forEach((point, index) => {
    const isEnd = index === 0 || index === edit.pointCount - 1;
    if (edit.closed && index === edit.pointCount - 1) return;
    drawShapePoint(context, point, isEnd, index === activeIndex, viewScale);
  });
  context.restore();
}

/** Un point : rond s'il est au bout du tracé, carré sinon ; orange et plus grand s'il est tenu ou survolé. */
function drawShapePoint(
  context: CanvasRenderingContext2D,
  point: number[],
  isEnd: boolean,
  isActive: boolean,
  viewScale: number,
) {
  const growth = isActive ? ACTIVE_POINT_GROWTH : 1;
  context.fillStyle = isActive ? ACTIVE_POINT_COLOR : isEnd ? END_POINT_COLOR : MIDDLE_POINT_COLOR;
  if (isEnd) circlePath(context, point[0], point[1], (END_POINT_RADIUS_PIXELS * growth) / viewScale);
  else {
    const halfSide = (MIDDLE_POINT_HALF_SIDE_PIXELS * growth) / viewScale;
    context.beginPath();
    context.rect(point[0] - halfSide, point[1] - halfSide, halfSide * 2, halfSide * 2);
  }
  context.fill();
  context.stroke();
}
