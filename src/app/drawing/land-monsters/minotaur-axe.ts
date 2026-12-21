/**
 * minotaur-axe
 * La grande hache à deux lames du minotaure, et la main refermée sur son manche.
 * Elle est dessinée couchée le long de l'axe x (le manche va de -17 à 35), puis placée en biais.
 */
import { BeastPoint, readPoints } from './engraving/beast-points.js';
import type { BeastPen } from './engraving/beast-pen.js';
import { engraveBody } from './engraving/engrave-body.js';
import { closedShape, tube } from './engraving/volumes.js';

/** Place et inclinaison de la hache. */
const AXE = { x: -14, y: -43, angle: 2.86 };
/** Contour de la lame du dessous ; l'autre est son reflet. */
const BLADE = readPoints('22,1.4! 19.6,5 14,12.4! 23,15.6 33,13.6! 30,6 29.4,1.4!');
/** Nombre de petits traits le long du tranchant. */
const EDGE_STROKES = 9;

/** Point de la hache couchée, une fois la hache mise en place. */
function placeOnAxe([along, across, isCorner]: BeastPoint): BeastPoint {
  const cosine = Math.cos(AXE.angle),
    sine = Math.sin(AXE.angle);
  return [AXE.x + along * cosine - across * sine, AXE.y + along * sine + across * cosine, isCorner];
}

const onAxe = (points: string) => readPoints(points).map(placeOnAxe);

/** Dessine le manche, les deux lames et la douille. */
export function drawMinotaurAxe(pen: BeastPen) {
  engraveBody(pen, [tube(onAxe('-15,0 8,0.4 35,0'), [2.6, 2.9, 2.6])], {
    tone: 'wood',
    hatchAngle: AXE.angle,
    hatchSpacing: 0.5,
    smoothing: 1,
  });
  engraveBody(pen, [tube(onAxe('-16.6,0 -13.6,0'), [2.2, 4.2])], { tone: 'metal', smoothing: 1 });
  drawBlade(pen, 1);
  drawBlade(pen, -1);
  engraveBody(pen, [closedShape(onAxe('20.6,-2.4 31,-2.4 32,0 31,2.4 20.6,2.4'))], { tone: 'metal', smoothing: 1 });
  for (const along of [22.6, 25.8, 29]) {
    const [x, y] = placeOnAxe([along, 0]);
    pen.dot(x, y, 0.55);
  }
}

/** Une lame et son tranchant affûté ; `side` vaut 1 dessous, -1 dessus. */
function drawBlade(pen: BeastPen, side: 1 | -1) {
  const place = (along: number, across: number, isCorner = false) => placeOnAxe([along, across * side, isCorner]),
    outline = BLADE.map(([along, across, isCorner]) => place(along, across, isCorner));
  engraveBody(pen, [closedShape(outline, { roundness: 5, bulge: 0.6, darkening: side < 0 ? 0.12 : 0 })], {
    tone: 'metal',
    hatchAngle: 0.4,
    hatchSpacing: 0.8,
  });
  pen.line([place(15.8, 11.6), place(23, 13.8), place(31.6, 12.2)], 0.4);
  for (let i = 0; i < EDGE_STROKES; i++) {
    const curve = Math.sin((i / (EDGE_STROKES - 1)) * 3);
    pen.line(
      [place(17 + i * 1.7, 12.6 + curve * 1.1), place(17.4 + i * 1.6, 13.7 + curve * 1.3)],
      0.26,
      pen.tones.hatch,
    );
  }
}

/** Main refermée sur le manche. */
export function drawAxeHand(pen: BeastPen) {
  const [x, y] = placeOnAxe([11, 0]),
    palm: BeastPoint[] = [
      [x - 4.6, y + 3],
      [x - 4, y - 2.6],
      [x + 2, y - 3.4],
      [x + 5, y],
      [x + 4, y + 4],
    ],
    fingers = [0, 1, 2, 3].map((finger) => {
      const along = 7.6 + finger * 2.1;
      return tube(
        [placeOnAxe([along, 3.2]), placeOnAxe([along + 0.2, -0.8]), placeOnAxe([along, -3])],
        [2.3, 2.8, 2.2],
        { height: 2, creaseReach: 2 },
      );
    });
  engraveBody(pen, [closedShape(palm, { roundness: 3 }), ...fingers], { outline: 0.48, smoothing: 1 });
}
