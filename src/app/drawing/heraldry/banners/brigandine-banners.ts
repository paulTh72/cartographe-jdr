/**
 * brigandine-banners
 * Les quatre bannières du style Brigandine : drap crénelé, étendard déchiré, flamme et pennon de lance.
 */
import { drawEagle } from '../emblems/birds.js';
import { drawCross, drawCrossedSwords, drawTower } from '../emblems/war-emblems.js';
import { type HeraldryBrush } from '../tools/heraldry-brush.js';
import { IRON, STEEL, toned } from '../tools/heraldry-colors.js';
import {
  boxPoints,
  circlePoints,
  moved,
  onBothSides,
  onSide,
  type Point,
  smoothPath,
  straightPath,
  symmetricPath,
} from '../tools/heraldry-shapes.js';
import { drawCloth, drawLashing, drawPatch } from '../tools/trimmings.js';
import {
  cutHoles,
  drawCrossbar,
  drawLoops,
  type DrawMotif,
  drawSpearhead,
  drawStaff,
  flyingCloth,
  hangingCloth,
} from './banner-parts.js';

/** Dessine le drap à l'aigle. */
export function drawEagleBanner(brush: HeraldryBrush, dye: string, drawMotif?: DrawMotif) {
  drawStaff(brush, 0, -64, 72);
  drawSpearhead(brush, 0, -66);
  drawCrossbar(brush, -50, 40);
  onBothSides((side) => brush.shape(onSide(smoothPath('38,-54 46,-50 38,-46'), side), IRON, { outline: 1.1 }));
  brush.onCloth(hangingCloth(0.8), () => {
    drawLoops(brush, -46, [-27, -9, 9, 27], toned(dye, -0.2));
    const outline: Point[] = straightPath(
      '-34,-43 34,-43 34,46 24,46 24,36 14.6,36 14.6,46 4.8,46 4.8,36 -4.8,36 -4.8,46 -14.6,46 -14.6,36 -24,36 -24,46 -34,46',
    );
    drawCloth(brush, outline, dye, { folds: 3, hatches: 12 });
    brush.border(outline, 2.2, 4.6, toned(dye, -0.4));
    brush.placeAt(0, -4, 0.69, drawMotif ?? (() => drawEagle(brush, '#4a4744', { featherColor: '#5c5956' })));
  });
}

/** Dessine l'étendard de guerre. */
export function drawWarBanner(brush: HeraldryBrush, dye: string, drawMotif?: DrawMotif) {
  drawStaff(brush, -38, -62, 72);
  drawSpearhead(brush, -37.6, -64);
  brush.onCloth(flyingCloth(-37, 1), () => {
    const outline = smoothPath(
      '-36,-54 34,-55 | 34,-55 38,-44 | 38,-44 31,-39 | 31,-39 40,-26 | 40,-26 33,-19 | 33,-19 41,-6 | 41,-6 29,-2 | 29,-2 36,12 | 36,12 24,9 | 24,9 20,26 | 20,26 10,15 | 10,15 2,29 | 2,29 -7,18 | -7,18 -17,27 | -17,27 -24,17 -36,20',
    );
    drawCloth(brush, outline, dye, {
      folds: 3,
      hatches: 14,
      drawUnder: () => {
        brush.flatFill(straightPath('-36,-60 -22,-60 40,20 40,40 28,40 -36,-42'), toned(dye, -0.34));
      },
    });
    brush.placeAt(-2, -18, 0.98, drawMotif ?? (() => drawCrossedSwords(brush, IRON)));
    const patch = moved(boxPoints(0, 0, 14, 12), -23, 6, 1, 0.2);
    drawPatch(brush, patch, toned(dye, 0.3));
    cutHoles(brush, [
      [24, -8, 3.2],
      [-24, -44, 2.2],
      [12, 8, 2],
    ]);
    brush.curve('24,-4 25,3 22,8', 1, 0.9);
  });
  for (const y of [-52, -28, -4, 15]) drawLashing(brush, -37.8, y, 6.4, 2, '#a9a7a2');
}

/** Dessine la flamme à la tour. */
export function drawTowerBanner(brush: HeraldryBrush, dye: string, drawMotif?: DrawMotif) {
  drawStaff(brush, 0, -64, 72);
  brush.shape(circlePoints(0, -66, 4.4, 20), IRON, { outline: 1.2 });
  drawCrossbar(brush, -50, 28);
  onBothSides((side) => {
    brush.bead(30 * side, -50, 3, IRON, 1);
    brush.ribbon(onSide(straightPath('24,-50 24,-40'), side), [1.5, 1.5], IRON, { outline: 0.6, isMatte: true });
  });
  brush.onCloth(hangingCloth(0.8), () => {
    const outline = symmetricPath('0,-44 25,-44 | 25,-44 24,14 | 24,14 14,42 | 14,42 11,34 | 11,34 0,62');
    drawCloth(brush, outline, dye, {
      folds: 2,
      hatches: 9,
      drawUnder: () => {
        brush.flatFill(straightPath('0,-50 30,-50 30,70 0,70'), toned(dye, -0.3));
        brush.line(straightPath('0,-44 0,60'), 1);
      },
    });
    brush.border(outline, 2, 4.4, toned(dye, 0.4));
    brush.placeAt(0, -10, 0.92, drawMotif ?? (() => drawTower(brush, STEEL)));
    for (const y of [28, 38])
      brush.shape(moved(straightPath('-7,3 0,-3 7,3 7,7 0,1 -7,7'), 0, y, y > 30 ? 0.75 : 1), STEEL, {
        outline: 0.9,
        isMatte: true,
      });
  });
}

/** Dessine le pennon à la croix. */
export function drawCrossPennon(brush: HeraldryBrush, dye: string, drawMotif?: DrawMotif) {
  drawStaff(brush, -46, -60, 72, undefined, 4.6);
  drawSpearhead(brush, -45.6, -63);
  brush.onCloth(flyingCloth(-45, 1.1), () => {
    const outline = smoothPath('-43,-54 -10,-46 22,-36 55,-25 | 55,-25 22,-16 -10,-5 -43,6');
    drawCloth(brush, outline, dye, {
      folds: 4,
      hatches: 10,
      drawUnder: () => {
        brush.flatFill(straightPath('-43,-60 -40,-60 -40,10 -43,10'), toned(dye, -0.4));
      },
    });
    brush.border(outline, 2, 4.8, toned(dye, -0.42));
    brush.placeAt(-20, -24, 0.68, drawMotif ?? (() => drawCross(brush, STEEL)));
    brush.shape(moved(smoothPath('-4,0 0,-4 4,0 0,4'), 13, -25), STEEL, { outline: 0.9 });
    brush.shape(moved(smoothPath('-3,0 0,-3 3,0 0,3'), 25, -25), STEEL, { outline: 0.8 });
  });
  for (const y of [-51, -24, 1]) drawLashing(brush, -45.8, y, 7, 2, '#a9a7a2');
}
