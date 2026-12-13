/**
 * tundra-stones
 * Les cailloux de la toundra : un galet ombré à droite, hachuré, cerné d'un trait effilé et taché de lichens.
 * Sert aux « pierres à lichens » et à la pierre prise dans un amas de neige.
 */
import { TAU } from '../../core/constants.js';
import { VariantRandom, drawBlade, drawGroundShadow, randomBetween } from '../grass/grass-brush.js';
import type { TundraTones } from './tundra-tones.js';

/** Points du contour d'un galet, de gauche à droite par le dessus. */
const STONE_OUTLINE_POINTS = 7;
/** Hachures sur le versant à l'ombre, et taches de lichen. */
const STONE_HATCHES = 4;
const LICHEN_SPOTS = 5;
/** Brins d'herbe au pied des pierres. */
const BLADES_AT_STONE_FOOT = 5;
/** Part des groupes de pierres qui ont un troisième petit caillou. */
const THIRD_STONE_SHARE = 0.6;

type Point = [number, number];

/** Le dessus d'un galet irrégulier de demi-largeur `width` et de hauteur `height`, posé à plat en (x, y). */
function stoneOutline(random: VariantRandom, x: number, y: number, width: number, height: number): Point[] {
  const points: Point[] = [];
  for (let i = 0; i < STONE_OUTLINE_POINTS; i++) {
    const angle = Math.PI + (i / (STONE_OUTLINE_POINTS - 1)) * Math.PI,
      bulge = randomBetween(random, 0.82, 1.08);
    points.push([x + Math.cos(angle) * width * bulge, y + Math.sin(angle) * height * bulge]);
  }
  return points;
}

/** Trace la forme du galet : son dessus arrondi et un dessous à peine bombé. */
function traceStone(c: CanvasRenderingContext2D, outline: Point[], x: number, y: number, width: number) {
  const last = outline[outline.length - 1];
  c.beginPath();
  c.moveTo(outline[0][0], y);
  for (let i = 0; i < outline.length - 1; i++) {
    const [fromX, fromY] = outline[i],
      [toX, toY] = outline[i + 1];
    c.quadraticCurveTo(fromX, fromY, (fromX + toX) / 2, (fromY + toY) / 2);
  }
  c.lineTo(last[0], y);
  c.quadraticCurveTo(x, y + width * 0.1, outline[0][0], y);
  c.closePath();
}

/** Intérieur du galet : croissant d'ombre à droite, hachures qui suivent le bord, rehaut, lichens. */
function paintStoneInside(c: CanvasRenderingContext2D, random: VariantRandom, stone: number[], tones: TundraTones) {
  const [x, y, width, height] = stone;
  c.fillStyle = tones.rockDark;
  c.beginPath();
  c.ellipse(x + width * 0.95, y + height * 0.1, width * 0.62, height, 0, 0, TAU);
  c.fill();
  c.strokeStyle = tones.hatch;
  c.lineCap = 'round';
  for (let i = 0; i < STONE_HATCHES; i++) {
    const ring = 0.6 + i * 0.1;
    c.lineWidth = 0.08 + i * 0.02;
    c.beginPath();
    c.ellipse(x - width * 0.1, y, width * ring, height * ring, 0, -0.85 + i * 0.1, -0.2);
    c.stroke();
  }
  c.fillStyle = tones.rockLight;
  c.globalAlpha = 0.9;
  c.beginPath();
  c.ellipse(x - width * 0.32, y - height * 0.66, width * 0.3, height * 0.14, -0.3, 0, TAU);
  c.fill();
  c.globalAlpha = 0.8;
  for (let i = 0; i < LICHEN_SPOTS; i++) {
    c.fillStyle = tones.lichens[Math.floor(random() * tones.lichens.length)];
    const spotX = x + randomBetween(random, -width * 0.7, width * 0.2),
      spotY = y - randomBetween(random, height * 0.1, height * 0.6);
    c.beginPath();
    c.ellipse(
      spotX,
      spotY,
      randomBetween(random, 0.18, 0.34),
      randomBetween(random, 0.12, 0.22),
      randomBetween(random, 0, 3),
      0,
      TAU,
    );
    c.fill();
  }
  c.globalAlpha = 1;
}

/** Contour à la plume : fin sur le dessus à gauche, de plus en plus épais vers la droite, puis le dessous. */
function inkStoneOutline(c: CanvasRenderingContext2D, outline: Point[], stone: number[], tones: TundraTones) {
  const [x, y, width, height] = stone,
    last = outline.length - 1;
  c.strokeStyle = tones.rockInk;
  c.lineCap = 'round';
  for (let i = 0; i < last; i++) {
    c.lineWidth = (0.08 + (i / last) * 0.24) * Math.min(1, 0.5 + width * 0.2);
    const fromX = i ? (outline[i][0] + outline[i - 1][0]) / 2 : outline[0][0],
      fromY = i ? (outline[i][1] + outline[i - 1][1]) / 2 : y;
    c.beginPath();
    c.moveTo(fromX, fromY);
    c.quadraticCurveTo(
      outline[i][0],
      outline[i][1],
      (outline[i][0] + outline[i + 1][0]) / 2,
      (outline[i][1] + outline[i + 1][1]) / 2,
    );
    c.stroke();
  }
  const rightX = outline[last][0];
  c.lineWidth = 0.14 + width * 0.08;
  c.beginPath();
  c.moveTo(rightX, y - height * 0.15);
  c.quadraticCurveTo(rightX, y, x + width * 0.45, y + width * 0.035);
  c.quadraticCurveTo(x, y + width * 0.05, x - width * 0.35, y + width * 0.035);
  c.stroke();
}

/** Dessine un caillou de demi-largeur `width` et de hauteur `height`, posé en (x, y). */
export function drawStone(
  c: CanvasRenderingContext2D,
  random: VariantRandom,
  x: number,
  y: number,
  width: number,
  height: number,
  tones: TundraTones,
) {
  const outline = stoneOutline(random, x, y, width, height),
    stone = [x, y, width, height];
  traceStone(c, outline, x, y, width);
  c.fillStyle = tones.rockMid;
  c.fill();
  c.save();
  traceStone(c, outline, x, y, width);
  c.clip();
  paintStoneInside(c, random, stone, tones);
  c.restore();
  inkStoneOutline(c, outline, stone, tones);
}

/** Pierres à lichens : un gros caillou, un ou deux petits, quelques brins au pied. */
export function drawLichenStones(
  c: CanvasRenderingContext2D,
  random: VariantRandom,
  x: number,
  y: number,
  tones: TundraTones,
) {
  drawGroundShadow(c, x + 0.6, y + 0.2, 3.6, tones);
  const stones = [
    [x - 2.7, y + 0.5, randomBetween(random, 1.2, 1.5), randomBetween(random, 1.1, 1.4)],
    [x + 0.3, y, randomBetween(random, 2.2, 2.7), randomBetween(random, 2.4, 3.0)],
  ];
  if (random() < THIRD_STONE_SHARE)
    stones.push([x + 3.3, y + 0.6, randomBetween(random, 0.8, 1.1), randomBetween(random, 0.8, 1.0)]);
  for (const [stoneX, stoneY, width, height] of stones) drawStone(c, random, stoneX, stoneY, width, height, tones);
  for (let i = 0; i < BLADES_AT_STONE_FOOT; i++) {
    const bladeX = x + randomBetween(random, -3.5, 3.8),
      bladeLength = randomBetween(random, 1.4, 2.4),
      lean = randomBetween(random, -0.5, 0.5),
      bend = randomBetween(random, -0.4, 0.4);
    drawBlade(c, bladeX, y + 0.6, bladeLength, lean, bend, 0.18, i % 2 ? tones.dark : tones.mid);
  }
}
