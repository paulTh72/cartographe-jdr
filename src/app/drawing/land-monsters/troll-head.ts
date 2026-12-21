/**
 * troll-head
 * La tête du troll : front bas, long nez crochu, mâchoire en avant et défenses, oreille pointue à anneau.
 */
import { drawClaw, drawEye, drawLines, drawTeeth } from './engraving/beast-details.js';
import type { BeastPen } from './engraving/beast-pen.js';
import { engraveBody } from './engraving/engrave-body.js';
import { closedShape, tube } from './engraving/volumes.js';

/** Nombre de mèches de cheveux. */
const HAIR_COUNT = 26;

/** Dessine la tête, posée sur le torse. */
export function drawTrollHead(pen: BeastPen, nextRandom: () => number) {
  drawJaw(pen);
  drawSkull(pen);
  drawFaceLines(pen);
  drawHair(pen, nextRandom);
  drawEar(pen);
}

/** Gueule entrouverte, mâchoire du bas et ses deux défenses. */
function drawJaw(pen: BeastPen) {
  const jaw = '10,-18 16,-13.6 24,-11.8 31,-13 35.4,-14.6 36,-10.6 31,-5.8 22,-4.6 13,-8';
  pen.fillShape('16,-20 27,-20 34,-18 33,-12 22,-10 14,-14', pen.tones.mouth);
  pen.fillShape('20,-13.6 26,-15 31,-14.4 26,-11.8', pen.tones.tongue);
  engraveBody(pen, [closedShape(jaw, { roundness: 5 })], { hatchAngle: 0.3 });
  drawTeeth(pen, [21, -12.2], [34.4, -14.2], 7, 2, -1);
  drawClaw(pen, [33.4, -13.4], -1.45, 7.6, 2.8, 'tooth');
  drawClaw(pen, [24.6, -11.6], -1.75, 6.4, 2.6, 'tooth');
}

function drawSkull(pen: BeastPen) {
  const skull =
    '8,-21 8.6,-29 13,-35 20,-36.6 26,-34.6 29,-31.4 28,-29 32,-28.6 37,-25 40,-19.6 39,-15.6! 36,-16.8 33.6,-19.4 32,-17 27,-16.6 20,-17.4 15,-13 10,-14.6';
  engraveBody(
    pen,
    [
      closedShape(skull, { roundness: 8 }),
      tube('16,-30.6 22,-32.4 29,-30', [3, 5, 3.4], { height: 6 }),
      tube('29,-28 35,-24.6 38.6,-18', [4.4, 6, 3.6], { height: 6 }),
      closedShape('16,-26 22,-27 27,-23 23,-19 16,-20', { height: 6, roundness: 3.4 }),
    ],
    { hatchAngle: 0.4 },
  );
  drawTeeth(pen, [31.6, -17], [20, -17.2], 7, 1.7, -1);
}

/** Œil enfoncé, rides du front, de la joue et du nez, naseau. */
function drawFaceLines(pen: BeastPen) {
  const wrinkles = [
    '17,-31.4 23,-30.6 29.4,-28.6',
    '20,-25.4 24,-24.4 27.6,-25.6',
    '27,-23.6 25,-20.6 26,-18.4',
    '30.6,-30 31.8,-28.8 31,-27',
    '29,-30.6 30,-29.6 29.4,-28.4',
    '17,-34 21,-34.6 25,-33.4',
    '18,-32.6 21.6,-33.2 25,-32.4',
  ];
  pen.fillShape('19.6,-29.4 24,-30.4 28.8,-28.4 26,-26 21,-26.4', pen.tones.ink);
  drawEye(pen, 24.8, -28, 1.05, { angle: 0.35, hasNoBrow: true });
  drawLines(pen, wrinkles, 0.45);
  pen.fillShape('33,-19.6 35.4,-20.4 36,-18.6 34.4,-17.8', pen.tones.ink);
  pen.line('31.6,-21 32.6,-22.8 35,-22.6', 0.5);
}

/** Cheveux gras qui tombent sur la nuque. */
function drawHair(pen: BeastPen, nextRandom: () => number) {
  for (let i = 0; i < HAIR_COUNT; i++) {
    const along = i / (HAIR_COUNT - 1),
      x = 23 - along * 14,
      y = -36 + along * along * 8,
      length = 9 + nextRandom() * 7;
    pen.flick(
      [
        [x + 1, y + 1.6],
        [x - length * 0.4, y - 2 + nextRandom() * 2],
        [x - length * 0.8, y + 3 + nextRandom() * 5],
        [x - length, y + 7 + nextRandom() * 6],
      ],
      1.1,
      i % 3 ? pen.tones.ink : pen.tones.hair,
    );
  }
}

/** Grande oreille pointue, déchirée, avec un anneau. */
function drawEar(pen: BeastPen) {
  const ear = '11,-21 5,-25 -3,-34! -3,-29! -6,-27! -1,-22.6 5,-17.6 10.6,-16.6';
  engraveBody(pen, [closedShape(ear, { roundness: 2.6 })], { outline: 0.5 });
  pen.fillShape('8.6,-20.6 4,-23.6 -1,-29! 0,-24.6 5,-19.6', pen.tones.mouth);
  pen.ring(4, -16.4, 1.8, -0.6, 4.4, 0.6, pen.tones.horn);
}
