/**
 * painted-banners
 * Les quatre bannières du style DnD peint : soies et tapisserie brodées d'or.
 */
import { TAU } from '../../../core/constants.js';
import { drawEagle } from '../emblems/birds.js';
import { drawRose } from '../emblems/plant-emblems.js';
import { drawCrescent, drawSun } from '../emblems/sky-emblems.js';
import { type HeraldryBrush } from '../tools/heraldry-brush.js';
import { GOLD, ICE, LEAF, toned } from '../tools/heraldry-colors.js';
import {
  insetOutline,
  moved,
  onBothSides,
  onSide,
  smoothPath,
  straightPath,
  symmetricPath,
} from '../tools/heraldry-shapes.js';
import { drawCloth, drawFringe, drawTassel, repeatAlong } from '../tools/trimmings.js';
import { drawBall, drawCrossbar, type DrawMotif, drawStaff, flyingCloth, hangingCloth } from './banner-parts.js';

/** Dessine la soie au phénix. */
export function drawPhoenixBanner(brush: HeraldryBrush, dye: string, drawMotif?: DrawMotif) {
  drawStaff(brush, 0, -66, 72, GOLD);
  brush.shape(symmetricPath('0,-84 5,-74 2,-66 0,-64'), ICE, { outline: 1.2 });
  brush.flatFill(straightPath('0,-83 -4,-74 0,-72'), '#d8f2f4');
  onBothSides((side) =>
    brush.ribbon(onSide(smoothPath('1,-62 8,-64 9,-71 5,-72'), side), [3, 1.2], GOLD, { outline: 1 }),
  );
  brush.ribbon(smoothPath('-44,-56 -30,-50 0,-52 30,-50 44,-56'), [4.4, 4.4], GOLD, { outline: 1.3 });
  onBothSides((side) => drawBall(brush, 45 * side, -58, 3));
  brush.onCloth(hangingCloth(1.2), () => {
    const outline = symmetricPath(
      '0,-46 35,-45 | 35,-45 33,-10 37,18 31,40 | 31,40 27,30 21,28 | 21,28 23,46 15,57 | 15,57 13,46 7,42 | 7,42 7,56 0,66',
    );
    drawCloth(brush, outline, dye, { folds: 3 });
    brush.border(outline, 2, 4.6, GOLD);
    brush.placeAt(
      0,
      -4,
      0.66,
      drawMotif ?? (() => drawEagle(brush, '#f0a93c', { isFlaming: true, featherColor: '#e2662f' })),
    );
  });
}

/** Dessine l'oriflamme au croissant. */
export function drawCrescentBanner(brush: HeraldryBrush, dye: string, drawMotif?: DrawMotif) {
  drawStaff(brush, -44, -64, 72, '#d9b45a');
  brush.shape(moved(smoothPath('4,-9 -5,-8 -7,1 0,7 7,4 | 7,4 0,3 -2,-3 4,-9'), -43.6, -70), GOLD, { outline: 1.1 });
  brush.onCloth(flyingCloth(-43, 1.3), () => {
    const outline = smoothPath(
      '-41,-55 -10,-54 25,-55 56,-60 | 56,-60 44,-46 40,-36 | 40,-36 46,-30 58,-28 | 58,-28 46,-18 36,-14 | 36,-14 42,-6 52,-2 | 52,-2 22,4 -10,6 -41,4',
    );
    drawCloth(brush, outline, dye, {
      folds: 4,
      drawUnder: () => {
        brush.flatFill(smoothPath('-41,-60 30,-60 60,-64 | 60,-64 40,-48 20,-46 -41,-46'), toned(dye, -0.28));
        brush.flatFill(smoothPath('-41,-5 10,-4 38,-8 | 38,-8 60,8 -41,12'), toned(dye, -0.28));
      },
    });
    brush.border(outline, 1.8, 4.2, GOLD);
    brush.placeAt(-14, -25, 0.74, drawMotif ?? (() => drawCrescent(brush, '#f6e2a4')));
  });
  drawTassel(brush, -37, 14, 15, GOLD);
  brush.line(smoothPath('-43,4 -40,8 -37,8'), 1.2, 1);
  for (const y of [-52, -25, 0]) drawBall(brush, -43.9, y, 2.2);
}

/** Dessine la bannière au soleil. */
export function drawRadiantBanner(brush: HeraldryBrush, dye: string, drawMotif?: DrawMotif) {
  drawStaff(brush, 0, -64, 72, GOLD);
  brush.placeAt(0, -70, 0.3, () => drawSun(brush, GOLD, { isFaceless: true }));
  drawCrossbar(brush, -48, 40, GOLD);
  onBothSides((side) => {
    brush.shape(onSide(smoothPath('38,-52 47,-55 44,-48 47,-41 38,-45'), side), GOLD, { outline: 1.1 });
  });
  brush.onCloth(hangingCloth(1.1), () => {
    const outline = symmetricPath(
      '0,-44 34,-44 | 34,-44 30,-24 | 30,-24 34,-4 34,16 | 34,16 24,33 10,41 | 10,41 4,46 0,56',
    );
    drawCloth(brush, outline, dye, {
      folds: 3,
      drawUnder: () => {
        for (let i = 0; i < 20; i += 2) {
          const angle = (i / 20) * TAU,
            nextAngle = angle + TAU / 20;
          brush.flatFill(
            [
              [0, -4],
              [Math.cos(angle) * 90, -4 + Math.sin(angle) * 90],
              [Math.cos(nextAngle) * 90, -4 + Math.sin(nextAngle) * 90],
            ],
            toned(dye, -0.2),
          );
        }
      },
    });
    brush.border(outline, 0, 3.6, GOLD);
    brush.placeAt(0, -4, 0.86, drawMotif ?? (() => drawSun(brush, '#f2c14e')));
    for (const [x, y] of straightPath('0,58 -24,36 24,36')) drawTassel(brush, x, y, 11, GOLD);
  });
}

/** Dessine la tapisserie à la rose. */
export function drawRoseTapestry(brush: HeraldryBrush, dye: string, drawMotif?: DrawMotif) {
  onBothSides((side) => {
    brush.pole([-44, -50], [44, -50.4], 5, 5, GOLD);
    brush.shape(onSide(smoothPath('43,-55 50,-57 54,-50 50,-43 43,-45'), side), GOLD, { outline: 1.2 });
  });
  brush.ribbon(smoothPath('-38,-52 -16,-62 0,-72'), [2, 2], GOLD, { outline: 0.8, isMatte: true });
  brush.ribbon(smoothPath('38,-52 16,-62 0,-72'), [2, 2], GOLD, { outline: 0.8, isMatte: true });
  brush.bead(0, -72, 3, GOLD, 1);
  brush.onCloth(hangingCloth(1), () => {
    const outline = symmetricPath('0,-46 34,-46 | 34,-46 34,48 | 34,48 0,48');
    drawFringe(brush, straightPath('-34,48 34,48'), 10, GOLD, 2.3);
    drawCloth(brush, outline, dye, { folds: 3 });
    brush.border(outline, 2, 9, toned(dye, -0.38), 1);
    brush.outline(insetOutline(outline, 2), 0.9);
    let count = 0;
    repeatAlong(outline, 5.5, 8.4, (x, y, angle) => {
      count++ % 2
        ? brush.bead(x, y, 1.5, GOLD, 0.5)
        : brush.shape(moved(smoothPath('-3.4,0 0,-2.2 3.4,0 | 3.4,0 0,2.2 -3.4,0'), x, y, 1, angle + 0.5), LEAF, {
            outline: 0.7,
            isMatte: true,
          });
    });
    for (const x of [-1, 1])
      for (const y of [-1, 1])
        brush.ribbon(
          smoothPath(
            `${x * 22},${y * 22 + 1} ${x * 20},${y * 32 + 1} ${x * 10},${y * 34 + 1} ${x * 10},${y * 29 + 1} ${x * 14},${y * 29 + 1}`,
          ),
          [2.4, 1],
          GOLD,
          { outline: 0.8, isMatte: true },
        );
    brush.placeAt(0, 1, 0.82, drawMotif ?? (() => drawRose(brush, '#e98aa0')));
  });
}
