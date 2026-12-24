/**
 * stone-frame
 * Cadre « Pierres et dés » de DnD encre : deux rangs de pierres de donjon gravées à l'encre, et un dé
 * à vingt faces dans chaque coin.
 */
import { randomAt } from '../../core/utils/math.util.js';
import { penWidth } from '../cartouche/cartouche-ornaments.js';
import type { CartoucheLook } from '../cartouche/cartouche-looks.js';
import { taperedStroke, type Point } from '../sea-waves/wave-brush.js';
import { drawInEachCorner, drawOnEachSide, type FrameSide } from './frame-geometry.js';

/** Largeur du cadre de pierres. */
export const STONE_FRAME_WIDTH = 18;
/** Haut et bas de chaque rang de pierres, en travers du cadre ; l'encre reste visible entre les rangs. */
const STONE_ROWS = [
  [1.6, 8.5],
  [9.5, 16.6],
];
/** Longueur de la plus courte pierre, et ce que le hasard y ajoute au plus. */
const SHORTEST_STONE = 11;
const STONE_LENGTH_SPREAD = 12;
/** En dessous, le bout de rang restant s'ajoute à la dernière pierre, au lieu de faire un éclat. */
const SHORTEST_LAST_STONE = 9;
/** Demi-épaisseur du joint d'encre entre deux pierres d'un rang. */
const HALF_JOINT = 0.4;
/** Angle abattu des pierres. */
const STONE_BEVEL = 1.5;
/** Décalage au plus d'un côté de pierre, pour un contour taillé à la main. */
const STONE_WOBBLE = 0.5;
/** Part des pierres plus sombres, et part des pierres fendues. */
const DARK_STONE_SHARE = 0.25;
const CRACKED_STONE_SHARE = 0.35;
/** Teinte des pierres sombres et des faces du dé à l'ombre. */
const DARK_STONE = '#d8caa4';
const SHADED_FACE = '#a4977a';
const DARK_FACE = '#8b7f66';
/** Hachures d'ombre et grains de chaque pierre. */
const SHADE_STROKES = 4;
const STONE_GRAINS = 3;
/** Rayon du dé, et de sa face du devant par rapport à lui. */
const DIE_RADIUS = 6.9;
const FRONT_FACE_SHARE = 0.58;
/** Arêtes du dé : numéro du sommet du contour, puis de la face du devant. */
const DIE_EDGES = [
  [0, 0],
  [1, 0],
  [1, 1],
  [2, 1],
  [3, 1],
  [3, 2],
  [4, 2],
  [5, 2],
  [5, 0],
];

/** Une pierre dans le repère du bord ; `seed` lui donne ses hasards, toujours les mêmes. */
interface Stone {
  left: number;
  right: number;
  top: number;
  bottom: number;
  seed: number;
}

/** Hasard numéro `draw` de la pierre, entre 0 et 1. */
const stoneRandom = (stone: Stone, draw: number) => randomAt(stone.seed, draw, 23);

function tracePolygon(c: CanvasRenderingContext2D, points: Point[]) {
  c.beginPath();
  points.forEach(([x, y]) => c.lineTo(x, y));
  c.closePath();
}

/** Contour d'une pierre : un rectangle aux angles abattus, un peu de travers. */
function stoneOutline(stone: Stone): Point[] {
  const { left, right, top, bottom } = stone,
    wobble = (draw: number) => (stoneRandom(stone, draw) - 0.5) * STONE_WOBBLE;
  return [
    [left + STONE_BEVEL, top + wobble(0)],
    [right - STONE_BEVEL, top + wobble(1)],
    [right + wobble(2), top + STONE_BEVEL],
    [right + wobble(3), bottom - STONE_BEVEL],
    [right - STONE_BEVEL, bottom + wobble(4)],
    [left + STONE_BEVEL, bottom + wobble(5)],
    [left + wobble(6), bottom - STONE_BEVEL],
    [left + wobble(7), top + STONE_BEVEL],
  ];
}

/** Ombre hachurée en bas à droite de la pierre, et rehaut en haut à gauche. */
function shadeStone(c: CanvasRenderingContext2D, look: CartoucheLook, { left, right, top, bottom }: Stone) {
  for (let i = 0; i < SHADE_STROKES; i++) {
    const start: Point = [right - 1 - i * 1.7, bottom],
      end: Point = [right + 1.5 - i * 0.4, bottom - 5 + i * 1.1];
    taperedStroke(c, [start, end], penWidth(0.6), look.ink);
  }
  c.strokeStyle = look.paperLight;
  c.lineWidth = 0.7;
  c.beginPath();
  c.moveTo(left + 1.4, bottom - 2);
  c.lineTo(left + 1.4, top + 1.4);
  c.lineTo(right - 2, top + 1.4);
  c.stroke();
}

/** Fente de quelques pierres, et grains d'encre. */
function wearStone(c: CanvasRenderingContext2D, look: CartoucheLook, stone: Stone) {
  const { left, right, top, bottom } = stone;
  if (stoneRandom(stone, 8) < CRACKED_STONE_SHARE) {
    const x = left + (right - left) * (0.3 + stoneRandom(stone, 9) * 0.3),
      crack: Point[] = [
        [x, top],
        [x + 1.4, top + 2.2],
        [x + 0.6, top + 4],
        [x + 2, top + 5.6],
      ];
    taperedStroke(c, crack, penWidth(0.7), look.ink);
  }
  c.fillStyle = look.ink;
  for (let i = 0; i < STONE_GRAINS; i++) {
    const x = left + 2 + stoneRandom(stone, 10 + 2 * i) * (right - left - 4),
      y = top + 2 + stoneRandom(stone, 11 + 2 * i) * (bottom - top - 4);
    c.fillRect(x, y, 0.5, 0.5);
  }
}

function drawStone(c: CanvasRenderingContext2D, look: CartoucheLook, stone: Stone) {
  c.save();
  tracePolygon(c, stoneOutline(stone));
  c.fillStyle = stoneRandom(stone, 16) < DARK_STONE_SHARE ? DARK_STONE : look.paper;
  c.fill();
  c.clip();
  shadeStone(c, look, stone);
  wearStone(c, look, stone);
  c.restore();
}

/** Les deux rangs de pierres d'un bord, entre les deux coins. */
function drawStoneRows(c: CanvasRenderingContext2D, look: CartoucheLook, side: FrameSide) {
  const end = side.length - STONE_FRAME_WIDTH;
  STONE_ROWS.forEach(([top, bottom], row) => {
    let x = STONE_FRAME_WIDTH;
    for (let i = 0; x < end; i++) {
      const seed = (side.index * 2 + row) * 1000 + i;
      let length = SHORTEST_STONE + randomAt(seed, 17, 23) * STONE_LENGTH_SPREAD;
      if (end - x - length < SHORTEST_LAST_STONE) length = end - x;
      drawStone(c, look, { left: x + HALF_JOINT, right: x + length - HALF_JOINT, top, bottom, seed });
      x += length;
    }
  });
}

/** `count` points répartis sur un cercle autour de l'origine, le premier en haut. */
const pointsAround = (count: number, radius: number): Point[] =>
  Array.from({ length: count }, (_, i) => {
    const angle = (i * 2 * Math.PI) / count;
    return [radius * Math.sin(angle), -radius * Math.cos(angle)];
  });

/** Dé à vingt faces autour de l'origine, éclairé d'en haut à gauche. */
function drawTwentySidedDie(c: CanvasRenderingContext2D, look: CartoucheLook) {
  const outline = pointsAround(6, DIE_RADIUS),
    front = pointsAround(3, DIE_RADIUS * FRONT_FACE_SHARE),
    faces: [Point[], string][] = [
      [outline, look.paperLight],
      [[outline[1], outline[2], front[1]], SHADED_FACE],
      [[outline[2], outline[3], front[1]], look.ink],
      [[outline[3], front[1], front[2]], DARK_FACE],
    ];
  for (const [face, color] of faces) {
    tracePolygon(c, face);
    c.fillStyle = color;
    c.fill();
  }
  c.strokeStyle = look.ink;
  c.lineJoin = 'round';
  c.lineWidth = 1;
  tracePolygon(c, outline);
  c.stroke();
  c.lineWidth = 0.7;
  tracePolygon(c, front);
  for (const [outer, inner] of DIE_EDGES) {
    c.moveTo(...outline[outer]);
    c.lineTo(...front[inner]);
  }
  c.stroke();
}

/** Coin : une pierre carrée qui porte le dé, tenu droit dans les quatre coins de la carte. */
function drawDieCorner(c: CanvasRenderingContext2D, look: CartoucheLook, cornerIndex: number) {
  const size = STONE_FRAME_WIDTH;
  c.fillStyle = look.ink;
  c.fillRect(0, 0, size, size);
  tracePolygon(c, stoneOutline({ left: 1.5, right: size - 0.8, top: 1.5, bottom: size - 0.8, seed: cornerIndex }));
  c.fillStyle = look.paper;
  c.fill();
  c.translate(size / 2 + 0.3, size / 2 + 0.3);
  c.rotate((-cornerIndex * Math.PI) / 2);
  drawTwentySidedDie(c, look);
}

/** Cadre de DnD encre : deux rangs de pierres tout autour de la carte, et un dé à vingt faces à chaque coin. */
export function drawStoneFrame(c: CanvasRenderingContext2D, look: CartoucheLook, width: number, height: number) {
  drawOnEachSide(c, width, height, (side) => {
    c.fillStyle = look.ink;
    c.fillRect(0, 0, side.length, STONE_FRAME_WIDTH);
  });
  drawOnEachSide(c, width, height, (side) => drawStoneRows(c, look, side));
  drawInEachCorner(c, width, height, (cornerIndex) => drawDieCorner(c, look, cornerIndex));
}
