/**
 * bare-tree
 * L'arbre nu de Brigandine : une ramure grise vue du dessus, avec quelques dernières feuilles sur l'un des modèles.
 */
import { TAU } from '../../../core/constants.js';
import type { Point } from '../../sea-waves/wave-brush.js';
import { type PlantPen, taperedBy } from '../plant-pen.js';
import { growBranches } from './branches.js';

/** Grosses branches de chaque modèle, et leur longueur. */
const LIMB_COUNTS = [7, 6, 8];
const LIMB_LENGTHS = [3.5, 3.8, 3.2];
/** Le modèle qui garde des feuilles, et la part des brindilles qui en portent. */
const LEAFY_VARIANT = 1;
const LEAFY_TWIG_SHARE = 0.75;
/** Décalage du reflet clair sur le dessus des branches. */
const HIGHLIGHT_SHIFT = 0.14;

/** Couleurs du bois : branches, reflet clair sur leur dessus, et tronc coupé. */
export interface BarkTones {
  branch: string;
  highlight: string;
  trunk: string;
}
const GREY_BARK: BarkTones = { branch: '#8e8e8a', highlight: '#d8d8d4', trunk: '#b8b8b4' };

/** Une brindille finit en pointe ; une branche garde de la largeur pour celles qui la suivent. */
const branchWidth = (width: number, level: number) => taperedBy(width, level ? 0.35 : 0.85);

/** Dessine un arbre nu, gris si l'on ne donne pas la couleur de son bois. */
export function drawBareTree(pen: PlantPen, variant: number, bark = GREY_BARK) {
  const ink = pen.palette.ink,
    shape = { count: LIMB_COUNTS[variant], length: LIMB_LENGTHS[variant], width: 1.35, levels: 3, spread: 0.4 },
    branches = growBranches(pen, shape);
  pen.castShadow(1.4, (context) => {
    for (const { points, width } of branches) {
      context.lineWidth = width + 0.1;
      context.beginPath();
      context.moveTo(...points[0]);
      context.quadraticCurveTo(...points[1], ...points[2]);
      context.stroke();
    }
  });
  branches.sort((first, second) => first.level - second.level);
  for (const { points, width, level } of branches) pen.ribbon(points, branchWidth(width + 0.42, level), ink);
  for (const { points, width, level } of branches) {
    pen.ribbon(points, branchWidth(width, level), bark.branch);
    if (level < 2) continue;
    const [start, middle, end] = points,
      lift = ([x, y]: Point): Point => [x - HIGHLIGHT_SHIFT, y - HIGHLIGHT_SHIFT];
    pen.stroke([lift(start), lift(middle), end], width * 0.38, bark.highlight);
  }
  drawTrunkRings(pen, bark.trunk);
  if (variant !== LEAFY_VARIANT) return;
  for (const { points, level } of branches)
    if (!level && pen.random() < LEAFY_TWIG_SHARE)
      pen.leaf(points[2], pen.random() * TAU, { length: 1.3, widthShare: 0.4, color: '#d6d6d2', ink, lineWidth: 0.2 });
}

/** Le tronc, avec ses cernes. */
function drawTrunkRings(pen: PlantPen, color: string) {
  const { context, palette } = pen;
  pen.dab(0, 0, 1.25, 1.2, 0, palette.ink);
  pen.dab(0, 0, 0.98, 0.94, 0, color);
  context.strokeStyle = palette.ink;
  context.lineWidth = 0.13;
  for (const radius of [0.62, 0.3]) {
    context.beginPath();
    context.arc(0.04, 0.04, radius, 0, TAU);
    context.stroke();
  }
}
