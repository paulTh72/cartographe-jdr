/**
 * field-drawing
 * Dessine les champs de la carte du monde : des parcelles simples, de même forme dans tous les styles, peintes à la
 * manière du style courant. Les routes et les chemins passent entre elles, sur une bande où le sol reste nu.
 * Étapes : découper les parcelles (field-parcel-shapes), les peindre (field-looks), puis dégager les routes.
 */
import { FieldParcel, ParcelCorner, listBlockParcels } from './field-parcel-shapes.js';
import { BLOCK_UNITS, FieldRoad, indexRoadSegments } from './field-roads.js';
import { fieldLookForCurrentStyle } from './field-looks.js';
import { createMemoryCanvas } from '../../core/utils/canvas.util.js';

/** Dépassement de la haie de chaque côté du passage d'une route. */
const ROADSIDE_HEDGE_WIDTH = 0.65;
/** Débord d'une parcelle hors de son bloc, en blocs. */
const PARCEL_OVERFLOW = 2;

/** Rectangle de blocs de décor, bords compris. */
export interface FieldBlockBox {
  firstX: number;
  firstY: number;
  lastX: number;
  lastY: number;
}

/** Borde chaque route d'une haie, puis efface les champs sous son passage : le sol de la carte y réapparaît. */
function clearRoadGaps(c: CanvasRenderingContext2D, roads: FieldRoad[], roadsideColor: string) {
  const strokeRoads = (extraWidth: number) => {
    for (const { points, gapWidth } of roads) {
      c.beginPath();
      points.forEach(({ x, y }) => c.lineTo(x, y));
      c.lineWidth = gapWidth + extraWidth;
      c.stroke();
    }
  };
  c.save();
  c.lineJoin = 'round';
  c.strokeStyle = roadsideColor;
  // seulement là où il y a déjà un champ : pas de haie en pleine prairie
  c.globalCompositeOperation = 'source-atop';
  strokeRoads(ROADSIDE_HEDGE_WIDTH * 2);
  c.globalCompositeOperation = 'destination-out';
  strokeRoads(0);
  c.restore();
}

/** Peint les champs sur un calque à part, qui couvre ces blocs, pour y effacer le passage des routes sans toucher au sol. */
function drawOnLayer(c: CanvasRenderingContext2D, box: FieldBlockBox, draw: (layer: CanvasRenderingContext2D) => void) {
  const transform = c.getTransform(),
    toPixelX = (blockX: number) => blockX * BLOCK_UNITS * transform.a + transform.e,
    toPixelY = (blockY: number) => blockY * BLOCK_UNITS * transform.d + transform.f,
    left = Math.max(0, Math.floor(toPixelX(box.firstX - PARCEL_OVERFLOW))),
    top = Math.max(0, Math.floor(toPixelY(box.firstY - PARCEL_OVERFLOW))),
    right = Math.min(c.canvas.width, Math.ceil(toPixelX(box.lastX + 1 + PARCEL_OVERFLOW))),
    bottom = Math.min(c.canvas.height, Math.ceil(toPixelY(box.lastY + 1 + PARCEL_OVERFLOW)));
  if (right <= left || bottom <= top) return;
  const layerCanvas = createMemoryCanvas();
  layerCanvas.width = right - left;
  layerCanvas.height = bottom - top;
  const layer = layerCanvas.getContext('2d');
  layer.setTransform(transform.a, 0, 0, transform.d, transform.e - left, transform.f - top);
  draw(layer);
  c.save();
  c.resetTransform();
  c.drawImage(layerCanvas, left, top);
  c.restore();
}

/** Une route passe-t-elle près de ces blocs ? Les autres sont ignorées : un coup de pinceau repeint une petite zone. */
function isRoadNear({ points }: FieldRoad, box: FieldBlockBox): boolean {
  const xs = points.map(({ x }) => x / BLOCK_UNITS),
    ys = points.map(({ y }) => y / BLOCK_UNITS),
    margin = 2 * PARCEL_OVERFLOW + 1;
  return (
    Math.min(...xs) <= box.lastX + margin &&
    Math.max(...xs) >= box.firstX - margin &&
    Math.min(...ys) <= box.lastY + margin &&
    Math.max(...ys) >= box.firstY - margin
  );
}

/**
 * Peint les champs sur les blocs de `box`, avec ce qui déborde des blocs voisins ; `roads` sont les routes et les
 * chemins de la carte.
 */
export function drawWorldFields(
  c: CanvasRenderingContext2D,
  box: FieldBlockBox,
  isField: (column: number, row: number) => boolean,
  roads: FieldRoad[] = [],
) {
  const nearbyRoads = roads.filter((road) => isRoadNear(road, box)),
    look = fieldLookForCurrentStyle(),
    mesh = { isField, roads: indexRoadSegments(nearbyRoads), corners: new Map<string, ParcelCorner>() },
    parcels: FieldParcel[] = [];
  for (let row = box.firstY - PARCEL_OVERFLOW; row <= box.lastY + PARCEL_OVERFLOW; row++)
    for (let column = box.firstX - PARCEL_OVERFLOW; column <= box.lastX + PARCEL_OVERFLOW; column++)
      parcels.push(...listBlockParcels(mesh, column, row));
  if (!parcels.length) return;
  if (!nearbyRoads.length) return look.drawParcels(c, parcels);
  drawOnLayer(c, box, (layer) => {
    look.drawParcels(layer, parcels);
    clearRoadGaps(layer, nearbyRoads, look.roadsideColor);
  });
}
