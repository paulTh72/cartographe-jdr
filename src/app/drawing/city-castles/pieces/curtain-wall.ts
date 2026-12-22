/**
 * curtain-wall
 * Le mur d'enceinte d'un château : parapet côté cour, chemin de ronde dallé, rang de pierres et créneaux côté dehors.
 * Les angles sont coupés en onglet, pour qu'aucune fente ne reste entre deux pans de mur.
 */
import { boxPoints, type Point } from '../../city-houses/house-pen.js';
import { distanceBetween, signedArea } from '../castle-geometry.js';
import { type CastleScene, shiftHex } from '../castle-scene.js';
import { drawMerlon, type MerlonLook, SQUARE_MERLON } from './battlements.js';

export interface WallOptions {
  width: number;
  height: number;
  merlon: MerlonLook;
  /** Faux : la ligne ne revient pas à son point de départ. */
  isClosed: boolean;
  /** Pans qui manquent, par rang : une brèche. */
  missingSides: number[];
}

const DEFAULT_WALL: WallOptions = {
  width: 4.8,
  height: 3.4,
  merlon: SQUARE_MERLON,
  isClosed: true,
  missingSides: [],
};
/** Largeur du parapet côté cour, et du rang qui porte les créneaux. */
const PARAPET_WIDTH = 0.7;
const BATTLEMENT_WIDTH = 1.6;
/** Les pierres dépassent de chaque bout du pan : le découpage en onglet les coupe. */
const END_MARGIN = 4;

/** Un pan de mur dans son repère : x le long du mur, y vers le dehors. Les bouts s'allongent dehors, se raccourcissent dedans. */
interface WallSide {
  length: number;
  startMiter: number;
  endMiter: number;
}

/** Ajoute une enceinte le long de `line`. Un mur ouvert de deux points a son dehors à droite, du premier au second. */
export function addWall(scene: CastleScene, line: Point[], options: Partial<WallOptions> = {}) {
  const wall = { ...DEFAULT_WALL, ...options },
    isClockwise = signedArea(line) > 0,
    points = isClockwise ? [...line].reverse() : line,
    count = points.length;
  for (let i = 0; i < (wall.isClosed ? count : count - 1); i++) {
    const originalSide = isClockwise ? (2 * count - 2 - i) % count : i;
    if (wall.missingSides.includes(originalSide)) continue;
    const [from, to] = [points[i], points[(i + 1) % count]],
      side: WallSide = {
        length: distanceBetween(from, to),
        startMiter: miterAt(points, i, wall),
        endMiter: miterAt(points, (i + 1) % count, wall),
      };
    scene.standing(sideFootprint(from, to, wall.width), wall.height, () =>
      scene.pen.placed(from[0], from[1], Math.atan2(to[1] - from[1], to[0] - from[0]), () =>
        drawWallSide(scene, side, wall),
      ),
    );
  }
}

/** Ce que gagne le bord extérieur d'un pan de mur à l'angle `index` de l'enceinte. */
function miterAt(points: Point[], index: number, { width, isClosed }: WallOptions): number {
  if (!isClosed && (index === 0 || index === points.length - 1)) return 0;
  const before = points.at(index - 1),
    corner = points[index],
    after = points[(index + 1) % points.length],
    turn =
      Math.atan2(after[1] - corner[1], after[0] - corner[0]) - Math.atan2(corner[1] - before[1], corner[0] - before[0]);
  // ramené entre -180° et 180°
  return (-Math.tan(Math.atan2(Math.sin(turn), Math.cos(turn)) / 2) * width) / 2;
}

function sideFootprint(from: Point, to: Point, width: number): Point[] {
  const length = distanceBetween(from, to),
    acrossX = ((from[1] - to[1]) / length) * (width / 2),
    acrossY = ((to[0] - from[0]) / length) * (width / 2);
  return [
    [from[0] + acrossX, from[1] + acrossY],
    [to[0] + acrossX, to[1] + acrossY],
    [to[0] - acrossX, to[1] - acrossY],
    [from[0] - acrossX, from[1] - acrossY],
  ];
}

/** Un pan de mur : ses pierres, ses deux bords, puis ses créneaux. */
function drawWallSide(scene: CastleScene, { length, startMiter, endMiter }: WallSide, { width, merlon }: WallOptions) {
  const { pen } = scene,
    half = width / 2,
    body: Point[] = [
      [startMiter, -half],
      [length - endMiter, -half],
      [length + endMiter, half],
      [-startMiter, half],
    ];
  pen.inside(body, () => drawWallTop(scene, length, width));
  pen.edge(body[0], body[1], [0, -1]);
  pen.edge(body[3], body[2], [0, 1]);
  const count = Math.max(1, Math.round(length / (merlon.length + merlon.gap)));
  for (let rank = 0; rank < count; rank++) drawMerlon(scene, ((rank + 0.5) / count) * length, half - 0.72, 0, merlon);
}

/** Le dessus du mur, plus long que le pan : les bouts sont coupés ensuite. */
function drawWallTop(scene: CastleScene, length: number, width: number) {
  const { pen, look } = scene,
    half = width / 2,
    start = -END_MARGIN,
    end = length + END_MARGIN,
    middle = length / 2,
    fullLength = end - start,
    battlementEdge = half - BATTLEMENT_WIDTH,
    parapetEdge = PARAPET_WIDTH - half,
    walkway = boxPoints(middle, (parapetEdge + battlementEdge) / 2, fullLength, battlementEdge - parapetEdge);
  scene.layStones(walkway, shiftHex(look.wall, -0.03), {
    rowHeight: (width - 2) / 2,
    stoneLength: 2.5,
    jointAlpha: 0.55,
  });
  pen.fill(boxPoints(middle, half - BATTLEMENT_WIDTH / 2, fullLength, BATTLEMENT_WIDTH), shiftHex(look.wall, -0.2));
  for (let x = start + pen.random(1, 2); x < end; x += pen.random(1.4, 2.4))
    pen.detail([x, battlementEdge], [x, half], 0.9, 0.55);
  pen.fill(boxPoints(middle, PARAPET_WIDTH / 2 - half, fullLength, PARAPET_WIDTH), shiftHex(look.wall, 0.2));
  for (let x = start + pen.random(1, 3); x < end; x += pen.random(2, 3.4))
    pen.detail([x, -half], [x, parapetEdge], 0.9, 0.7);
  // l'ombre tombe du parapet ou des créneaux, selon le côté d'où vient la lumière
  const shadowY = pen.light[1] > 0 ? battlementEdge - 0.3 : parapetEdge + 0.3;
  pen.fill(boxPoints(middle, shadowY, fullLength, 0.55), pen.shade(0.16));
  pen.detail([start, parapetEdge], [end, parapetEdge], 1.5, 0.8, 0.004);
  pen.detail([start, battlementEdge], [end, battlementEdge], 1.6, 0.8, 0.004);
}
