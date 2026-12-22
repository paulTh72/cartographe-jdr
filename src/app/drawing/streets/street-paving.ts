/**
 * street-paving
 * Les gestes communs aux rues pavées : rangs de pavés en travers de la rue, bordures, briques en chevrons.
 */
import { layCourses } from '../quays/quay-paving.js';
import type { PieceLook, QuayStrip, StripArea } from '../quays/quay-strip.js';
import type { Point } from '../sea-waves/wave-brush.js';

/** Des rangs de pavés posés en travers : profondeur d'un rang, largeur d'un pavé, et creux de l'arc du rang. */
export interface CrossCourseLayout extends PieceLook {
  rowDepth: number;
  stoneWidth: number;
  arch: number;
  gap: number;
}

/** De combien un joint se décale, en part de la largeur d'un pavé, et tremblement des coins. */
const JOINT_DRIFT = 0.3;
const CORNER_WOBBLE = 0.16;
/** Joint entre deux briques, en part de leur largeur. */
const BRICK_JOINT = 0.07;
/** Couleur du sable tassé sous les bordures. */
const KERB_BED = '#7d7262';

/** Rangs de pavés d'un bord à l'autre, cintrés vers l'avant de la rue, à joints décalés d'un rang au suivant. */
export function layCrossCourses(
  strip: QuayStrip,
  [start, end]: [number, number],
  colors: string[],
  { rowDepth, stoneWidth, arch, gap, ...look }: CrossCourseLayout,
) {
  const { pen } = strip,
    count = Math.max(2, Math.round((end - start) / stoneWidth)),
    size = (end - start) / count,
    middle = (start + end) / 2,
    archAt = (across: number) => arch * (1 - ((across - middle) / ((end - start) / 2)) ** 2),
    corner = (along: number, across: number): Point =>
      strip.pointAt(
        Math.min(strip.length, Math.max(0, along + archAt(across) + pen.jitter(CORNER_WOBBLE))),
        across + pen.jitter(CORNER_WOBBLE),
      );
  for (let row = 0, along = -arch; along < strip.length; row++, along += rowDepth) {
    const joints = jointsAcross(strip, start, size, count, row % 2 === 1);
    for (let i = 1; i < joints.length; i++) {
      const [left, right] = [joints[i - 1] + gap, joints[i] - gap],
        isBeforeStart = along + rowDepth + archAt((left + right) / 2) <= gap;
      if (isBeforeStart || along + archAt((left + right) / 2) >= strip.length - gap) continue;
      const [near, far] = [along + gap, along + rowDepth - gap],
        stone = [corner(near, left), corner(near, right), corner(far, right), corner(far, left)];
      strip.piece(stone, strip.pickTone(colors), look);
    }
  }
}

/** Les joints d'un rang : un rang sur deux commence par un demi-pavé. */
function jointsAcross(strip: QuayStrip, start: number, size: number, count: number, isShifted: boolean): number[] {
  const end = start + size * count,
    joints = [start];
  for (let i = isShifted ? 0.5 : 1; i < count; i++) joints.push(start + (i + strip.pen.jitter(JOINT_DRIFT)) * size);
  return [...joints, end];
}

/** Bordure de pierres longues des deux côtés de la rue, large de `size`. */
export function layKerbs(strip: QuayStrip, size: number, pieceLength: number, colors: string[]) {
  for (const start of [0, strip.width - size]) {
    strip.fillArea([0, start, strip.length, start + size], strip.tone(KERB_BED));
    layCourses(strip, start, start + size, colors, { rowHeight: size, pieceLength, gap: 0.14, outline: 0.26 });
  }
}

/**
 * Briques en chevrons, posées à 45 degrés de la rue. Dans une grille de carrés de la largeur d'une brique, chaque
 * brique couvre deux carrés, couchée ou debout selon la diagonale où elle se trouve.
 */
export function layHerringbone(strip: QuayStrip, [start, end]: [number, number], colors: string[], brickWidth: number) {
  const diagonalStep = brickWidth * Math.SQRT1_2,
    alongCount = Math.ceil(strip.length / diagonalStep) + 1,
    acrossCount = Math.ceil((end - start) / diagonalStep) + 2;
  // column + row avance le long de la rue, column - row d'un bord à l'autre
  for (let forward = -2; forward <= alongCount; forward++)
    for (let sideways = -2; sideways <= acrossCount; sideways++) {
      if ((forward + sideways) % 2 || sideways % 2) continue;
      const corners = brickCorners((forward + sideways) / 2, (forward - sideways) / 2, sideways % 4 === 0),
        placed = corners.map(
          ([column, row]): Point => [(column + row) * diagonalStep, start + (column - row) * diagonalStep],
        ),
        brick = clipToArea(placed, [0, start, strip.length, end]);
      if (brick.length < 3) continue;
      const points = brick.map(([along, across]) => strip.pointAt(along, across));
      strip.piece(points, strip.pickTone(colors), { outline: 0.2, variation: 0.14 });
    }
}

/** Les coins d'une brique dans la grille : couchée sur deux colonnes, ou debout sur deux rangs. */
function brickCorners(column: number, row: number, isLying: boolean): Point[] {
  const left = column + BRICK_JOINT,
    right = column + (isLying ? 2 : 1) - BRICK_JOINT,
    bottom = row - (isLying ? 0 : 1) + BRICK_JOINT,
    top = row + 1 - BRICK_JOINT;
  return [
    [left, bottom],
    [right, bottom],
    [right, top],
    [left, top],
  ];
}

/** La partie d'un polygone qui tombe dans la bande : les briques des bords sont coupées. */
function clipToArea(polygon: Point[], [alongStart, acrossStart, alongEnd, acrossEnd]: StripArea): Point[] {
  const insideDepths = [
    ([along]: Point) => along - alongStart,
    ([along]: Point) => alongEnd - along,
    ([, across]: Point) => across - acrossStart,
    ([, across]: Point) => acrossEnd - across,
  ];
  return insideDepths.reduce(cutOutside, polygon);
}

/** Garde la partie du polygone où `depthOf` est positif. */
function cutOutside(polygon: Point[], depthOf: (point: Point) => number): Point[] {
  return polygon.flatMap((point, i) => {
    const next = polygon[(i + 1) % polygon.length],
      depth = depthOf(point),
      nextDepth = depthOf(next),
      share = depth / (depth - nextDepth),
      crossing: Point = [point[0] + (next[0] - point[0]) * share, point[1] + (next[1] - point[1]) * share];
    return [...(depth >= 0 ? [point] : []), ...(depth * nextDepth < 0 ? [crossing] : [])];
  });
}
