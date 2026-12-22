/**
 * birds
 * Emblèmes d'oiseaux : aigle (ou phénix aux plumes de flamme), corbeau et chouette.
 */
import { TAU } from '../../../core/constants.js';
import { type HeraldryBrush } from '../tools/heraldry-brush.js';
import { BONE, GOLD, INK, toned } from '../tools/heraldry-colors.js';
import {
  circlePoints,
  onBothSides,
  onSide,
  smoothPath,
  straightPath,
  symmetricPath,
} from '../tools/heraldry-shapes.js';
import { drawFeather } from './feather.js';

/** Réglages de l'aigle : plumes de flamme pour le phénix, et couleur des plumes. */
export interface EagleLook {
  isFlaming?: boolean;
  featherColor?: string;
}

/** Grands yeux ronds de la chouette, dans leur couronne de plumes. */
function drawOwlEyes(brush: HeraldryBrush, coat: string) {
  onBothSides((side) => {
    brush.shape(onSide(circlePoints(7, -11.4, 7.6, 30), side), toned(coat, 0.55), { outline: 1.15 });
    for (let i = 0; i < 12; i++) {
      const angle = (i / 12) * TAU;
      brush.segment(
        [(7 + Math.cos(angle) * 5) * side, -11.4 + Math.sin(angle) * 5],
        [(7 + Math.cos(angle) * 7) * side, -11.4 + Math.sin(angle) * 7],
        0.6,
        0.6,
      );
    }
    brush.shape(onSide(circlePoints(6.8, -11.4, 4.2, 24), side), GOLD, { outline: 1, isMatte: true });
    brush.bead(6.6 * side, -11.4, 2.2, INK, 0.3);
    brush.glint(6.6 * side - 0.8, -12.3, 0.65);
    brush.line(onSide(smoothPath('1,-16 7,-20.4 15,-26'), side), 1.6);
  });
}

/** Serres de la chouette. */
function drawOwlClaws(brush: HeraldryBrush) {
  onBothSides((side) => {
    for (const toe of [-2.4, 0, 2.4])
      brush.shape(
        onSide(
          smoothPath(
            `${5 + toe - 1.2},24 ${5 + toe},23 ${5 + toe + 1.2},24 | ${5 + toe + 1.2},24 ${5 + toe},29.4 | ${5 + toe},29.4 ${5 + toe - 1.2},24`,
          ),
          side,
        ),
        GOLD,
        { outline: 0.75, isMatte: true },
      );
  });
}

/** Dessine une chouette. */
export function drawOwl(brush: HeraldryBrush) {
  const coat = '#a67a4e';
  brush.shape(symmetricPath('0,-22 6,-23 14,-30 | 14,-30 16,-20 17,-8 18,6 13,20 6,26 0,27'), coat, {
    outline: 1.5,
    hatches: 6,
  });
  onBothSides((side) => {
    for (let i = 0; i < 4; i++)
      brush.shape(
        onSide(
          smoothPath(
            `${10 + i},${-4 + i * 2} ${19 - i * 0.4},${-2 + i * 5} ${17.6 - i * 2},${15 + i * 3.4} | ${17.6 - i * 2},${15 + i * 3.4} ${11.6 - i},${8 + i * 4} ${10 + i},${-4 + i * 2}`,
          ),
          side,
        ),
        toned(coat, -0.3 + i * 0.08),
        { outline: 1, isMatte: true },
      );
  });
  brush.shape(symmetricPath('0,-4 8,-3 11,6 9,18 0,24'), toned(coat, 0.45), { outline: 1 });
  for (let row = 0; row < 5; row++)
    for (let column = -2; column <= 2; column++) {
      const x = column * 3.9 + (row % 2 ? 1.95 : 0),
        y = 3 + row * 4;
      if (Math.abs(x) < 9.4 - row * 0.9)
        brush.line(smoothPath(`${x - 1.5},${y - 1} ${x},${y + 1.6} ${x + 1.5},${y - 1}`), 1, 0.85);
    }
  drawOwlEyes(brush, coat);
  brush.shape(symmetricPath('0,-10 2.4,-8 0,-2.6'), GOLD, { outline: 1 });
  drawOwlClaws(brush);
}

/** Aile ouverte : longues plumes, bras et petites plumes. */
function drawEagleWing(brush: HeraldryBrush, side: number, isFlaming: boolean, featherColor: string, color: string) {
  for (let i = 0; i < 7; i++) {
    const share = i / 6,
      x = (8 + 17 * Math.sin(share * 1.7)) * side,
      y = -13 + 5 * Math.cos(share * 2.2) - 7 * share,
      angle = 1.42 - share * 1.75,
      length = 17 + 7 * Math.sin(share * 2.6);
    drawFeather(
      brush,
      x,
      y + 3,
      side > 0 ? angle : Math.PI - angle,
      length * (isFlaming ? 1.12 : 1),
      5.6,
      i % 2 ? toned(featherColor, 0.08) : featherColor,
      { isFlaming },
    );
  }
  brush.ribbon(onSide(smoothPath('4,-7 12,-14 22,-17 27,-23 24,-27'), side), (share) => 7.5 - 4.5 * share, color, {
    outline: 1.1,
  });
  for (let i = 0; i < 5; i++) {
    const x = 9 + i * 3.4,
      y = -10.5 - i * 1.7;
    brush.line(onSide(smoothPath(`${x - 1.5},${y - 1} ${x},${y + 1.3} ${x + 1.6},${y - 1.4}`), side), 0.65, 0.75);
  }
}

/** Patte et serres. */
function drawEagleLeg(brush: HeraldryBrush, side: number, color: string) {
  brush.ribbon(onSide(straightPath('4,9 9,14 11,19'), side), [4, 2.4], toned(color, 0.1), { outline: 0.9 });
  for (const angle of [0.5, 1.35, 2.2])
    brush.ribbon(
      onSide(
        smoothPath(
          `11,19 ${11 + Math.cos(angle) * 4},${19 + Math.sin(angle) * 3.5} ${11 + Math.cos(angle) * 5.5},${19 + Math.sin(angle) * 7}`,
        ),
        side,
      ),
      [2, 0.4],
      GOLD,
      { outline: 0.7, isMatte: true },
    );
}

/** Tête de profil et bec crochu. */
function drawEagleHead(brush: HeraldryBrush, color: string) {
  brush.shape(
    smoothPath(
      '4,-11 4.6,-19 2,-25 -4,-26 -7,-22.5 | -7,-22.5 -13,-21.5 -13.5,-17 | -13.5,-17 -10,-18.6 -6.4,-18 | -6.4,-18 -4.4,-15 -4.5,-11',
    ),
    toned(color, 0.12),
    { outline: 1.2 },
  );
  brush.shape(
    smoothPath(
      '-6.6,-22.6 -12.8,-21.6 -13.6,-16.8 | -13.6,-16.8 -10,-18.8 -6.4,-18.2 | -6.4,-18.2 -5.6,-20 -6.6,-22.6',
    ),
    GOLD,
    { outline: 0.8, isMatte: true },
  );
  brush.bead(-3.2, -21.8, 1.15, INK, 0.3);
  brush.line(straightPath('-6,-24 -2,-23.6'), 0.8);
  brush.line(smoothPath('0,-17 1.6,-14 .6,-11'), 0.6, 0.6);
}

/** Dessine un aigle ou un phénix, ailes ouvertes. */
export function drawEagle(brush: HeraldryBrush, color: string, look: EagleLook = {}) {
  const isFlaming = look.isFlaming,
    featherColor = look.featherColor ?? toned(color, -0.12);
  for (const [angle, length] of [
    [-0.62, 17],
    [0.62, 17],
    [-0.32, 20],
    [0.32, 20],
    [0, 22],
  ])
    drawFeather(brush, 0, 10, TAU / 4 + angle, length * (isFlaming ? 1.15 : 1), 6.4, featherColor, {
      isFlaming,
    });
  onBothSides((side) => {
    drawEagleWing(brush, side, isFlaming, featherColor, color);
    drawEagleLeg(brush, side, color);
  });
  brush.shape(symmetricPath('0,-14 5,-11 8,-3 7,6 3,14 0,16'), color, { outline: 1.3, hatches: 6 });
  for (let row = 0; row < 5; row++)
    for (let column = -1; column <= 1; column++) {
      const x = column * 4 + (row % 2 ? 2 : 0) - 1,
        y = -7 + row * 4;
      if (Math.abs(x) < 6 - row * 0.5)
        brush.line(smoothPath(`${x - 1.6},${y} ${x},${y + 1.9} ${x + 1.6},${y}`), 0.6, 0.7);
    }
  if (isFlaming)
    for (const [written] of [['0,-24 2,-31 7,-34'], ['-1,-24 -1,-32 2,-37'], ['-2,-23 -5,-30 -4,-35']])
      brush.ribbon(smoothPath(written), [2.6, 0.5], GOLD, { outline: 0.8, isMatte: true });
  drawEagleHead(brush, color);
}

/** Pattes du corbeau. */
function drawRavenLegs(brush: HeraldryBrush, color: string) {
  onBothSides((side) => {
    const x = side > 0 ? 1 : -4;
    brush.ribbon(smoothPath(`${x},14 ${x - 1},20 ${x - 2},26`), [3, 1.6], toned(color, 0.12), {
      outline: 0.9,
      isMatte: true,
    });
    for (const toe of [-5, -2, 2.4])
      brush.ribbon(
        smoothPath(`${x - 2},26 ${x - 2 + toe * 0.6},27.4 ${x - 2 + toe},29.6`),
        [1.7, 0.4],
        toned(color, 0.12),
        { outline: 0.7, isMatte: true },
      );
  });
}

/** Dessine un corbeau posé. */
export function drawRaven(brush: HeraldryBrush, color: string) {
  for (const [angle, length] of [
    [0.42, 20],
    [0.6, 21],
    [0.78, 19],
  ])
    drawFeather(brush, 9, 8, angle, length, 5.4, toned(color, -0.1));
  drawRavenLegs(brush, color);
  brush.shape(smoothPath('-14,-22 -9,-26 -3,-23 0,-15 8,-9 14,2 12,12 3,17 -7,14 -13,4 -14,-7 -15,-14'), color, {
    outline: 1.4,
  });
  brush.shape(
    smoothPath('-13,-22.5 -21,-22 -28,-15 | -28,-15 -20,-15.6 -14.6,-14.6 | -14.6,-14.6 -12.5,-18 -13,-22.5'),
    toned(color, 0.2),
    { outline: 1.1 },
  );
  brush.line(smoothPath('-13.5,-18.4 -20,-18.6 -27,-15.4'), 0.8);
  for (let i = 0; i < 6; i++)
    drawFeather(
      brush,
      -3 + i * 1.9,
      -7 + i * 2.2,
      0.98 - i * 0.055,
      25 - i * 1.6,
      5.2,
      toned(color, i % 2 ? 0.12 : 0.05),
    );
  brush.shape(smoothPath('-6,-9 1,-12 8,-5 9,2 2,2 -4,-2'), toned(color, 0.1), { outline: 1 });
  for (const [x, y] of straightPath('-2,-7 2,-7 5,-3 1,-3'))
    brush.line(smoothPath(`${x - 1.6},${y} ${x},${y + 1.7} ${x + 1.7},${y + 0.2}`), 0.7, 0.8, BONE);
  for (const [x, y] of straightPath('-12,-9 -9,-6 -11,-3 -8,1 -10,4 -6,7'))
    brush.segment([x, y], [x + 0.6, y + 3.4], 0.75, 0.8, BONE);
  brush.bead(-9.4, -20.4, 1.9, BONE, 0.6);
  brush.bead(-9.6, -20.3, 0.85, INK, 0.2);
}
