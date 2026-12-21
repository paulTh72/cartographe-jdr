/**
 * giant-wolf
 * Le loup géant : pelage hérissé sur l'échine, gueule ouverte.
 * Ordre du dessin : pattes du fond, queue, échine, corps, gueule, puis tête et oreille de devant.
 */
import { BeastPoint, interpolate } from './engraving/beast-points.js';
import { drawClaw, drawEye, drawTeeth, repeatLine } from './engraving/beast-details.js';
import { drawBeastGround, GROUND_Y } from './engraving/beast-ground.js';
import type { BeastPen } from './engraving/beast-pen.js';
import { engraveBody } from './engraving/engrave-body.js';
import { closedShape, Tube, tube, withShaggyEdge } from './engraving/volumes.js';

/** Assombrissement des pattes et de l'oreille du fond. */
const BEHIND_DARKENING = 0.3;
/** Longueur du poil du corps. */
const BODY_FUR_LENGTH = 2.2;
/** Nombre de mèches dressées sur l'échine. */
const HACKLE_COUNT = 26;
/** Hauteur du sol sous la patte avancée, un peu levée. */
const RAISED_PAW_Y = 27.5;

/** Dessine le loup géant. */
export function drawGiantWolf(pen: BeastPen) {
  drawBeastGround(pen, -34, 32);
  drawBackLegs(pen);
  const tail = tube('-23,-5 -31,-7 -39,-2 -44,6 -47,13', [6, 9, 11, 8, 1]);
  engraveBody(pen, [withShaggyEdge(tail, { length: 3.2, spacing: 1.5, seed: 8 })], { furLength: 3 });
  drawHackles(pen);
  drawBody(pen);
  drawMouth(pen);
  drawHead(pen);
}

function pawAt(x: number, y: number, darkening = 0): Tube {
  return tube(
    [
      [x - 1.5, y - 2],
      [x + 1.5, y - 0.8],
      [x + 4, y - 0.6],
    ],
    [4, 4.6, 3],
    { darkening },
  );
}

function drawToes(pen: BeastPen, x: number, y: number) {
  repeatLine(
    pen,
    [
      [x + 1.3, y - 2.2],
      [x + 1.8, y - 1.2],
      [x + 1.6, y - 0.1],
    ],
    3,
    [1.6, 0],
    0.32,
  );
  for (const offset of [2.2, 3.8, 5.2]) drawClaw(pen, [x + offset, y - 0.5], 0.35, 1.9, 0.9);
}

function drawBackLegs(pen: BeastPen) {
  const darkening = BEHIND_DARKENING,
    shag = { length: 1.2, spacing: 1.4 },
    hind = tube('-13,2 -7,11 -11,18 -6,27', [13, 9, 4.6, 3.6], { darkening }),
    fore = tube('14,0 21,10 24,18 28,24', [11, 7, 4.6, 3.8], { darkening });
  engraveBody(
    pen,
    [
      withShaggyEdge(hind, shag),
      pawAt(-6, GROUND_Y, darkening),
      withShaggyEdge(fore, shag),
      pawAt(28, RAISED_PAW_Y, darkening),
    ],
    { furLength: BODY_FUR_LENGTH, tone: 'baseBehind' },
  );
  drawToes(pen, -6, GROUND_Y);
  drawToes(pen, 28, RAISED_PAW_Y);
}

/** Poils dressés sur l'échine, de la nuque aux reins. */
function drawHackles(pen: BeastPen) {
  for (let i = 0; i < HACKLE_COUNT; i++) {
    const along = i / (HACKLE_COUNT - 1),
      x = interpolate(23, -17, along),
      y = interpolate(-25, -9.5, along) - Math.sin(along * 3) * 1.2;
    pen.flick(
      [
        [x + 3, y + 3],
        [x - 0.5, y],
        [x - 5 - (i % 3), y - 2.4 + (i % 2)],
      ],
      2,
    );
  }
}

function drawBody(pen: BeastPen) {
  const body = tube('-19,-1 -9,-3.5 2,-2 12,-4', [16.5, 14, 18.5, 22], { growsBackward: true }),
    neck = tube('8,-8 17,-14 25,-18', [23, 20, 14], { growsBackward: true, furLength: 1.5, height: 1 }),
    thigh = tube('-20,0 -18,9 -25,17.5 -22,27', [16, 12, 5, 4], { creaseReach: 8, height: 2 }),
    fore = tube('11,-1 11.5,9 10,18 10.5,27', [13, 8, 5.2, 4.4], { creaseReach: 7, height: 3 }),
    // Le poil est plus long sur le dos et sur le poitrail.
    bodyAmountAt = (x: number, y: number) => (y < -6 ? 1.1 : 0.7) * (x > 6 ? 1.6 : 0.8),
    neckAmountAt = (x: number) => (x > 26 ? 0 : 1);
  engraveBody(
    pen,
    [
      withShaggyEdge(body, { length: 1.9, spacing: 1.3, amountAt: bodyAmountAt, seed: 2 }),
      withShaggyEdge(neck, { length: 3.4, spacing: 1.35, amountAt: neckAmountAt, seed: 12, lean: -1 }),
      withShaggyEdge(thigh, { length: 1.3, spacing: 1.3, seed: 5 }),
      withShaggyEdge(fore, { length: 1.2, spacing: 1.3, seed: 6 }),
      pawAt(-22, GROUND_Y),
      pawAt(10.5, GROUND_Y),
    ],
    { furLength: BODY_FUR_LENGTH },
  );
  drawToes(pen, -22, GROUND_Y);
  drawToes(pen, 10.5, GROUND_Y);
}

/** Oreille du fond, gueule ouverte et mâchoire. */
function drawMouth(pen: BeastPen) {
  const { tones } = pen,
    farEar = closedShape('24,-31 21.5,-40! 29,-32.5 28,-28', { darkening: BEHIND_DARKENING }),
    jaw = closedShape('25,-13 31,-11.5 37,-10.6 43.6,-12.4 44,-10.6 40,-7.8 32,-6 24,-7.5', {
      furAngle: Math.PI - 0.2,
    }),
    amountAt = (x: number, y: number) => (x < 36 && y > -9 ? 1 : 0);
  engraveBody(pen, [farEar], { tone: 'baseBehind', furLength: BODY_FUR_LENGTH });
  pen.fillShape('30,-19 46,-20 44,-11 32,-9', tones.mouth);
  pen.fillShape('33,-12.5 38,-13.8 43,-13.5 42,-11.5 35,-10', tones.tongue);
  pen.line('34,-12 38,-12.6 42,-12.5', 0.3);
  engraveBody(pen, [withShaggyEdge(jaw, { length: 1.6, spacing: 1.3, amountAt, seed: 4 })], { furLength: 1.6 });
  drawTeeth(pen, [34, -11], [43.6, -12.3], 7, 2.2, -1);
}

function drawHead(pen: BeastPen) {
  const { tones } = pen,
    skull = closedShape(
      '19,-23 23,-30 28.5,-32.2 32.5,-29.8 36,-26.6 42,-25.2 47.2,-23.6 48.4,-21.4 46.8,-19.2 40,-18.4 34,-16.6 31,-12.5 25,-9.5 19,-13',
      { furAngle: Math.PI + 0.15 },
    ),
    // Le poil se hérisse sur la joue et la nuque, pas sur le museau.
    amountAt = (x: number, y: number) => (x < 29 && y > -27 ? 1 : 0);
  engraveBody(pen, [withShaggyEdge(skull, { length: 2.6, spacing: 1.3, amountAt, seed: 9 })], {
    furLength: 1.7,
    furSpacing: 0.8,
  });
  drawTeeth(pen, [46.6, -19.2], [35, -16.8], 8, 2.4, -1);
  drawEar(pen);
  pen.fillShape('45,-24.4 48.3,-24 49,-22 47.4,-20.8 45.6,-22.2', tones.ink);
  pen.line('46,-23.6 47.2,-23.5', 0.3, tones.belly);
  drawEye(pen, 34, -25.6, 1.25, { angle: 0.35 });
  repeatLine(pen, '38,-24.6 38.8,-22.8 38,-21', 4, [1.7, 0.2], 0.42);
}

/** Oreille de devant et son duvet clair. */
function drawEar(pen: BeastPen) {
  engraveBody(pen, [closedShape('22,-28 18.5,-39! 26.5,-33.5 29,-30.5 26,-27', { furAngle: -1.8 })], {
    furLength: BODY_FUR_LENGTH,
  });
  pen.fillShape('22.6,-29.5 20.3,-36! 24.8,-32.4 25.4,-30', pen.tones.mouth);
  for (let i = 0; i < 4; i++) {
    const tuft: BeastPoint[] = [
      [25.3 - i * 0.8, -29.5],
      [23.6 - i * 0.7, -32],
      [21.4 - i * 0.2, -34 + i * 0.4],
    ];
    pen.flick(tuft, 0.45, pen.tones.belly);
  }
}
