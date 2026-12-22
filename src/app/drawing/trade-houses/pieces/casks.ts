/**
 * casks
 * Les tonneaux de marchandises : debout, fermés ou ouverts, couchés, et les poutres qui les calent.
 */
import { TAU } from '../../../core/constants.js';
import { boxPoints, type Point, roundPoints, shiftTone } from '../../city-houses/house-pen.js';
import type { SacredPen } from '../../sacred-buildings/sacred-pen.js';
import { movedPoints, pointAround, pointBetween, strokeLine } from '../hand-shapes.js';
import { IRON } from '../trade-house-looks.js';
import type { TradeHouseScene } from '../trade-house-scene.js';
import { drawCrateFilling, drawGrain } from './crate-fillings.js';
import { ironTone } from './crates.js';

/** Tonneau debout : ses douves, et la part de son rayon qu'occupent le fond et le cercle de fer. */
const STAVES = 16;
const HEAD_SHARE = 0.74;
const HOOP_SHARE = 0.88;
const HOOP_WIDTH = 0.44;
const HEAD_PLANKS = 5;
/** Tonneau couché : points d'un flanc, largeur des bouts en part du ventre, douves visibles et places des cercles. */
const SIDE_POINTS = 12;
const END_SHARE = 0.76;
const LYING_STAVES = 6;
const LYING_HOOPS = [0.05, 0.27, 0.73, 0.95];
const LYING_HOOP_WIDTH = 0.52;

export interface StandingCask {
  x: number;
  y: number;
  radius: number;
  /** Sens des planches du fond. */
  turn?: number;
  /** Ce qu'on voit dedans s'il est ouvert. */
  filling?: 'water' | 'apples' | 'grain';
  rise?: number;
}

/** Ajoute un tonneau debout. */
export function addStandingCask(scene: TradeHouseScene, cask: StandingCask) {
  const { pen } = scene,
    { x, y, radius, turn = 0.3, rise = 2 } = cask,
    { outlineWidth } = pen.look,
    rim = roundPoints(x, y, radius, 26),
    head = roundPoints(x, y, radius * HEAD_SHARE, 22);
  const draw = () => {
    drawStaves(pen, x, y, radius, turn);
    drawRoundHoop(pen, x, y, radius * HOOP_SHARE);
    pen.shadeAcross(rim, x, y, 2 * radius, 2 * radius, 1.2);
    pen.outline(rim, outlineWidth * 0.58);
    pen.inside(head, () => {
      if (cask.filling) drawCaskFilling(scene, cask, radius * HEAD_SHARE);
      else pen.placed(x, y, turn, () => drawHeadPlanks(pen, radius));
      drawRimShadow(pen, head, radius * 0.17);
    });
    pen.outline(head, outlineWidth * 0.42);
  };
  scene.add({ outlines: [rim], rise, draw });
}

function drawStaves(pen: SacredPen, x: number, y: number, radius: number, turn: number) {
  const { wood } = pen.look,
    inner = radius * HEAD_SHARE;
  pen.fill(roundPoints(x, y, radius, 26), shiftTone(wood, -0.04));
  for (let i = 0; i < STAVES; i++) {
    const from = turn + (i / STAVES) * TAU,
      to = turn + ((i + 1) / STAVES) * TAU,
      stave = [
        pointAround(x, y, from, inner),
        pointAround(x, y, from, radius),
        pointAround(x, y, (from + to) / 2, radius * 1.01),
        pointAround(x, y, to, radius),
        pointAround(x, y, to, inner),
      ];
    pen.fill(stave, shiftTone(wood, pen.random(-0.1, 0.16)));
    pen.detail(stave[0], stave[1], 1, 0.75, 0);
  }
}

/** Le cercle de fer, et son reflet du côté de la lumière. */
function drawRoundHoop(pen: SacredPen, x: number, y: number, radius: number) {
  const { context, light } = pen,
    hoop = roundPoints(x, y, radius, 30),
    lightAngle = Math.atan2(light[1], light[0]);
  for (const [width, color] of [
    [HOOP_WIDTH + 0.18, pen.ink(0.9)],
    [HOOP_WIDTH, ironTone(pen)],
  ] as const) {
    context.lineWidth = width;
    context.strokeStyle = color;
    context.beginPath();
    for (const point of hoop) context.lineTo(...point);
    context.closePath();
    context.stroke();
  }
  const glint = [-0.45, -0.15, 0.15, 0.45].map((offset) => pointAround(x, y, lightAngle + offset, radius));
  strokeLine(pen, glint, 0.14, shiftTone(IRON, 0.62));
}

/** Les planches du fond, et sa bonde. */
function drawHeadPlanks(pen: SacredPen, radius: number) {
  const { wood } = pen.look,
    plank = (1.5 * radius) / HEAD_PLANKS;
  for (let i = 0; i < HEAD_PLANKS; i++) {
    const y = (i - (HEAD_PLANKS - 1) / 2) * plank;
    pen.fill(boxPoints(0, y, 2 * radius, plank + 0.02), shiftTone(wood, pen.random(0.2, 0.4)));
    pen.detail([-radius, y - plank / 2], [radius, y - plank / 2], 1.1, 0.8, 0.005);
    const veinX = pen.random(-radius * 0.5, 0);
    pen.detail([veinX, y], [veinX + radius * 0.5, y + 0.05], 0.6, 0.5, 0.1);
  }
  pen.disc(radius * 0.28, 0, 0.27, pen.ink(0.95), 9);
  pen.disc(radius * 0.26, -0.02, 0.15, shiftTone(wood, -0.2), 7);
}

function drawCaskFilling(scene: TradeHouseScene, { x, y, filling }: StandingCask, radius: number) {
  const { pen } = scene;
  if (filling === 'grain') drawGrain(scene, x, y, radius);
  else if (filling === 'apples') pen.placed(x, y, 0, () => drawCrateFilling(scene, 'apples', 2 * radius, 2 * radius));
  else drawWater(pen, x, y, radius);
}

function drawWater(pen: SacredPen, x: number, y: number, radius: number) {
  const { water } = pen.accents;
  pen.disc(x, y, radius, shiftTone(water, -0.12));
  pen.disc(x + radius * 0.15, y + radius * 0.15, radius * 0.75, water);
  for (const share of [0.35, 0.6, 0.8]) {
    const start = pen.random(0, 6),
      ripple = [0, 0.35, 0.7, 1.05].map((turn) => pointAround(x, y, start + turn, radius * share));
    strokeLine(pen, ripple, 0.17, shiftTone(water, 0.6));
  }
}

/** L'ombre du bord sur le fond, en croissant du côté de la lumière. */
function drawRimShadow(pen: SacredPen, head: Point[], reach: number) {
  const { context, light } = pen,
    litPart = head.map(([x, y]): Point => [x - light[0] * reach, y - light[1] * reach]);
  context.beginPath();
  for (const outline of [head, litPart]) {
    outline.forEach((point, i) => (i ? context.lineTo(...point) : context.moveTo(...point)));
    context.closePath();
  }
  context.fillStyle = pen.shade(0.36);
  context.fill('evenodd');
}

export interface LyingCask {
  x: number;
  y: number;
  length: number;
  width: number;
  angle: number;
}

/** Ajoute un tonneau couché ; `lightness` éclaircit son bois. */
export function addLyingCask(scene: TradeHouseScene, cask: LyingCask, rise: number, lightness = 0) {
  const { pen } = scene,
    { x, y, length, width, angle } = cask,
    { wood, outlineWidth } = pen.look,
    halfWidth = (along: number) => (width / 2) * (END_SHARE + (1 - END_SHARE) * Math.sin(Math.PI * along)),
    side = (share: number) =>
      Array.from({ length: SIDE_POINTS + 1 }, (_, i): Point => {
        const along = i / SIDE_POINTS;
        return [(along - 0.5) * length, share * halfWidth(along)];
      }),
    outline = [...side(-1), ...side(1).reverse()];
  const draw = () =>
    pen.placed(x, y, angle, () => {
      pen.inside(outline, () => drawLyingStaves(pen, side, cask, lightness));
      pen.shadeAcross(outline, 0, 0, length, width, 1.5);
      for (const along of LYING_HOOPS) drawStraightHoop(pen, (along - 0.5) * length, halfWidth(along));
      pen.disc(0, 0, 0.3, pen.ink(0.9), 9);
      pen.disc(-0.03, -0.03, 0.17, shiftTone(wood, 0.45), 7);
      pen.outline(outline, outlineWidth * 0.7);
    });
  scene.add({ outlines: [movedPoints(outline, x, y, angle)], rise, draw });
}

/** Les douves d'un tonneau couché, plus serrées près des flancs, qui tournent. */
function drawLyingStaves(
  pen: SacredPen,
  side: (share: number) => Point[],
  { length, width }: LyingCask,
  lightness: number,
) {
  const shareOf = (rank: number) => Math.sin((rank / LYING_STAVES - 0.5) * Math.PI);
  for (let i = 0; i < LYING_STAVES; i++) {
    const from = shareOf(i),
      to = shareOf(i + 1),
      veinY = ((from + to) / 2) * width * 0.45;
    pen.fill([...side(from), ...side(to).reverse()], shiftTone(pen.look.wood, pen.random(-0.05, 0.2) + lightness));
    if (i) strokeLine(pen, side(from), pen.look.detailWidth * 1.05, pen.ink(0.75));
    const veinX = pen.random(-length * 0.4, length * 0.1);
    pen.detail([veinX, veinY], [veinX + pen.random(0.8, 1.8), veinY], 0.6, 0.5, 0.08);
  }
}

function drawStraightHoop(pen: SacredPen, x: number, halfWidth: number) {
  pen.fill(boxPoints(x, 0, LYING_HOOP_WIDTH, 2 * halfWidth + 0.14), ironTone(pen));
  for (const side of [-LYING_HOOP_WIDTH / 2, LYING_HOOP_WIDTH / 2])
    pen.detail([x + side, -halfWidth], [x + side, halfWidth], 1, 0.85, 0);
  pen.stroke([x, -halfWidth * 0.65], [x, -halfWidth * 0.1], 0.15, shiftTone(IRON, 0.6), 0);
}

/** Ajoute une poutre posée au sol, qui empêche les tonneaux de rouler. */
export function addBeam(scene: TradeHouseScene, from: Point, to: Point, width: number) {
  const { pen } = scene,
    angle = Math.atan2(to[1] - from[1], to[0] - from[0]),
    length = Math.hypot(to[0] - from[0], to[1] - from[1]),
    [x, y] = pointBetween(from, to, 0.5),
    beam = boxPoints(0, 0, length, width);
  const draw = () =>
    pen.placed(x, y, angle, () => {
      pen.fill(beam, shiftTone(pen.look.wood, 0.08));
      pen.detail([-length * 0.4, 0], [length * 0.35, 0.05], 0.8, 0.6);
      for (const side of [-1, 1]) {
        const endX = side * (length / 2 - 0.5);
        pen.detail([endX, -width * 0.3], [endX, width * 0.3], 0.7, 0.6);
      }
      pen.outline(beam, pen.look.outlineWidth * 0.52);
    });
  scene.add({ outlines: [movedPoints(beam, x, y, angle)], rise: 0.5, draw });
}

/** Une cale de bois au bout d'une poutre. */
export function addWedge(scene: TradeHouseScene, x: number, y: number) {
  const { pen } = scene,
    wedge = boxPoints(x, y, 0.9, 1.5);
  scene.addDetail(() => {
    pen.fill(wedge, shiftTone(pen.look.wood, 0.3));
    pen.outline(wedge, 0.3);
  });
}
