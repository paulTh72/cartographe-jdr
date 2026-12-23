/**
 * field-drawing
 * Dessine les champs de la carte du monde : des parcelles simples, chacune avec sa culture, ses sillons (ou son
 * herbe de pâture) et sa haie. Les routes et les chemins passent entre elles, sur une bande où le sol reste nu.
 * Étapes : découper les parcelles (field-parcel-shapes), les peindre, puis dégager le passage des routes.
 */
import { randomAt } from '../../core/utils/math.util.js';
import { FieldParcel, ParcelCorner, listBlockParcels } from './field-parcel-shapes.js';
import { BLOCK_UNITS, FieldRoad, indexRoadSegments } from './field-roads.js';
import { FieldTones, fieldTonesForCurrentStyle, furrowColor } from './field-tones.js';
import { createMemoryCanvas } from '../../core/utils/canvas.util.js';

/** Un peu du sol se voit à travers les cultures, pour qu'elles tiennent à la carte. */
const CROP_OPACITY = 0.88;
const HEDGE_OPACITY = 0.6;
/** Bord plus soutenu à l'intérieur de la parcelle, comme un lavis qui a séché. */
const WASH_EDGE_OPACITY = 0.22;
const WASH_EDGE_WIDTH = 3;
const FURROW_WIDTH = 0.5;
/** Écart des sillons : au moins tant, plus jusqu'à tant au hasard. */
const FURROW_GAP = 2.3;
const FURROW_GAP_SPREAD = 1.3;
/** Demi-longueur des sillons et demi-largeur qu'ils couvrent : assez pour la plus grande parcelle. */
const FURROW_REACH = 36;
/** Part des parcelles laissées en pâture, leurs brins d'herbe, et la zone où ils poussent. */
const PASTURE_SHARE = 0.16;
const PASTURE_TUFTS = 7;
const PASTURE_SPREAD = 13;
/** Dépassement de la haie de chaque côté du passage d'une route. */
const ROADSIDE_HEDGE_WIDTH = 0.65;
/** Décalage des tirages d'un morceau de parcelle, pour qu'il n'ait pas la culture du morceau voisin. */
const PIECE_OFFSET = 37;
/** Débord d'une parcelle hors de son bloc, en blocs. */
const PARCEL_OVERFLOW = 2;

/** Rectangle de blocs de décor, bords compris. */
export interface FieldBlockBox {
  firstX: number;
  firstY: number;
  lastX: number;
  lastY: number;
}

/** La culture d'une parcelle ; si le tirage retombe sur celle de gauche, on en prend une autre. */
function chooseCrop({ column, row, piece }: FieldParcel, crops: string[]): string {
  const drawnAt = (x: number) => Math.floor(randomAt(x + piece * PIECE_OFFSET, row, 63) * crops.length),
    drawn = drawnAt(column);
  return crops[drawn === drawnAt(column - 1) ? (drawn + 2) % crops.length : drawn];
}

/** Trace le contour d'une parcelle : anguleux, sauf aux coins isolés du bord de la zone cultivée. */
function traceParcel(c: CanvasRenderingContext2D, corners: ParcelCorner[]) {
  const last = corners[corners.length - 1];
  c.beginPath();
  c.moveTo((last.x + corners[0].x) / 2, (last.y + corners[0].y) / 2);
  corners.forEach((corner, i) => {
    const next = corners[(i + 1) % corners.length],
      middleX = (corner.x + next.x) / 2,
      middleY = (corner.y + next.y) / 2;
    if (corner.isRounded) c.quadraticCurveTo(corner.x, corner.y, middleX, middleY);
    else {
      c.lineTo(corner.x, corner.y);
      c.lineTo(middleX, middleY);
    }
  });
  c.closePath();
}

/** Direction des sillons : le long de la route si la parcelle en borde une, sinon du plus grand côté. */
function furrowAngle(corners: ParcelCorner[]): number {
  let longest = 0,
    angle = 0;
  corners.forEach((corner, i) => {
    const next = corners[(i + 1) % corners.length],
      roadPreference = corner.isOnRoad && next.isOnRoad ? 3 : 1,
      length = Math.hypot(next.x - corner.x, next.y - corner.y) * roadPreference;
    if (length <= longest) return;
    longest = length;
    angle = Math.atan2(next.y - corner.y, next.x - corner.x);
  });
  return angle;
}

/** Ajoute au tracé courant les sillons parallèles d'une parcelle. */
function traceFurrows(c: CanvasRenderingContext2D, parcel: FieldParcel, centerX: number, centerY: number) {
  const angle = furrowAngle(parcel.corners),
    alongX = Math.cos(angle),
    alongY = Math.sin(angle),
    gap = FURROW_GAP + randomAt(parcel.column, parcel.row, 66 + parcel.piece) * FURROW_GAP_SPREAD;
  for (let offset = -FURROW_REACH; offset <= FURROW_REACH; offset += gap) {
    const x = centerX - alongY * offset,
      y = centerY + alongX * offset;
    c.moveTo(x - alongX * FURROW_REACH, y - alongY * FURROW_REACH);
    c.lineTo(x + alongX * FURROW_REACH, y + alongY * FURROW_REACH);
  }
}

/** Ajoute au tracé courant quelques brins d'herbe en « v ». */
function tracePastureTufts(c: CanvasRenderingContext2D, parcel: FieldParcel, centerX: number, centerY: number) {
  const { column, row, piece } = parcel;
  for (let tuft = 0; tuft < PASTURE_TUFTS; tuft++) {
    const x = centerX + (randomAt(column + piece * PIECE_OFFSET, row, 70 + tuft) - 0.5) * PASTURE_SPREAD,
      y = centerY + (randomAt(column + piece * PIECE_OFFSET, row, 80 + tuft) - 0.5) * PASTURE_SPREAD;
    c.moveTo(x - 0.8, y - 1);
    c.lineTo(x, y);
    c.lineTo(x + 0.8, y - 1);
  }
}

/** Peint l'intérieur d'une parcelle : culture, bord du lavis, puis sillons ou herbe de pâture. */
function paintCrop(c: CanvasRenderingContext2D, parcel: FieldParcel, tones: FieldTones) {
  const { corners, column, row, piece } = parcel,
    crop = chooseCrop(parcel, tones.crops),
    centerX = corners.reduce((sum, corner) => sum + corner.x, 0) / corners.length,
    centerY = corners.reduce((sum, corner) => sum + corner.y, 0) / corners.length,
    isPasture = randomAt(column + piece * PIECE_OFFSET, row, 64) < PASTURE_SHARE;
  c.save();
  traceParcel(c, corners);
  c.clip();
  c.globalAlpha = CROP_OPACITY;
  c.fillStyle = crop;
  c.fill();
  c.globalAlpha = WASH_EDGE_OPACITY;
  c.strokeStyle = furrowColor({ ...tones, ink: undefined }, crop);
  c.lineWidth = WASH_EDGE_WIDTH;
  c.stroke();
  c.globalAlpha = tones.furrowOpacity;
  c.strokeStyle = furrowColor(tones, crop);
  c.lineWidth = FURROW_WIDTH;
  c.beginPath();
  if (isPasture) tracePastureTufts(c, parcel, centerX, centerY);
  else traceFurrows(c, parcel, centerX, centerY);
  c.stroke();
  c.restore();
}

/** Dessine une parcelle et sa haie. */
function drawParcel(c: CanvasRenderingContext2D, parcel: FieldParcel, tones: FieldTones) {
  c.save();
  c.lineJoin = 'round';
  paintCrop(c, parcel, tones);
  c.globalAlpha = HEDGE_OPACITY;
  c.strokeStyle = tones.hedge;
  c.lineWidth = tones.hedgeWidth;
  traceParcel(c, parcel.corners);
  c.stroke();
  c.restore();
}

/** Borde chaque route d'une haie, puis efface les champs sous son passage : le sol de la carte y réapparaît. */
function clearRoadGaps(c: CanvasRenderingContext2D, roads: FieldRoad[], hedge: string) {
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
  c.strokeStyle = hedge;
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
    tones = fieldTonesForCurrentStyle(),
    mesh = { isField, roads: indexRoadSegments(nearbyRoads), corners: new Map<string, ParcelCorner>() },
    parcels: FieldParcel[] = [];
  for (let row = box.firstY - PARCEL_OVERFLOW; row <= box.lastY + PARCEL_OVERFLOW; row++)
    for (let column = box.firstX - PARCEL_OVERFLOW; column <= box.lastX + PARCEL_OVERFLOW; column++)
      parcels.push(...listBlockParcels(mesh, column, row));
  if (!parcels.length) return;
  const drawParcels = (target: CanvasRenderingContext2D) =>
    parcels.forEach((parcel) => drawParcel(target, parcel, tones));
  if (!nearbyRoads.length) return drawParcels(c);
  drawOnLayer(c, box, (layer) => {
    drawParcels(layer);
    clearRoadGaps(layer, nearbyRoads, tones.hedge);
  });
}
