/**
 * stonework
 * La pierre des puits et des fontaines : couronne de blocs taillés, et rochers.
 */
import { type Point, shiftTone } from '../city-houses/house-pen.js';
import type { SacredPen } from '../sacred-buildings/sacred-pen.js';
import { roughRound } from '../trade-houses/hand-shapes.js';
import { drawVolume, smoothClosed } from './shape-tools.js';

/** Écart de teinte entre les pierres d'une couronne. */
const DARKEST_BLOCK = -0.14;
const LIGHTEST_BLOCK = 0.26;
/** Part des pierres qui ont un reflet, et une fente. */
const GLINT_SHARE = 0.6;
const CRACK_SHARE = 0.35;
const STONE_GLINT = 'rgba(255,250,234,.55)';

const between = (from: Point, to: Point, share: number): Point => [
  from[0] + (to[0] - from[0]) * share,
  from[1] + (to[1] - from[1]) * share,
];

/**
 * Couronne de pierres entre deux contours qui ont autant de points l'un que l'autre ; chaque pierre prend
 * `pointsPerBlock` côtés.
 */
export function drawStoneRing(pen: SacredPen, outer: Point[], inner: Point[], pointsPerBlock = 1) {
  const count = outer.length;
  pen.fill(outer, pen.look.stone);
  for (let start = 0; start < count; start += pointsPerBlock) {
    const ranks = Array.from({ length: pointsPerBlock + 1 }, (_, i) => (start + i) % count);
    drawBlock(
      pen,
      ranks.map((rank) => outer[rank]),
      ranks.map((rank) => inner[rank]),
    );
  }
  const xs = outer.map(([x]) => x),
    ys = outer.map(([, y]) => y),
    [left, right, top, bottom] = [Math.min(...xs), Math.max(...xs), Math.min(...ys), Math.max(...ys)];
  pen.shadeAcross(outer, (left + right) / 2, (top + bottom) / 2, right - left, bottom - top, 0.8);
  pen.outline(outer, pen.look.outlineWidth * 0.8);
}

/** Une pierre de la couronne, son joint, son reflet et sa fente. */
function drawBlock(pen: SacredPen, outerSide: Point[], innerSide: Point[]) {
  pen.fill(
    [...outerSide, ...[...innerSide].reverse()],
    shiftTone(pen.look.stone, pen.random(DARKEST_BLOCK, LIGHTEST_BLOCK)),
  );
  pen.detail(outerSide[0], innerSide[0], 1.5, 0.85, 0.03);
  /** Point de la pierre : part de sa longueur, puis de sa profondeur depuis le dehors. */
  const inBlock = (along: number, depth: number): Point =>
    between(
      between(outerSide[0], innerSide[0], depth),
      between(outerSide[outerSide.length - 1], innerSide[innerSide.length - 1], depth),
      along,
    );
  if (pen.chance(GLINT_SHARE))
    pen.stroke(inBlock(0.2, 0.28), inBlock(pen.random(0.45, 0.75), 0.28), 0.17, STONE_GLINT, 0.05);
  if (pen.chance(CRACK_SHARE)) pen.detail(inBlock(0.4, 0.6), inBlock(0.65, 0.65), 0.8, 0.6, 0.2);
}

/** Un rocher arrondi ; `lightness` l'éclaircit ou le fonce. */
export function drawBoulder(pen: SacredPen, x: number, y: number, radiusX: number, radiusY: number, lightness = 0) {
  const { stone } = pen.look,
    [lightX, lightY] = pen.light;
  drawVolume(pen, smoothClosed(roughRound(pen, x, y, radiusX, radiusY, 9, 0.13), 3), shiftTone(stone, lightness), {
    outline: 0.55,
    details() {
      const litFace = roughRound(
        pen,
        x + lightX * radiusX * 0.3,
        y + lightY * radiusY * 0.3,
        radiusX * 0.6,
        radiusY * 0.5,
        8,
        0.12,
      );
      pen.fill(litFace, shiftTone(stone, lightness + 0.25));
      pen.detail([x - radiusX * 0.1, y - radiusY * 0.4], [x + radiusX * 0.35, y + radiusY * 0.5], 1, 0.7, 0.2);
      pen.detail([x + radiusX * 0.1, y], [x - radiusX * 0.4, y + radiusY * 0.45], 1, 0.6, 0.2);
    },
  });
}
