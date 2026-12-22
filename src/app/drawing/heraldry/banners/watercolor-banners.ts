/**
 * watercolor-banners
 * Les quatre bannières du style aquarelle : gonfanon, bannière carrée, guidon et étendard à franges.
 */
import { drawStag } from '../emblems/horned-beasts.js';
import { drawLily, drawOak } from '../emblems/plant-emblems.js';
import { drawSun } from '../emblems/sky-emblems.js';
import { type HeraldryBrush } from '../tools/heraldry-brush.js';
import { GOLD, LEAF, toned } from '../tools/heraldry-colors.js';
import {
  boxPoints,
  moved,
  onBothSides,
  onSide,
  smoothPath,
  straightPath,
  symmetricPath,
} from '../tools/heraldry-shapes.js';
import { drawCloth, drawFringe, drawLashing, drawTassel } from '../tools/trimmings.js';
import {
  drawBall,
  drawCrossbar,
  drawHangingCord,
  drawLoops,
  type DrawMotif,
  drawSpearhead,
  drawStaff,
  flyingCloth,
  hangingCloth,
} from './banner-parts.js';

/** Petite fleur de lys au bout de la hampe. */
function drawLilyFinial(brush: HeraldryBrush, x: number, y: number) {
  return brush.placeAt(x, y, 0.34, () => drawLily(brush, GOLD));
}

/** Dessine le gonfanon au lys. */
export function drawLilyBanner(brush: HeraldryBrush, dye: string, drawMotif?: DrawMotif) {
  drawStaff(brush, 0, -66, 72);
  drawLilyFinial(brush, 0, -70);
  drawHangingCord(brush, 38, -50, -60);
  drawCrossbar(brush, -50, 40);
  onBothSides((side) => drawBall(brush, 42 * side, -50.6, 3));
  brush.onCloth(hangingCloth(), () => {
    drawLoops(brush, -46, [-26, -13, 0, 13, 26], toned(dye, -0.15));
    const outline = symmetricPath(
      '0,-42 32,-42 | 32,-42 32,24 | 32,24 27,40 21,47 | 21,47 15,40 11,27 | 11,27 7,44 0,56',
    );
    drawCloth(brush, outline, dye, { folds: 3, hatches: 6 });
    brush.border(outline, 2.4, 5.6, GOLD);
    brush.placeAt(0, 0, 1, drawMotif ?? (() => drawLily(brush, GOLD)));
    for (const x of [-21, 0, 21]) drawTassel(brush, x, x ? 48 : 57, 11, GOLD);
  });
}

/** Dessine la bannière au chêne. */
export function drawOakBanner(brush: HeraldryBrush, dye: string, drawMotif?: DrawMotif) {
  drawStaff(brush, -41, -64, 72);
  drawBall(brush, -40.6, -68, 3.6);
  brush.onCloth(flyingCloth(-40), () => {
    const outline = smoothPath('-38,-56 40,-56 | 40,-56 40,22 | 40,22 -38,22');
    drawCloth(brush, outline, dye, {
      folds: 3,
      hatches: 7,
      drawUnder: () => {
        brush.flatFill(straightPath('1,-56 40,-56 40,-17 1,-17'), toned(dye, 0.62));
        brush.flatFill(straightPath('-38,-17 1,-17 1,22 -38,22'), toned(dye, 0.62));
        brush.line(straightPath('1,-56 1,22'), 1);
        brush.line(straightPath('-38,-17 40,-17'), 1);
      },
    });
    brush.border(outline, 0, 3.4, GOLD);
    brush.placeAt(1, -16, 0.94, drawMotif ?? (() => drawOak(brush, LEAF)));
    drawFringe(
      brush,
      straightPath('40,-55 40,21')
        .map(([x, y]) => [y + 0, x])
        .map(([y, x]) => [x, y]),
      0,
      GOLD,
    );
  });
  for (const y of [-53, -30, -8, 15]) drawLashing(brush, -40.8, y, 6.4, 2);
}

/** Dessine le guidon au soleil. */
export function drawSunPennon(brush: HeraldryBrush, dye: string, drawMotif?: DrawMotif) {
  drawStaff(brush, -46, -60, 72);
  drawSpearhead(brush, -45.6, -62, GOLD);
  brush.onCloth(flyingCloth(-45, 1.25), () => {
    const outline = smoothPath('-43,-52 -5,-47 20,-46 54,-48 | 54,-48 38,-26 | 38,-26 54,-3 | 54,-3 20,-7 -5,-6 -43,2');
    drawCloth(brush, outline, dye, {
      folds: 4,
      hatches: 6,
      drawUnder: () => {
        brush.flatFill(straightPath('-43,-52 -10,-47 -10,-5 -43,2'), toned(dye, 0.6));
        brush.line(straightPath('-10,-50 -10,0'), 1.1);
      },
    });
    brush.border(outline, 1.8, 4.2, GOLD);
    brush.placeAt(-25, -25.5, 0.56, drawMotif ?? (() => drawSun(brush, GOLD)));
    for (const [x, y] of straightPath('5,-34 5,-18 22,-26')) brush.placeAt(x, y, 0.24, () => drawLily(brush, GOLD));
  });
  drawTassel(brush, -41, 8, 12, GOLD);
  brush.line(smoothPath('-45,-2 -43,2 -41,4'), 1.2, 1);
}

/** Dessine l'étendard au cerf. */
export function drawStagBanner(brush: HeraldryBrush, dye: string, drawMotif?: DrawMotif) {
  drawStaff(brush, 0, -64, 72);
  drawBall(brush, 0, -68, 4);
  drawCrossbar(brush, -48, 42);
  onBothSides((side) => {
    drawBall(brush, 44 * side, -48.6, 3);
    brush.ribbon(onSide(smoothPath('38,-48 41,-34 37,-24'), side), [1.6, 1.6], GOLD, { outline: 0.6, isMatte: true });
    drawTassel(brush, 37 * side, -22, 13, GOLD);
  });
  brush.onCloth(hangingCloth(), () => {
    const outline = smoothPath(
      '-31,-46 31,-46 | 31,-46 31,38 | 31,38 24,44 16,38 | 16,38 8,46 0,40 | 0,40 -8,46 -16,38 | -16,38 -24,44 -31,38',
    );
    drawFringe(
      brush,
      smoothPath('-31,38 -24,44 -16,38 | -16,38 -8,46 0,40 | 0,40 8,46 16,38 | 16,38 24,44 31,38', 5),
      7,
      GOLD,
    );
    drawCloth(brush, outline, dye, {
      folds: 3,
      hatches: 7,
      drawUnder: () => {
        brush.flatFill(boxPoints(0, -38, 70, 14), toned(dye, -0.34));
        brush.line(straightPath('-32,-31 32,-31'), 1.1);
      },
    });
    brush.border(outline, 0, 2.8, GOLD);
    for (const x of [-20, -10, 0, 10, 20])
      brush.shape(moved(smoothPath('-3,0 0,-3.6 3,0 0,3.6'), x, -37.4), GOLD, { outline: 0.8, isMatte: true });
    brush.placeAt(0, 6, 0.9, drawMotif ?? (() => drawStag(brush, '#e9d9b2')));
  });
}
