/**
 * ornaments
 * Ce qui orne une église ou un temple : croix, cloche, brasier, bassin, statue, tête de dragon, totem, pierre levée.
 */
import { TAU } from '../../core/constants.js';
import { boxPoints, type Point, roundPoints, shiftTone } from '../city-houses/house-pen.js';
import { cssColor, rgbOf } from '../ships/ship-tones.js';
import { stoneOutline } from './sacred-outlines.js';
import type { OrnamentPart, PoolPart, StandingStonePart } from './sacred-parts.js';
import type { SacredPen } from './sacred-pen.js';

/** Largeur de la margelle d'un bassin, et surface d'eau pour une ride. */
const POOL_RIM = 1;
const WATER_PER_RIPPLE = 5;
/** Taille des trois langues de feu, l'une dans l'autre, en part du brasier. */
const FLAME_SIZES = [0.56, 0.38, 0.2];
const FLAME_POINTS = 24;
/** La lueur d'un brasier s'étend à tant de fois son rayon. */
const GLOW_REACH = 2.6;

/** Le drap d'une statue vue du dessus, bras ouverts, tournée vers la droite. */
const STATUE_ROBE: Point[] = [
  [-1.3, -1.1],
  [0.3, -1.5],
  [0.9, -2.6],
  [1.5, -2.4],
  [1, -0.9],
  [1.1, 0.9],
  [1.5, 2.4],
  [0.9, 2.6],
  [0.3, 1.5],
  [-1.3, 1.1],
];
/** Une tête de dragon au bout d'un faîte, tournée vers la droite. */
const DRAGON_HEAD: Point[] = [
  [-1.4, -0.5],
  [0.6, -0.6],
  [1.6, -1],
  [2.8, -0.3],
  [3, 0],
  [2.8, 0.3],
  [1.6, 1],
  [0.6, 0.6],
  [-1.4, 0.5],
];
const TOTEM_BEAK: Point[] = [
  [0.7, -0.6],
  [2.6, -0.12],
  [2.6, 0.12],
  [0.7, 0.6],
];

/** Une croix dorée cernée d'encre ; son grand bras va vers le chœur. */
export function drawCross(pen: SacredPen, x: number, y: number, size: number) {
  const arms: [Point, Point][] = [
      [
        [x - size * 0.8, y],
        [x + size * 1.15, y],
      ],
      [
        [x - size * 0.12, y - size * 0.72],
        [x - size * 0.12, y + size * 0.72],
      ],
    ],
    [lightX, lightY] = pen.light;
  const drawArms = (width: number, color: string, shift = 0) => {
    for (const [from, to] of arms)
      pen.stroke(
        [from[0] - lightX * shift, from[1] - lightY * shift],
        [to[0] - lightX * shift, to[1] - lightY * shift],
        width,
        color,
        0,
        0.95,
      );
  };
  drawArms(size * 0.36, cssColor(pen.look.groundShadow, 0.4), 0.6);
  drawArms(size * 0.44 + 0.35, pen.ink());
  drawArms(size * 0.3, pen.accents.gold);
  pen.disc(x - size * 0.12, y, size * 0.14, shiftTone(pen.accents.gold, 0.5), 8);
}

/** Une cloche sous sa poutre. */
export function drawBell(pen: SacredPen, { x, y, size }: OrnamentPart) {
  const { gold } = pen.accents,
    rim = roundPoints(x, y, size, 16);
  pen.castShadow(rim, 0.8);
  pen.fill(rim, gold);
  pen.disc(x + pen.light[0] * 0.3, y + pen.light[1] * 0.3, size * 0.5, shiftTone(gold, 0.4));
  pen.outline(rim, pen.look.outlineWidth * 0.6);
  pen.stroke([x, y - size - 0.7], [x, y + size + 0.7], 0.5, pen.ink(), 0, 0.9);
}

/** Un brasier de pierre, sa lueur et ses flammes inégales. */
export function drawBrazier(pen: SacredPen, { x, y, size }: OrnamentPart) {
  const { flames } = pen.accents,
    bowl = roundPoints(x, y, size, 14);
  if (!pen.look.isGrey) {
    const reach = size * GLOW_REACH,
      glow = pen.context.createRadialGradient(x, y, size * 0.4, x, y, reach);
    glow.addColorStop(0, cssColor(rgbOf(flames[0]), 0.4));
    glow.addColorStop(1, cssColor(rgbOf(flames[0]), 0));
    pen.context.fillStyle = glow;
    pen.context.fillRect(x - reach, y - reach, reach * 2, reach * 2);
  }
  pen.fill(bowl, shiftTone(pen.look.stone, -0.12));
  pen.outline(bowl, pen.look.outlineWidth * 0.7);
  pen.disc(x, y, size * 0.76, pen.ink(0.75));
  FLAME_SIZES.forEach((flameSize, layer) => {
    const tongue = Array.from({ length: FLAME_POINTS }, (_, i): Point => {
      const angle = (i / FLAME_POINTS) * TAU,
        reach = size * flameSize * (1 + 0.2 * Math.sin(3 * angle + layer) + 0.13 * Math.sin(5 * angle + 1 + layer * 2));
      return [x + Math.cos(angle) * reach, y + Math.sin(angle) * reach];
    });
    pen.fill(tongue, flames[layer]);
  });
  pen.stroke([x - size * 0.3, y + size * 0.35], [x + size * 0.1, y + size * 0.1], 0.2, pen.ink(0.6), 0.2);
}

/** Un bassin : margelle claire et eau ridée. */
export function drawPool(pen: SacredPen, { x, y, width, height, isRound }: PoolPart) {
  const { stone, outlineWidth } = pen.look,
    { water } = pen.accents,
    outlineAt = (inset: number): Point[] =>
      isRound ? roundPoints(x, y, width / 2 - inset, 26) : boxPoints(x, y, width - 2 * inset, height - 2 * inset),
    basin = outlineAt(POOL_RIM),
    reachX = width / 2 - POOL_RIM,
    reachY = height / 2 - POOL_RIM;
  pen.fill(outlineAt(0), shiftTone(stone, 0.25));
  pen.outline(outlineAt(0), outlineWidth * 0.7);
  pen.inside(basin, () => {
    pen.fill(basin, water);
    for (let i = 0; i < (4 * reachX * reachY) / WATER_PER_RIPPLE; i++) {
      const start: Point = [x + pen.random(-reachX, reachX), y + pen.random(-reachY, reachY)],
        end: Point = [start[0] + pen.random(1, 2.6), start[1] + pen.random(-0.1, 0.1)];
      pen.stroke(start, end, pen.random(0.16, 0.3), shiftTone(water, pen.chance(0.6) ? 0.35 : -0.22), 0.15);
    }
  });
  pen.outline(basin, outlineWidth * 0.55);
  for (let jointX = 2 - width / 2; !isRound && jointX < width / 2 - 1; jointX += 2.2)
    for (const side of [-1, 1])
      pen.detail([x + jointX, y + (side * height) / 2], [x + jointX, y + side * reachY], 1, 0.6);
}

/** Une statue dorée aux bras ouverts, sur son socle à deux gradins. */
export function drawStatue(pen: SacredPen, { x, y, size, angle }: OrnamentPart) {
  const { stone, outlineWidth } = pen.look,
    { gold } = pen.accents,
    head = roundPoints(0.35, 0, 0.75, 12);
  for (const [side, tone] of [
    [size * 2, 0],
    [size * 1.5, 0.2],
  ]) {
    const step = boxPoints(x, y, side, side);
    pen.fill(step, shiftTone(stone, tone));
    pen.outline(step, outlineWidth * 0.6);
  }
  pen.placed(x, y, angle, () => {
    pen.castShadow(STATUE_ROBE, 1.6);
    pen.fill(STATUE_ROBE, gold);
    for (const side of [-1, 1]) pen.stroke([-1.2, side * 0.4], [0.4, side * 0.7], 0.2, pen.ink(0.7));
    pen.stroke([-1.3, 0], [-0.2, 0], 0.2, pen.ink(0.6));
    pen.outline(STATUE_ROBE, outlineWidth * 0.55);
    pen.fill(head, shiftTone(gold, 0.35));
    pen.outline(head, outlineWidth * 0.5);
  });
}

/** Une tête de dragon en bois au bout d'un faîte. */
export function drawDragonHead(pen: SacredPen, { x, y, angle }: OrnamentPart) {
  pen.placed(x, y, angle, () => {
    pen.castShadow(DRAGON_HEAD, 1.2);
    pen.fill(DRAGON_HEAD, shiftTone(pen.look.wood, 0.2));
    pen.outline(DRAGON_HEAD, pen.look.outlineWidth * 0.55);
    pen.stroke([0, 0], [2.2, 0], 0.2, pen.ink(0.7));
    for (const side of [-1, 1]) pen.disc(1.6, side * 0.4, 0.18, pen.ink(), 6);
  });
}

/** Un poteau sculpté vu du dessus : une tête d'oiseau au long bec, deux ailes à trois plumes. */
export function drawTotem(pen: SacredPen, { x, y, size, angle }: OrnamentPart) {
  const { wood, outlineWidth } = pen.look;
  pen.placed(x, y, angle, () => {
    const post = roundPoints(0, 0, size, 14);
    for (const side of [-1, 1])
      for (let i = 2; i >= 0; i--) {
        const feather: Point[] = [
          [0.7 - i * 0.55, side * 0.6],
          [0.5 - i * 0.75, side * (3.1 - i * 0.45)],
          [-0.35 - i * 0.75, side * (2.7 - i * 0.45)],
          [-0.5 - i * 0.35, side * 0.6],
        ];
        pen.castShadow(feather, 0.5);
        pen.fill(feather, shiftTone(wood, i === 1 ? 0.38 : 0.08));
        pen.outline(feather, outlineWidth * 0.42);
      }
    pen.castShadow(post, 0.8);
    pen.fill(post, shiftTone(wood, 0.25));
    pen.disc(-0.2, 0, 0.7, shiftTone(wood, 0.02));
    pen.outline(post, outlineWidth * 0.55);
    pen.fill(TOTEM_BEAK, pen.accents.gold);
    pen.stroke([0.9, 0], [2.4, 0], 0.16, pen.ink(0.8));
    pen.outline(TOTEM_BEAK, outlineWidth * 0.45);
    for (const side of [-1, 1]) pen.disc(0.45, side * 0.62, 0.26, pen.ink(), 8);
  });
}

/** Une pierre levée : dessus plus clair, quelques fentes, un peu de mousse. */
export function drawStandingStone(pen: SacredPen, part: StandingStonePart) {
  const { x, y } = part,
    { stone, leaf, isGrey, outlineWidth } = pen.look,
    outline = stoneOutline(part),
    top = outline.map(
      ([cornerX, cornerY]): Point => [
        x + (cornerX - x) * 0.66 + pen.light[0] * 0.4,
        y + (cornerY - y) * 0.66 + pen.light[1] * 0.4,
      ],
    );
  pen.inside(outline, () => {
    pen.fill(outline, shiftTone(stone, 0.05));
    pen.fill(top, shiftTone(stone, 0.3));
    pen.shadeAcross(outline, x, y, part.width * 1.3, part.width * 1.3);
    for (let i = 0; i < 4; i++) {
      const start: Point = [x + pen.random(-1.4, 1.4), y + pen.random(-1, 1)];
      pen.detail(start, [start[0] + pen.random(-0.8, 0.8), start[1] + pen.random(0.5, 1.2)], 1, 0.6, 0.2);
    }
    if (!isGrey) pen.disc(x + 0.7, y + 0.6, 0.4, cssColor(rgbOf(leaf), 0.6), 7);
  });
  pen.outline(outline, outlineWidth * 0.85);
}
