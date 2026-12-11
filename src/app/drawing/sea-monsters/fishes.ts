/**
 * fishes
 * Les poissons gravés : la dorade (front haut, longue nageoire sur tout le dos, queue fourchue), les
 * poissons volants qui filent au ras de l'eau, ailes ouvertes, et le banc de petits poissons.
 * Dessins tournés vers la droite, la ligne d'eau en y = 8, environ 70 unités de large.
 */
import { Point, thinLine } from '../sea-waves/wave-brush.js';
import type { WaveTones } from '../sea-waves/wave-tones.js';
import { drawEye, drawFin, drawScales, engraveShape } from './engraving-brush.js';
import { drawSwirlingWater } from './engraved-water.js';

/** Ligne d'eau des dessins. */
const WATERLINE = 8;

/** Corps d'un petit poisson, long d'environ 13 unités, museau à droite. */
const SMALL_FISH_BODY: Point[] = [
  [-6, 0],
  [-3, -1.8],
  [2, -2.1],
  [5.5, -1.1],
  [7, 0.2],
  [5, 1.6],
  [0, 2.1],
  [-4, 1.4],
];
const SMALL_FISH_TAIL: Point[] = [
  [-5.5, 0],
  [-9.8, -3.2],
  [-8.4, 0],
  [-9.8, 3.2],
];
const SMALL_FISH_BELLY: Point[] = [
  [-8, 3.2],
  [0, 3.8],
  [8, 2.4],
];

/** Un petit poisson gravé, en (x, y), penché de `angle`, avec des ailes si c'est un poisson volant. */
function drawSmallFish(c: CanvasRenderingContext2D, tones: WaveTones, x: number, y: number, angle: number, size: number, winged: boolean) {
  c.save();
  c.translate(x, y);
  c.rotate(angle);
  c.scale(size, size);
  if (winged) drawFin(c, [0.5, -1], [[-6, -3.5], [-6.5, -5.5], [-5, -7], [-2.5, -7.5]], tones);
  engraveShape(c, SMALL_FISH_TAIL, tones, 0.45, { guide: [[-10, -3], [-8, 0], [-10, 3]], step: [0.7, 0], count: 3 });
  engraveShape(c, SMALL_FISH_BODY, tones, 0.55, { guide: SMALL_FISH_BELLY, step: [0, -0.65], count: 4 });
  thinLine(c, [[-5, -0.2], [0, 0.1], [4.5, -0.3]], 0.25, tones.ink);
  thinLine(c, [[3.2, -1.6], [2.6, 0], [3.2, 1.4]], 0.3, tones.ink);
  if (winged) drawFin(c, [1.5, 0], [[-8, 1], [-9.5, -1.5], [-9, -4], [-7, -6], [-4, -6.5]], tones);
  c.fillStyle = tones.ink;
  c.beginPath();
  c.arc(5, -0.5, 0.5, 0, Math.PI * 2);
  c.fill();
  c.restore();
}

/** Les poissons volants : position, penchant et taille de chacun. */
const FLYING_FISH: [number, number, number, number][] = [
  [-20, -2, -0.22, 1.35],
  [-6, -12, -0.3, 1.5],
  [8, -3, -0.18, 1.3],
  [21, -13, -0.32, 1.45],
];

/** Quatre poissons volants qui filent en vol au-dessus de l'eau. */
export function drawFlyingFish(c: CanvasRenderingContext2D, tones: WaveTones) {
  for (const [x, y, angle, size] of FLYING_FISH) drawSmallFish(c, tones, x, y, angle, size, true);
}

/** Le banc : position et taille de chaque poisson, tous dans le même sens. */
const SCHOOL: [number, number, number][] = [
  [-24, -4, 0.9],
  [-12, -9, 1],
  [-14, 2, 0.95],
  [0, -4, 1.05],
  [2, 6, 0.9],
  [12, -11, 0.95],
  [14, 0, 1],
  [26, -5, 0.9],
  [-2, -14, 0.85],
];

/** Un banc de petits poissons qui nagent ensemble. */
export function drawSchoolOfFish(c: CanvasRenderingContext2D, tones: WaveTones) {
  SCHOOL.forEach(([x, y, size], i) => drawSmallFish(c, tones, x, y, (i % 3) * 0.06 - 0.06, size, false));
}

/** Corps de la dorade, de la base de la queue jusqu'à la bouche. */
const DORADO_BODY: Point[] = [
  [-20, 0],
  [-10, -3.8],
  [2, -6],
  [13, -8],
  [19.5, -8.2],
  [23.5, -5],
  [25, -0.5],
  [22.5, 2.8],
  [12, 4.2],
  [0, 3.8],
  [-12, 2],
];
/** Longue nageoire du dos, du front jusqu'à la queue. */
const DORADO_DORSAL: Point[] = [
  [18.5, -8],
  [16, -12],
  [6, -11.5],
  [-4, -9],
  [-13, -5.8],
  [-16, -2.4],
  [-8, -3.9],
  [4, -6.4],
];
const DORADO_TAIL: Point[] = [
  [-19, 0],
  [-31, -9],
  [-26, 0],
  [-31, 9],
];
const DORADO_BELLY: Point[] = [
  [-22, 4],
  [0, 6],
  [26, 3],
];

/** La dorade qui file au ras de l'eau, nageoire du dos dressée. */
export function drawDorado(c: CanvasRenderingContext2D, tones: WaveTones) {
  drawSwirlingWater(c, tones, 24, WATERLINE + 2);
  c.save();
  c.rotate(-0.08);
  engraveShape(c, DORADO_DORSAL, tones, 0.6, { guide: [[16, -14], [17, -6]], step: [-1.1, 0.3], count: 30 });
  engraveShape(c, DORADO_TAIL, tones, 0.7, { guide: [[-32, -9], [-26, 0], [-32, 9]], step: [0.9, 0], count: 6 });
  engraveShape(c, DORADO_BODY, tones, 1, { guide: DORADO_BELLY, step: [0, -0.9], count: 6 });
  drawScales(c, DORADO_BODY, [-18, -6], 22, 6, 2, tones.hatch);
  thinLine(c, [[-18, 0], [0, -0.6], [18, -1.5]], 0.4, tones.ink);
  // Ouïe en arc, derrière l'œil.
  thinLine(c, [[17, -6], [15.5, -2], [17, 2.5]], 0.6, tones.ink);
  drawFin(c, [12, 2], [[6, 7], [8, 7.5], [10, 7]], tones);
  drawEye(c, 20.5, -3.5, 1.1, tones);
  thinLine(c, [[25, -0.3], [22.5, 0.6]], 0.5, tones.ink);
  c.restore();
}
