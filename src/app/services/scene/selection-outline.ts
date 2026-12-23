/**
 * selection-outline
 * Le contour de ce qui est sélectionné.
 */
import { appState, type Selection } from '../../core/state.js';
import { assetDefinition, iconScale } from '../../drawing/assets.js';
import { drawShapeHandles } from '../../drawing/path-shape-handles.drawing.js';
import { tracePolyline } from '../../drawing/paths.drawing.js';
import { circlePath } from '../../drawing/primitives.js';
import { bridgeFrameOf, keepsTrueLength } from '../../models/bridge.model.js';
import type { MapItem } from '../../models/map.model.js';
import { activeShapePointIndex } from '../path-shape/path-shape-mode.service.js';
import { sinuosityPortionPoints } from '../path-sinuosity.service.js';
import { SELECTION_COLOR } from './gesture-preview.js';
import { textBounds } from './text-bounds.js';

/** Couleur de la partie d'un tracé choisie pour le réglage de sinuosité. */
const PATH_PORTION_COLOR = '#f0a020';
/** Écart entre un élément et son contour, en pixels à l'écran : élément seul, ou élément d'une zone. */
const ITEM_OUTLINE_GAP = 5;
const ZONE_OUTLINE_GAP = 4;

/** Entoure ce qui est sélectionné : élément, tracé ou zone. */
export function drawSelectionOutline(c: CanvasRenderingContext2D) {
  const selection = appState.selectedItem,
    scale = appState.viewport.s;
  if (!selection || appState.presentationMode) return;
  c.strokeStyle = SELECTION_COLOR;
  c.lineWidth = 1.6 / scale;
  c.setLineDash([5 / scale, 4 / scale]);
  if (selection.kind === 'obj') outlineItem(c, selection.item);
  else if (selection.kind === 'path') outlinePath(c, selection);
  else if (selection.kind === 'multi') outlineZone(c, selection);
  c.setLineDash([]);
}

/** Entoure un élément : cadre d'un texte ou d'un pont, cercle pour le reste. */
function outlineItem(c: CanvasRenderingContext2D, item: MapItem) {
  const gap = ITEM_OUTLINE_GAP / appState.viewport.s;
  if (item.t === 'text') {
    const { w: width, h: height } = textBounds(item);
    strokeTurnedBox(c, item, [-width / 2 - 5, -height * 0.65 - 3, width + 10, height * 1.3 + 6]);
    return;
  }
  const definition = assetDefinition(item.t),
    iconSize = iconScale(item, definition, false);
  if (keepsTrueLength(item)) {
    const frame = bridgeFrameOf(item, appState.currentMap.kind === 'city'),
      halfLength = frame.halfLength * iconSize + gap,
      halfWidth = frame.halfWidth * iconSize + gap;
    strokeTurnedBox(c, item, [-halfLength, -halfWidth, halfLength * 2, halfWidth * 2]);
    return;
  }
  circlePath(c, item.x, item.y, definition.r * iconSize + gap);
  c.stroke();
}

/** Trace un cadre [x, y, largeur, hauteur] placé et tourné comme l'élément. */
function strokeTurnedBox(c: CanvasRenderingContext2D, item: MapItem, box: [number, number, number, number]) {
  c.save();
  c.translate(item.x, item.y);
  c.rotate(item.r || 0);
  c.strokeRect(...box);
  c.restore();
}

/** Souligne un tracé, la partie choisie pour la sinuosité, et les points à tirer si on modifie sa forme. */
function outlinePath(c: CanvasRenderingContext2D, { path, shapeEdit, sinuosity }: Selection) {
  const scale = appState.viewport.s;
  c.lineWidth = 2.4 / scale;
  tracePolyline(c, path.pts);
  c.stroke();
  const portion = sinuosity && sinuosityPortionPoints(sinuosity);
  if (portion) {
    c.strokeStyle = PATH_PORTION_COLOR;
    c.lineWidth = 4 / scale;
    tracePolyline(c, portion);
    c.stroke();
  }
  if (shapeEdit) drawShapeHandles(c, shapeEdit, activeShapePointIndex(), scale);
}

/** Entoure chaque élément d'une zone, et la zone elle-même. */
function outlineZone(c: CanvasRenderingContext2D, { items, rect }: Selection) {
  for (const item of items) {
    circlePath(c, item.x, item.y, outlineRadiusOf(item) + ZONE_OUTLINE_GAP / appState.viewport.s);
    c.stroke();
  }
  const [left, top, right, bottom] = rect;
  c.globalAlpha = 0.6;
  c.strokeRect(left, top, right - left, bottom - top);
  c.globalAlpha = 1;
}

/** Rayon du cercle qui entoure un élément d'une zone. */
function outlineRadiusOf(item: MapItem): number {
  if (item.t === 'text') return Math.max(10, textBounds(item).w / 2);
  const definition = assetDefinition(item.t);
  return definition.r * iconScale(item, definition, false);
}
