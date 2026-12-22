/**
 * bones
 * Les ossements : cage thoracique d'une bête géante à demi enfouie, crâne cornu, et os épars autour d'un crâne.
 */
import type { TreePen } from '../forest/trees/tree-pen.js';
import { type Point, smoothCurve } from '../sea-waves/wave-brush.js';
import type { DecorationLook } from './decoration-looks.js';
import { drawFootBlades, paintMass, paintRoundPieces, type RoundPiece } from './decoration-pieces.js';

/** Côtes de la grande carcasse : place du départ sur l'échine et hauteur. */
const RIBS: [number, number][] = [
  [-30, 26],
  [-18, 36],
  [-5, 41],
  [8, 38],
  [20, 29],
];

/** Ossements : 0 cage thoracique, 1 crâne cornu, 2 crâne et os épars. */
export function drawBones(pen: TreePen, look: DecorationLook, variant: number) {
  look.drawGround(pen, variant ? 36 : 50);
  if (variant === 0) drawRibCage(pen, look);
  else if (variant === 1) drawHornedSkull(pen, look, [0, 0], 1);
  else drawScatteredBones(pen, look);
}

/** Une côte, du fond (`isFar`) ou de devant : elle part de l'échine et se courbe jusqu'au sol. */
function ribAt([x, height]: [number, number], isFar: boolean): RoundPiece {
  const spineY = -height * 0.92 - 2,
    foot = isFar ? -9 : 5,
    bends = isFar ? [9, 12, 7] : [-9, -13, -7];
  const points: Point[] = [
    [x, spineY],
    [x + bends[0], spineY + height * 0.22],
    [x + bends[1], foot - height * 0.38],
    [x + bends[2], foot],
  ];
  return [points, 4.4, 1.8];
}

/** Cage thoracique : côtes du fond, échine, côtes de devant, puis un crâne au sol. */
function drawRibCage(pen: TreePen, look: DecorationLook) {
  const shaded = { light: look.bone.mid, mid: look.bone.dark, dark: look.bone.dark };
  for (const rib of RIBS) paintRoundPieces(pen, look, [ribAt(rib, true)], shaded);
  const spine: Point[] = [
    [-46, -10],
    ...RIBS.map(([x, height]): Point => [x, -height * 0.92 - 2]),
    [34, -16],
    [46, -3],
  ];
  paintRoundPieces(pen, look, [[spine, 5, 2.4]], look.bone);
  for (let i = 0; i < 13; i++) {
    const [x, y] = pointAlong(spine, (i + 0.5) / 13);
    paintRoundPieces(
      pen,
      look,
      [
        [
          [
            [x, y + 1],
            [x + 0.6, y - 5.5],
          ],
          2.6,
          1.4,
        ],
      ],
      look.bone,
    );
  }
  for (const rib of RIBS) paintRoundPieces(pen, look, [ribAt(rib, false)], look.bone);
  drawFootBlades(pen, look, [
    [-44, 5],
    [-10, 9],
    [30, 7],
  ]);
}

function pointAlong(points: Point[], share: number): Point {
  const place = share * (points.length - 1),
    index = Math.min(points.length - 2, Math.floor(place)),
    part = place - index;
  return [0, 1].map((axis) => points[index][axis] * (1 - part) + points[index + 1][axis] * part) as Point;
}

/** Silhouette du grand crâne. */
const BEAST_SKULL: Point[] = [
  [-13, -36],
  [0, -40],
  [13, -36],
  [17, -27],
  [12, -19],
  [9, -9],
  [10, 1],
  [4, 5],
  [-4, 5],
  [-10, 1],
  [-9, -9],
  [-12, -19],
  [-17, -27],
];

/** Grand crâne de bête vu de face, un peu tourné, avec ses deux cornes. */
function drawHornedSkull(pen: TreePen, look: DecorationLook, [x, y]: Point, size: number) {
  const place = (points: Point[]): Point[] => points.map(([dx, dy]) => [x + dx * size, y + dy * size]);
  for (const side of [-1, 1]) {
    const horn = place([
      [side * 9, -34],
      [side * 24, -37],
      [side * 35, -47],
      [side * 33, -62],
    ]);
    paintRoundPieces(pen, look, [[horn, 8.5 * size, 1.2]], look.wood);
    for (let i = 1; i < 5; i++) {
      const [hornX, hornY] = pointAlong(horn, i * 0.17);
      pen.stroke(
        [
          [hornX - side, hornY - 3],
          [hornX + side * 1.2, hornY],
          [hornX - side * 0.4, hornY + 3],
        ],
        1.1,
        look.ink,
        0.2,
      );
    }
  }
  const outline = place(BEAST_SKULL);
  paintMass(pen, look, { outline, tones: look.bone, smoothness: 4, isPlain: true });
  drawSkullHollows(pen, look, place);
  drawFootBlades(pen, look, [
    [x - 17, y + 5],
    [x + 18, y + 6],
  ]);
}

/** Creux du grand crâne : orbites, puis naseaux. */
const SKULL_HOLLOWS: Point[][] = [
  [
    [-13, -26],
    [-9, -29],
    [-4, -24],
    [-6, -20],
    [-11, -21],
  ],
  [
    [13, -26],
    [9, -29],
    [4, -24],
    [6, -20],
    [11, -21],
  ],
  [
    [-1, -9],
    [-4, -4],
    [-3, -1],
    [-1, -3],
  ],
  [
    [1, -9],
    [4, -4],
    [3, -1],
    [1, -3],
  ],
];
/** Traits du grand crâne et leur largeur : fêlure du front, puis joues. */
const SKULL_LINES: [Point[], number][] = [
  [
    [
      [2, -39],
      [0, -34],
      [3, -31],
      [1, -27],
    ],
    1.3,
  ],
  [
    [
      [-6, -17],
      [-5, -11],
      [-6, -4],
    ],
    1,
  ],
  [
    [
      [7, -17],
      [6, -11],
      [7, -4],
    ],
    1.3,
  ],
];
/** Couleur des creux d'un os en aquarelle ; les autres styles prennent leur encre. */
const WASH_HOLLOW = '#5a4c3c';

const hollowColor = (look: DecorationLook) => (look.texture === 'wash' ? WASH_HOLLOW : look.ink);

/** Orbites, naseaux, fêlure et dents. */
function drawSkullHollows(pen: TreePen, look: DecorationLook, place: (points: Point[]) => Point[]) {
  const color = hollowColor(look);
  for (const hollow of SKULL_HOLLOWS) {
    pen.traceOutline(smoothCurve(place([...hollow, hollow[0]]), 5));
    pen.context.fillStyle = color;
    pen.context.fill();
  }
  for (const [line, width] of SKULL_LINES) pen.stroke(place(line), width, color, 0.1);
  for (const x of [-6, -2, 2, 6])
    pen.stroke(
      place([
        [x, 1],
        [x * 0.96, 5],
      ]),
      1.1,
      color,
      0.4,
    );
}

/** Un os long, avec ses deux têtes rondes. */
function drawLongBone(pen: TreePen, look: DecorationLook, from: Point, to: Point) {
  const length = Math.hypot(to[0] - from[0], to[1] - from[1]),
    sideX = (-(to[1] - from[1]) / length) * 2.2,
    sideY = ((to[0] - from[0]) / length) * 2.2,
    knobs = [from, to].flatMap(([x, y]): Point[] => [
      [x + sideX, y + sideY],
      [x - sideX, y - sideY],
    ]);
  const middle: Point = [(from[0] + to[0]) / 2 + sideX * 0.4, (from[1] + to[1]) / 2 + sideY * 0.4];
  for (const [x, y] of knobs) pen.dab(x, y, 3.8, 3.4, 0, look.texture === 'wash' ? look.bone.dark : look.ink);
  paintRoundPieces(pen, look, [[[from, middle, to], 3.6, 3.6]], look.bone);
  for (const [x, y] of knobs) pen.dab(x, y, 2.6, 2.3, 0, look.bone.light);
}

/** Silhouette du crâne humain. */
const HUMAN_SKULL: Point[] = [
  [-11, -14],
  [-9, -24],
  [0, -29],
  [10, -26],
  [14, -17],
  [12, -9],
  [7, -6],
  [7, 1],
  [-5, 2],
  [-6, -5],
  [-10, -8],
];

/** Orbites, nez, dents et fêlure du crâne humain. */
function drawHumanFace(pen: TreePen, color: string) {
  pen.dab(-5, -13, 3, 3.6, 0.2, color);
  pen.dab(4.5, -13, 3.3, 3.6, -0.2, color);
  pen.traceOutline([
    [-1, -8.5],
    [0, -10.5],
    [1.8, -7],
  ]);
  pen.context.fillStyle = color;
  pen.context.fill();
  for (const x of [-3, 0, 3])
    pen.stroke(
      [
        [x, -3.5],
        [x, 1],
      ],
      1,
      color,
      0.4,
    );
  pen.stroke(
    [
      [6, -27],
      [5, -23],
      [8, -21],
    ],
    1.1,
    color,
    0.1,
  );
}

/** Crâne humain posé dans l'herbe, entouré d'os épars. */
function drawScatteredBones(pen: TreePen, look: DecorationLook) {
  drawLongBone(pen, look, [-34, -10], [-10, -3]);
  drawLongBone(pen, look, [-30, 5], [-13, -14]);
  drawLongBone(pen, look, [22, -12], [40, -2]);
  for (const x of [20, 26, 32])
    paintRoundPieces(
      pen,
      look,
      [
        [
          [
            [x, 6],
            [x + 5, -1],
            [x + 12, 3],
          ],
          2.4,
          1,
        ],
      ],
      look.bone,
    );
  paintMass(pen, look, { outline: HUMAN_SKULL, tones: look.bone, smoothness: 4, isPlain: true });
  drawHumanFace(pen, hollowColor(look));
  drawFootBlades(pen, look, [
    [-12, 6],
    [14, 5],
  ]);
}
