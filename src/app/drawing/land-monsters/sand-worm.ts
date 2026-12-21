/**
 * sand-worm
 * Le ver des sables qui jaillit du sol : corps en anneaux, gueule ronde à trois rangs de crocs.
 * Ordre du dessin : boucle arrière et ses monticules, corps dressé, gueule, puis le sable qui vole.
 */
import { TAU } from '../../core/constants.js';
import { fixedSequence } from '../sea-monsters/styles/style-brush.js';
import { BeastPoint, ellipsePoints } from './engraving/beast-points.js';
import { drawClaw } from './engraving/beast-details.js';
import { drawBeastGround } from './engraving/beast-ground.js';
import type { BeastPen } from './engraving/beast-pen.js';
import { engraveBody } from './engraving/engrave-body.js';
import { closedShape, Tube, tube, tubePoint, Volume } from './engraving/volumes.js';

/** Un corps en anneaux : le tube qui le guide, et le point où commence chaque anneau. */
interface RingedBody {
  guide: Tube;
  starts: number[];
  rings: Volume[];
}

/** Chaque anneau déborde de cette part sur le suivant, pour que la peau ait l'air de se plisser. */
const RING_OVERLAP = 0.35;
/** En dessous de cette hauteur, le corps dressé est sous le sable. */
const SAND_LINE = 32;
/** Nombre d'épines autour de la gueule. */
const MOUTH_SPINE_COUNT = 11;
/** Nombre de plis sur la lèvre. */
const LIP_WRINKLE_COUNT = 40;
/** Nombre de paquets de sable projetés. */
const SAND_CLUMP_COUNT = 16;

/** Dessine le ver des sables. */
export function drawSandWorm(pen: BeastPen) {
  const nextRandom = fixedSequence(9);
  drawBeastGround(pen, -50, 38, 31);
  drawMound(pen, { fromX: -54, toX: -20, y: 27, height: 4, seed: 3 });
  const loop = ringedBody(tube('-25,31 -26,18 -33,9 -42,13 -47,23 -48,30', [13, 14, 14, 13, 11, 10]), 9);
  engraveBody(pen, loop.rings, { hatchAngle: 1.2 });
  drawRingDetails(pen, loop, nextRandom);
  drawMound(pen, { fromX: -54, toX: -39, y: 30, height: 4.6, seed: 5 });
  drawMound(pen, { fromX: -34, toX: -15, y: 31, height: 4.6, seed: 6 });
  drawRaisedBody(pen, nextRandom);
  pen.placed(23, -28.4, -0.12, 1, () => drawRoundMouth(pen, nextRandom));
  drawMound(pen, { fromX: -14, toX: 26, y: 31, height: 6, seed: 8 });
  drawFlyingSand(pen, nextRandom);
}

function drawRaisedBody(pen: BeastPen, nextRandom: () => number) {
  const { context } = pen,
    body = ringedBody(tube('3,31.5 -4,18 -9,2 -5,-16 7,-28 20,-29', [30, 27, 25, 24, 24, 26]), 12);
  context.save();
  context.beginPath();
  context.rect(-100, SAND_LINE - 200, 200, 200);
  context.clip();
  engraveBody(pen, body.rings);
  drawRingDetails(pen, body, nextRandom);
  context.restore();
}

/** Découpe un tube en anneaux renflés qui se chevauchent. */
function ringedBody(guide: Tube, count: number): RingedBody {
  const last = guide.centerline.length - 1,
    starts = Array.from({ length: count }, (_, i) => Math.floor((i * last) / count)),
    rings = starts.map((start, i): Volume => {
      const end = Math.min(last, Math.ceil(((i + 1 + RING_OVERLAP) * last) / count)),
        one: BeastPoint[] = [],
        other: BeastPoint[] = [];
      for (let point = start; point <= end; point++) {
        const along = (point - start) / (end - start),
          swelling = 0.9 + 0.17 * Math.sin(Math.PI * (along * 0.95 + 0.02)) ** 0.6;
        one.push(tubePoint(guide, point, swelling));
        other.push(tubePoint(guide, point, -swelling));
      }
      return { outline: [...one, ...other.reverse()] };
    });
  return { guide, starts, rings };
}

/** Plis entre deux anneaux, rides en long et petites épines. */
function drawRingDetails(pen: BeastPen, { guide, starts }: RingedBody, nextRandom: () => number) {
  starts.forEach((start, ring) => {
    const [normalX, normalY] = guide.normals[start],
      bulge = (side: number) => 1 - side * side,
      // Un point de l'anneau : sur le côté, puis vers l'avant du corps.
      place = (side: number, forward: number): BeastPoint => {
        const [x, y] = tubePoint(guide, start, side);
        return [x + normalY * forward, y - normalX * forward];
      },
      fold = (shift: number, reach: number, width: number, color?: string) =>
        pen.line(
          [-1, -0.6, 0, 0.6, 1].map((side) => place(side * reach, shift + 2.6 * bulge(side))),
          width,
          color,
        );
    if (ring) {
      fold(0, 0.97, 1.1);
      fold(0.9, 0.8, 0.36, pen.tones.hatch);
      fold(-0.8, 0.85, 0.3, pen.tones.hatch);
    }
    for (let i = -6; i <= 6; i++) {
      const side = i / 6.6 + (nextRandom() - 0.5) * 0.06,
        root = 2.7 * bulge(side) + 0.5,
        length = 1.6 + nextRandom() * 2.4,
        wrinkle = [place(side, root), place(side, root + length / 2), place(side, root + length)];
      pen.flick(wrinkle, 0.3 + Math.max(0, side) * 0.25, pen.tones.hatch);
    }
    drawRingSpines(pen, guide, start, starts[1] - starts[0]);
  });
}

/** Trois petites épines au milieu d'un anneau. */
function drawRingSpines(pen: BeastPen, guide: Tube, start: number, ringLength: number) {
  const [normalX, normalY] = guide.normals[start],
    middle = Math.min(guide.centerline.length - 1, start + Math.round((ringLength * (1 + RING_OVERLAP)) / 2));
  for (const side of [-0.72, -0.1, 0.5]) {
    const [x, y] = tubePoint(guide, middle, side);
    drawClaw(pen, [x + normalY * 1.6, y - normalX * 1.6], Math.atan2(normalX, -normalY) + side * 0.5, 3.8, 1.9, 'horn');
  }
}

/** Gueule ronde vue de trois quarts : épines, lèvre plissée, gosier et crocs. */
function drawRoundMouth(pen: BeastPen, nextRandom: () => number) {
  const { tones } = pen;
  for (let i = 0; i < MOUTH_SPINE_COUNT; i++) {
    const angle = (i / MOUTH_SPINE_COUNT) * TAU + 0.2;
    drawClaw(pen, [Math.cos(angle) * 9.6, Math.sin(angle) * 14], angle, 7, 3.6, 'horn');
  }
  engraveBody(pen, [closedShape(ellipsePoints(11.4, 16.2, 22, 0.045), { roundness: 5 })], { hatchAngle: 1.4 });
  for (let i = 0; i < LIP_WRINKLE_COUNT; i++) {
    const angle = (i / LIP_WRINKLE_COUNT) * TAU,
      depth = 0.84 + nextRandom() * 0.06;
    pen.line(
      [
        [Math.cos(angle) * 10.8, Math.sin(angle) * 15.3],
        [Math.cos(angle + 0.02) * 11 * depth, Math.sin(angle + 0.02) * 15.6 * depth],
      ],
      0.4,
    );
  }
  pen.fillShape(ellipsePoints(8.8, 13, 16), tones.ink);
  pen.fillShape(ellipsePoints(8.3, 12.4, 16), tones.tongue);
  pen.placed(-0.5, 0, 0, 1, () => pen.fillShape(ellipsePoints(6.4, 9.8, 16), tones.mouth));
  drawToothRing(pen, { radiusX: 4.4, radiusY: 6.6, count: 12, length: 2.4, width: 1.3, shiftX: -0.9 }, nextRandom);
  drawToothRing(pen, { radiusX: 6.4, radiusY: 9.6, count: 16, length: 3.4, width: 1.8, shiftX: -0.4 }, nextRandom);
  drawToothRing(pen, { radiusX: 8.5, radiusY: 12.6, count: 20, length: 4.4, width: 2.2, shiftX: 0 }, nextRandom);
  pen.dot(-1, 0, 1.6, tones.mouth);
}

/** Un rang de crocs en couronne. */
interface ToothRing {
  radiusX: number;
  radiusY: number;
  count: number;
  length: number;
  width: number;
  shiftX: number;
}

/** Couronne de crocs tournés vers le fond de la gueule. */
function drawToothRing(pen: BeastPen, ring: ToothRing, nextRandom: () => number) {
  for (let i = 0; i < ring.count; i++) {
    const angle = ((i + 0.5) / ring.count) * TAU,
      x = Math.cos(angle) * ring.radiusX,
      y = Math.sin(angle) * ring.radiusY,
      length = ring.length * (0.85 + nextRandom() * 0.3);
    drawClaw(pen, [x + ring.shiftX, y], Math.atan2(-y, -x * 1.5), length, ring.width, 'tooth');
  }
}

/** Un monticule de sable. */
interface Mound {
  fromX: number;
  toX: number;
  y: number;
  height: number;
  seed: number;
}

/** Monticule bosselé, piqué de grains de sable. */
function drawMound(pen: BeastPen, { fromX, toX, y, height, seed }: Mound) {
  const nextRandom = fixedSequence(seed),
    width = toX - fromX,
    crest = Array.from({ length: 10 }, (_, i): BeastPoint => {
      const across = i / 9,
        bump = Math.sin(Math.PI * (0.06 + 0.88 * across)) * (0.7 + nextRandom() * 0.5);
      return [fromX + width * across, y - height * bump];
    }),
    points: BeastPoint[] = [[fromX, y + 3, true], ...crest, [toX, y + 3, true], [(fromX + toX) / 2, y + 5.4]];
  engraveBody(pen, [closedShape(points, { roundness: 5 })], {
    tone: 'sand',
    hatchAngle: 0.15,
    hatchSpacing: 0.8,
    outline: 0.42,
  });
  for (let grain = 0; grain < width * 0.8; grain++) {
    const x = fromX + nextRandom() * width,
      grainY = y + nextRandom() * 3.6 - height * 0.3;
    pen.dot(x, grainY, 0.15 + nextRandom() * 0.25, pen.tones.hatch);
  }
}

/** Paquets de sable projetés autour du corps. */
function drawFlyingSand(pen: BeastPen, nextRandom: () => number) {
  for (let i = 0; i < SAND_CLUMP_COUNT; i++) {
    const angle = -Math.PI * (0.05 + 0.9 * nextRandom()),
      distance = 17 + nextRandom() * 9,
      x = 5 + Math.cos(angle) * distance,
      y = 28 + Math.sin(angle) * distance * 0.55,
      size = 0.5 + nextRandom() * 1.1,
      isOnBody = x > -16 && x < 10 && y < 24;
    if (isOnBody) continue;
    pen.placed(x, y, 0, size, () => {
      pen.fillShape('-1,0 -0.3,-1 1,-0.4 0.6,0.7', pen.tones.ink);
      pen.fillShape('-0.6,0 -0.2,-0.6 0.55,-0.25 0.3,0.35', pen.tones.sand);
    });
  }
}
