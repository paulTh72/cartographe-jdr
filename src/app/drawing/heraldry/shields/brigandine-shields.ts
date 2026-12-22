/**
 * brigandine-shields
 * Les quatre écus du style Brigandine : fer riveté, marqué par les coups.
 */
import { TAU } from '../../../core/constants.js';
import { type HeraldryBrush } from '../tools/heraldry-brush.js';
import { IRON, toned } from '../tools/heraldry-colors.js';
import {
  boxPoints,
  circlePoints,
  moved,
  onBothSides,
  onSide,
  smoothPath,
  straightPath,
  symmetricPath,
} from '../tools/heraldry-shapes.js';
import { drawMuralCrown } from './crests.js';
import { paintBend, paintChevrons, paintGyrons, paintHalves } from './field-divisions.js';
import { drawNicks, drawRivets, layShield, paintField, type PlaceSign } from './shield-parts.js';

/** Moitiés droites de l'écu triangulaire et de l'écu normand en amande. */
const HEATER_SHIELD = '0,-46 38,-46 | 38,-46 39,-14 33,14 19,36 0,52';
const KITE_SHIELD = '0,-50 16,-48 30,-38 34,-20 28,8 14,36 0,55';

/** Dessine l'écu riveté. */
export function drawRivetedShield(brush: HeraldryBrush, dye: string, placeSign: PlaceSign) {
  const outline = symmetricPath(HEATER_SHIELD);
  layShield(brush, outline, IRON, dye, paintChevrons, 7.4);
  drawRivets(brush, outline, 3.7, 11, toned(IRON, 0.4), 1.8);
  brush.shape(boxPoints(0, -3, 45, 36), toned(dye, -0.36), { outline: 1.3 });
  for (const x of [-19.6, 19.6]) for (const y of [-18, 12]) brush.bead(x, y, 1.5, IRON, 0.6);
  placeSign(0, -3, 0.8);
  drawNicks(brush, [
    [-31, -28, 0.9, 11],
    [14, 29, -0.6, 10],
    [21, -39, 0.5, 8],
  ]);
}

/** Dessine l'amande normande. */
export function drawKiteShield(brush: HeraldryBrush, dye: string, placeSign: PlaceSign) {
  const outline = symmetricPath(KITE_SHIELD);
  layShield(brush, outline, IRON, dye, paintGyrons, 5.6);
  brush.ribbon(straightPath('0,-46 0,-30'), [5, 5], IRON, { outline: 1.1 });
  brush.ribbon(straightPath('0,26 0,51'), [5.4, 2], IRON, { outline: 1.1 });
  for (const y of [-41, -34, 31, 39]) brush.bead(0, y, 1.3, toned(IRON, 0.4), 0.6);
  placeSign(0, -6, 0.8);
  drawRivets(brush, outline, 2.8, 13, toned(IRON, 0.4), 1.3);
  drawNicks(brush, [
    [-26, -25, 0.7, 9],
    [11, 22, -0.9, 12],
  ]);
}

/** Dessine le pavois de siège. */
export function drawSiegeShield(brush: HeraldryBrush, dye: string, placeSign: PlaceSign) {
  onBothSides((side) => {
    brush.pole([-34 * side, 52], [33 * side, -50], 3.4, 3);
    brush.shape(onSide(moved(smoothPath('-4,2 -6,-5 0,-19 | 0,-19 6,-5 4,2'), 33, -49, 1, 0.58), side), IRON, {
      outline: 1.3,
    });
  });
  const outline = symmetricPath('0,-41 25,-41 | 25,-41 31,-47 | 31,-47 33,-30 32,20 32,44 | 32,44 18,50 0,51');
  layShield(brush, outline, IRON, dye, paintBend, 6.4);
  for (const y of [-24, 34]) {
    brush.ribbon(
      [
        [-27, y],
        [27, y + 0.4],
      ],
      [6, 6],
      IRON,
      { outline: 1.2 },
    );
    for (const x of [-22, -8, 8, 22]) brush.bead(x, y + 0.2, 1.5, toned(IRON, 0.4), 0.6);
  }
  placeSign(0, 5, 0.76);
  drawNicks(brush, [
    [-20, -15, 0.6, 10],
    [13, 24, -0.5, 9],
  ]);
}

/** Dessine la rondache. */
export function drawRoundIronShield(brush: HeraldryBrush, dye: string, placeSign: PlaceSign, isCapital: boolean) {
  const outline = circlePoints(0, 5, 41, 72);
  brush.shape(outline, IRON, { outline: 2.1 });
  brush.border(outline, 0, 7, IRON, 1.2, 2.1);
  drawRivets(brush, outline, 3.5, 16, toned(IRON, 0.45), 1.9);
  const fieldEdge = circlePoints(0, 5, 34, 60);
  paintField(brush, fieldEdge, dye, () => {
    paintHalves(brush, dye);
    for (let i = 0; i < 8; i++) {
      const angle = (i / 8) * TAU + 0.2;
      brush.segment(
        [Math.cos(angle) * 24, 5 + Math.sin(angle) * 24],
        [Math.cos(angle) * 34, 5 + Math.sin(angle) * 34],
        1.1,
      );
    }
  });
  brush.outline(circlePoints(0, 5, 24.6, 50), 1);
  placeSign(0, 5, 0.76);
  drawNicks(brush, [
    [-30, 14, 0.5, 9],
    [19, -17, 1, 9],
  ]);
  if (isCapital) drawMuralCrown(brush, -41, 23);
}
