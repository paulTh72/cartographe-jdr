/**
 * lighthouse-ground
 * Le pied des phares : le récif et son écume pour les phares de mer, la butte d'herbe et le muret pour les phares
 * terrestres.
 */
import {
  drawHatches,
  fillEllipse,
  fillFace,
  insidePolygon,
  penOutline,
  penStroke,
  type Point,
} from '../countryside/countryside-brush.js';
import { randomBetween, type VariantRandom } from '../grass/grass-brush.js';
import { fillClosedCurve } from '../sea-waves/wave-brush.js';
import { fillPolygonFlat, HATCH_WIDTH, inkCurve, OUTLINE_WIDTH, type LighthouseTones } from './lighthouse-brush.js';

/** Un rocher du récif : contour, et l'arête d'où part sa face à l'ombre. */
export interface RockShape {
  outline: Point[];
  ridge: Point[];
}

/** Rocher anguleux : aplat, face droite à l'ombre, hachures qui descendent, arête et contour. */
export function drawRock(c: CanvasRenderingContext2D, tones: LighthouseTones, rock: RockShape) {
  const { outline, ridge } = rock,
    right = Math.max(...outline.map(([x]) => x)),
    left = Math.min(...outline.map(([x]) => x)),
    bottom = Math.max(...outline.map(([, y]) => y)),
    top = Math.min(...outline.map(([, y]) => y));
  fillFace(c, tones, outline, tones.rock[1]);
  insidePolygon(c, outline, () => {
    fillPolygonFlat(c, [...ridge, [right + 1, bottom + 1], [right + 1, top - 1]], tones.rock[2]);
    penStroke(c, [left + 0.8, bottom - 1.2], [ridge[0][0] - 0.8, top + 0.7], 0.7, tones.rock[0]);
    const hatches: number[][] = [];
    for (let x = left + 0.8; x < right; x += 0.85) hatches.push([x, top + (x % 1.7) + 0.6, x + 0.7, bottom - 0.4]);
    drawHatches(c, hatches, HATCH_WIDTH, tones.hatch);
  });
  inkCurve(c, ridge, HATCH_WIDTH * 1.3, tones.ink);
  penOutline(c, tones, outline, OUTLINE_WIDTH);
}

/** Écume autour du pied : une nappe festonnée, son bord bas à la plume et des rides au large. */
export function drawSurf(c: CanvasRenderingContext2D, tones: LighthouseTones, x: number, y: number, halfWidth: number) {
  const scallops = 9,
    front: Point[] = [];
  for (let i = 0; i <= scallops * 2; i++) {
    const side = -1 + i / scallops,
      depth = Math.sqrt(Math.max(0, 1 - side * side)) * halfWidth * 0.2;
    front.push([x + side * halfWidth, y + depth + (i % 2 ? 0.55 : 0)]);
  }
  c.globalAlpha = 0.9;
  fillClosedCurve(c, [...front, [x + halfWidth * 0.6, y - 1.4], [x - halfWidth * 0.6, y - 1.4], front[0]], tones.foam);
  c.globalAlpha = 1;
  for (let i = 0; i < scallops; i++) inkCurve(c, front.slice(i * 2, i * 2 + 3), 0.32, tones.foamEdge);
  for (const [side, drop, length] of [
    [-0.95, 2.6, 3.4],
    [-0.2, 3.7, 4.2],
    [0.62, 3, 3.6],
    [1.05, 1.3, 2.4],
    [-1.25, 0.8, 2.2],
  ])
    drawRipple(c, tones, x + side * halfWidth, y + drop, length);
}

/** Une ride de l'eau, en accolade. */
function drawRipple(c: CanvasRenderingContext2D, tones: LighthouseTones, x: number, y: number, length: number) {
  const points: Point[] = [
    [x - length / 2, y],
    [x - length / 4, y - 0.4],
    [x, y],
    [x + length / 4, y - 0.4],
    [x + length / 2, y],
  ];
  inkCurve(c, points, 0.3, tones.foamEdge);
}

/** Gerbe d'écume qui monte contre la tour : langues claires cernées, gouttes au-dessus. */
export function drawSplash(
  c: CanvasRenderingContext2D,
  tones: LighthouseTones,
  x: number,
  y: number,
  size: number,
  direction: 1 | -1,
) {
  const shape: Point[] = [
    [-1.6, 0.4],
    [-1.9, -1.4],
    [-1.3, -1.1],
    [-1.2, -3.1],
    [-0.5, -2.1],
    [0.1, -4.3],
    [0.5, -2.3],
    [1.2, -2.7],
    [1.3, 0.4],
  ];
  const splash = shape.map(([dx, dy]): Point => [x + dx * size * direction, y + dy * size]);
  fillClosedCurve(c, [...splash, splash[0]], tones.foam);
  inkCurve(c, splash, 0.32, tones.foamEdge);
  inkCurve(
    c,
    [
      [-0.7, -0.2],
      [-0.6, -1.2],
      [-0.1, -2.4],
    ].map(([dx, dy]): Point => [x + dx * size * direction, y + dy * size]),
    0.25,
    tones.foamEdge,
  );
  for (const [dx, dy] of [
    [-1.4, -4],
    [0.7, -5],
    [1.5, -3.8],
    [-0.4, -5.3],
  ])
    fillEllipse(c, x + dx * size * direction, y + dy * size, 0.24, 0.28, tones.foam);
}

/** Butte d'herbe : aplat, versant droit plus sombre, brins le long de la crête et hachures de pente. */
export function drawGrassyMound(
  c: CanvasRenderingContext2D,
  tones: LighthouseTones,
  random: VariantRandom,
  x: number,
  y: number,
  halfWidth: number,
  height: number,
) {
  const crest: Point[] = [
    [-1, 0],
    [-0.72, -0.55],
    [-0.35, -0.95],
    [0.3, -1],
    [0.7, -0.6],
    [1, 0],
  ].map(([dx, dy]) => [x + dx * halfWidth, y + dy * height]);
  const mound: Point[] = [...crest, [x + halfWidth * 0.5, y + 0.9], [x - halfWidth * 0.5, y + 0.9], crest[0]];
  fillClosedCurve(c, mound, tones.meadow[1]);
  c.globalAlpha = 0.6;
  fillClosedCurve(
    c,
    [crest[3], crest[4], crest[5], [x + halfWidth * 0.5, y + 0.9], [x + halfWidth * 0.25, y], crest[3]],
    tones.meadow[2],
  );
  c.globalAlpha = 1;
  const blades: number[][] = [];
  for (let i = 0; i < 26; i++) {
    const side = randomBetween(random, -0.88, 0.88),
      bladeY = y + 0.5 - random() * height * (1 - Math.abs(side)) * 0.8,
      bladeX = x + side * halfWidth;
    blades.push([bladeX, bladeY, bladeX + randomBetween(random, -0.3, 0.6), bladeY - randomBetween(random, 0.7, 1.3)]);
  }
  drawHatches(c, blades, HATCH_WIDTH * 1.1, tones.mode === 'wash' || tones.mode === 'atlas' ? '#58713a' : tones.hatch);
  inkCurve(c, crest, OUTLINE_WIDTH * 0.8, tones.hatch);
}

/** Muret de pierres sèches entre deux points : chaque pierre a son aplat, son contour et son rehaut. */
export function drawDryWall(
  c: CanvasRenderingContext2D,
  tones: LighthouseTones,
  random: VariantRandom,
  from: Point,
  to: Point,
) {
  const length = Math.hypot(to[0] - from[0], to[1] - from[1]),
    count = Math.round(length / 1.2);
  for (let row = 0; row < 2; row++)
    for (let i = 0; i < count - row; i++) {
      const t = (i + 0.5 + row * 0.5) / count,
        x = from[0] + (to[0] - from[0]) * t,
        y = from[1] + (to[1] - from[1]) * t - row * 0.8,
        radiusX = randomBetween(random, 0.55, 0.72);
      fillEllipse(c, x, y, radiusX + 0.16, 0.6, tones.ink);
      fillEllipse(c, x, y, radiusX, 0.45, tones.stone[row ? 1 : 2]);
      fillEllipse(c, x - 0.15, y - 0.14, radiusX * 0.5, 0.16, tones.stone[0]);
    }
}
