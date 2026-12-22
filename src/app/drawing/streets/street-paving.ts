/**
 * street-paving
 * Les gestes communs aux rues pavées : rangs de pavés en travers de la rue, bordures, briques en chevrons.
 */
import { polygonShape } from '../plazas/plaza-geometry.js';
import { layCourses } from '../quays/quay-paving.js';
import type { PieceLook, QuayStrip } from '../quays/quay-strip.js';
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
  const reach = Math.ceil((strip.length + end - start) / brickWidth),
    surface = polygonShape(strip.outlineOf([0, start, strip.length, end]));
  strip.pen.inside(surface, () => {
    for (let column = 0; column < reach; column++)
      for (let row = -reach; row < reach; row++) {
        const diagonal = (((column - row) % 4) + 4) % 4;
        if (diagonal % 2) continue;
        const corners = brickCorners(column, row, diagonal === 0).map(
          ([across, up]): Point => [
            (across + up) * brickWidth * Math.SQRT1_2,
            start + (across - up) * brickWidth * Math.SQRT1_2,
          ],
        );
        if (!isInBand(corners, strip.length, start, end)) continue;
        const placed = corners.map(([along, across]) => strip.pointAt(along, across));
        strip.piece(placed, strip.pickTone(colors), { outline: 0.2, variation: 0.14 });
      }
  });
}

/** Joint entre deux briques, en part de leur largeur. */
const BRICK_JOINT = 0.07;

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

/** Vrai si une partie de la brique tombe dans la bande. */
function isInBand(corners: Point[], length: number, start: number, end: number): boolean {
  const along = corners.map((corner) => corner[0]),
    across = corners.map((corner) => corner[1]);
  return (
    Math.max(...along) > 0 && Math.min(...along) < length && Math.max(...across) > start && Math.min(...across) < end
  );
}
