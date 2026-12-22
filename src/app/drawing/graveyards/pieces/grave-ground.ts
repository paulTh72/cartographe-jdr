/**
 * grave-ground
 * Le sol d'un cimetière : pelouse, allées de gravier, touffes d'herbe, fleurs déposées et pierres éboulées.
 */
import { type Point, shiftTone } from '../../city-houses/house-pen.js';
import type { SacredPen } from '../../sacred-buildings/sacred-pen.js';
import { roughRound } from '../../trade-houses/hand-shapes.js';
import type { TradeHouseScene } from '../../trade-houses/trade-house-scene.js';

/** Brins d'une touffe : leur écart à son milieu. */
const TUFT_BLADES = [-0.4, -0.12, 0.15, 0.45];
/** Taches de la pelouse (une sur deux plus claire) et petits brins isolés. */
const LAWN_PATCHES = 26;
const LAWN_BLADES = 60;
/** Part du bord d'une allée qui est tracée : ailleurs, l'herbe le cache. */
const PATH_EDGE_SHARE = 0.72;

/** Couleur des brins d'herbe ; dans un style gris, c'est l'encre qui les dessine. */
export const bladeColor = ({ look }: SacredPen, darkening: number, greyInk: string): string =>
  look.isGrey ? greyInk : shiftTone(look.leaf, -darkening);

/** Une touffe d'herbe au pied d'une pierre. */
export function drawTuft(pen: SacredPen, x: number, y: number, size: number) {
  const color = bladeColor(pen, 0.38, pen.ink(0.75));
  for (const lean of TUFT_BLADES)
    pen.stroke(
      [x + lean * 0.5 * size, y + 0.25 * size],
      [x + lean * 1.7 * size, y - (0.75 - 0.4 * Math.abs(lean)) * size],
      0.19 * size,
      color,
      0.2,
    );
}

/** Ajoute la pelouse de l'enclos, avec ses taches claires et foncées. */
export function addLawn(scene: TradeHouseScene, outline: Point[]) {
  const { pen } = scene,
    { grass } = scene.look.graveyard;
  scene.addDetail(() => {
    pen.fill(outline, grass);
    pen.inside(outline, () => {
      for (let i = 0; i < LAWN_PATCHES; i++) {
        const [x, y] = [pen.random(-11, 11), pen.random(-9, 9)],
          patch = roughRound(pen, x, y, pen.random(0.8, 2.6), pen.random(0.5, 1.5), 12, 0.18);
        pen.fill(patch, shiftTone(grass, i % 2 ? 0.13 : -0.09));
      }
      for (let i = 0; i < LAWN_BLADES; i++) {
        const [x, y] = [pen.random(-10, 10), pen.random(-8.5, 8.5)],
          tip: Point = [x + pen.random(-0.25, 0.25), y - pen.random(0.3, 0.6)];
        pen.stroke([x, y], tip, 0.15, bladeColor(pen, 0.25, pen.ink(0.4)), 0.15);
      }
    });
  });
}

/** Le contour d'une allée de largeur irrégulière : un bord, puis l'autre en revenant. */
function pathOutline(pen: SacredPen, points: Point[], width: number): Point[] {
  const left: Point[] = [],
    right: Point[] = [];
  points.forEach(([x, y], i) => {
    const before = points[Math.max(0, i - 1)],
      after = points[Math.min(points.length - 1, i + 1)],
      [dx, dy] = [after[0] - before[0], after[1] - before[1]],
      length = Math.hypot(dx, dy),
      leftReach = ((width / 2) * pen.random(0.86, 1.12)) / length,
      rightReach = ((width / 2) * pen.random(0.86, 1.12)) / length;
    left.push([x - dy * leftReach, y + dx * leftReach]);
    right.push([x + dy * rightReach, y - dx * rightReach]);
  });
  return [...left, ...right.reverse()];
}

/** Ajoute une allée de gravier qui suit ces points. */
export function addGravelPath(scene: TradeHouseScene, points: Point[], width: number) {
  const { pen } = scene,
    { path } = scene.look.graveyard;
  scene.addDetail(() => {
    const outline = pathOutline(pen, points, width),
      isPathEnd = (i: number) => i === points.length - 1 || i === outline.length - 1;
    pen.fill(outline, path);
    outline.forEach((from, i) => {
      if (!isPathEnd(i) && pen.chance(PATH_EDGE_SHARE))
        pen.stroke(from, outline[i + 1], pen.look.outlineWidth * 0.35, pen.ink(0.6), 0.05);
    });
    pen.inside(outline, () => {
      for (let i = 0; i < points.length * 2; i++) {
        const [x, y] = points[i % points.length],
          pebbleX = x + pen.random(-width, width) * 0.4,
          pebbleY = y + pen.random(-width, width) * 0.4,
          pebble = roughRound(pen, pebbleX, pebbleY, pen.random(0.18, 0.36), pen.random(0.14, 0.26), 7, 0.15);
        pen.fill(pebble, shiftTone(path, i % 3 ? -0.24 : 0.35));
      }
    });
  });
}

/** Des fleurs déposées en ligne ; `reach` est leur demi-étendue. */
export function drawFlowers({ pen, look }: TradeHouseScene, x: number, y: number, count: number, reach: number) {
  const { flowers } = look.graveyard;
  for (let i = 0; i < count; i++) {
    const [stemX, stemY] = [x + pen.random(-reach, reach), y + pen.random(-reach, reach) * 0.6];
    pen.stroke(
      [stemX, stemY],
      [stemX + pen.random(-0.5, 0.5), stemY + 0.45],
      0.2,
      bladeColor(pen, 0.3, pen.ink(0.7)),
      0.1,
    );
  }
  for (let i = 0; i < count; i++) {
    const flowerX = x + (i / (count - 1) - 0.5) * 2 * reach + pen.random(-0.12, 0.12),
      flowerY = y + pen.random(-0.28, 0.28);
    pen.disc(flowerX, flowerY, 0.42, pen.ink(0.9), 9);
    pen.disc(flowerX, flowerY, 0.31, flowers[i % 3], 8);
    pen.disc(flowerX - 0.03, flowerY - 0.03, 0.1, shiftTone(flowers[(i + 1) % 3], 0.2), 5);
  }
}

/** Pierres tombées d'une brèche, et l'étendue où elles ont roulé. */
const RUBBLE_STONES = 7;
const RUBBLE_REACH = 1.3;

/** Ajoute les pierres éboulées d'une brèche. */
export function addRubble(scene: TradeHouseScene, x: number, y: number) {
  const { pen } = scene;
  scene.addDetail(() => {
    for (let i = 0; i < RUBBLE_STONES; i++) {
      const stoneX = x + pen.random(-RUBBLE_REACH, RUBBLE_REACH),
        stoneY = y + pen.random(-RUBBLE_REACH, RUBBLE_REACH),
        stone = roughRound(pen, stoneX, stoneY, pen.random(0.45, 0.85), pen.random(0.4, 0.65), 7, 0.2);
      pen.castShadow(stone, 0.6);
      pen.fill(stone, shiftTone(pen.look.stone, pen.random(-0.15, 0.2)));
      pen.outline(stone, pen.look.outlineWidth * 0.42);
    }
  });
}
