/**
 * flat-crops
 * Les champs en couleur (Aquarelle, DnD peint) : une teinte par culture, un bord de lavis, des sillons droits ou
 * quelques brins d'herbe de pâture, puis la haie.
 */
import { randomAt } from '../../core/utils/math.util.js';
import { PIECE_OFFSET, chooseCropIndex } from './field-hand.js';
import { furrowAngle, parcelCenter, traceParcel } from './field-parcel-outline.js';
import type { FieldParcel } from './field-parcel-shapes.js';
import type { FieldPoint } from './field-roads.js';
import { type FieldTones, furrowColor } from './field-tones.js';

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

/** Ajoute au tracé courant les sillons parallèles d'une parcelle. */
function traceFurrows(c: CanvasRenderingContext2D, parcel: FieldParcel, center: FieldPoint) {
  const angle = furrowAngle(parcel.corners),
    alongX = Math.cos(angle),
    alongY = Math.sin(angle),
    gap = FURROW_GAP + randomAt(parcel.column, parcel.row, 66 + parcel.piece) * FURROW_GAP_SPREAD;
  for (let offset = -FURROW_REACH; offset <= FURROW_REACH; offset += gap) {
    const x = center.x - alongY * offset,
      y = center.y + alongX * offset;
    c.moveTo(x - alongX * FURROW_REACH, y - alongY * FURROW_REACH);
    c.lineTo(x + alongX * FURROW_REACH, y + alongY * FURROW_REACH);
  }
}

/** Ajoute au tracé courant quelques brins d'herbe en « v ». */
function tracePastureTufts(c: CanvasRenderingContext2D, parcel: FieldParcel, center: FieldPoint) {
  const { column, row, piece } = parcel;
  for (let tuft = 0; tuft < PASTURE_TUFTS; tuft++) {
    const x = center.x + (randomAt(column + piece * PIECE_OFFSET, row, 70 + tuft) - 0.5) * PASTURE_SPREAD,
      y = center.y + (randomAt(column + piece * PIECE_OFFSET, row, 80 + tuft) - 0.5) * PASTURE_SPREAD;
    c.moveTo(x - 0.8, y - 1);
    c.lineTo(x, y);
    c.lineTo(x + 0.8, y - 1);
  }
}

/** Peint l'intérieur d'une parcelle : culture, bord du lavis, puis sillons ou herbe de pâture. */
function paintCrop(c: CanvasRenderingContext2D, parcel: FieldParcel, tones: FieldTones) {
  const { corners, column, row, piece } = parcel,
    crop = tones.crops[chooseCropIndex(parcel, tones.crops.length)],
    center = parcelCenter(corners),
    isPasture = randomAt(column + piece * PIECE_OFFSET, row, 64) < PASTURE_SHARE;
  c.save();
  traceParcel(c, corners);
  c.clip();
  c.globalAlpha = CROP_OPACITY;
  c.fillStyle = crop;
  c.fill();
  c.globalAlpha = WASH_EDGE_OPACITY;
  c.strokeStyle = furrowColor(crop);
  c.lineWidth = WASH_EDGE_WIDTH;
  c.stroke();
  c.globalAlpha = tones.furrowOpacity;
  c.strokeStyle = furrowColor(crop);
  c.lineWidth = FURROW_WIDTH;
  c.beginPath();
  if (isPasture) tracePastureTufts(c, parcel, center);
  else traceFurrows(c, parcel, center);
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

/** Dessine les parcelles l'une après l'autre, chacune avec sa haie. */
export function drawFlatCrops(c: CanvasRenderingContext2D, parcels: FieldParcel[], tones: FieldTones) {
  for (const parcel of parcels) drawParcel(c, parcel, tones);
}
