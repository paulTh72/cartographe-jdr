/**
 * branches
 * Les branches d'un arbre vues du dessus, qui partent du tronc et se divisent.
 */
import { TAU } from '../../../core/constants.js';
import type { Point } from '../../sea-waves/wave-brush.js';
import { type PlantPen, pointAt } from '../plant-pen.js';

/** Un morceau de branche ; `level` vaut 0 pour les brindilles du bout. */
export interface Branch {
  points: Point[];
  width: number;
  level: number;
}

/** Forme d'une ramure : grosses branches, leur longueur et leur largeur, et nombre de divisions. */
export interface BranchShape {
  count: number;
  length: number;
  width: number;
  levels: number;
  /** Écart au hasard entre deux grosses branches. */
  spread: number;
}

/** Ajoute à `branches` une branche partie de `start`, puis toutes celles qui en sortent. */
function growBranch(
  pen: PlantPen,
  start: Point,
  direction: number,
  { length, width, level }: { length: number; width: number; level: number },
  branches: Branch[],
) {
  const angle = direction + (pen.random() - 0.5) * 0.35,
    end = pointAt(angle, length, start),
    middle: Point = [
      (start[0] + end[0]) / 2 - Math.sin(angle) * length * 0.1 * (pen.random() - 0.5) * 3,
      (start[1] + end[1]) / 2 + Math.cos(angle) * length * 0.1 * (pen.random() - 0.5) * 3,
    ];
  branches.push({ points: [start, middle, end], width, level });
  if (!level) return;
  for (const turn of [-0.42 - pen.random() * 0.25, 0.35 + pen.random() * 0.3])
    growBranch(
      pen,
      end,
      angle + turn,
      { length: length * (0.66 + pen.random() * 0.16), width: width * 0.62, level: level - 1 },
      branches,
    );
  if (pen.random() < 0.6) {
    const turn = pen.random() < 0.5 ? -0.8 : 0.8,
      twig = { length: length * 0.55, width: width * 0.45, level: Math.max(0, level - 2) };
    growBranch(pen, middle, angle + turn, twig, branches);
  }
}

/** Toutes les branches d'un arbre dont le tronc est en `trunk`. */
export function growBranches(pen: PlantPen, shape: BranchShape, trunk: Point = [0, 0]): Branch[] {
  const { count, length, width, levels, spread } = shape,
    branches: Branch[] = [];
  for (let i = 0; i < count; i++)
    growBranch(pen, trunk, (i / count) * TAU + pen.random() * spread, { length, width, level: levels }, branches);
  return branches;
}

/** Branches de bois cernées d'encre, sous un feuillage. */
export function drawWoodBranches(pen: PlantPen, count: number, length: number, width: number) {
  const { wood, ink } = pen.palette,
    branches = growBranches(pen, { count, length, width, levels: 2, spread: 0.5 });
  for (const branch of branches) pen.stroke(branch.points, branch.width + 0.32, ink, 0.5);
  for (const branch of branches) pen.stroke(branch.points, branch.width, wood.mid, 0.5);
}
