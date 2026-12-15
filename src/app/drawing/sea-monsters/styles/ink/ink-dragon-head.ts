/**
 * ink-dragon-head
 * La tête du dragon à l'encre noire : crinière en pointes, bois effilés, crâne et mâchoire noirs pleins, langue
 * fourchue, crocs blancs, puis les détails laissés en réserve (œil en amande, arcade, narine, rides, joue) et les
 * longues moustaches fines.
 */
import { Point, fillClosedCurve, spiralPoints, taperedStroke, thinLine } from '../../../sea-waves/wave-brush.js';
import { flickLine } from '../../engraving-brush.js';
import { fillDisc, fillPolygon } from '../style-brush.js';
import type { InkTones } from './ink-brush.js';

/** Où se pose la tête, son inclinaison et sa taille. */
const HEAD_POSITION: Point = [15, -23];
const HEAD_TILT = -0.25;
const HEAD_SCALE = 1.3;
const SKULL: Point[] = [
  [0, 2.5],
  [0.5, -2.5],
  [4, -4.8],
  [10, -4.6],
  [15, -3.2],
  [18.5, -2],
  [18.5, 0],
  [14, 0.6],
  [8, 1.4],
  [3, 4],
];
const JAW: Point[] = [
  [3, 3.5],
  [8, 3.2],
  [14, 3.6],
  [17, 5.2],
  [12, 6.6],
  [5, 6.5],
];
const EYE: Point[] = [
  [6, -1.8],
  [8.3, -3.2],
  [10.6, -1.9],
  [8.3, -0.9],
];
const MANE_SPIKES = 8;
const FANGS = 5;

/** La tête du dragon, posée au bout du cou. */
export function drawDragonHead(c: CanvasRenderingContext2D, ink: InkTones) {
  c.save();
  c.translate(...HEAD_POSITION);
  c.rotate(HEAD_TILT);
  c.scale(HEAD_SCALE, HEAD_SCALE);
  c.translate(-1, 0);
  drawMane(c, ink);
  drawAntlers(c, ink);
  fillClosedCurve(c, SKULL, ink.black);
  fillClosedCurve(c, JAW, ink.black);
  drawTongueAndFangs(c, ink);
  drawReservedDetails(c, ink);
  thinLine(
    c,
    [
      [17, -1.5],
      [21, -5],
      [20, -9],
      [16, -10],
      [17, -12],
    ],
    0.3,
    ink.black,
  );
  thinLine(
    c,
    [
      [15, 4.5],
      [19, 8],
      [16.5, 11],
      [13, 10],
    ],
    0.3,
    ink.black,
  );
  c.restore();
}

/** Crinière en pointes noires rejetées vers l'arrière. */
function drawMane(c: CanvasRenderingContext2D, ink: InkTones) {
  for (let spike = 0; spike < MANE_SPIKES; spike++) {
    const y = -3 + spike * 1.1,
      length = 6 + (spike % 3) * 2;
    taperedStroke(
      c,
      [
        [2, y],
        [-length * 0.5, y - 1.2 - spike * 0.1],
        [-length, y + 0.2 + spike * 0.3],
      ],
      (t) => 1.3 * (1 - t),
      ink.black,
      6,
    );
  }
}

/** Les deux bois : tige et andouiller, de la base vers la pointe, puis leurs épaisseurs au départ. */
const ANTLERS: [Point[], Point[], number, number][] = [
  [
    [
      [3, -3.5],
      [0, -8.5],
      [-2, -13.5],
      [-1, -17],
    ],
    [
      [-0.4, -9.5],
      [-3.5, -11.5],
    ],
    1.5,
    0.8,
  ],
  [
    [
      [6, -3.8],
      [5, -9],
      [6.5, -13.5],
    ],
    [
      [5.2, -8.2],
      [8, -9.5],
    ],
    1.2,
    0.6,
  ],
];
/** La langue qui sort de la gueule et ses deux pointes. */
const TONGUE: Point[] = [
  [8, 2.6],
  [14, 2.8],
  [19, 3.6],
  [21.5, 2.5],
];
const TONGUE_FORKS: Point[][] = [
  [
    [21.5, 2.5],
    [23, 1.2],
  ],
  [
    [21.5, 2.5],
    [23.2, 3.4],
  ],
];

/** Bois de cerf noirs, chacun avec un andouiller. */
function drawAntlers(c: CanvasRenderingContext2D, ink: InkTones) {
  for (const [beam, tine, beamWidth, tineWidth] of ANTLERS) {
    taperedStroke(c, beam, (t) => beamWidth * (1 - t) + 0.1, ink.black, 8);
    taperedStroke(c, tine, (t) => tineWidth * (1 - t), ink.black, 4);
  }
}

/** Langue fourchue qui sort de la gueule, crocs blancs en haut et en bas. */
function drawTongueAndFangs(c: CanvasRenderingContext2D, ink: InkTones) {
  flickLine(c, TONGUE, 0.45, ink.paper);
  for (const fork of TONGUE_FORKS) flickLine(c, fork, 0.3, ink.black);
  for (let fang = 0; fang < FANGS; fang++) {
    const x = 16.5 - fang * 2,
      longer = fang % 2;
    const upperFang: Point[] = [
        [x, 0.4],
        [x - 0.5, 2 - longer * 0.5],
        [x - 1, 0.5],
      ],
      lowerFang: Point[] = [
        [x - 1, 3.8],
        [x - 1.5, 2.6 + longer * 0.4],
        [x - 2, 3.8],
      ];
    fillPolygon(c, upperFang, ink.paper);
    fillPolygon(c, lowerFang, ink.paper);
  }
}

/** Détails en réserve dans le noir : œil en amande, arcade, narine en volute, rides du museau, joue écaillée. */
function drawReservedDetails(c: CanvasRenderingContext2D, ink: InkTones) {
  fillClosedCurve(c, EYE, ink.paper);
  fillDisc(c, 8.6, -2, 0.55, ink.black);
  flickLine(
    c,
    [
      [4.5, -3],
      [8, -4.6],
      [11.5, -3.4],
    ],
    0.45,
    ink.paper,
  );
  thinLine(c, spiralPoints(17, -1.3, 0.8, 0, 1.1, -1, 0.7, 10), 0.3, ink.paper);
  for (let wrinkle = 0; wrinkle < 3; wrinkle++)
    flickLine(
      c,
      [
        [12 + wrinkle * 1.3, -3.3 + wrinkle * 0.2],
        [12.6 + wrinkle * 1.3, -2],
      ],
      0.25,
      ink.paper,
    );
  for (let scale = 0; scale < 4; scale++) {
    const x = 1.5 + (scale % 2) * 1.2,
      y = -1 + scale * 1.1;
    thinLine(
      c,
      [
        [x, y],
        [x + 0.8, y - 0.6],
        [x + 1.6, y],
      ],
      0.25,
      ink.paper,
      3,
    );
  }
}
