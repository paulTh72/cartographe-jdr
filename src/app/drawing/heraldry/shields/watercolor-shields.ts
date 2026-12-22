/**
 * watercolor-shields
 * Les quatre écus du style aquarelle : chevalerie classique, bordée d'or.
 */
import { type HeraldryBrush } from '../tools/heraldry-brush.js';
import { BONE, GOLD, LEAF, RED, toned } from '../tools/heraldry-colors.js';
import {
  circlePoints,
  moved,
  onBothSides,
  onSide,
  smoothPath,
  straightPath,
  symmetricPath,
} from '../tools/heraldry-shapes.js';
import { drawTassel, repeatAlong } from '../tools/trimmings.js';
import { drawRoyalCrown } from './crests.js';
import { paintHalves, paintQuarters, paintStarryChief, paintWaves } from './field-divisions.js';
import { drawRivets, layShield, type PlaceSign } from './shield-parts.js';

/** Écu français ancien, moitié droite. */
const OLD_FRENCH_SHIELD = '0,-45 36,-45 | 36,-45 36,8 | 36,8 34,27 22,40 0,51';

/** Ruban de la devise, sous l'écu. */
function drawMottoRibbon(brush: HeraldryBrush, y: number, color: string) {
  onBothSides((side) => {
    brush.shape(
      onSide(
        smoothPath(
          `22,${y + 3} 34,${y - 1} 45,${y - 5} | 45,${y - 5} 41,${y} 46,${y + 5} | 46,${y + 5} 35,${y + 9} 22,${y + 13}`,
        ),
        side,
      ),
      toned(color, -0.16),
      { outline: 1.2 },
    );
    brush.shape(
      onSide(
        [
          [22, y + 3],
          [28, y + 1],
          [28, y + 10],
          [22, y + 13],
        ],
        side,
      ),
      toned(color, -0.4),
      { outline: 1 },
    );
  });
  brush.shape(
    smoothPath(
      `-28,${y} -14,${y + 4.6} 0,${y + 6} 14,${y + 4.6} 28,${y} | 28,${y} 28,${y + 10} | 28,${y + 10} 14,${y + 14.6} 0,${y + 16} -14,${y + 14.6} -28,${y + 10} | -28,${y + 10} -28,${y}`,
    ),
    color,
    { outline: 1.3 },
  );
  for (const x of [-18, -13, -9, -4, 1, 5, 11, 16, 20])
    brush.segment([x, y + 8.8 - x * x * 0.008 + 0.8], [x + 2.6, y + 8.6 - x * x * 0.008 + 0.9], 1.1, 0.7);
}

/** Deux branches de laurier autour de l'écu. */
function drawLaurel(brush: HeraldryBrush) {
  return onBothSides((side) => {
    const stem = smoothPath('4,60 24,54 40,36 46,12 42,-14 34,-32');
    brush.ribbon(onSide(stem, side), [2.4, 1], '#7c6a3a', { outline: 0.8 });
    for (let i = 3; i < stem.length; i += 3) {
      const [x, y] = stem[i],
        [toX, toY] = stem[Math.max(0, i - 1)],
        angle = Math.atan2(y - toY, x - toX);
      for (const spread of [-0.75, 0.75]) {
        const leaf = moved(smoothPath('0,0 5,-3.4 12,0 | 12,0 5,3 0,0'), x, y, 1, angle + spread);
        brush.shape(onSide(leaf, side), toned(LEAF, spread > 0 ? -0.12 : 0.1), { outline: 0.85, shade: 0.5 });
        brush.line(onSide(moved(straightPath('1,0 9,0'), x, y, 1, angle + spread), side), 0.5, 0.6);
      }
      if (i % 6 == 0) brush.bead(x * side, y, 1.6, RED, 0.6);
    }
  });
}

/** Dessine l'écu à la devise. */
export function drawMottoShield(brush: HeraldryBrush, dye: string, placeSign: PlaceSign) {
  layShield(brush, symmetricPath(OLD_FRENCH_SHIELD), GOLD, dye, paintStarryChief);
  placeSign(0, 6, 0.86);
  drawMottoRibbon(brush, 40, BONE);
}

/** Dessine le pavois aux pointes. */
export function drawPointedShield(brush: HeraldryBrush, dye: string, placeSign: PlaceSign) {
  const outline = symmetricPath(
    '0,-42 9,-46 17,-42 | 17,-42 26,-41 36,-50 | 36,-50 38,-30 35,0 34,16 | 34,16 32,32 16,38 | 16,38 6,42 0,52',
  );
  layShield(brush, outline, GOLD, dye, paintHalves, 5.4);
  placeSign(0, -3, 0.9);
  drawRivets(brush, outline, 2.8, 8, toned(GOLD, 0.4), 1.1);
}

/** Dessine la targe de tournoi. */
export function drawJoustingShield(brush: HeraldryBrush, dye: string, placeSign: PlaceSign) {
  const outline = smoothPath(
    '-36,-40 -20,-46 0,-42 14,-47 26,-46 | 26,-46 22,-38 26,-30 34,-29 | 34,-29 38,-34 | 38,-34 40,-8 34,20 18,42 0,50 -20,42 -35,20 -39,-10 -36,-40',
  );
  layShield(brush, outline, GOLD, dye, paintWaves, 5.4);
  placeSign(-1, 2, 0.95);
  drawTassel(brush, -37, -33, 17, RED);
}

/** Dessine l'ovale aux lauriers. */
export function drawLaurelShield(brush: HeraldryBrush, dye: string, placeSign: PlaceSign, isCapital: boolean) {
  drawLaurel(brush);
  const outline = circlePoints(0, 2, 33, 64, 41);
  layShield(brush, outline, GOLD, dye, paintQuarters, 6);
  repeatAlong(outline, 3, 6.4, (x, y) => brush.bead(x, y, 1.5, BONE, 0.6));
  placeSign(0, 3, 0.88);
  brush.shape(
    smoothPath('-13,55 -4,51 0,55 4,51 13,55 | 13,55 10,62 | 10,62 3,59 0,60 -3,59 -10,62 | -10,62 -13,55'),
    RED,
    { outline: 1.1 },
  );
  if (isCapital) drawRoyalCrown(brush, -41, 21);
}
