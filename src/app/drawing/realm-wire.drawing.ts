/**
 * realm-wire.drawing
 * Dessin du mode « Fil de fer » des royaumes : les frontières en trait fin avec leurs points à tirer, et le fil
 * qu'on est en train de poser. Les tailles sont en pixels d'écran : elles ne changent pas avec le zoom.
 */
import type { BorderDrag } from '../services/realm-borders/border-drag.service.js';
import type { BorderGraph } from '../services/realm-borders/border-graph.service.js';
import { nodePoint, softenedLine } from '../services/realm-borders/realm-lattice.js';
import type { RealmGrid } from '../services/realm-borders/realm-lattice.js';
import type { RealmWire } from '../services/realm-borders/realm-wire.service.js';
import { circlePath } from './primitives.js';

/** Trait sombre, sur un liseré clair qui le détache de tous les styles de carte. */
const LINE_WIDTH_PIXELS = 1.8;
const HALO_WIDTH_PIXELS = 4.5;
const LINE_COLOR = '#2a2522';
const HALO_COLOR = 'rgba(255,255,255,.8)';
/** Le fil en cours, et la frontière qu'on tire. */
const ACTIVE_COLOR = '#e07a18';
const HANDLE_RADIUS_PIXELS = 5;
/** Le premier point du fil est plus gros : c'est lui qu'on touche pour fermer. */
const FIRST_POINT_RADIUS_PIXELS = 8;
/** Tirets du bout de fil qui suit la souris. */
const PREVIEW_DASH_PIXELS = [6, 5];

/** Trace une suite de nœuds, marches adoucies. */
function strokeNodes(
  context: CanvasRenderingContext2D,
  grid: RealmGrid,
  nodes: number[],
  color: string,
  scale: number,
) {
  if (nodes.length < 2) return;
  const points = softenedLine(grid, nodes);
  context.beginPath();
  context.moveTo(points[0][0], points[0][1]);
  for (const [x, y] of points.slice(1)) context.lineTo(x, y);
  context.lineJoin = 'round';
  context.lineCap = 'round';
  context.strokeStyle = HALO_COLOR;
  context.lineWidth = HALO_WIDTH_PIXELS / scale;
  context.stroke();
  context.strokeStyle = color;
  context.lineWidth = LINE_WIDTH_PIXELS / scale;
  context.stroke();
}

/** Un point à tirer. */
function drawPoint(context: CanvasRenderingContext2D, grid: RealmGrid, node: number, fill: string, radius: number) {
  const [x, y] = nodePoint(grid, node);
  circlePath(context, x, y, radius);
  context.fillStyle = fill;
  context.fill();
  context.strokeStyle = LINE_COLOR;
  context.stroke();
}

/** Les frontières existantes ; `drag` : le point tiré, dont les portions sont montrées à leur nouvelle place. */
export function drawBorderWires(
  context: CanvasRenderingContext2D,
  graph: BorderGraph,
  drag: BorderDrag | null,
  withHandles: boolean,
  scale: number,
) {
  context.save();
  context.setLineDash([]);
  const shown = drag ? drag.graph : graph;
  for (const portion of shown.portions)
    if (!drag || (portion.from !== drag.handleIndex && portion.to !== drag.handleIndex))
      strokeNodes(context, shown.grid, portion.nodes, LINE_COLOR, scale);
  if (drag) for (const portion of drag.portions) strokeNodes(context, shown.grid, portion.after, ACTIVE_COLOR, scale);
  context.lineWidth = LINE_WIDTH_PIXELS / scale;
  if (withHandles)
    shown.handles.forEach((handle, index) => {
      if (!drag || index !== drag.handleIndex)
        drawPoint(context, shown.grid, handle.node, '#ffffff', HANDLE_RADIUS_PIXELS / scale);
    });
  if (drag) drawPoint(context, shown.grid, drag.target, ACTIVE_COLOR, FIRST_POINT_RADIUS_PIXELS / scale);
  context.restore();
}

/** Le fil en cours, avec le bout élastique `preview` qui va jusqu'à la souris. */
export function drawWire(
  context: CanvasRenderingContext2D,
  grid: RealmGrid,
  wire: RealmWire,
  preview: number[],
  scale: number,
) {
  context.save();
  context.setLineDash(PREVIEW_DASH_PIXELS.map((pixels) => pixels / scale));
  strokeNodes(context, grid, preview, ACTIVE_COLOR, scale);
  context.setLineDash([]);
  for (const segment of wire.segments) strokeNodes(context, grid, segment, ACTIVE_COLOR, scale);
  context.lineWidth = LINE_WIDTH_PIXELS / scale;
  wire.points.forEach((node, index) =>
    drawPoint(
      context,
      grid,
      node,
      index ? '#ffffff' : ACTIVE_COLOR,
      (index ? HANDLE_RADIUS_PIXELS : FIRST_POINT_RADIUS_PIXELS) / scale,
    ),
  );
  context.restore();
}
