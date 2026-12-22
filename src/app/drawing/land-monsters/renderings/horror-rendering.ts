/**
 * horror-rendering
 * Style horrifique : corps presque noir, côtes pâles sous la peau, yeux blancs qui luisent, longs crocs et terre morte
 * jonchée d'os. Les yeux en trop, les épines et la bave de chaque bête sont dans horror-extras.
 */
import { fixedSequence } from '../../sea-monsters/styles/style-brush.js';
import type { BeastPen } from '../engraving/beast-pen.js';
import type { BeastPoint } from '../engraving/beast-points.js';
import { paintWash } from '../engraving/engrave-body.js';
import { drawFur } from '../engraving/skin-textures.js';
import { tubePoint } from '../engraving/volumes.js';
import type { BeastRendering } from './beast-rendering.js';
import { drawHorrorExtras } from './horror-extras.js';
import { strokeEvenOutline, tubesOf, visiblePointsAlong } from './rendering-brush.js';

/** Force de l'ombre et de la lumière sur le corps. */
const HORROR_WASH = { shade: 0.5, glow: 0.2 };
/** Côtes sous la peau : écart, et largeur du membre à partir de laquelle elles se voient. */
const RIBS = { spacing: 3.6, thinnestLimb: 7.5, width: 0.62 };
/** Halo autour d'un œil, en part de son rayon. */
const HALO_RADIUS = 2.9;
/** Pelage plus long et plus rare que sur le dessin détaillé. */
const MATTED_FUR = { lengthScale: 1.4, spacing: 1.2 };
/** Épaisseur ajoutée au contour, et taille des yeux par rapport au dessin détaillé. */
const EXTRA_OUTLINE = 0.6;
const EYE_SCALE = 1.25;
/** Veines rouges dans un œil. */
const VEIN_COUNT = 5;
/** Ronces mortes sous la bête. */
const BRAMBLE_COUNT = 19;

/** Œil blanc sans paupière : halo, iris pâle, pupille en tête d'épingle. */
export function drawGlowingEye(pen: BeastPen, x: number, y: number, radius: number) {
  const { context, tones } = pen,
    halo = context.createRadialGradient(x, y, radius * 0.6, x, y, radius * HALO_RADIUS);
  halo.addColorStop(0, tones.halo);
  halo.addColorStop(1, 'rgba(0,0,0,0)');
  pen.dot(x, y, radius * HALO_RADIUS, halo);
  pen.dot(x, y, radius * 1.2, tones.mouth);
  pen.dot(x, y, radius, tones.eye);
  pen.dot(x, y, radius * 0.34, tones.ink);
  for (let vein = 0; vein < VEIN_COUNT; vein++) {
    const angle = vein * 1.26 + 0.3;
    pen.line(
      [
        [x + Math.cos(angle) * radius * 0.95, y + Math.sin(angle) * radius * 0.95],
        [x + Math.cos(angle + 0.2) * radius * 0.7, y + Math.sin(angle + 0.2) * radius * 0.7],
        [x + Math.cos(angle) * radius * 0.45, y + Math.sin(angle) * radius * 0.45],
      ],
      radius * 0.1,
      tones.tongue,
    );
  }
}

/** Terre morte : tache sombre fondue, ronces cassées et deux os. */
function drawDeadGround(pen: BeastPen, fromX: number, toX: number, y: number) {
  const nextRandom = fixedSequence(21),
    span = toX - fromX,
    stain = pen.context.createRadialGradient(0, 0, span * 0.15, 0, 0, span * 0.62);
  stain.addColorStop(0, pen.tones.groundShadow);
  stain.addColorStop(1, 'rgba(0,0,0,0)');
  pen.placed((fromX + toX) / 2, y + 1.4, 0, 1, () => {
    pen.context.scale(1, 0.11);
    pen.dot(0, 0, span * 0.62, stain);
  });
  for (let bramble = 0; bramble < BRAMBLE_COUNT; bramble++) {
    const x = fromX - 2 + (bramble / (BRAMBLE_COUNT - 1)) * (span + 4) + (nextRandom() - 0.5) * 4;
    drawBramble(pen, x, y + 1 + nextRandom() * 2.4, nextRandom);
  }
  drawBone(pen, fromX + 3, y + 3.2, 0.2);
  drawBone(pen, toX - 9, y + 3.6, -0.35);
}

/** Tige morte cassée en deux, avec ses épines. */
function drawBramble(pen: BeastPen, x: number, y: number, nextRandom: () => number) {
  const lean = (nextRandom() - 0.5) * 4,
    height = 2 + nextRandom() * 3.6,
    bend: BeastPoint = [x + lean, y - height, true],
    tip: BeastPoint = [x + lean * 2.6, y - height * (0.7 + nextRandom() * 0.7)];
  pen.flick([[x, y], [x + lean * 0.3, y - height * 0.5], bend, tip], 0.75, pen.tones.ink);
  for (const along of [0.35, 0.6, 0.85]) {
    const side = nextRandom() < 0.5 ? -1 : 1,
      root: BeastPoint = [x + lean * along, y - height * along];
    pen.flick(
      [root, [root[0] + side * 0.7, root[1] - 0.3], [root[0] + side * 1.3, root[1] - 0.9]],
      0.42,
      pen.tones.ink,
    );
  }
}

/** Un os : la tige et ses deux bouts, cernés d'encre. */
function drawBone(pen: BeastPen, x: number, y: number, angle: number) {
  pen.placed(x, y, angle, 0.7, () => {
    for (const [scale, color] of [
      [1.35, pen.tones.ink],
      [0.8, pen.tones.tooth],
    ] as const) {
      pen.fillOutline(
        [
          [-3, -0.6 * scale],
          [3, -0.6 * scale],
          [3, 0.6 * scale],
          [-3, 0.6 * scale],
        ],
        color,
      );
      for (const end of [-3, 3]) for (const side of [-0.6, 0.6]) pen.dot(end, side, 0.8 * scale, color);
    }
  });
}

/** Le style horrifique. */
export const HORROR_RENDERING: BeastRendering = {
  hasSmoothEdges: false,
  lineScale: 1,
  toothScale: 1.7,
  strokeOutline(pen, volume, width) {
    strokeEvenOutline(pen, volume, width + EXTRA_OUTLINE, pen.tones.ink);
  },
  dressSkin(pen, relief, volumes, { furLength }) {
    paintWash(pen, relief, HORROR_WASH);
    if (furLength)
      drawFur(pen, relief, volumes, { length: furLength * MATTED_FUR.lengthScale, spacing: MATTED_FUR.spacing });
    for (const { body, rank } of tubesOf(volumes))
      for (const i of visiblePointsAlong(relief, body, rank, 0, RIBS.spacing)) {
        if (body.widths[i] < RIBS.thinnestLimb) continue;
        const [bentX, bentY] = tubePoint(body, Math.min(body.centerline.length - 1, i + 3), 0.1);
        pen.line([tubePoint(body, i, -0.6), [bentX, bentY], tubePoint(body, i, 0.72)], RIBS.width, pen.tones.line);
      }
  },
  drawEye: (pen, x, y, radius) => drawGlowingEye(pen, x, y, radius * EYE_SCALE),
  drawGround: drawDeadGround,
  finish: (pen, beast) => drawHorrorExtras(pen, beast, drawGlowingEye),
};
