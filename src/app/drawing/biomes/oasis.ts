/**
 * oasis
 * L'oasis du désert : une mare bordée d'herbe sous trois palmiers dattiers.
 */
import type { VariantRandom } from '../grass/grass-brush.js';
import { Point, smoothCurve, taperedStroke } from '../sea-waves/wave-brush.js';
import { MassTones, drawGrassTick, foldLine, inkLine, paintMass, softSpot } from './biome-brush.js';
import type { BiomePalette } from './biome-tones.js';

/** Palmiers de l'oasis : pied, sommet et longueur des palmes. */
const OASIS_PALMS: { foot: Point; top: Point; frond: number }[] = [
  { foot: [-4.6, -1.8], top: [-7.2, -10.4], frond: 4.4 },
  { foot: [5.4, -1.6], top: [7, -8.6], frond: 3.9 },
  { foot: [-3.6, -1.4], top: [-1.2, -12.6], frond: 4.8 },
];
/** Directions des palmes d'un palmier (x, y), de l'arrière vers l'avant, en part de leur longueur. */
// prettier-ignore
const FROND_DIRECTIONS: Point[] = [
  [-0.3, -0.62], [0.42, -0.6], [-0.78, -0.34], [0.84, -0.3], [-0.98, 0.14], [0.98, 0.2], [-0.62, 0.56], [0.6, 0.6], [0.05, 0.62],
];
/** Touffes d'herbe au bord de la mare : place et taille. */
// prettier-ignore
const POND_GRASS: [number, number, number][] = [
  [-7.8, 0.9, 1.7], [-6.2, 1.8, 1.4], [8, 1.2, 1.8], [6.6, 2, 1.2], [3, -1.5, 1.2], [-2.6, -1.2, 1.3], [-9.2, 0.2, 1.1],
];

/** Une palme : nervure courbe, et folioles qui retombent de chaque côté. */
function drawFrond(c: CanvasRenderingContext2D, from: Point, direction: Point, length: number, leaves: MassTones) {
  const end: Point = [from[0] + direction[0] * length, from[1] + direction[1] * length],
    middle: Point = [from[0] + direction[0] * length * 0.55, from[1] + direction[1] * length * 0.5 - length * 0.2],
    rib = smoothCurve([from, middle, end], 7),
    color = direction[1] < -0.2 ? leaves.light : direction[1] < 0.3 ? leaves.mid : leaves.dark;
  for (const [layerColor, thickness] of [
    [leaves.ink, 0.42],
    [color, 0.25],
  ] as [string, number][]) {
    rib.forEach(([x, y], i) => {
      if (i < 2) return;
      const reach = length * 0.24 * Math.sin((Math.PI * i) / rib.length + 0.25);
      for (const side of [-1, 1])
        foldLine(
          c,
          [
            x,
            y,
            x + side * reach * 0.5 + direction[0] * 0.3,
            y + reach * 0.2,
            x + side * reach * 0.7 + direction[0] * reach * 0.6,
            y + reach,
          ],
          thickness,
          layerColor,
        );
    });
    taperedStroke(c, [from, middle, end], (t) => (thickness + 0.25) * (1 - t * 0.7), layerColor, 6);
  }
}

/** Palmier dattier : stipe annelé et courbe, palmes, régimes de dattes. */
function drawDatePalm(
  c: CanvasRenderingContext2D,
  palm: { foot: Point; top: Point; frond: number },
  bark: MassTones,
  leaves: MassTones,
) {
  const { foot, top, frond } = palm,
    trunk: Point[] = [foot, [foot[0] + (top[0] - foot[0]) * 0.25, (foot[1] + top[1]) / 2], top];
  taperedStroke(c, trunk, (t) => 1.5 - t * 0.5, bark.ink, 8);
  taperedStroke(c, trunk, (t) => 1.05 - t * 0.4, bark.mid, 8);
  taperedStroke(
    c,
    trunk.map(([x, y]): Point => [x - 0.2, y]),
    (t) => 0.4 - t * 0.15,
    bark.light,
    8,
  );
  for (const [x, y] of smoothCurve(trunk, 7).slice(1, -1))
    foldLine(c, [x - 0.5, y - 0.1, x, y + 0.25, x + 0.5, y - 0.1], 0.18, bark.ink, 0.8);
  for (const direction of FROND_DIRECTIONS) drawFrond(c, top, direction, frond, leaves);
  for (const [dx, dy] of [
    [-0.45, 0.5],
    [0.4, 0.6],
    [0, 0.85],
  ])
    softSpot(c, [top[0] + dx, top[1] + dy], 0.45, 0.6, bark.ink, 1);
}

/** La mare : eau, ombre de la berge, reflets et bord proche. */
function drawPond(c: CanvasRenderingContext2D, sand: MassTones, { tone, ink }: BiomePalette) {
  // prettier-ignore
  const shore: Point[] = [[-7.4, 0.2], [-5.6, -1.1], [-2.4, -1.5], [0.8, -1.2], [3.6, -1.6], [6.6, -0.8], [7.8, 0.4]];
  paintMass(
    c,
    { crest: shore, smoothness: 6, footBulge: 1.9, contourWidth: 0.45 },
    { light: tone('#5f9fac'), mid: tone('#7fbac0'), dark: tone('#a4d2d0'), ink },
    () => {
      foldLine(c, [-6.6, 0.1, 0, -1.6, 7, 0.1], 0.5, ink, 0.3);
      for (const [x, y, reach] of [
        [-3, 0.5, 1.4],
        [2.2, 0.1, 1.6],
        [0.4, 1.2, 1.3],
        [4.6, 0.9, 0.9],
      ])
        foldLine(c, [x - reach, y, x, y - 0.25, x + reach, y], 0.17, tone('#eaf6f0'));
    },
  );
  inkLine(
    c,
    [
      [-7.2, 0.6],
      [-4.4, 1.7],
      [0.2, 2.2],
      [4.6, 1.8],
      [7.6, 0.8],
    ],
    0.4,
    sand.ink,
    6,
  );
}

/** Oasis : mare bordée d'herbe, sous trois palmiers. */
export function drawOasis(c: CanvasRenderingContext2D, random: VariantRandom, sand: MassTones, palette: BiomePalette) {
  const { tone, ink, inkTone } = palette,
    leaves: MassTones = {
      light: tone('#a3bb5c'),
      mid: tone('#7c9a44'),
      dark: tone('#5c7a36'),
      ink: inkTone('#34451f'),
    },
    bark: MassTones = { light: tone('#cdaa7c'), mid: tone('#a88258'), dark: tone('#7e5c3c'), ink };
  softSpot(c, [0, -0.2], 13, 3.6, leaves.mid, 0.75);
  OASIS_PALMS.slice(0, 2).forEach((palm) => drawDatePalm(c, palm, bark, leaves));
  drawPond(c, sand, palette);
  drawDatePalm(c, OASIS_PALMS[2], bark, leaves);
  for (const [x, y, size] of POND_GRASS) {
    drawGrassTick(c, random, [x, y], size, leaves.ink);
    drawGrassTick(c, random, [x + 0.3, y], size * 0.8, leaves.light);
  }
}
