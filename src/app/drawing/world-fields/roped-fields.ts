/**
 * roped-fields
 * Les champs de la carte de pirate : un papier taché, des sillons courbes à la plume, et des piquets reliés par une
 * corde autour de chaque parcelle.
 */
import { fadeColor } from '../plazas/plaza-colors.js';
import type { Point } from '../sea-waves/wave-brush.js';
import {
  type FieldHand,
  chooseCropIndex,
  curveAlong,
  drawByHand,
  pointOnSide,
  pressure,
  quillStroke,
  shakeSide,
} from './field-hand.js';
import { type ParcelSide, furrowAngle, longestSide, parcelCenter } from './field-parcel-outline.js';
import type { FieldParcel, ParcelCorner } from './field-parcel-shapes.js';

/** Encre brune de la carte de pirate. */
export const QUILL_INK = '#3a2414';
/** Teintes du papier, une par culture. */
const PAPERS = ['#e3cb8e', '#d3b574', '#ead9a8', '#cfae6c', '#dcc285'];
const PAPER_OPACITY = 0.7;
/** Tache du papier : claire au cœur, roussie au bord. */
const STAIN_LIGHT = 'rgba(255,240,200,0.35)';
const STAIN_MIDDLE = 'rgba(130,84,40,0.05)';
const STAIN_EDGE = 'rgba(120,74,34,0.3)';
/** Rayon de la tache (en part du plus grand côté) et écart de son cœur. */
const STAIN_REACH = 0.75;
const STAIN_WANDER = 8;
/** Écart entre deux sillons ; le plus large porte aussi de petits traits. */
const FURROW_GAPS = [2.1, 2.6, 1.9, 3];
const WIDEST_GAP = 3;
/** Distance couverte par les sillons de chaque côté du centre : assez pour la plus grande parcelle. */
const FURROW_REACH = 26;
/** Creux des sillons courbes : au moins tant, plus jusqu'à tant au hasard. */
const FURROW_BOW = 1.6;
const FURROW_BOW_SPREAD = 1.8;
/** Longueur d'un coup de plume, et sa part de hasard. */
const FURROW_STROKE = 7;
const FURROW_STROKE_SPREAD = 13;
const FURROW_WIDTH = 0.5;
/** Écart entre deux piquets, et leur épaisseur. */
const STAKE_GAP = 3.2;
const STAKE_WIDTH = 0.72;
const ROPE_WIDTH = 0.42;

/** Peint le papier taché d'une parcelle. */
function paintStain({ context, random }: FieldHand, parcel: FieldParcel) {
  const center = parcelCenter(parcel.corners),
    x = center.x + (random() - 0.5) * STAIN_WANDER,
    y = center.y + (random() - 0.5) * STAIN_WANDER,
    stain = context.createRadialGradient(x, y, 1, x, y, longestSide(parcel.corners) * STAIN_REACH);
  stain.addColorStop(0, STAIN_LIGHT);
  stain.addColorStop(0.7, STAIN_MIDDLE);
  stain.addColorStop(1, STAIN_EDGE);
  context.globalAlpha = PAPER_OPACITY;
  context.fillStyle = PAPERS[chooseCropIndex(parcel, PAPERS.length)];
  context.fill();
  context.globalAlpha = 1;
  context.fillStyle = stain;
  context.fill();
}

/** Sillons parallèles d'une parcelle : `(t, shift)` donne le point à la distance `t` sur le sillon écarté de `shift`. */
function bowedFurrows(corners: ParcelCorner[], bow: number): (t: number, shift: number) => Point {
  const center = parcelCenter(corners),
    angle = furrowAngle(corners),
    alongX = Math.cos(angle),
    alongY = Math.sin(angle),
    size = longestSide(corners);
  return (t, shift) => {
    const across = shift + Math.cos((t / size) * 2.6) * bow;
    return [center.x + alongX * t - alongY * across, center.y + alongY * t + alongX * across];
  };
}

/** Peint l'intérieur d'une parcelle : le papier, puis les sillons en coups de plume interrompus. */
function paintInside(hand: FieldHand, parcel: FieldParcel) {
  paintStain(hand, parcel);
  const { random } = hand,
    gap = FURROW_GAPS[chooseCropIndex(parcel, FURROW_GAPS.length)],
    side = random() < 0.5 ? -1 : 1,
    pointAt = bowedFurrows(parcel.corners, side * (FURROW_BOW + random() * FURROW_BOW_SPREAD)),
    reach = longestSide(parcel.corners) * 0.6,
    ink = fadeColor(QUILL_INK, 0.72),
    paleInk = fadeColor(QUILL_INK, 0.6);
  for (let shift = -FURROW_REACH; shift < FURROW_REACH; shift += gap * (0.88 + random() * 0.24)) {
    const furrowShift = shift;
    let start = -reach - random() * 6;
    while (start < reach) {
      const end = start + FURROW_STROKE + random() * FURROW_STROKE_SPREAD,
        furrow = curveAlong(4, start, end, (t) => pointAt(t, furrowShift));
      quillStroke(hand, furrow, (t) => FURROW_WIDTH * pressure(t) + 0.06, ink);
      if (gap === WIDEST_GAP) {
        const quarter = (end - start) / 4,
          echo = curveAlong(2, start + quarter, end - quarter, (t) => pointAt(t, furrowShift + 0.8));
        quillStroke(hand, echo, (t) => 0.3 * (1 - t) + 0.04, paleInk);
      }
      start = end + 0.8 + random() * 1.2;
    }
  }
}

/** Tend une corde le long d'un côté, entre des piquets plantés droit. */
function paintSide(hand: FieldHand, side: ParcelSide) {
  const { random } = hand,
    rope = shakeSide(side, random, 0.45),
    stakeCount = Math.max(1, Math.round(side.length / STAKE_GAP));
  quillStroke(hand, rope, (t) => ROPE_WIDTH * (1 - t * 0.4), fadeColor(QUILL_INK, 0.82));
  for (let stake = 0; stake < stakeCount; stake++) {
    const [x, y] = pointOnSide({ ...side, points: rope }, stake / stakeCount),
      lean = (random() - 0.5) * 0.35,
      post: Point[] = [
        [x, y + 0.55],
        [x + lean / 2, y - 0.4],
        [x + lean, y - 1.35],
      ];
    quillStroke(hand, post, (t) => STAKE_WIDTH - 0.2 * t, fadeColor(QUILL_INK, 0.92));
  }
}

/** Dessine les champs de la carte de pirate. */
export function drawRopedFields(c: CanvasRenderingContext2D, parcels: FieldParcel[]) {
  drawByHand(c, parcels, paintInside, paintSide);
}
