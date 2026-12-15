/**
 * fords
 * Les trois gués de la carte du monde, dessinés une fois pour toutes. Le chemin passe de gauche à droite,
 * la rivière coule de haut en bas :
 *  - les pierres de gué : larges pierres plates posées en travers, l'eau se ride en aval ;
 *  - le haut-fond : banc de gravier clair semé de galets, balisé d'une perche à chaque rive ;
 *  - la chaussée : dalles de pierre sur deux rangs, que l'eau recouvre à peine.
 */
import { createVariantRandom, randomBetween, type VariantRandom } from '../grass/grass-brush.js';
import { drawHatches, fillEllipse, fillFace, penOutline, penStroke, type Point } from './countryside-brush.js';
import type { CountrysideTones } from './countryside-tones.js';

/** Épaisseur du contour, et des rides de l'eau. */
const OUTLINE_WIDTH = 0.32;
const RIPPLE_WIDTH = 0.28;
/** Points du contour d'une pierre plate. */
const STONE_OUTLINE_POINTS = 9;
/** Graine figée de chaque gué. */
const STEPPING_STONES_SEED = 9101;
const SHALLOWS_SEED = 9202;
const CAUSEWAY_SEED = 9303;
/** Pierres de gué : centre x, décalage y et demi-largeur. */
const STEPPING_STONES: [number, number, number][] = [
  [-6.4, 0.3, 1.3],
  [-3.9, -0.4, 1.5],
  [-1.3, 0.2, 1.4],
  [1.3, -0.3, 1.55],
  [3.9, 0.35, 1.35],
  [6.3, -0.2, 1.25],
];

/** Couleur des rides de l'eau : claire sur l'eau peinte, à l'encre sur le parchemin. */
const rippleColor = (tones: CountrysideTones) => (tones.mode === 'ink' || tones.mode === 'mono' ? tones.hatch : tones.water[0]);

/** Contour irrégulier d'une pierre plate vue de dessus, un peu aplatie. */
function flatStoneOutline(random: VariantRandom, x: number, y: number, halfWidth: number): Point[] {
  const points: Point[] = [];
  for (let i = 0; i < STONE_OUTLINE_POINTS; i++) {
    const angle = (i / STONE_OUTLINE_POINTS) * Math.PI * 2,
      bulge = randomBetween(random, 0.82, 1.08);
    points.push([x + Math.cos(angle) * halfWidth * bulge, y + Math.sin(angle) * halfWidth * 0.62 * bulge]);
  }
  return points;
}

/** Une pierre dans l'eau : son ombre dans l'eau, l'aplat, le bas à l'ombre, le rehaut et le contour. */
function drawWetStone(c: CanvasRenderingContext2D, tones: CountrysideTones, outline: Point[], x: number, y: number, halfWidth: number) {
  fillFace(c, tones, outline.map(([pointX, pointY]) => [pointX + 0.4, pointY + 0.5] as Point), tones.water[2]);
  fillFace(c, tones, outline, tones.stone[1]);
  c.save();
  c.beginPath();
  outline.forEach(([pointX, pointY], i) => (i ? c.lineTo(pointX, pointY) : c.moveTo(pointX, pointY)));
  c.clip();
  fillEllipse(c, x + halfWidth * 0.45, y + halfWidth * 0.4, halfWidth * 0.95, halfWidth * 0.5, tones.stone[2]);
  c.restore();
  penStroke(c, [x - halfWidth * 0.6, y - halfWidth * 0.25], [x + halfWidth * 0.1, y - halfWidth * 0.45], 0.35, tones.stone[0]);
  penOutline(c, tones, outline, OUTLINE_WIDTH);
}

/** Petites rides en aval d'un obstacle, en chevron qui s'ouvre vers le bas. */
function drawWake(c: CanvasRenderingContext2D, tones: CountrysideTones, x: number, y: number, halfWidth: number) {
  const color = rippleColor(tones);
  for (let i = 0; i < 2; i++) {
    const down = y + halfWidth * 0.75 + i * 0.9,
      spread = halfWidth * (0.8 + i * 0.35);
    penStroke(c, [x - spread, down + 0.6], [x, down], RIPPLE_WIDTH, color, 0.12);
    penStroke(c, [x, down], [x + spread, down + 0.6], RIPPLE_WIDTH, color, 0.12);
  }
}

/** Les pierres de gué. */
function drawSteppingStones(c: CanvasRenderingContext2D, tones: CountrysideTones) {
  const random = createVariantRandom(STEPPING_STONES_SEED);
  for (const [x, y, halfWidth] of STEPPING_STONES) drawWake(c, tones, x, y, halfWidth);
  for (const [x, y, halfWidth] of STEPPING_STONES)
    drawWetStone(c, tones, flatStoneOutline(random, x, y, halfWidth), x, y, halfWidth);
}

/** Perche de balisage plantée au bord de l'eau, avec son reflet. */
function drawMarkerPole(c: CanvasRenderingContext2D, tones: CountrysideTones, x: number, y: number) {
  penStroke(c, [x + 0.15, y + 0.6], [x + 0.3, y + 2.2], 0.3, rippleColor(tones), 0.05);
  penStroke(c, [x, y + 0.4], [x - 0.15, y - 4.2], 0.55, tones.beam, 0.02);
  penStroke(c, [x - 0.15, y - 4.2], [x + 1.4, y - 3.6], 0.4, tones.tile[1], 0.1);
}

/** Le haut-fond. */
function drawShallows(c: CanvasRenderingContext2D, tones: CountrysideTones) {
  const random = createVariantRandom(SHALLOWS_SEED),
    bar: Point[] = [[-8, 0.6], [-5, -1.6], [0, -2], [5, -1.5], [8, -0.6], [5.5, 1.7], [0, 2.1], [-5.5, 1.8]];
  fillFace(c, tones, bar, tones.wheat[0]);
  fillFace(c, tones, bar.map(([x, y]) => [x * 0.94 + 0.3, y * 0.4 + 1] as Point), tones.wheat[1]);
  for (let i = 0; i < 16; i++) {
    const x = randomBetween(random, -6.8, 6.8),
      y = randomBetween(random, -1.2, 1.2) * (1 - Math.abs(x) / 9),
      radius = randomBetween(random, 0.3, 0.6);
    fillEllipse(c, x + 0.15, y + 0.15, radius, radius * 0.7, tones.stone[2]);
    fillEllipse(c, x, y, radius, radius * 0.7, i % 3 ? tones.stone[1] : tones.stone[0]);
  }
  const ripples: number[][] = [];
  for (let x = -6; x <= 6; x += 2.4) ripples.push([x - 0.8, 2.6, x + 0.8, 2.9], [x + 0.4, -2.6, x + 1.6, -2.4]);
  drawHatches(c, ripples, RIPPLE_WIDTH, rippleColor(tones));
  penOutline(c, tones, bar, OUTLINE_WIDTH * 0.6);
  drawMarkerPole(c, tones, -8.4, 0.4);
  drawMarkerPole(c, tones, 8.6, -0.2);
}

/** La chaussée. */
function drawCauseway(c: CanvasRenderingContext2D, tones: CountrysideTones) {
  const random = createVariantRandom(CAUSEWAY_SEED);
  for (let row = 0; row < 2; row++)
    for (let x = -7.5 + row * 0.9; x < 7; x += 2.1) {
      const slabWidth = randomBetween(random, 1.6, 1.95),
        top = -1.5 + row * 1.6 + randomBetween(random, -0.1, 0.1),
        slab: Point[] = [
          [x, top],
          [x + slabWidth, top + 0.1],
          [x + slabWidth - 0.1, top + 1.4],
          [x + 0.1, top + 1.35],
        ];
      fillFace(c, tones, slab.map(([pointX, pointY]) => [pointX + 0.3, pointY + 0.4] as Point), tones.water[2]);
      fillFace(c, tones, slab, row ? tones.stone[2] : tones.stone[1]);
      penStroke(c, [x + 0.2, top + 0.3], [x + slabWidth * 0.7, top + 0.25], 0.3, tones.stone[0]);
      penOutline(c, tones, slab, OUTLINE_WIDTH * 0.8);
    }
  // l'eau passe par-dessus les dalles : rides en travers, et sillage en aval
  const ripples: number[][] = [];
  for (let x = -6; x <= 6; x += 3) ripples.push([x - 0.6, -0.6, x + 0.5, -0.4], [x + 0.8, 1, x + 1.8, 1.2], [x - 1, 2.6, x + 1, 2.9]);
  drawHatches(c, ripples, RIPPLE_WIDTH, rippleColor(tones));
}

/** Les trois gués, dans l'ordre de la planche. */
export const FORD_VARIANTS = [drawSteppingStones, drawShallows, drawCauseway];
