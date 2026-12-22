/**
 * birch
 * Le bouleau de l'aquarelle, vert, doré ou à deux troncs : petites feuilles légères sur des branches blanches.
 */
import { leafTone } from '../../forest/trees/tree-pen.js';
import { fadeColor } from '../../plazas/plaza-colors.js';
import type { Point } from '../../sea-waves/wave-brush.js';
import { castClumpShadow, type Clump, lightAt } from '../foliage/clump-layouts.js';
import { tones } from '../plant-palettes.js';
import { type PlantPen, pointAt } from '../plant-pen.js';
import { type Branch, growBranches } from './branches.js';

/** Petits bouquets de la couronne, rangés en spirale, et leur écart en angle. */
const SPRAYS = 46;
const SPRAY_TURN = 2.4;
const LEAVES_PER_SPRAY = 13;
const CROWN_REACH = 8;

/** Bouleau vert, doré, puis jaune-vert à deux troncs. */
const BIRCHES = [
  { leafTones: tones('#c6db84', '#9cbe5c', '#6b9446'), leafInk: '#48592a', trunks: [[0, 0]], branchLength: 3.1 },
  { leafTones: tones('#f6d568', '#e2ac3c', '#b0762c'), leafInk: '#6b4219', trunks: [[0, 0]], branchLength: 3.1 },
  {
    leafTones: tones('#dcd96a', '#b3b848', '#7d8a3a'),
    leafInk: '#48592a',
    trunks: [
      [-1.8, -1],
      [2, 1.2],
    ],
    branchLength: 2.4,
  },
];

/** Dessine un bouleau. */
export function drawBirch(pen: PlantPen, variant: number) {
  const { leafTones, leafInk, trunks, branchLength } = BIRCHES[variant],
    shape = { count: 6, length: branchLength, width: 0.75, levels: 2, spread: 0.5 },
    branches = trunks.flatMap((trunk) => growBranches(pen, shape, trunk as Point)),
    sprays = placeSprays(pen);
  castClumpShadow(pen, sprays, 1.5);
  for (const [x, y, radius] of sprays) pen.dab(x, y, radius * 1.25, radius * 1.1, 0, fadeColor(leafTones.mid, 0.4));
  drawWhiteBranches(pen, branches);
  const leaves: { spot: Point; light: number }[] = [];
  for (const [x, y, radius] of sprays)
    for (let i = 0; i < LEAVES_PER_SPRAY; i++) {
      const [across, down] = pen.randomInDisk(),
        light = lightAt(x, y, 9) - (across + down) * 0.3 + (pen.random() - 0.5) * 0.5;
      leaves.push({ spot: [x + across * radius * 1.15, y + down * radius * 1.15], light });
    }
  leaves.sort((first, second) => first.light - second.light);
  leaves.forEach(({ spot, light }, i) =>
    pen.leaf(spot, pen.random() * 2 * Math.PI, {
      length: 1.15 + pen.random() * 0.35,
      widthShare: 0.45,
      color: leafTone(leafTones, light),
      ink: i % 3 ? null : fadeColor(leafInk, 0.75),
      lineWidth: 0.13,
    }),
  );
  for (const [x, y] of trunks) pen.dab(x, y, 0.45, 0.45, 0, '#fbf7ec');
}

/** Les bouquets de la couronne, du milieu vers le bord. */
function placeSprays(pen: PlantPen): Clump[] {
  return Array.from({ length: SPRAYS }, (_, i) => {
    const [x, y] = pointAt(i * SPRAY_TURN, CROWN_REACH * Math.sqrt((i + 0.6) / SPRAYS));
    return [x * (1 + pen.random() * 0.12), y * (1 + pen.random() * 0.12), 1.35 + pen.random() * 0.6];
  });
}

function drawWhiteBranches(pen: PlantPen, branches: Branch[]) {
  for (const { points, width } of branches) pen.stroke(points, width + 0.3, '#5b5247', 0.6);
  for (const { points, width } of branches) pen.stroke(points, width, '#f3eee2', 0.6);
}
