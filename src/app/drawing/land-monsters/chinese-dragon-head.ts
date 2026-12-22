/**
 * chinese-dragon-head
 * La tête du dragon chinois : bois ramifiés, gueule ouverte, barbe, gros œil rond, oreille et barbillons.
 */
import {
  drawClaw,
  drawHorn,
  drawManeStrand,
  drawSkullScales,
  drawTeeth,
  repeatLine,
} from './engraving/beast-details.js';
import type { BeastPen } from './engraving/beast-pen.js';
import { engraveBody } from './engraving/engrave-body.js';
import { closedShape } from './engraving/volumes.js';

/** Nombre de mèches de la barbe et du sourcil. */
const BEARD_STRAND_COUNT = 7;
const BROW_STRAND_COUNT = 6;

/** Dessine la tête, posée sur le cou. */
export function drawChineseDragonHead(pen: BeastPen) {
  drawAntler(pen, 5, 0.12);
  drawMouth(pen);
  drawSkull(pen);
  drawFaceLines(pen);
  drawEyeAndBrow(pen);
  engraveBody(pen, [closedShape('17,-37.6 12,-41 7.6,-41.4! 10,-37 15,-34.6', { roundness: 2 })], { outline: 0.45 });
  drawAntler(pen, 0, 0);
  pen.line('40.6,-36 47,-33 49,-24 45,-17 50,-11', 0.95, pen.tones.ink);
  pen.line('41,-40.6 47,-46 53,-45 55,-51 50,-54', 0.95, pen.tones.ink);
}

/** Un bois de cerf à trois branches. */
function drawAntler(pen: BeastPen, shiftX: number, angle: number) {
  pen.placed(shiftX, 0, angle, 1, () => {
    drawHorn(pen, '17,-44 13,-48 8.6,-49 5,-52', [2, 1.8, 1.3, 0.2]);
    drawHorn(pen, '22,-40 18,-46 12,-51 9,-56', [3.4, 2.8, 2, 0.2]);
    drawHorn(pen, '16.4,-47.6 17.6,-51.6 16.4,-55', [2, 1.5, 0.2]);
  });
}

function drawMouth(pen: BeastPen) {
  const { tones } = pen,
    jaw = '16,-29 25,-27.2 33,-26.8 40.4,-29.4 42.4,-27 38,-23 29,-20.6 18,-22.6';
  pen.fillShape('27,-33 42,-36 42,-27 27,-26', tones.mouth);
  pen.fillShape('28,-28.6 35,-30.4 41,-30 45.6,-32.6! 42,-28 34,-26.6', tones.tongue);
  pen.line('31,-28.6 37,-29.2 42,-29.6', 0.35);
  for (let i = 0; i < BEARD_STRAND_COUNT; i++)
    drawManeStrand(
      pen,
      [
        [25 + i * 2, -23],
        [24 + i * 2, -18.6],
        [26 + i * 1.7, -15 + (i % 2) * 2],
        [23.6 + i * 1.8, -11 + (i % 3) * 1.6],
      ],
      1.4,
    );
  engraveBody(pen, [closedShape(jaw)], { tone: 'belly', outline: 0.5 });
  drawTeeth(pen, [30, -27], [41, -29.2], 8, 2.2, -1);
  drawClaw(pen, [39.6, -28], -1.35, 4.6, 1.9, 'tooth');
  drawClaw(pen, [20, -24], 2.5, 7, 2.6, 'mane');
  drawClaw(pen, [19, -27], 2.8, 8.4, 2.6, 'mane');
  drawClaw(pen, [18.6, -30], 3.05, 8, 2.6, 'mane');
}

function drawSkull(pen: BeastPen) {
  const skull =
    '14,-31 14.6,-38 19,-42.4 24.6,-43 28.6,-40.6 31,-38.4 34.6,-39 37.6,-42 41.6,-42 44.4,-39 44,-35.6 40,-34.2 35,-34.6 31,-32 28,-27 21,-24.6 15,-26';
  engraveBody(pen, [closedShape(skull)], { hatchAngle: 0.3, outline: 0.5 });
  drawTeeth(pen, [42.6, -35.2], [31, -32.6], 9, 2.3, -1);
  drawClaw(pen, [40.4, -35], 1.7, 5.4, 2.1, 'tooth');
}

/** Naseau, plis du museau, joue et écailles du crâne. */
function drawFaceLines(pen: BeastPen) {
  pen.line('36.4,-36.4 37.4,-39 40,-39.6 41.8,-38 41,-36.6 39.6,-37', 0.5);
  pen.fillShape('40.4,-38.6 42,-38.8 42,-37.6 40.8,-37.4', pen.tones.ink);
  repeatLine(pen, '31.6,-38.4 32.6,-36.8 31.8,-35.2', 4, [1.15, 0], 0.32);
  pen.line('24,-33 27,-31.6 29,-33.6', 0.4);
  pen.line('22.4,-31 25.4,-29.2 27.4,-30', 0.36);
  drawSkullScales(pen, [16.6, -36], 3, 2, 2.6);
}

function drawDetailedEye(pen: BeastPen) {
  pen.dot(28, -37.6, 2.6);
  pen.dot(28, -37.6, 2.15, pen.tones.eye);
  pen.dot(28.7, -37.3, 1.05);
  pen.dot(27.6, -38.4, 0.45, pen.tones.tooth);
}

/** Gros œil rond sous une paupière lourde, et sourcil en flammes. */
function drawEyeAndBrow(pen: BeastPen) {
  const { tones } = pen;
  if (pen.rendering) pen.rendering.drawEye(pen, 28, -37.6, 2, { angle: 0, hasNoBrow: true });
  else drawDetailedEye(pen);
  pen.fillShape('25,-38! 26,-40.6 29,-40.4 31.4,-37.6! 28.4,-38.7', tones.base);
  pen.line('25,-38 28.2,-38.9 31.4,-37.4', 0.75);
  for (let i = 0; i < BROW_STRAND_COUNT; i++)
    drawManeStrand(
      pen,
      [
        [29.6 - i * 0.9, -40 - i * 0.15],
        [28.4 - i * 1.2, -42.8],
        [24 - i * 1.5, -44.6 - (i % 2)],
      ],
      1.3,
    );
}
