/**
 * strip-fields
 * Les champs de DnD encre, gravés : chaque parcelle est divisée en longues lanières un peu courbes, comme les champs
 * du Moyen Âge. Une lanière sur trois est ombrée de tailles courtes, une autre porte deux longs traits, la dernière
 * reste nue. Une haie appuyée du côté de l'ombre entoure la parcelle.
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
  pointOnSide,
  quillStroke,
  shakeSide,
} from './field-hand.js';
import { type ParcelSide, furrowAngle } from './field-parcel-outline.js';
import type { FieldParcel } from './field-parcel-shapes.js';

/** Encre brun-noir de DnD encre. */
export const ENGRAVING_INK = '#241a12';
/** Teintes du papier, une par culture. */
const PAPERS = ['#f1e6c6', '#ecdfba', '#f4ebd0', '#eee2c0'];
const PAPER_OPACITY = 0.9;
/** Largeur d'une lanière, et creux de sa courbe. */
const STRIP_WIDTH = 3.3;
const STRIP_BOW = 2.4;
/** Les trois sortes de lanières, qui se suivent dans la parcelle : ombrée, à longs traits, nue. */
const STRIP_KINDS = 3;
const SHADED_STRIP = 0;
const LINED_STRIP = 1;
/** Place des deux longs traits dans la largeur d'une lanière. */
const LINE_SHIFTS = [1.1, 2.1];
/** Écart des tailles courtes d'une lanière ombrée, puis du pied de la haie. */
const HATCH_GAP = 0.8;
const HATCH_GAP_SPREAD = 0.35;
const HEDGE_HATCH_GAP = 0.95;
const HEDGE_HATCH_GAP_SPREAD = 0.6;
/** Épaisseur de la haie, à l'ombre et à la lumière. */
const SHADED_HEDGE_WIDTH = 0.92;
const LIT_HEDGE_WIDTH = 0.48;

/** Écart d'une lanière courbe à la distance `t` : nul aux bouts, `bow` au milieu. */
const bowAt = ({ start, end }: FieldRow, bow: number, t: number) =>
  Math.sin(((t - start) / (end - start)) * Math.PI) * bow;

/** Ombre une lanière de tailles courtes, perpendiculaires à son bord. */
function hatchStrip(hand: FieldHand, strip: FieldRow, bow: number) {
  const { random } = hand,
    ink = fadeColor(ENGRAVING_INK, 0.8);
  for (let t = strip.start + 0.5; t < strip.end; t += HATCH_GAP + random() * HATCH_GAP_SPREAD) {
    const shift = bowAt(strip, bow, t),
      length = 1.5 + random() * 1.3,
      hatch = [strip.at(t, shift + 0.1), strip.at(t + 0.35, shift + length / 2), strip.at(t + 0.5, shift + length)];
    quillStroke(hand, hatch, (share) => 0.42 * (1 - share) + 0.06, ink);
  }
}

/** Trace deux longs traits qui s'effilent dans une lanière. */
function lineStrip(hand: FieldHand, strip: FieldRow, bow: number) {
  const { random } = hand,
    ink = fadeColor(ENGRAVING_INK, 0.7);
  for (const lineShift of LINE_SHIFTS) {
    const from = between(strip.start, strip.end, random() * 0.3),
      to = between(strip.start, strip.end, 0.6 + random() * 0.4),
      line = curveAlong(4, from, to, (t) => strip.at(t, lineShift + bowAt(strip, bow, t)));
    quillStroke(hand, line, (share) => 0.3 * (1 - share) + 0.06, ink);
  }
}

/** Peint l'intérieur d'une parcelle : le papier, puis les lanières. */
function paintInside(hand: FieldHand, parcel: FieldParcel) {
  const { context, random } = hand,
    crop = chooseCropIndex(parcel, PAPERS.length),
    ink = fadeColor(ENGRAVING_INK, 0.85);
  context.globalAlpha = PAPER_OPACITY;
  context.fillStyle = PAPERS[crop];
  context.fill();
  context.globalAlpha = 1;
  const strips = listRows(parcel.corners, furrowAngle(parcel.corners), STRIP_WIDTH, 0, random),
    bow = (random() - 0.5) * STRIP_BOW;
  strips.forEach((strip, i) => {
    const edge = curveAlong(4, strip.start, strip.end, (t) => strip.at(t, bowAt(strip, bow, t))),
      kind = (i + crop) % STRIP_KINDS;
    quillStroke(hand, edge, (share) => 0.3 + 0.28 * Math.sin(share * Math.PI), ink);
    if (kind === SHADED_STRIP) hatchStrip(hand, strip, bow);
    if (kind === LINED_STRIP) lineStrip(hand, strip, bow);
  });
}

/** Dessine la haie le long d'un côté ; à l'ombre, elle est plus épaisse et porte de petites tailles. */
function paintSide(hand: FieldHand, side: ParcelSide) {
  const { random } = hand,
    hedge = shakeSide(side, random, 0.35),
    width = side.isShaded ? SHADED_HEDGE_WIDTH : LIT_HEDGE_WIDTH,
    phase = random() * 9;
  quillStroke(hand, hedge, (t) => width * (0.7 + 0.3 * Math.sin(t * 9 + phase)), fadeColor(ENGRAVING_INK, 0.9));
  if (!side.isShaded) return;
  const ink = fadeColor(ENGRAVING_INK, 0.8);
  for (
    let distance = 1.2;
    distance < side.length - 1;
    distance += HEDGE_HATCH_GAP + random() * HEDGE_HATCH_GAP_SPREAD
  ) {
    const [x, y] = pointOnSide({ ...side, points: hedge }, distance / side.length),
      height = 0.9 + random();
    quillStroke(
      hand,
      [
        [x, y],
        [x - 0.12 * height, y - 0.55 * height],
        [x - 0.35 * height, y - height],
      ],
      (t) => 0.4 * (1 - t) + 0.05,
      ink,
    );
  }
}

/** Dessine les champs de DnD encre. */
export function drawStripFields(c: CanvasRenderingContext2D, parcels: FieldParcel[]) {
  drawByHand(c, parcels, paintInside, paintSide);
}
