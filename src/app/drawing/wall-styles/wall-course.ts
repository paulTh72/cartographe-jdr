/**
 * wall-course
 * Le tracé d'une muraille, tourné pour que la campagne soit à droite, puis découpé en tronçons dessinés un par un.
 */
import { densify } from '../../core/utils/math.util.js';
import { outwardSideOf } from '../city-walls/wall-geometry.js';
import { QuayCourse } from '../quays/quay-course.js';
import type { StripCourse } from '../quays/quay-strip.js';

/** Écart entre les points du tracé : assez serré pour que la courbe lissée ne coupe pas les angles, où sont les tours. */
const POINT_SPACING = 4;
/** Longueur visée d'un tronçon. */
const SECTION_LENGTH = 120;
/** Une enceinte dont les bouts sont plus proches que cela est fermée. */
const CLOSED_DISTANCE = 0.5;

/** Un tronçon du tracé, avec ses propres distances à partir de 0. */
function sectionOf(course: QuayCourse, start: number, length: number): StripCourse {
  return { length, pointAt: (along, across) => course.pointAt(start + along, across) };
}

/**
 * Une enceinte fermée, tournée pour commencer et finir au milieu de son plus long côté : le raccord se fait en ligne
 * droite, alors qu'il laisserait une fente dans un angle.
 */
function startOnLongestSide(points: number[][]): number[][] {
  const lengthFrom = (i: number) => Math.hypot(points[i + 1][0] - points[i][0], points[i + 1][1] - points[i][1]);
  let longest = 0;
  for (let i = 1; i < points.length - 1; i++) if (lengthFrom(i) > lengthFrom(longest)) longest = i;
  const [start, end] = [points[longest], points[longest + 1]],
    middle = [(start[0] + end[0]) / 2, (start[1] + end[1]) / 2];
  return [middle, ...points.slice(longest + 1), ...points.slice(1, longest + 1), middle];
}

/** Les tronçons d'une muraille, d'un bout à l'autre. */
export function wallSections(points: number[][], townCenter?: number[]): StripCourse[] {
  const oriented = outwardSideOf(points, townCenter) > 0 ? points : [...points].reverse(),
    [first, last] = [oriented[0], oriented.at(-1)],
    isClosed = points.length > 3 && Math.hypot(first[0] - last[0], first[1] - last[1]) < CLOSED_DISTANCE,
    course = new QuayCourse(densify(isClosed ? startOnLongestSide(oriented) : oriented, POINT_SPACING)),
    count = Math.max(1, Math.round(course.length / SECTION_LENGTH)),
    length = course.length / count;
  return Array.from({ length: count }, (_, i) => sectionOf(course, i * length, length));
}
