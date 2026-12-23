/**
 * serpent-head
 * La tête d'un serpent de mer, de profil : oreilles en nageoires, cornes, gueule ouverte et crocs.
 * Ordre du dessin : corne du fond, nageoire, mâchoire du bas, gueule et langue, crâne, crocs, œil, corne de devant.
 */
import type { SettlementPen } from '../settlements/tools/settlement-pen.js';
import { type Point, pointsAround } from '../ships/ship-surfaces.js';

/** Couleurs d'un serpent : peau, ventre et nageoires. */
export interface SerpentColors {
  skin: string;
  belly: string;
  fin: string;
}

/** Pose de la tête : la nuque est en (x, y) ; `facing` 1 regarde à droite. */
export interface HeadPose {
  x: number;
  y: number;
  scale: number;
  angle: number;
  facing: 1 | -1;
}

const GULLET_COLOR = '#7a2a26';
const TONGUE_COLOR = '#c9574b';
const TOOTH_COLOR = '#fbf4dc';
const HORN_COLOR = '#ead9b0';
const EYE_COLOR = '#f5cf55';
/** Rayons de la nageoire, de haut en bas. */
const FIN_RAYS: Point[] = [
  [-9, -14],
  [-14.5, -8],
  [-15.5, -1],
  [-12, 5.5],
];
const UPPER_TEETH: [x: number, y: number, length: number][] = [
  [9, -0.4, 2.4],
  [12, -1, 2.1],
  [15, -1.4, 2.4],
  [18.4, -1.3, 3.8],
  [21, -1.4, 2.3],
];
const LOWER_TEETH: [x: number, y: number, length: number][] = [
  [10.5, 6.4, 1.9],
  [13.5, 7.4, 2],
  [17.6, 7.1, 3.2],
];

/** Dessine une tête dans sa pose. */
export function drawSerpentHead(pen: SettlementPen, pose: HeadPose, colors: SerpentColors) {
  const { context } = pen;
  context.save();
  context.translate(pose.x, pose.y);
  context.scale(pose.scale * pose.facing, pose.scale);
  context.rotate(pose.angle);
  drawHorn(pen, [4, -8.4], 0.8);
  drawEarFin(pen, colors.fin);
  drawJaws(pen, colors);
  drawSkull(pen, colors.skin);
  drawTeeth(pen);
  drawFace(pen);
  drawHorn(pen, [0.6, -7.2], 1);
  context.restore();
}

function drawHorn(pen: SettlementPen, foot: Point, scale: number) {
  const at = (points: string) => pointsAround(foot, points, scale);
  pen.shape(at('2.4,-0.6 -0.6,-4.8 -5.6,-8 -11,-8.6 -7,-6 -3.6,-2.4 -1.6,1.4'), HORN_COLOR, { steps: 4 });
  for (const ring of ['0.4,-3.2 -2.2,-0.6', '-2,-5.6 -4,-3.2', '-4.8,-7.2 -6,-5.4']) pen.line(at(ring), 0.42, 0.7);
}

/** Oreille en éventail : une peau festonnée tendue entre des rayons. */
function drawEarFin(pen: SettlementPen, hexColor: string) {
  const root: Point = [-1.5, -2],
    edge = FIN_RAYS.flatMap((tip, i): Point[] => {
      const next = FIN_RAYS[i + 1];
      return next ? [tip, [((tip[0] + next[0]) / 2) * 0.8, ((tip[1] + next[1]) / 2) * 0.86]] : [tip];
    });
  pen.shape([root, [-2, -7], ...edge, [-2, 4]], hexColor, { steps: 3 });
  for (const tip of FIN_RAYS) pen.line([root, [tip[0] * 0.55, tip[1] * 0.45], tip], 0.7, 0.8, 5);
}

/** Mâchoire du bas, fond de la gueule et langue fourchue. */
function drawJaws(pen: SettlementPen, { belly }: SerpentColors) {
  pen.shape('-3,2 3,6.4 9,9.6 15,11.4 19.4,10.4 20.4,7.6 17,7 11,6.6 6,3.4 1,-1', belly, { steps: 5 });
  pen.line('1,4.6 7,8 13,9.8 18,9.4', 0.45, 0.6);
  pen.shape('4,-1 12,-2 20,-2 18.4,7.4 11.6,7 7,4.4 4.4,1.6', GULLET_COLOR, { steps: 3, outline: 0.7 });
  pen.shape('6.4,2.4 11,3.6 16,3 21,4.4 25.4,3 22,5 25,7 20,5.8 15.4,5 10.6,5.6', TONGUE_COLOR, {
    steps: 3,
    outline: 0.7,
  });
}

function drawSkull(pen: SettlementPen, hexColor: string) {
  const skull =
    '-5,-3.6 -2.4,-7.4 2,-9.8 6.6,-10.6 10,-8.8 12.6,-6.8 17,-6.6 20.6,-7.2 23.4,-5.6 23.8,-2.8 21.6,-1.2 ' +
    '17,-1.6 12,-1.2 8,0 5.6,2.6 2.4,5 -2,5.2 -5.4,2.6';
  pen.shape(skull, hexColor, { steps: 5 });
  pen.fill(pointsAround([0, 0], '-1,-7 3,-9.2 7,-9.6 9.6,-7.8 5,-8 1,-6.4'), pen.light(0.28));
  // écailles de la joue, pli de la mâchoire et arête du museau
  for (const scale of [
    '-3,-3 -2,-2.2 -1.4,-3.4',
    '-1,-1.4 0,-0.5 0.8,-1.7',
    '-3,0.6 -2,1.5 -1.2,0.4',
    '0.6,2 1.6,2.8 2.4,1.6',
  ])
    pen.line(scale, 0.45, 0.6, 4);
  pen.line('8,-0.2 5.4,-0.6 3.6,-2.2', 0.75, 0.9);
  pen.line('12.4,-5 16,-4.6 19.6,-5.2', 0.45, 0.6);
}

function drawTeeth(pen: SettlementPen) {
  for (const [x, y, length] of UPPER_TEETH)
    pen.shape(
      [
        [x - 0.8, y],
        [x + 0.8, y],
        [x - 0.1, y + length],
      ],
      TOOTH_COLOR,
      { steps: 1, outline: 0.7 },
    );
  for (const [x, y, length] of LOWER_TEETH)
    pen.shape(
      [
        [x - 0.8, y + 0.4],
        [x + 0.8, y + 0.4],
        [x + 0.2, y - length],
      ],
      TOOTH_COLOR,
      { steps: 1, outline: 0.7 },
    );
}

/** Œil sous une arcade froncée, et naseau. */
function drawFace(pen: SettlementPen) {
  pen.shape('5.4,-5.4 7.6,-7 10.2,-5.6 8,-4.2', EYE_COLOR, { steps: 4, shade: 0.3 });
  pen.fill(pointsAround([8, -5.6], '0,-1.3 0.5,0 0,1.3 -0.5,0'), pen.ink());
  pen.line('4,-6.2 6.6,-8.2 11.4,-5.8', 1.3);
  pen.line('20,-5.4 21.4,-5.6 21.6,-4.4', 0.9);
}
