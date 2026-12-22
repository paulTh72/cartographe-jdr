/**
 * beast-ground
 * Le sol sous un monstre terrestre : ombre portée, quelques traits couchés, touffes d'herbe et cailloux.
 */
import { fixedSequence } from '../../sea-monsters/styles/style-brush.js';
import type { BeastPoint } from './beast-points.js';
import type { BeastPen } from './beast-pen.js';

/** Hauteur du sol dans les dessins. */
export const GROUND_Y = 30;
/** Aplatissement de l'ombre portée. */
const SHADOW_FLATNESS = 0.13;
/** Traits couchés dans l'ombre, par unité de demi-largeur. */
const STROKES_PER_UNIT = 3.2;
/** Touffes et cailloux posés le long de l'ombre. */
const TUFT_OR_STONE_COUNT = 6;
/** Part de touffes d'herbe ; le reste est en cailloux. */
const TUFT_SHARE = 0.62;
/** Brins d'une touffe. */
const BLADES_PER_TUFT = 9;

/** Dessine le sol entre deux abscisses. */
export function drawBeastGround(pen: BeastPen, fromX: number, toX: number, y = GROUND_Y) {
  if (pen.rendering) {
    pen.rendering.drawGround(pen, fromX, toX, y);
    return;
  }
  const nextRandom = fixedSequence(4),
    middle = (fromX + toX) / 2,
    halfWidth = (toX - fromX) / 2;
  paintGroundShadow(pen, middle, halfWidth, y);
  for (let stroke = 0; stroke < halfWidth * STROKES_PER_UNIT; stroke++) {
    const across = nextRandom() * 2 - 1,
      depth = nextRandom() * 2 - 1,
      x = middle + across * halfWidth * 1.05,
      strokeY = y + 0.8 + depth * halfWidth * 0.11 * Math.sqrt(1 - across * across),
      length = (1.5 + nextRandom() * 4) * (1.1 - Math.abs(across) * 0.5);
    pen.line(
      [
        [x - length / 2, strokeY],
        [x, strokeY - 0.15],
        [x + length / 2, strokeY + 0.1],
      ],
      0.18 + nextRandom() * 0.28,
      pen.tones.hatch,
    );
  }
  for (let i = 0; i < TUFT_OR_STONE_COUNT; i++) {
    const across = (i / (TUFT_OR_STONE_COUNT - 1)) * 2 - 1,
      place: BeastPoint = [middle + across * halfWidth * 1.02 + (nextRandom() - 0.5) * 5, y + 1 + nextRandom() * 2.5];
    if (nextRandom() < TUFT_SHARE) drawTuft(pen, place, nextRandom);
    else drawStone(pen, place, 1 + nextRandom() * 1.1);
  }
}

function paintGroundShadow(pen: BeastPen, middle: number, halfWidth: number, y: number) {
  const { context, tones } = pen,
    gradient = context.createRadialGradient(0, 0, halfWidth * 0.3, 0, 0, halfWidth * 1.08);
  gradient.addColorStop(0, tones.groundShadow);
  gradient.addColorStop(1, 'rgba(0,0,0,0)');
  context.save();
  context.translate(middle + 2, y + 0.6);
  context.scale(1, SHADOW_FLATNESS);
  pen.dot(0, 0, halfWidth * 1.1, gradient);
  context.restore();
}

function drawTuft(pen: BeastPen, [x, y]: BeastPoint, nextRandom: () => number) {
  for (let blade = 0; blade < BLADES_PER_TUFT; blade++) {
    const spread = blade - (BLADES_PER_TUFT - 1) / 2,
      angle = -Math.PI / 2 + spread * 0.17 + (nextRandom() - 0.5) * 0.15,
      length = 2 + nextRandom() * 2.3,
      dx = Math.cos(angle) * length,
      dy = Math.sin(angle) * length;
    pen.flick(
      [
        [x + spread * 0.3, y],
        [x + spread * 0.3 + dx * 0.5, y + dy * 0.6],
        [x + spread * 0.35 + dx * 1.2, y + dy * 0.9],
      ],
      0.42,
      blade % 3 ? pen.tones.ink : pen.tones.grass,
    );
  }
}

function drawStone(pen: BeastPen, [x, y]: BeastPoint, size: number) {
  pen.placed(x, y, 0, size, () => {
    pen.fillShape('-1.6,0 -1.1,-1.1 0.3,-1.4 1.5,-0.5 1.7,0.1', pen.tones.ink);
    pen.fillShape('-1.35,-0.1 -0.95,-0.95 0.25,-1.18 1.15,-0.5 1.2,-0.1', pen.tones.stone);
    for (let i = 0; i < 4; i++)
      pen.line(
        [
          [0.1 + i * 0.28, -1.05 + i * 0.12],
          [0.3 + i * 0.25, -0.15],
        ],
        0.12,
        pen.tones.hatch,
      );
  });
}
