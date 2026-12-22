/**
 * ink-rendering
 * Style encre de Chine : corps noir au pinceau, écailles et poils laissés en clair, ventre couleur de papier, éclaboussures
 * et coup de brosse sous la bête.
 */
import { fixedSequence } from '../../sea-monsters/styles/style-brush.js';
import type { BeastPen } from '../engraving/beast-pen.js';
import { isClockwise } from '../engraving/beast-points.js';
import { paintWash } from '../engraving/engrave-body.js';
import { drawFur, drawScales } from '../engraving/skin-textures.js';
import type { Volume } from '../engraving/volumes.js';
import type { BeastRendering } from './beast-rendering.js';
import { strokeEvenOutline, tubesOf } from './rendering-brush.js';

/** Contour au pinceau : fin dans la lumière, très épais à l'ombre. */
const BRUSH = { thin: 0.5, thick: 1.5 };
/** Lumière posée sur le noir pour garder du volume, et ombre des parties claires. */
const INK_WASH = { shade: 0.34, glow: 0.32 };
/** Peau nue : plus de lumière, puisqu'elle n'a ni poils ni écailles pour montrer ses formes. */
const BARE_SKIN_WASH = { shade: 0.34, glow: 0.5 };
/** Liseré de papier autour du trait : il détache un membre noir posé sur un corps noir. */
const PAPER_RIM = 0.55;
const SCALE_LOOK = { sizeScale: 1.35, lineWidth: 0.3 };
const FUR_SPACING = 1.05;
/** Poils de brosse du coup de pinceau au sol, et gouttes autour. */
const GROUND_BRISTLES = 26;
const SPLASH_COUNT = 15;

/** Contour dont l'épaisseur enfle du côté de l'ombre, comme un pinceau qu'on appuie. */
function strokeBrushOutline(pen: BeastPen, { outline }: Volume) {
  const { context, tones } = pen,
    outward = isClockwise(outline) ? 1 : -1;
  strokeEvenOutline(pen, { outline }, BRUSH.thin + BRUSH.thick * 0.5 + PAPER_RIM, tones.line);
  context.strokeStyle = tones.ink;
  context.lineCap = 'round';
  outline.forEach(([x, y], i) => {
    const [nextX, nextY] = outline[(i + 1) % outline.length],
      length = Math.hypot(nextX - x, nextY - y) || 1,
      towardShade = (((nextY - y) * 0.6 - (nextX - x) * 0.7) / length) * outward;
    context.lineWidth = BRUSH.thin + BRUSH.thick * Math.max(0, towardShade) ** 1.5;
    context.beginPath();
    context.moveTo(x, y);
    context.lineTo(nextX, nextY);
    context.stroke();
  });
}

/** Coup de brosse sèche sous la bête, puis quelques gouttes. */
function drawBrushedGround(pen: BeastPen, fromX: number, toX: number, y: number) {
  const nextRandom = fixedSequence(11),
    span = toX - fromX;
  for (let bristle = 0; bristle < GROUND_BRISTLES; bristle++) {
    const across = nextRandom(),
      start = fromX - 4 + nextRandom() * span * 0.35 * (0.4 + across),
      end = toX + 5 - nextRandom() * span * 0.4 * (0.3 + across),
      strokeY = y + 0.2 + across * 3.6;
    pen.line(
      [
        [start, strokeY + 0.5],
        [(start + end) / 2, strokeY - 0.4],
        [end, strokeY + 0.2],
      ],
      0.25 + nextRandom() * 0.85,
      nextRandom() < 0.7 ? pen.tones.ink : pen.tones.groundShadow,
    );
  }
  for (let drop = 0; drop < SPLASH_COUNT; drop++) {
    const side = nextRandom() < 0.5 ? fromX - 2 : toX + 2;
    pen.dot(side + (nextRandom() - 0.5) * 16, y + 2 - nextRandom() * 9, 0.2 + nextRandom() ** 3 * 0.9);
  }
}

export const INK_RENDERING: BeastRendering = {
  hasSmoothEdges: false,
  lineScale: 1.15,
  toothScale: 1,
  strokeOutline: strokeBrushOutline,
  dressSkin(pen, relief, volumes, { furLength, tone }) {
    const hasScales = volumes.some((volume) => volume.scales);
    paintWash(pen, relief, furLength || hasScales ? INK_WASH : BARE_SKIN_WASH);
    const isPale = tone === 'plumage' || tone === 'belly';
    if (furLength && !isPale) {
      const whitePen = Object.create(pen, {
        tones: { value: { ...pen.tones, ink: pen.tones.line, hatch: pen.tones.line } },
      });
      drawFur(whitePen, relief, volumes, { length: furLength * 1.15, spacing: FUR_SPACING });
    } else if (furLength) drawFur(pen, relief, volumes, { length: furLength * 1.2, spacing: FUR_SPACING });
    for (const { body, rank } of tubesOf(volumes))
      if (body.scales) drawScales(pen, relief, body, rank, { ...SCALE_LOOK, color: pen.tones.line });
  },
  drawEye(pen, x, y, radius, { angle }) {
    pen.placed(x, y, angle, radius * 1.15, () => {
      pen.fillShape('-2.1,0.2! -0.3,-1.5 2.1,0.3! 0,1.4', pen.tones.ink);
      pen.fillShape('-1.7,0.1! -0.3,-1.1 1.7,0.2! 0,1', pen.tones.tooth);
      pen.dot(0.3, -0.05, 0.55);
    });
  },
  drawGround: drawBrushedGround,
};
