/**
 * ink-wash-fields
 * Les champs de Brigandine, au lavis d'encre de Chine : un gris fondu par parcelle, plus soutenu au bord comme un
 * lavis qui a séché, quelques passages de pinceau sec, et un trait clair entre les parcelles.
 */
import { fadeColor } from '../plazas/plaza-colors.js';
import {
  type FieldHand,
  type FieldRow,
  between,
  chooseCropIndex,
  curveAlong,
  drawByHand,
  listRows,
  quillStroke,
} from './field-hand.js';
import { type ParcelSide, furrowAngle, longestSide, parcelCenter, traceParcel } from './field-parcel-outline.js';
import type { FieldParcel } from './field-parcel-shapes.js';

/** Trait clair laissé entre les parcelles. */
export const WASH_BORDER = '#d3d3ce';
const BORDER_WIDTH = 0.95;
const INK = '#1c1c1e';
/** Papier sous le lavis, plus clair que le sol. */
const PAPER = 'rgba(238,238,234,0.75)';
/** Force du lavis, une par culture : 0 laisse le papier, 1 donnerait du noir. */
const WASH_STRENGTHS = [0.62, 0.2, 0.44, 0.1, 0.32];
/** Bord plus soutenu, comme un lavis qui a séché. */
const DRIED_EDGE_WIDTH = 2.6;
const DRIED_EDGE_SHARE = 0.28;
/** Écart des passages de pinceau sec, et part de ceux qui manquent. */
const BRUSH_GAP = 3.4;
const BRUSH_INSET = 1;
const MISSING_BRUSH_SHARE = 0.12;
/** Poils du pinceau qui marquent le papier à chaque passage, et leur écart. */
const BRISTLES = 4;
const BRISTLE_GAP = 0.36;

/** Peint le lavis d'une parcelle, foncé d'un côté et clair de l'autre. */
function paintWash({ context, random }: FieldHand, parcel: FieldParcel, strength: number) {
  const { corners } = parcel,
    center = parcelCenter(corners),
    reach = longestSide(corners) * 0.62,
    side = random() < 0.5 ? 1 : -1,
    angle = furrowAngle(corners) + (side * Math.PI) / 2 + (random() - 0.5) * 0.8,
    reachX = Math.cos(angle) * reach,
    reachY = Math.sin(angle) * reach,
    wash = context.createLinearGradient(center.x - reachX, center.y - reachY, center.x + reachX, center.y + reachY);
  wash.addColorStop(0, fadeColor(INK, strength * 1.05));
  wash.addColorStop(0.45, fadeColor(INK, strength * 0.62));
  wash.addColorStop(1, fadeColor(INK, strength * 0.18));
  for (const fill of [PAPER, wash]) {
    context.fillStyle = fill;
    context.fill();
  }
  traceParcel(context, corners);
  context.lineWidth = DRIED_EDGE_WIDTH;
  context.strokeStyle = fadeColor(INK, strength * DRIED_EDGE_SHARE);
  context.stroke();
}

/** Un passage de pinceau sec le long d'un rang : quelques poils côte à côte, qui s'arrêtent chacun où ils veulent. */
function paintDryBrush(hand: FieldHand, row: FieldRow, color: string) {
  const { random } = hand,
    start = between(row.start, row.end, random() * 0.2),
    end = between(row.start, row.end, 0.66 + random() * 0.34),
    phase = random() * 9;
  for (let bristle = 0; bristle < BRISTLES; bristle++) {
    const shift = (bristle - (BRISTLES - 1) / 2) * BRISTLE_GAP + (random() - 0.5) * 0.15,
      width = bristle === 1 ? 0.42 : 0.26,
      from = between(start, end, random() * 0.12),
      to = between(start, end, 1 - random() * 0.45),
      line = curveAlong(4, from, to, (t) => row.at(t, shift + Math.sin(t * 0.45 + phase) * 0.3));
    quillStroke(hand, line, (t) => width * (1 - t * 0.75) + 0.04, color);
  }
}

/** Peint l'intérieur d'une parcelle : le lavis, puis le pinceau sec dans le sens des sillons. */
function paintInside(hand: FieldHand, parcel: FieldParcel) {
  const strength = WASH_STRENGTHS[chooseCropIndex(parcel, WASH_STRENGTHS.length)],
    color = fadeColor(INK, 0.22 + strength * 0.6);
  paintWash(hand, parcel, strength);
  for (const row of listRows(parcel.corners, furrowAngle(parcel.corners), BRUSH_GAP, BRUSH_INSET, hand.random))
    if (hand.random() > MISSING_BRUSH_SHARE) paintDryBrush(hand, row, color);
}

/** Laisse un trait clair le long d'un côté. */
function paintSide({ context }: FieldHand, { points }: ParcelSide) {
  context.save();
  context.beginPath();
  for (const [x, y] of points) context.lineTo(x, y);
  context.lineCap = context.lineJoin = 'round';
  context.lineWidth = BORDER_WIDTH;
  context.strokeStyle = WASH_BORDER;
  context.stroke();
  context.restore();
}

/** Dessine les champs de Brigandine. */
export function drawInkWashFields(c: CanvasRenderingContext2D, parcels: FieldParcel[]) {
  drawByHand(c, parcels, paintInside, paintSide);
}
