/**
 * horse
 * Le cheval du groupe, de profil, au pas vers la droite : robe, crinière, bride et tapis de selle.
 * Le sol est en y = 0, le milieu du ventre en x = 0.
 */
import { SETTLEMENT_COLORS } from '../../settlements/tools/settlement-colors.js';
import type { SettlementPen } from '../../settlements/tools/settlement-pen.js';
import type { Point } from '../../ships/ship-surfaces.js';
import type { PartyLook } from '../party-looks.js';
import { drawLimb, drawRounded } from './party-shapes.js';

const BODY =
  '-14.6,-17 -11,-20 -5,-20 1,-19 6,-20.4 9.6,-25.6 12.6,-30.8 15.4,-33 18.4,-31.4 20.6,-28 23,-24.6 22.4,-22.4 19.8,-22.2 16.8,-24.6 14.6,-22.6 13.8,-17.6 11.6,-13 6,-11.2 -1,-10.4 -7,-11.8 -12.4,-11.2 -15,-13.6';
const MANE =
  '15.6,-34 12.4,-33.2 9,-29.4 6.8,-24.8 3.4,-20.6 6.4,-19 7.4,-21.4 9,-21 9.4,-24 11.4,-24.4 11.4,-27.4 13.6,-28 13.8,-30.6 16.6,-30.2';
const TAIL = '-13.6,-18.4 -17.6,-18.6 -20.4,-14 -20.4,-8 -22.4,-3.6 -18.4,-4.6 -16.4,-8 -16.2,-12 -14.4,-14.6';

/** Chaque jambe : hanche, genou, boulet ; les deux du fond d'abord. */
const FAR_LEGS = ['8,-14 6.6,-7.6 4,-1.6', '-9.6,-14 -7.6,-8 -9.4,-1.6'];
const NEAR_LEGS = ['10.6,-14.4 14.8,-9.4 13.6,-3.4', '-11.4,-15 -14.4,-7.8 -15.4,-1.6'];

/** Dessine le cheval ; un cheval de trait porte un collier à la place du tapis. */
export function drawHorse(pen: SettlementPen, look: PartyLook, isDraft = false) {
  for (const leg of FAR_LEGS) drawLeg(pen, look, leg, 0.5);
  drawRounded(pen, TAIL, look.mane, 0.9);
  for (const hair of ['-15,-17 -18.6,-13 -19,-6.4', '-14.8,-16 -17.2,-12 -17.6,-7']) pen.line(hair, 0.4, 0.7);
  for (const leg of NEAR_LEGS) drawLeg(pen, look, leg, 0);
  pen.outlinedFace('14.6,-31.6 15.2,-36.4 17.4,-32', look.horse, 0.8);
  drawRounded(pen, BODY, look.horse, 1.15, { shadeStart: 0.2, shade: 0.7 });
  // muscles : épaule, croupe et ventre
  for (const muscle of [
    '8.6,-19.6 10.6,-16.4 9.6,-13.4',
    '-8.4,-18.4 -10.6,-15.6 -9.8,-12.8',
    '-4,-11.8 1,-11.6 5,-12.6',
    '-6.8,-14 -5.6,-12.8 -4.4,-12.4',
  ])
    pen.line(muscle, 0.5, 0.7);
  drawRounded(pen, MANE, look.mane, 0.8);
  for (const hair of ['14,-32.4 11.4,-29 9.6,-25', '11.2,-31 9,-26.8 7,-22', '13.2,-31.4 12,-28.4'])
    pen.line(hair, 0.4, 0.7);
  pen.dot([18.2, -28.8], 0.65);
  pen.dot([21.8, -24.2], 0.4);
  pen.line('22.6,-23.2 21,-23.2', 0.5, 0.9, 1);
  drawBridle(pen, look);
  if (isDraft) drawCollar(pen, look);
  else drawSaddleCloth(pen, look);
}

function drawLeg(pen: SettlementPen, look: PartyLook, points: string, dark: number) {
  const joints = points.split(' ').map((pair) => pair.split(',').map(Number) as Point),
    [footX, footY] = joints[2];
  drawLimb(pen, joints, [4.8, 2.2], look.horse, { dark });
  pen.outlinedFace(
    [
      [footX - 1.2, footY - 0.5],
      [footX + 1.3, footY - 0.5],
      [footX + 2.4, footY + 1.8],
      [footX - 1.4, footY + 1.8],
    ],
    look.mane,
    0.75,
    { dark },
  );
}

function drawBridle(pen: SettlementPen, look: PartyLook) {
  for (const strap of ['19.8,-29.2 18.4,-24', '15.6,-31.6 17,-25.4', '19,-26 12,-23.4 6.4,-22.6']) {
    pen.line(strap, 1.1, 1, 4);
    pen.taperedLine(strap, 0.45, pen.color(look.cloth), 0.8, 4);
  }
}

function drawSaddleCloth(pen: SettlementPen, look: PartyLook) {
  drawRounded(pen, '-6.6,-20.6 -1,-20.2 4.6,-20.6 5.4,-15 5,-10.6 -1,-9.2 -7,-10.6 -7.4,-15', look.cloth, 0.95);
  pen.taperedLine('-6.6,-11.6 -1,-10.4 4.8,-11.6', 0.9, pen.color(SETTLEMENT_COLORS.gold), 0.9, 4);
}

function drawCollar(pen: SettlementPen, look: PartyLook) {
  drawLimb(pen, '5.6,-21.6 9.8,-18 11.4,-13', [3, 3], look.cloth);
  pen.line('10,-16.4 0,-15.4 -16,-14', 1);
}
