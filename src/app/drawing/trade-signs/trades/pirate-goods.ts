/**
 * pirate-goods
 * Style pirate : l'objet de chaque enseigne de commerce (magasin, herboriste, taverne, auberge, alchimiste,
 * boulanger, orfèvre, changeur, libraire, poissonnier et mage).
 */
import {
  BONE,
  GOLD,
  STEEL,
  WOOD,
  DARK_WOOD,
  CORD,
  LEAF,
  RED,
  HIDE,
  INK,
  toned,
} from '../../heraldry/tools/heraldry-colors.js';
import { circlePoints } from '../../heraldry/tools/heraldry-shapes.js';
import { drawSkullFace } from '../objects/shop-objects.js';
import { placed, type TradeDrawing } from '../tools/trade-pen.js';

/** Croûte dorée du pain. */
const CRUST = '#d9a05a';

/** Le dessin de chaque métier, par clé d'enseigne. */
export const PIRATE_GOODS: Record<string, TradeDrawing> = {
  /** Une caisse marquée d'un crâne, bouteilles et carte roulée. */
  e_magasin(pen) {
    for (const [x, bottleColor] of [[-13, '#7c8a52'] as const, [-3, RED] as const]) {
      pen.box(x, -13, 8, 16, bottleColor, { outline: 2 });
      pen.box(x, -23, 4.6, 7, HIDE, { outline: 1.8 });
    }
    pen.strip('5,-4 14,-25', 7, BONE, { outline: 2 });
    pen.disc(14.4, -25.5, 3.4, BONE, { outline: 1.6 });
    pen.box(0, 11, 48, 30, toned(WOOD, 0.3), { hatches: 6 });
    for (const y of [6, 16]) pen.stroke(`-23,${y} 0,${y + 0.7} 23,${y}`, 1.6);
    for (const x of [-20, 20]) {
      pen.box(x, 11, 8, 32, toned(WOOD, 0.45), { outline: 2 });
      for (const y of [1, 11, 21]) pen.bead(x, y, 1.4, INK, 0);
    }
    drawSkullFace(pen, 0, 10, 0.5);
  },
  /** Un plant dans une noix de coco. */
  e_herboriste(pen) {
    for (const [angle, scale] of [
      [-1.75, 1],
      [-1.05, 1.08],
      [-0.38, 1.05],
      [0.38, 1.05],
      [1.05, 1.08],
      [1.75, 1],
    ]) {
      pen.piece(placed('0,0 -5,-9 -3,-20 3,-27 | 3,-27 6,-17 5,-7 0,0', 0, -1, scale * 0.95, angle), toned(LEAF, 0.4), {
        outline: 1.9,
      });
      pen.stroke(placed('0,-3 2,-22', 0, -1, scale * 0.95, angle), 1, 0.6);
    }
    pen.symmetricPiece('0,2 19,1 | 19,1 17,17 8,26 0,27', DARK_WOOD, { hatches: 8 });
    pen.piece('-20,1 0,5 20,1 | 20,1 0,-4 -20,1', BONE, { outline: 1.9 });
    for (const x of [-9, -2, 6]) pen.stroke(`${x},12 ${x + 2},18`, 1.3, 0.7);
  },
  /** Une bouteille de rhum. */
  e_taverne(pen) {
    pen.symmetricPiece('0,-20 5.5,-20 | 5.5,-20 6,-8 16,0 17,8 | 17,8 16,27 | 16,27 0,28', '#7c8a52', { hatches: 8 });
    pen.box(0, -25, 9, 9, HIDE, { outline: 2 });
    pen.box(0, -18, 15, 5, '#7c8a52', { outline: 1.9 });
    pen.piece('-16,5 0,7 16,5 | 16,5 16,22 | 16,22 0,24 -16,22 | -16,22 -16,5', BONE, { outline: 1.9 });
    for (const x of [-8, 0, 8]) {
      pen.stroke(`${x - 3},10 ${x + 3},19`, 2.4, 1);
      pen.stroke(`${x + 3},10 ${x - 3},19`, 2.4, 1);
    }
  },
  /** Un hamac sous la lune. */
  e_auberge(pen) {
    for (const side of [-1, 1]) pen.strip(`${side * 26},26 ${side * 25},-26`, 6, WOOD, { outline: 2.1 });
    for (const side of [-1, 1]) for (const y of [-6, -1, 4]) pen.stroke(`${side * 25},-13 ${side * 16},${y}`, 1.6, 1);
    pen.piece('-18,-5 -10,3 0,6 10,3 18,-5 | 18,-5 17,6 9,16 0,19 -9,16 -17,6 -18,-5', BONE, { hatches: 7 });
    pen.piece('-14,-3 -9,-9 -2,-2 -8,2', '#ffffff', { outline: 1.7 });
    for (const x of [-8, 0, 8]) pen.stroke(`${x},6 ${x * 0.9},16`, 1.3, 0.6);
    for (const side of [-1, 1]) pen.strip(`${side * 21},-13 ${side * 30},-13`, 5, CORD, { outline: 1.6 });
    pen.piece('5,-28 -5,-25 -7,-15 1,-9 9,-12 | 9,-12 2,-14 0,-21 5,-28', BONE, { outline: 1.9 });
  },
  /** Un flacon de poison. */
  e_alchimiste(pen) {
    pen.symmetricPiece('0,-20 6,-20 | 6,-20 6,-9 19,-4 | 19,-4 19,27 | 19,27 0,28', '#6f8a72', { hatches: 6 });
    pen.box(0, -24, 10, 8, HIDE, { outline: 1.9 });
    pen.box(0, -18, 17, 5, '#6f8a72', { outline: 1.9 });
    pen.strip('-7,-13 0,-11 7,-13', 3, CORD, { outline: 1.4 });
    drawSkullFace(pen, 0, 9, 0.68);
  },
  /** Des biscuits de mer. */
  e_boulanger(pen) {
    pen.disc(3, 5, 20, toned(CRUST, 0.15), { hatches: 4 });
    pen.disc(-5, -4, 20, toned(CRUST, 0.35), { hatches: 6 });
    for (const [x, y] of [
      [-12, -12],
      [-4, -14],
      [4, -10],
      [-15, -3],
      [-6, -4],
      [3, -2],
      [-11, 6],
      [-2, 6],
    ])
      pen.bead(x, y, 1.9, INK, 0);
    for (let i = 0; i < 14; i++) {
      const angle = (i / 14) * 6.28;
      pen.stroke(
        [
          [-5 + Math.cos(angle) * 20, -4 + Math.sin(angle) * 20],
          [-5 + Math.cos(angle) * 17, -4 + Math.sin(angle) * 17],
        ],
        1.4,
        0.8,
      );
    }
    for (const [x, y] of [
      [-20, 22],
      [-14, 25],
      [-24, 18],
    ])
      pen.disc(x, y, 1.8, CRUST, { outline: 1 });
  },
  /** Une gemme dans un collier de perles. */
  e_orfevre(pen) {
    pen.piece('-16,-2 -8,-11 | -8,-11 11,-11 | 11,-11 18,-2 | 18,-2 1,20 | 1,20 -16,-2', toned('#7fb0a0', 0.2), {
      hatches: 3,
    });
    pen.stroke('-16,-2 18,-2', 1.5);
    pen.stroke('-6,-2 1,19 | 1,19 9,-2 | 9,-2 2,-11 | 2,-11 -6,-2', 1.4);
    for (let i = 0; i < 13; i++) {
      const angle = 2.75 - i * 0.46 + Math.PI * 0,
        x = Math.cos(angle + 0.2) * 24,
        y = 2 + Math.sin(angle + 0.2) * 23;
      pen.disc(x, y, 4.1, BONE, { outline: 1.7 });
    }
  },
  /** Un doublon au crâne sur un tas de pièces. */
  e_changeur(pen) {
    for (const [x, y] of [
      [-19, 18],
      [-8, 21],
      [4, 20],
      [17, 19],
      [-13, 11],
      [11, 11],
    ])
      pen.disc(x, y, 8.4, GOLD, { outline: 1.9 }, 6.4);
    pen.disc(0, -7, 18.5, GOLD, { hatches: 5 });
    pen.outline(circlePoints(0, -7, 15, 40), 1.3);
    drawSkullFace(pen, 0, -6, 0.58);
  },
  /** Une carte au trésor. */
  e_libraire(pen) {
    pen.piece(
      '-24,-17 -10,-20 8,-16 24,-20 | 24,-20 21,-4 25,10 22,20 | 22,20 6,17 -8,21 -24,18 | -24,18 -21,4 -25,-6 -24,-17',
      HIDE,
      { hatches: 5 },
    );
    pen.piece('-15,-9 -8,-13 -2,-9 -5,-3 -13,-2 -15,-9', LEAF, { outline: 1.4 });
    for (const [x, y] of [
      [-10, 3],
      [-6, 8],
      [0, 10],
      [6, 8],
    ])
      pen.stroke(`${x - 1.8},${y - 0.6} ${x + 1.8},${y + 0.6}`, 2.2, 1);
    pen.stroke('7,-6 17,6', 4, 1);
    pen.stroke('17,-6 7,6', 4, 1);
    pen.strip('-26,21 25,21', 7, HIDE, { outline: 2 });
    pen.disc(25, 21, 3.6, BONE, { outline: 1.6 });
  },
  /** Une arête à l'hameçon. */
  e_poissonnier(pen) {
    pen.strip('14,-30 14,-10 12,2 2,4 -2,-4', [2.6, 2.6], STEEL, { outline: 1.9 });
    pen.placeAt(0, 0, 1, () => {
      const tilted = (path: string) => placed(path, -2, 8, 0.98, -0.55),
        [[eyeX, eyeY]] = tilted('-18,-2');
      pen.piece(tilted('15,0 28,-10 | 28,-10 25,0 28,10 | 28,10 15,0'), BONE, { outline: 2 });
      pen.strip(tilted('-10,0 18,0'), 3.4, BONE, { outline: 1.8 });
      for (const x of [-5, 2, 9])
        pen.strip(tilted(`${x + 3},-${11 - Math.abs(x) * 0.4} ${x},0 ${x + 3},${11 - Math.abs(x) * 0.4}`), 2.6, BONE, {
          outline: 1.6,
        });
      pen.piece(tilted('-28,2 -19,-10 -9,-9 | -9,-9 -10,0 -9,9 | -9,9 -18,9 -28,2'), BONE, { outline: 2.1 });
      pen.disc(eyeX, eyeY, 2.6, INK, { outline: 0 });
    });
    pen.disc(14, -28, 3, STEEL, { outline: 1.6 });
  },
  /** Une poupée vaudou. */
  e_mage(pen) {
    pen.piece(
      '-7,-5 -13,-13 -9,-24 0,-27 9,-24 13,-13 7,-5 | 7,-5 22,-8 25,-1 | 25,-1 10,5 | 10,5 11,14 14,26 | 14,26 4,27 0,17 -4,27 -14,26 | -14,26 -11,14 -10,5 | -10,5 -25,-1 | -25,-1 -22,-8 -7,-5',
      HIDE,
      { hatches: 9 },
    );
    for (const stitch of ['-8,-18 -3,-13', '-3,-18 -8,-13']) pen.stroke(stitch, 2.2, 1);
    pen.disc(5.4, -15.6, 3, BONE, { outline: 1.6 });
    pen.bead(5.4, -15.6, 1, INK, 0);
    pen.stroke('-5,-8.6 0,-7.6 6,-9', 1.7);
    for (const x of [-3, 0, 3]) pen.stroke(`${x},-10 ${x + 0.3},-6.4`, 1.2);
    pen.piece('0,11 -6,5 -4,0 0,2 4,0 6,5 0,11', RED, { outline: 1.7 });
    pen.strip('-9,-4 0,-2.6 9,-4', 2.8, CORD, { outline: 1.3 });
    for (const [x, y, headX, headY] of [
      [3, 4, 20, -20],
      [-6, 14, -24, 12],
      [8, 20, 24, 14],
    ]) {
      pen.stroke(`${x},${y} ${headX},${headY}`, 2.6, 1);
      pen.disc(headX, headY, 3.2, BONE, { outline: 1.7 });
    }
  },
};
