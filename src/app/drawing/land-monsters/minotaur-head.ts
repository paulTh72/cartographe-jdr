/**
 * minotaur-head
 * La crinière et la tête de taureau du minotaure : grandes cornes, mufle clair, anneau dans les naseaux.
 */
import { drawEye, drawHorn, drawLines, repeatLine } from './engraving/beast-details.js';
import type { BeastPen } from './engraving/beast-pen.js';
import { engraveBody } from './engraving/engrave-body.js';
import { closedShape, withShaggyEdge } from './engraving/volumes.js';

/** Nombre de mèches du toupet, entre les cornes. */
const FORELOCK_COUNT = 16;

/** Dessine la crinière, puis la tête penchée en avant. */
export function drawMinotaurHead(pen: BeastPen, nextRandom: () => number) {
  const mane = '-17,-22 -13,-32 -4,-38 6,-37 14,-31 17,-21 12,-13 5,-15 -2,-20 -9,-19',
    volume = closedShape(mane, { furAngle: 2.1, roundness: 10 });
  engraveBody(pen, [withShaggyEdge(volume, { length: 4, spacing: 1.4, seed: 7 })], { tone: 'hair', furLength: 3.2 });
  pen.placed(3.4, 1.6, 0.16, 1, () => {
    drawHorn(pen, '14,-40 18,-47 27,-49 36,-45', [5, 4.4, 3, 0.3]);
    drawSkull(pen);
    drawMuzzle(pen);
    drawEye(pen, 17, -33, 1.4, { angle: 0.45 });
    drawEar(pen);
    drawHorn(pen, '8,-39 2,-46 7,-54 18,-56 28,-51', [7, 6.4, 5, 3.4, 0.3]);
    drawForelock(pen, nextRandom);
  });
}

function drawSkull(pen: BeastPen) {
  const skull = '2,-30 4,-39 10,-42.4 17,-40 21,-34 27,-29 30.4,-25 30,-19.6 25,-17.4 18,-19 11,-21 5,-24';
  engraveBody(pen, [closedShape(skull, { furAngle: 2.6, roundness: 8 })], { furLength: 1.3, furSpacing: 0.85 });
  pen.line('12,-36.8 16,-36.4 20.6,-32.4', 1.7);
  drawLines(pen, ['10,-28 15,-25 20,-24.6', '13,-31 16,-29 20,-29.4', '8,-25.6 13,-22.6 18,-21.6'], 0.42);
  repeatLine(pen, '21,-31.6 22,-30 21.4,-28', 3, [0.95, 1], 0.36);
}

/** Mufle clair, naseau, bouche et anneau. */
function drawMuzzle(pen: BeastPen) {
  const muzzle = '23,-28.6 28,-29.4 32,-25.6 32,-20.4 28,-17.6 22.6,-18.6 21.4,-24';
  engraveBody(pen, [closedShape(muzzle, { roundness: 4.4 })], { tone: 'belly', outline: 0.5 });
  pen.fillShape('27.4,-26.4 30,-26.2 30.4,-24 28.2,-23.8', pen.tones.ink);
  pen.line('26.6,-26.4 28.6,-28 31,-26.2', 0.4);
  pen.line('20.4,-20.4 25,-21.4 31.6,-20.4', 0.75);
  pen.ring(30.6, -21.6, 2.5, -1.2, 3.6, 0.8, pen.tones.horn);
}

function drawEar(pen: BeastPen) {
  const ear = closedShape('4,-34 -2,-37.4 -9,-36! -6,-31.6 0,-30 5,-30.6', { roundness: 2.6, furAngle: 3 });
  engraveBody(pen, [ear], { furLength: 1.2 });
  pen.fillShape('2,-33.4 -3,-35.4 -7.4,-35! -4,-32.4 1,-31.6', pen.tones.mouth);
}

/** Toupet qui retombe sur le front. */
function drawForelock(pen: BeastPen, nextRandom: () => number) {
  for (let i = 0; i < FORELOCK_COUNT; i++) {
    const x = 5 + i * 0.75;
    pen.flick(
      [
        [x, -41 + Math.abs(i - 8) * 0.18],
        [x + 1, -39],
        [x + 0.4 + (nextRandom() - 0.3) * 2, -35.6],
      ],
      1,
      i % 2 ? pen.tones.hair : pen.tones.ink,
    );
  }
}
