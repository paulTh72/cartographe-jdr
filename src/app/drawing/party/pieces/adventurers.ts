/**
 * adventurers
 * Les trois aventuriers du groupe, debout et de face : le guerrier, le mage et l'éclaireur. Leurs pieds sont en (0, 0).
 */
import { SETTLEMENT_COLORS } from '../../settlements/tools/settlement-colors.js';
import type { SettlementPen } from '../../settlements/tools/settlement-pen.js';
import { type Point, pointsAround } from '../../ships/ship-surfaces.js';
import type { PartyLook } from '../party-looks.js';
import { drawHead, SHAFT_COLOR } from './headgear.js';
import { drawLimb, drawRounded } from './party-shapes.js';

const { glass, gold, brown, darkWood, parchment, darkStone, hutWall } = SETTLEMENT_COLORS;
const HAND_COLOR = '#e8bd94';

/** Les deux jambes bottées. */
function drawLegs(pen: SettlementPen, color: string) {
  for (const side of [-1, 1]) {
    drawLimb(
      pen,
      [
        [side * 1.8, -10],
        [side * 2.2, -5],
        [side * 2.5, -1],
      ],
      [3.4, 2.8],
      color,
    );
    drawRounded(pen, pointsAround([side * 2.7, 0], '-1.8,-3.6 1.6,-3.6 2.4,0.3 0,0.9 -2.2,0.4'), darkWood, 0.8);
  }
}

/** Écu à la croix, ou rondache à umbo selon le style. */
export function drawPartyShield(pen: SettlementPen, center: Point, size: number, look: PartyLook) {
  const at = (points: string) => pointsAround(center, points, size);
  if (look.hasRoundShield) {
    drawRounded(pen, at('-1,0 -0.7,-0.75 0,-1.05 0.7,-0.75 1,0 0.7,0.75 0,1.05 -0.7,0.75'), look.secondCloth, 1);
    pen.line([...at('-0.75,0 -0.5,-0.58 0,-0.8 0.5,-0.58 0.75,0 0.5,0.58 0,0.8 -0.5,0.58 -0.75,0')], 0.45, 0.7);
    for (const spoke of ['-0.2,-0.25 -0.45,-0.6', '0.2,-0.25 0.5,-0.56', '0.24,0.2 0.52,0.56', '-0.24,0.2 -0.5,0.55'])
      pen.line(at(spoke), 0.5, 0.8, 1);
    drawRounded(pen, at('-0.3,0 0,-0.32 0.3,0 0,0.32'), darkStone, 0.7);
    return;
  }
  const outline = at('-0.85,-0.95 0,-1.1 0.85,-0.95 0.85,0 0.5,0.75 0,1.25 -0.5,0.75 -0.85,0');
  drawRounded(pen, outline, look.secondCloth, 1);
  for (const [bar, width] of [
    ['0.02,-0.95 0,1', 0.3],
    ['-0.75,-0.25 0.75,-0.28', 0.3],
  ] as const)
    pen.taperedLine(
      at(bar),
      width * size,
      pen.color(look.secondCloth === SETTLEMENT_COLORS.white ? look.cloth : gold),
      0.8,
      1,
    );
}

/** Le guerrier : cape, cotte ceinturée, bouclier au bras et épée au repos. */
export function drawWarrior(pen: SettlementPen, look: PartyLook) {
  drawRounded(pen, '-5,-20 0,-21.4 5,-20 7,-12 7.6,-3 3,-1.8 -3,-1.8 -7,-3 -6.8,-12', look.cloth, 0.95, { dark: 0.3 });
  drawLegs(pen, brown);
  drawRounded(pen, '-4.4,-19.4 0,-20.6 4.4,-19.4 4.6,-13 5,-7.4 0,-6.4 -5,-7.4 -4.6,-13', glass, 1);
  // mailles : de petits arcs, par endroits seulement
  for (const [x, y] of [
    [-1.6, -17.4],
    [0.6, -17],
    [2.6, -17.6],
    [-0.4, -15.2],
    [1.8, -15],
    [3.2, -13.8],
    [-1, -9.6],
    [1.2, -9],
    [3.2, -9.6],
  ])
    pen.line(
      [
        [x - 0.8, y],
        [x, y + 0.7],
        [x + 0.8, y],
      ],
      0.4,
      0.7,
      2,
    );
  pen.taperedLine('-4.6,-12 0,-11.2 4.7,-12', 2, pen.style.ink, 0.9, 4);
  pen.taperedLine('-4.5,-12 0,-11.2 4.6,-12', 1.1, pen.color(brown), 0.9, 4);
  pen.dot([0.2, -11.3], 0.9, pen.color(gold));
  drawSword(pen, [8.6, -11.6], [10.4, 3]);
  drawLimb(pen, '4,-18 7.4,-15.4 8.4,-12.4', [3.4, 2.4], glass);
  pen.dot([8.6, -11.6], 1.5);
  pen.dot([8.5, -11.7], 1.05, pen.color(HAND_COLOR));
  drawPartyShield(pen, [-6, -12.4], 5.2, look);
  drawHead(pen, [0, -20.4], look.warriorHeadgear, look.cloth, 1.12);
}

/** Épée : lame claire à gouttière, garde et pommeau dorés ; `hand` est la poignée. */
export function drawSword(pen: SettlementPen, hand: Point, tip: Point) {
  const length = Math.hypot(tip[0] - hand[0], tip[1] - hand[1]),
    alongX = (tip[0] - hand[0]) / length,
    alongY = (tip[1] - hand[1]) / length,
    at = (along: number, across: number): Point => [
      hand[0] + alongX * along - alongY * across,
      hand[1] + alongY * along + alongX * across,
    ];
  pen.outlinedFace([at(2, -1.05), at(length - 2.4, -0.8), tip, at(length - 2.4, 0.8), at(2, 1.05)], glass, 0.8, {
    shade: 0.2,
  });
  pen.segment(at(2.4, 0), at(length - 4, 0), 0.4, 0.7);
  pen.post(at(-2.4, 0), at(2, 0), 1.9, 1, darkWood);
  pen.post(at(1.9, -2.6), at(1.9, 2.6), 1.9, 0.9, gold);
  pen.dot(at(-2.8, 0), 1.1);
  pen.dot(at(-2.8, 0), 0.6, pen.color(gold));
}

/** Le mage : longue robe à plis, grand bâton au cristal lumineux. */
export function drawMage(pen: SettlementPen, look: PartyLook) {
  drawRounded(
    pen,
    '-3.6,-18.4 0,-19.4 3.6,-18.4 4.6,-10 6.4,-0.4 2.4,1 -2.4,1 -6.2,-0.4 -4.6,-10',
    look.secondCloth,
    1,
  );
  for (const fold of [
    '-1.8,-9 -2.6,-4 -3.4,-0.2',
    '0.6,-10 0.8,-5 0.6,0.4',
    '2.6,-9 3.4,-4.6 4.2,-0.4',
    '-0.6,-5 -0.9,-2.4 -1.2,0.3',
  ])
    pen.line(fold, 0.5, 0.7);
  pen.taperedLine('-5.9,-1.6 0,-0.1 6,-1.6', 1, pen.color(gold), 0.9, 4);
  pen.line('-4,-11 0,-10 4,-11', 0.9);
  pen.line('1,-10 1.6,-7.6 1.2,-6', 0.7, 1);
  drawStaff(pen, 8.4);
  drawLimb(pen, '3,-17 6,-14 8,-13.6', [3, 4.2], look.secondCloth);
  pen.dot([8.5, -13.6], 1.4);
  pen.dot([8.4, -13.7], 0.95, pen.color(HAND_COLOR));
  drawLimb(pen, '-3,-17 -4.8,-13.8 -3.4,-10.6', [2.8, 3.4], look.secondCloth);
  drawHead(pen, [0, -18.6], look.mageHeadgear, look.secondCloth, 1.05);
}

/** Bâton noueux, un cristal pris dans sa fourche. */
function drawStaff(pen: SettlementPen, x: number) {
  pen.taperedLine(
    [
      [x + 0.6, 0.4],
      [x - 0.2, -12],
      [x + 0.3, -27],
    ],
    2.2 * pen.inkWidth,
    pen.style.ink,
    0.9,
  );
  pen.taperedLine(
    [
      [x + 0.6, 0],
      [x - 0.2, -12],
      [x + 0.3, -27],
    ],
    1.1,
    pen.color(SHAFT_COLOR),
    0.9,
  );
  for (const side of [-1, 1])
    drawLimb(
      pen,
      [
        [x + 0.3, -26],
        [x + side * 2.7, -28.4],
        [x + side * 1.7, -32],
      ],
      [1.8, 0.7],
      SHAFT_COLOR,
    );
  const glow = pen.context.createRadialGradient(x + 0.2, -30.4, 1, x + 0.2, -30.4, 7);
  glow.addColorStop(0, pen.light(0.75));
  glow.addColorStop(1, pen.light(0));
  pen.context.fillStyle = glow;
  pen.context.fillRect(x - 8, -39, 17, 17);
  const crystal = pointsAround([x + 0.2, -30.4], '0,-3 1.7,-0.4 0,2.6 -1.7,-0.4');
  pen.outlinedFace(crystal, SETTLEMENT_COLORS.pool, 0.75, { shade: 0.3 });
  pen.line([crystal[0], [x - 0.1, -30.2], crystal[2]], 0.4, 0.7, 1);
}

/** L'éclaireur : tunique courte, cape, carquois au dos et arc tenu devant lui. */
export function drawScout(pen: SettlementPen, look: PartyLook) {
  drawQuiver(pen);
  drawRounded(
    pen,
    '-4.6,-18.6 0,-19.6 4.6,-18.6 6,-11 6.4,-4.4 2,-3.6 -2,-3.6 -6.4,-4.4 -6,-11',
    look.thirdCloth,
    0.9,
    { dark: 0.45 },
  );
  drawLegs(pen, hutWall);
  drawRounded(pen, '-3.8,-18.2 0,-19 3.8,-18.2 4,-12 4.8,-6.8 0,-5.8 -4.8,-6.8 -4,-12', brown, 0.95);
  pen.line('-3.4,-17.4 0,-13 3.8,-10.4', 0.9);
  pen.line('-4,-11.6 0,-10.8 4,-11.6', 0.9);
  for (const fold of ['-2,-10 -2.6,-8.4 -2.8,-6.8', '0.4,-9.8 0.6,-8 0.4,-6.4', '2.4,-10 3,-8.6 3.2,-7'])
    pen.line(fold, 0.4, 0.6);
  const bow = '-6.4,-25.4 -8.4,-23.4 -10.8,-17 -10.2,-13 -10.8,-9 -8.4,-2.8 -6.4,-1';
  pen.line('-6.4,-25.4 -6.4,-1', 0.4, 0.9, 1);
  pen.taperedLine(bow, 2.2 * pen.inkWidth, pen.style.ink, 0.5);
  pen.taperedLine(bow, 1.1, pen.color(SHAFT_COLOR), 0.5);
  drawLimb(pen, '-3.4,-17 -6.6,-14.6 -9.6,-13.2', [2.9, 2.2], look.thirdCloth);
  pen.dot([-10, -13.1], 1.4);
  pen.dot([-10.1, -13.2], 0.95, pen.color(HAND_COLOR));
  drawLimb(pen, '3.4,-17 5.4,-13 4,-9.6', [2.9, 2.2], look.thirdCloth);
  drawHead(pen, [0, -18.4], look.scoutHeadgear, look.thirdCloth, 1.02);
}

function drawQuiver(pen: SettlementPen) {
  for (const [x, y] of [
    [5.4, -24.6],
    [7, -24.8],
    [8.4, -23.6],
  ]) {
    pen.segment([x - 2, y + 7], [x, y], 0.5);
    pen.outlinedFace(pointsAround([x, y], '-0.9,1.8 -0.8,-0.6 0.2,-1.4 1.1,-0.2 0.6,2'), parchment, 0.5);
  }
  drawLimb(pen, '6.6,-19.4 4.6,-15 3,-10.6', [4.2, 3], brown);
}
