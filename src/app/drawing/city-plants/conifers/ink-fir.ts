/**
 * ink-fir
 * Le sapin en étoile de DnD encre, choisi sur planche : branches dentelées, une moitié claire et une moitié à l'ombre.
 */
import { leafTone } from '../../forest/trees/tree-pen.js';
import type { Point } from '../../sea-waves/wave-brush.js';
import { lightToward } from '../foliage/clump-layouts.js';
import { tones } from '../plant-palettes.js';
import { type PlantPen, pointAt } from '../plant-pen.js';
import { type Bough, createBoughs } from './boughs.js';

const FIR_TONES = tones('#e2e0b6', '#b9ba88', '#7d8259');
/** Branches de l'étage du bas dans chaque modèle : huit, ou neuf pour le plus fourni. */
const BOUGH_COUNTS = [8, 9];
const BOUGH_LENGTH = 9.3;
/** Étages, du bas vers la pointe : longueur en part de la plus longue, branches en moins, largeur en part de la longueur. */
const TIERS = [
  { lengthShare: 1, missing: 0, widthShare: 0.3 },
  { lengthShare: 0.68, missing: 1, widthShare: 0.34 },
  { lengthShare: 0.38, missing: 3, widthShare: 0.4 },
];
/** Dents de chaque côté d'une branche, et points du contour de chacune. */
const TEETH = 8;
const POINTS_PER_TOOTH = 3;

/** Une branche courbée de `bend`, large de `width` à sa base. */
type FirBough = Bough & { bend: number; width: number };

/** Dessine un sapin. */
export function drawInkFir(pen: PlantPen, variant: number) {
  const tiers = TIERS.map(({ lengthShare, missing, widthShare }) =>
    createBoughs(pen, BOUGH_COUNTS[variant] - missing, BOUGH_LENGTH * lengthShare, 0.06, false).map((bough) => ({
      ...bough,
      bend: (pen.random() - 0.5) * 0.3,
      width: bough.length * widthShare,
    })),
  );
  pen.castShadow(1.5, (context) => {
    for (const { angle, length } of tiers[0]) {
      context.beginPath();
      context.moveTo(0, 0);
      context.lineTo(...pointAt(angle - 0.42, length * 0.6));
      context.lineTo(...pointAt(angle, length));
      context.lineTo(...pointAt(angle + 0.42, length * 0.6));
      context.fill();
    }
  });
  pen.dab(0, 0, 3.4, 3.4, 0, FIR_TONES.dark);
  tiers.forEach((boughs, tier) => {
    boughs.sort((first, second) => lightToward(first.angle) - lightToward(second.angle));
    for (const bough of boughs) drawStarBough(pen, bough, lightToward(bough.angle) + tier * 0.12);
  });
  pen.dab(0, 0, 0.42, 0.42, 0, pen.palette.ink);
  pen.dab(-0.04, -0.04, 0.24, 0.24, 0, FIR_TONES.light);
}

/** Une branche : la moitié claire, la moitié à l'ombre, et une nervure par dent. */
function drawStarBough(pen: PlantPen, bough: FirBough, light: number) {
  const { angle, length, bend } = bough,
    ink = pen.palette.ink,
    along = (t: number) => pointAt(angle + bend * t * t, length * t),
    left = traceTeeth(pen, bough, 1),
    right = traceTeeth(pen, bough, -1),
    tip = along(1.08),
    spine = [0, 0.25, 0.5, 0.75, 1].map(along),
    shadedSide = Math.cos(angle) - Math.sin(angle) > 0 ? 1 : -1,
    [shadedEdge, litEdge] = shadedSide > 0 ? [left, right] : [right, left];
  pen.fillInkedShape([[0, 0], ...left, tip, ...right.slice().reverse()], leafTone(FIR_TONES, light + 0.18), 0.42);
  pen.fillShape([...spine, tip, ...shadedEdge.slice().reverse()], leafTone(FIR_TONES, light - 0.2));
  for (let i = 0; i < TEETH; i++) {
    const start = along(0.1 + (i / TEETH) * 0.86),
      veinTo = (edge: Point[], share: number): Point => {
        const [toothX, toothY] = edge[i * POINTS_PER_TOOTH + 2];
        return [start[0] + (toothX - start[0]) * share, start[1] + (toothY - start[1]) * share];
      };
    pen.arc(start, veinTo(shadedEdge, 0.82), -0.08 * shadedSide, 0.2, ink, 0.2);
    if (pen.random() < 0.55) pen.arc(start, veinTo(litEdge, 0.6), 0.08 * shadedSide, 0.13, ink, 0.2);
  }
  pen.stroke(spine, 0.26, ink, 0.3);
}

/** Le bord dentelé d'un côté de la branche, du tronc vers la pointe. */
function traceTeeth(pen: PlantPen, { angle, length, bend, width }: FirBough, side: number): Point[] {
  const along = (t: number) => pointAt(angle + bend * t * t, length * t),
    border: Point[] = [];
  for (let i = 0; i < TEETH; i++) {
    const start = 0.1 + (i / TEETH) * 0.86,
      [startX, startY] = along(start),
      [endX, endY] = along(0.1 + ((i + 0.95) / TEETH) * 0.86),
      heading = angle + bend * start * 2,
      reach = (width * Math.min(1, 0.5 + start * 2.4) * (1.04 - start) + 0.06) * (0.92 + pen.random() * 0.22) * side,
      forward = length * 0.035,
      acrossX = -Math.sin(heading) * reach,
      acrossY = Math.cos(heading) * reach;
    border.push(
      [startX + acrossX * 0.55, startY + acrossY * 0.55],
      [(startX + endX) / 2 + acrossX * 0.86, (startY + endY) / 2 + acrossY * 0.86],
      [endX + Math.cos(heading) * forward + acrossX * 1.12, endY + Math.sin(heading) * forward + acrossY * 1.12],
    );
  }
  return border;
}
