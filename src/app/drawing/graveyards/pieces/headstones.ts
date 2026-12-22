/**
 * headstones
 * Les stèles et les croix, à la tête des tombes. Vues du dessus, on ne verrait que leur tranche : elles sont dessinées
 * de face, comme si elles penchaient en arrière, pour qu'on les reconnaisse. (x, y) est le milieu de leur pied.
 */
import { TAU } from '../../../core/constants.js';
import { boxPoints, type Point, shiftTone } from '../../city-houses/house-pen.js';
import type { SacredPen } from '../../sacred-buildings/sacred-pen.js';
import { movedPoints, roughRound, strokeBar, strokeLine } from '../../trade-houses/hand-shapes.js';
import { drawRope } from '../../trade-houses/pieces/goods-wrapping.js';
import type { TradeHouseScene } from '../../trade-houses/trade-house-scene.js';
import type { MarkerKind } from '../graveyard-looks.js';
import { drawTuft } from './grave-ground.js';
import { arcPoints, mirrored } from './grave-shapes.js';

type StoneKind = Exclude<MarkerKind, 'woodenCross'>;

export interface HeadstoneOptions {
  angle?: number;
  /** Taille, en part de la taille normale. */
  size?: number;
  /** Laquelle des trois pierres du style. */
  stone?: number;
  isMossy?: boolean;
  isCracked?: boolean;
}

/** Longueur de l'ombre, et largeur de la tranche visible du côté de l'ombre. */
const HEADSTONE_RISE = 1.3;
const HEADSTONE_THICKNESS = 0.34;

const ROUND_TOP: Point[] = [
  [-1.2, 0],
  [-1.2, -1.5],
  ...arcPoints([0, -1.5], 1.2, Math.PI, TAU, 12).slice(1, -1),
  [1.2, -1.5],
  [1.2, 0],
];

/** Contour de chaque stèle, son pied en (0, 0). */
const HEADSTONE_SHAPES: Record<StoneKind, Point[]> = {
  round: ROUND_TOP,
  skull: ROUND_TOP,
  gothic: mirrored([
    [-1.3, 0],
    [-1.3, -0.45],
    [-1.06, -0.5],
    [-1.06, -1.6],
    [-0.79, -2.2],
    [-0.34, -2.75],
    [0, -3.05],
  ]),
  rune: [
    [-1.14, 0],
    [-1.3, -1],
    [-1.02, -2.1],
    [-0.36, -2.9],
    [0.42, -2.75],
    [1.02, -1.9],
    [1.22, -0.8],
    [1.08, 0],
  ],
  latin: mirrored([
    [-0.75, 0],
    [-0.75, -0.45],
    [-0.36, -0.5],
    [-0.36, -1.65],
    [-1.22, -1.65],
    [-1.22, -2.35],
    [-0.36, -2.35],
    [-0.36, -3.25],
  ]),
  celtic: mirrored([
    [-0.8, 0],
    [-0.8, -0.45],
    [-0.38, -0.5],
    [-0.38, -1.5],
    [-1.2, -1.6],
    [-1.2, -2.35],
    [-0.4, -2.4],
    [-0.4, -3.3],
  ]),
  board: [
    [-1.02, 0],
    [-1.08, -2],
    [-0.6, -2.45],
    [-0.12, -2.35],
    [0.48, -2.65],
    [1.06, -2.2],
    [1.02, 0],
  ],
};

/** La lézarde d'une vieille stèle. */
const HEADSTONE_CRACK: Point[] = [
  [0.55, -2.4],
  [0.3, -2],
  [0.5, -1.6],
  [0.12, -1.15],
  [0.3, -0.75],
];

/** Ajoute une stèle, ou une croix de bois. */
export function addHeadstone(
  scene: TradeHouseScene,
  x: number,
  y: number,
  kind: MarkerKind,
  options: HeadstoneOptions = {},
) {
  const { angle = 0, size = 1, stone = 0, isMossy, isCracked } = options;
  if (kind === 'woodenCross') return addWoodenCross(scene, x, y, angle, size);
  const { pen, look } = scene,
    color = kind === 'board' ? shiftTone(pen.look.wood, 0.16) : look.graveyard.stones[stone],
    outline = HEADSTONE_SHAPES[kind];
  const draw = () =>
    pen.placed(x, y, angle, () => {
      pen.context.scale(size, size);
      drawThickness(pen, outline, color, size);
      pen.fill(outline, color);
      pen.inside(outline, () => {
        pen.shadeAcross(outline, 0, -1.5, 3, 3.4);
        ENGRAVINGS[kind](pen, color);
      });
      pen.outline(outline, (pen.look.outlineWidth * 0.58) / size);
      if (kind === 'celtic') drawCelticRing(pen, color);
      if (isMossy && !pen.look.isGrey)
        pen.fill(roughRound(pen, 0.5, -0.25, 0.6, 0.36, 9, 0.22), shiftTone(pen.look.leaf, -0.12));
      if (isCracked) strokeLine(pen, HEADSTONE_CRACK, 0.24);
      drawTuft(pen, -1.05, 0.15, 0.75);
      drawTuft(pen, 0.95, 0.2, 0.75);
    });
  const groundOutline = outline.map(([dx, dy]): Point => [dx * size, dy * size]);
  scene.add({ outlines: [movedPoints(groundOutline, x, y, angle)], rise: HEADSTONE_RISE, draw });
}

/** La tranche de la pierre, visible du côté de l'ombre. */
function drawThickness(pen: SacredPen, outline: Point[], color: string, size: number) {
  const [lightX, lightY] = pen.light,
    side = outline.map(([x, y]): Point => [
      x - lightX * HEADSTONE_THICKNESS,
      y - Math.min(lightY, 0) * HEADSTONE_THICKNESS * 0.35,
    ]);
  pen.fill(side, shiftTone(color, -0.32));
  pen.outline(side, (pen.look.outlineWidth * 0.5) / size);
}

/** Une croix gravée et deux lignes d'épitaphe. */
function engraveEpitaph(pen: SacredPen, color: string) {
  pen.stroke([0, -1.25], [0, -2.3], 0.24, pen.ink(0.85), 0, 0.9);
  pen.stroke([-0.38, -1.98], [0.38, -1.98], 0.24, pen.ink(0.85), 0, 0.9);
  for (const height of [0.95, 0.58]) pen.detail([-0.62, -height], [pen.random(0.35, 0.65), -height], 0.9, 0.7);
  pen.stroke([-0.98, -0.4], [-0.98, -1.5], 0.2, shiftTone(color, 0.6), 0.02);
}

/** Un liseré clair le long d'une croix de pierre. */
const engraveHighlight = (pen: SacredPen, color: string) =>
  pen.stroke([-0.18, -0.5], [-0.18, -3], 0.17, shiftTone(color, 0.6), 0.01);

function engraveRune(pen: SacredPen) {
  pen.detail([0, -0.5], [0.05, -2.3], 1.25, 0.9);
  pen.detail([0.03, -2.2], [0.55, -1.8], 1.2, 0.9);
  pen.detail([0.03, -1.6], [0.55, -1.2], 1.2, 0.9);
  pen.detail([-0.5, -1], [0, -1.4], 1.2, 0.9);
  if (!pen.look.isGrey) pen.fill(roughRound(pen, -0.8, -0.2, 0.6, 0.4, 9, 0.2), shiftTone(pen.look.leaf, -0.05));
}

/** La fente d'une planche, trois lignes écrites au couteau et deux clous. */
function engraveBoard(pen: SacredPen) {
  pen.detail([0.42, 0], [0.46, -2.5], 0.9, 0.55);
  for (const height of [1.75, 1.35, 0.95])
    pen.detail([-0.72, -height], [pen.random(0.1, 0.65), -(height + 0.05)], 1, 0.85);
  for (const x of [-0.7, 0.7]) pen.disc(x, -2, 0.12, pen.ink(), 6);
}

function engraveSkull(pen: SacredPen, color: string) {
  const bone = shiftTone(color, 0.5);
  pen.disc(0, -1.62, 0.62, bone, 12);
  pen.fill(boxPoints(0, -0.95, 0.7, 0.5), bone);
  for (const x of [-0.25, 0.25]) pen.disc(x, -1.62, 0.18, pen.ink(), 8);
  for (const x of [-0.18, 0.03, 0.22]) pen.detail([x, -1.1], [x, -0.72], 0.7, 0.9);
  pen.disc(0, -1.32, 0.08, pen.ink(), 5);
}

/** Ce qui est gravé sur chaque stèle. */
const ENGRAVINGS: Record<StoneKind, (pen: SacredPen, color: string) => void> = {
  round: engraveEpitaph,
  gothic: engraveEpitaph,
  latin: engraveHighlight,
  celtic: engraveHighlight,
  rune: engraveRune,
  board: engraveBoard,
  skull: engraveSkull,
};

/** L'anneau et le moyeu d'une croix celtique. */
function drawCelticRing(pen: SacredPen, color: string) {
  const { context } = pen,
    ring = arcPoints([0, -1.97], 0.86, 0, TAU, 18);
  for (const [width, tone] of [
    [0.52, pen.ink()],
    [0.24, shiftTone(color, 0.15)],
  ] as [number, string][]) {
    context.lineWidth = width;
    context.strokeStyle = tone;
    context.beginPath();
    for (const point of ring) context.lineTo(...point);
    context.stroke();
  }
  pen.disc(0, -1.97, 0.26, pen.ink(), 9);
  pen.disc(-0.03, -1.99, 0.13, shiftTone(color, 0.4), 7);
}

/** Ajoute une croix de deux bouts de bois liés par une corde. */
export function addWoodenCross(scene: TradeHouseScene, x: number, y: number, angle = 0, size = 1) {
  const { pen } = scene,
    { wood } = pen.look,
    post = movedPoints(boxPoints(0, -1.5 * size, 0.7 * size, 3.2 * size), x, y, angle),
    arms = movedPoints(boxPoints(0, -2.05 * size, 2.3 * size, 0.7 * size), x, y, angle);
  const draw = () =>
    pen.placed(x, y, angle, () => {
      strokeBar(pen, [0, 0.1], [0, -3.1 * size], 0.62 * size, shiftTone(wood, 0.16));
      strokeBar(pen, [-1.2 * size, -2.02 * size], [1.2 * size, -2.1 * size], 0.6 * size, shiftTone(wood, 0.26), 0.4);
      pen.detail([-0.05, -0.3], [-0.02, -1.5 * size], 0.8, 0.6);
      for (const sign of [-1, 1])
        drawRope(pen, [sign * 0.34 * size, -1.75 * size], [-sign * 0.34 * size, -2.4 * size], 0.26);
      drawTuft(pen, -0.4, 0.2, 0.75);
      drawTuft(pen, 0.45, 0.25, 0.7);
    });
  scene.add({ outlines: [post, arms], rise: HEADSTONE_RISE, draw });
}
