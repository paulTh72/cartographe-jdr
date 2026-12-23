/**
 * headgear
 * La tête d'un aventurier et sa coiffe, propre à chaque style. Le menton est en (0, 0), le visage regarde de face.
 */
import { drawSkull } from '../../border-posts/pieces/post-ornaments.js';
import { SETTLEMENT_COLORS } from '../../settlements/tools/settlement-colors.js';
import type { SettlementPen } from '../../settlements/tools/settlement-pen.js';
import { drawLimb, drawRounded } from './party-shapes.js';

/** Les coiffes. */
export type Headgear =
  | 'plumedHelmet'
  | 'greatHelm'
  | 'hornedHelmet'
  | 'spikedHelmet'
  | 'tricorne'
  | 'pointedHat'
  | 'turban'
  | 'hood'
  | 'kettleHat'
  | 'bandana';

const SKIN_COLOR = '#e8bd94';
const { glass, darkStone, gold, blackFlag, ivory, wood, opening, hutWall } = SETTLEMENT_COLORS;
const FACE = '-2.7,-3.6 -2.5,-1.4 -1.2,0.2 1.2,0.2 2.5,-1.4 2.7,-3.6 2.2,-6 0,-7 -2.2,-6';
const SKULL_CAP = '-3.2,-3.8 -3.1,-6.2 -1.8,-8.2 0,-8.8 1.8,-8.2 3.1,-6.2 3.2,-3.8 0,-4.6';

function drawFace(pen: SettlementPen) {
  drawRounded(pen, FACE, SKIN_COLOR, 0.8, { shade: 0.4 });
  for (const side of [-1, 1]) pen.dot([side * 1.05, -3], 0.42);
  pen.line('-0.7,-1 0,-0.75 0.8,-1.05', 0.4, 0.8, 3);
}

/** Cercle de fer et protège-nez d'un casque. */
function drawHelmetBand(pen: SettlementPen, color: string) {
  pen.taperedLine('-3.2,-4 0,-4.8 3.2,-4', 1.5 * pen.inkWidth, pen.style.ink, 0.9, 4);
  pen.taperedLine('-3,-4 0,-4.8 3,-4', 0.7, pen.color(color), 0.9, 4);
  pen.segment([0, -4.6], [0, -2.2], 0.9);
}

const DRAW_HEADGEAR: Record<Headgear, (pen: SettlementPen, cloth: string) => void> = {
  plumedHelmet(pen, cloth) {
    drawRounded(pen, '0.4,-8.2 -1.4,-11.4 -4.6,-12.4 -7.4,-10.4 -7.8,-6.4 -6.4,-7.8 -4.6,-8.6 -2,-7.8', cloth, 0.8);
    pen.line('-0.4,-9 -3,-10.8 -6.4,-9.4', 0.4, 0.7);
    drawFace(pen);
    drawRounded(pen, SKULL_CAP, glass, 0.9);
    drawHelmetBand(pen, gold);
  },
  greatHelm(pen) {
    drawRounded(pen, '-3.3,0.4 -3.5,-4 -3.1,-7.6 0,-8.8 3.1,-7.6 3.5,-4 3.3,0.4 0,1.2', glass, 0.95);
    pen.segment([-2.9, -4.4], [2.9, -4.4], 1.3);
    pen.segment([0, -8.4], [0, 0.8], 0.7);
    for (const [x, y] of [
      [1.2, -2.4],
      [2.1, -2.2],
      [1.3, -1],
      [2.2, -0.9],
    ])
      pen.dot([x, y], 0.32);
    pen.line('-3.2,-6.6 0,-7.5 3.2,-6.6', 0.5, 0.8, 4);
  },
  hornedHelmet(pen) {
    drawFace(pen);
    drawRounded(pen, '-2.6,-2.2 -1,-1.6 1,-1.6 2.6,-2.2 2.3,1.4 0.6,4 -0.8,4 -2.3,1.4', hutWall, 0.75);
    for (const x of [-1.1, 0.1, 1.2])
      pen.line(
        [
          [x, -0.8],
          [x * 0.8, 1],
          [x * 0.5, 2.8],
        ],
        0.4,
        0.8,
        3,
      );
    for (const side of [-1, 1])
      drawLimb(
        pen,
        [
          [side * 2.6, -6],
          [side * 5.4, -6.8],
          [side * 6.4, -10.4],
        ],
        [2.4, 0.5],
        ivory,
      );
    drawRounded(pen, SKULL_CAP, darkStone, 0.9);
    drawHelmetBand(pen, gold);
  },
  spikedHelmet(pen, cloth) {
    drawFace(pen);
    pen.outlinedFace('-1.1,-8 0,-13.2 1.1,-8', gold, 0.7);
    drawRounded(pen, SKULL_CAP, gold, 0.9);
    for (const x of [-1.4, 0, 1.4])
      pen.line(
        [
          [x * 1.5, -5],
          [x * 1.1, -7],
          [x * 0.3, -8.5],
        ],
        0.4,
        0.7,
        3,
      );
    drawRounded(pen, '-3.5,-3.6 -3.4,-5.4 0,-6.2 3.4,-5.4 3.5,-3.6 0,-4.4', cloth, 0.75);
  },
  tricorne(pen) {
    drawFace(pen);
    pen.line('-1.6,-1.6 0,-2 1.6,-1.6', 0.9, 1, 3);
    drawRounded(pen, '-2.8,-5.4 -2.2,-8.6 0,-9.6 2.2,-8.6 2.8,-5.4', blackFlag, 0.8);
    drawRounded(pen, '-6.6,-7 -3.4,-7.6 0,-8.6 3.4,-7.6 6.6,-7 4,-4.4 0,-3.8 -4,-4.4', blackFlag, 0.95);
    pen.taperedLine('-5.6,-6.7 -3,-7 0,-7.8 3,-7 5.6,-6.7', 0.6, pen.color(gold), 0.5, 4);
    drawSkull(pen, 0, -5.9, 0.36);
  },
  pointedHat(pen, cloth) {
    drawFace(pen);
    drawBeard(pen);
    drawRounded(pen, '-2.9,-5.2 -2,-9 -1.4,-12.4 1,-15.6 3.8,-15.2 2.2,-13.6 2,-10.4 2.9,-5.2', cloth, 0.95);
    pen.line('-1.4,-10.6 0.2,-10 1.9,-10.8', 0.45, 0.8);
    drawRounded(pen, '-6.4,-4.4 -3,-5.8 0,-6.1 3,-5.8 6.4,-4.6 3,-3.7 0,-3.5 -3,-3.6', cloth, 0.95);
    pen.taperedLine('-2.8,-6.1 0,-6.7 2.8,-6.1', 0.9, pen.color(gold), 0.8, 4);
  },
  turban(pen) {
    drawFace(pen);
    drawBeard(pen);
    drawRounded(pen, '-3.8,-4 -4.2,-7 -2.2,-9.6 0,-10.2 2.2,-9.6 4.2,-7 3.8,-4 0,-4.9', ivory, 0.9);
    pen.line('-3.8,-5.6 -0.6,-6.8 2.4,-9.2', 0.5, 0.8);
    pen.line('-3.4,-7.8 -1,-8.6 0.8,-10', 0.5, 0.8);
    pen.line('3.9,-5.4 1.4,-6.4 -0.4,-6.8', 0.5, 0.8);
    pen.dot([0, -7], 1.2);
    pen.dot([0, -7], 0.7, pen.color(gold));
  },
  hood(pen, cloth) {
    drawRounded(pen, '-4.2,1 -4.3,-4 -3,-7.8 0.4,-9.8 2.8,-8 4.3,-4 4.2,1 0,2', cloth, 0.95);
    drawRounded(pen, '-2.5,-3.4 -1.8,-0.6 0,0.5 1.8,-0.6 2.5,-3.4 1.6,-5.8 0,-6.6 -1.6,-5.8', opening, 0.7);
    drawRounded(pen, '-1.7,-2.8 -1.2,-0.7 0,0 1.2,-0.7 1.7,-2.8 0,-3.4', SKIN_COLOR, 0.35);
    for (const side of [-1, 1]) pen.dot([side * 0.8, -2.4], 0.35);
    pen.line('-3.2,-6 -2.4,-7.4 -0.6,-8.6', 0.4, 0.6);
    pen.line('3.4,-3 3,-0.8 3.4,0.8', 0.4, 0.6);
  },
  kettleHat(pen, cloth) {
    drawFace(pen);
    const isWooden = cloth === blackFlag;
    drawRounded(pen, '-2.9,-5 -2.4,-8 0,-9.4 2.4,-8 2.9,-5 0,-5.4', isWooden ? hutWall : glass, 0.85);
    drawRounded(pen, '-6,-3.6 -3,-5.4 0,-5.9 3,-5.4 6,-3.6 3,-3.6 0,-3.9 -3,-3.6', isWooden ? hutWall : glass, 0.95);
    pen.line('-0.2,-9 0,-7.4 -0.1,-6', 0.45, 0.7);
    pen.line('-4,-4.4 0,-5 4,-4.4', 0.4, 0.6);
  },
  bandana(pen, cloth) {
    drawFace(pen);
    drawLimb(pen, '2.8,-5 5,-4.6 6.2,-2.4', [2, 1], cloth);
    drawRounded(pen, '-3.1,-4 -3,-6.6 -1.4,-8.2 1.4,-8.2 3,-6.6 3.1,-4 0,-5', cloth, 0.9);
    for (const [x, y] of [
      [-1.6, -6],
      [0.2, -7],
      [1.8, -5.8],
    ])
      pen.dot([x, y], 0.4, pen.color(ivory));
    pen.segment([0.3, -3.8], [2, -2.4], 0.5);
    pen.dot([1.1, -3], 0.85);
  },
};

function drawBeard(pen: SettlementPen) {
  drawRounded(pen, '-2.4,-1.8 -0.8,-1.3 0.8,-1.3 2.4,-1.8 1.8,2.4 0.2,6 -1.6,2.6', ivory, 0.7, { shade: 0.35 });
  for (const x of [-0.8, 0.1, 0.9])
    pen.line(
      [
        [x, 0],
        [x * 0.8, 2],
        [x * 0.3, 4],
      ],
      0.35,
      0.6,
      3,
    );
}

/** Dessine une tête coiffée, le menton en (x, y). */
export function drawHead(pen: SettlementPen, [x, y]: [number, number], headgear: Headgear, cloth: string, scale = 1) {
  pen.drawAt(x, y, scale, () => DRAW_HEADGEAR[headgear](pen, cloth));
}

/** Bois des hampes et des bâtons du groupe. */
export const SHAFT_COLOR = wood;
