/**
 * crown
 * Une couronne de feuillage : son ombre, son fond (ou ses branches, si elle est trouée), puis ses touffes du bord vers
 * le dessus.
 */
import { TAU } from '../../../core/constants.js';
import { leafTone, type LeafTones } from '../../forest/trees/tree-pen.js';
import { fadeColor } from '../../plazas/plaza-colors.js';
import type { Point } from '../../sea-waves/wave-brush.js';
import type { PlantStyle } from '../plant-palettes.js';
import { type PlantPen, pointAt, taperedBy } from '../plant-pen.js';
import { addClumpDiscs, castClumpShadow, type Clump, lightAt } from './clump-layouts.js';
import { CLUMP_PAINTERS } from './clump-painters.js';

/** Branches visibles dans la trouée d'une couronne. */
const VISIBLE_BRANCHES = 8;
/** Part du rayon d'une touffe remplie par le fond sombre, sous les feuilles. */
const BACKDROP_SHARE = 0.8;

/** Une couronne : ses touffes, ses couleurs, son rayon, le décalage de son ombre, et si elle est trouée. */
export interface Crown {
  style: PlantStyle;
  clumps: Clump[];
  leafTones: LeafTones;
  reach: number;
  shadowDistance: number;
  isOpen?: boolean;
}

/** Dessine une couronne et son ombre. */
export function drawCrown(pen: PlantPen, { style, clumps, leafTones, reach, shadowDistance, isOpen }: Crown) {
  castClumpShadow(pen, clumps, shadowDistance, 1.06);
  if (isOpen) drawVisibleBranches(pen, leafTones);
  else {
    pen.context.beginPath();
    addClumpDiscs(pen.context, clumps, BACKDROP_SHARE);
    pen.context.fillStyle = leafTones.dark;
    pen.context.fill();
  }
  for (const clump of clumps) {
    const light = lightAt(clump[0], clump[1], reach) + (pen.random() - 0.5) * 0.08;
    CLUMP_PAINTERS[style](pen, clump, leafTones, light);
  }
}

/** Le dessous sombre et les grosses branches, vus par la trouée. */
function drawVisibleBranches(pen: PlantPen, leafTones: LeafTones) {
  const { wood, ink } = pen.palette;
  pen.dab(0.6, 0.4, 5, 5, 0, fadeColor(leafTones.dark, 0.62));
  for (let i = 0; i < VISIBLE_BRANCHES; i++) {
    const angle = (i / VISIBLE_BRANCHES) * TAU + pen.random() * 0.3,
      length = 6 + pen.random(),
      branch: Point[] = [[0, 0], pointAt(angle, length * 0.5), pointAt(angle + 0.2, length)];
    pen.ribbon(branch, taperedBy(1.5, 0.6), ink);
    pen.ribbon(branch, taperedBy(0.95, 0.6), leafTone(wood, 0.6));
  }
  pen.dab(0.1, 0.1, 1.15, 1.1, 0, ink);
  pen.dab(0, 0, 0.85, 0.8, 0, leafTone(wood, 0.85));
}
