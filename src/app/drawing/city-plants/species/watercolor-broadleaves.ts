/**
 * watercolor-broadleaves
 * Les trois feuillus de l'aquarelle, choisis avec Paul : touffes rondes, feuilles peintes une par une, et lavis fondu.
 * Tous ont une trouée au milieu, par où l'on voit les branches.
 */
import { TAU } from '../../../core/constants.js';
import { leafTone, type LeafTones } from '../../forest/trees/tree-pen.js';
import { scallopLine } from '../../forest/trees/tree-tufts.js';
import { fadeColor } from '../../plazas/plaza-colors.js';
import { type Point, smoothCurve } from '../../sea-waves/wave-brush.js';
import { BROADLEAF_LAYOUTS, castClumpShadow, type Clump, lightAt, OPEN_LAYOUT } from '../foliage/clump-layouts.js';
import { createLeafEdge, fillClump, traceLeafEdge } from '../foliage/leaf-edge.js';
import { type PlantPen, pointAt } from '../plant-pen.js';
import { tones } from '../plant-palettes.js';
import { drawWoodBranches } from './branches.js';

const CLUMPS = BROADLEAF_LAYOUTS[OPEN_LAYOUT];
const SHADOW_DISTANCE = 1.5;
/** Petites touffes rondes autour du milieu d'une grande. */
const TUFTS_PER_CLUMP = 4;
/** Feuilles peintes une par une, par unité de surface d'une touffe (son rayon au carré). */
const SINGLE_LEAVES = 7.2;
/** Couches de lavis d'une touffe, de l'ombre à la lumière, et points de leur bord irrégulier. */
const WASH_LAYERS = 5;
const WASH_EDGE_POINTS = 17;
const WASH_TONES = tones('#a9c795', '#6fa06a', '#3f7055');

/** Feuillu en petites touffes rondes, au contour interrompu du côté de la lumière. */
export function drawTuftedBroadleaf(pen: PlantPen) {
  const leafTones = pen.palette.broadleaf,
    tufts: Clump[] = [];
  for (const [x, y, radius] of CLUMPS)
    for (let i = 0; i < TUFTS_PER_CLUMP; i++) {
      const angle = (i / TUFTS_PER_CLUMP) * TAU + pen.random() * 1.2;
      tufts.push([...pointAt(angle, radius * 0.52, [x, y]), radius * (0.5 + pen.random() * 0.12)]);
    }
  for (const [x, y, radius] of CLUMPS) tufts.push([x, y, radius * 0.62]);
  castClumpShadow(pen, CLUMPS, SHADOW_DISTANCE);
  pen.dab(0.6, 0.4, 5, 5, 0, fadeColor(leafTones.dark, 0.6));
  drawWoodBranches(pen, 6, 3, 0.9);
  for (const tuft of tufts) drawRoundTuft(pen, tuft, leafTones);
}

/** Une petite touffe ronde : lavis, taches de pinceau, contour du côté de l'ombre et quelques plis. */
function drawRoundTuft(pen: PlantPen, tuft: Clump, leafTones: LeafTones) {
  const [x, y, radius] = tuft,
    ink = pen.palette.ink,
    light = lightAt(x, y, 9) + (pen.random() - 0.5) * 0.14,
    edge = createLeafEdge(pen, tuft, { scallopsPerUnit: 4, depth: 0.5, isRound: true, minScallops: 6 });
  traceLeafEdge(pen.context, edge);
  pen.context.globalAlpha = 0.9;
  fillClump(pen, tuft, leafTones, light);
  pen.context.globalAlpha = 1;
  for (let i = 0; i < 5; i++) {
    const [across, down] = pen.randomInDisk(),
      width = 0.42 + pen.random() * 0.25,
      color = fadeColor(leafTone(leafTones, light - (across + down) * 0.4), 0.55);
    pen.dab(x + across * radius * 0.7, y + down * radius * 0.7, width, 0.3, pen.random() * 3, color);
  }
  for (const scallop of edge.scallops) {
    const acrossX = scallop.peak[0] - x,
      acrossY = scallop.peak[1] - y,
      shadeSide = (acrossX + acrossY) / Math.hypot(acrossX, acrossY),
      isShaded = shadeSide > 0.15;
    if (isShaded || pen.random() < 0.18)
      pen.stroke(
        scallopLine(scallop),
        0.17 + 0.12 * Math.max(0, shadeSide),
        fadeColor(ink, isShaded ? 0.85 : 0.5),
        0.25,
      );
  }
  for (let i = 0; i < 3; i++) {
    const angle = 0.1 + pen.random() * 1.5,
      distance = radius * (0.35 + pen.random() * 0.3),
      foldStart = pointAt(angle - 0.35, distance, [x, y]);
    pen.arc(foldStart, pointAt(angle + 0.3, distance * 1.05, [x, y]), -0.25, 0.15, fadeColor(ink, 0.45));
  }
}

/** Feuillu aux feuilles peintes une par une sur ses branches brunes. */
export function drawLeafyBroadleaf(pen: PlantPen) {
  const leafTones = pen.palette.otherBroadleaf,
    leaves: { spot: Point; light: number }[] = [];
  castClumpShadow(pen, CLUMPS, SHADOW_DISTANCE);
  for (const [x, y, radius] of CLUMPS)
    pen.dab(x, y, radius * 0.74, radius * 0.7, pen.random() * 3, fadeColor(leafTones.dark, 0.5));
  drawWoodBranches(pen, 7, 3.1, 0.75);
  for (const [x, y, radius] of CLUMPS)
    for (let i = 0; i < radius * radius * SINGLE_LEAVES; i++) {
      const [across, down] = pen.randomInDisk();
      // le départ des branches reste visible
      if (Math.hypot(x + across * radius, y + down * radius) < 1.6 + pen.random() * 2.2) continue;
      leaves.push({
        spot: [x + across * radius * 1.02, y + down * radius * 1.02],
        light: lightAt(x, y, 9.5) - (across + down) * 0.34 + (pen.random() - 0.5) * 0.42,
      });
    }
  leaves.sort((first, second) => first.light - second.light);
  leaves.forEach(({ spot, light }, i) => {
    const angle = Math.atan2(spot[1], spot[0]) + (pen.random() - 0.5) * 2.2;
    pen.leaf(spot, angle, {
      length: 1.1 + pen.random() * 0.35,
      widthShare: 0.5,
      color: leafTone(leafTones, light),
      ink: i % 4 ? null : fadeColor('#3f5226', 0.8),
      lineWidth: 0.13,
    });
  });
}

/** Feuillu en taches de lavis fondues, sans contour net. */
export function drawWashedBroadleaf(pen: PlantPen) {
  castClumpShadow(pen, CLUMPS, SHADOW_DISTANCE);
  for (const [x, y, radius] of CLUMPS) {
    const color = Math.hypot(x, y) < 4 ? fadeColor(WASH_TONES.dark, 0.5) : WASH_TONES.dark;
    pen.dab(x, y, radius * 0.9, radius * 0.9, 0, color);
  }
  drawWoodBranches(pen, 7, 3, 0.85);
  for (const clump of CLUMPS) {
    const light = lightAt(clump[0], clump[1], 9);
    drawWashLayers(pen, clump, light);
    drawWashEdge(pen, clump, light);
  }
}

/** Les couches de lavis, de plus en plus petites et claires vers le haut à gauche. */
function drawWashLayers(pen: PlantPen, [x, y, radius]: Clump, light: number) {
  for (let layer = 0; layer < WASH_LAYERS; layer++) {
    const reach = radius * (1.04 - layer * 0.17),
      center: Point = [x - layer * 0.13 * radius * 0.6, y - layer * 0.14 * radius * 0.6],
      border: Point[] = [];
    for (let i = 0; i < WASH_EDGE_POINTS; i++)
      border.push(pointAt((i / WASH_EDGE_POINTS) * TAU, reach * (0.86 + pen.random() * 0.26), center));
    border.push(border[0], border[1]);
    pen.fillShape(smoothCurve(border, 4), fadeColor(leafTone(WASH_TONES, light - 0.34 + layer * 0.17), 0.62));
  }
}

/** Les touches du bord, foncées à l'ombre puis claires à la lumière, et un trait léger dans le creux. */
function drawWashEdge(pen: PlantPen, [x, y, radius]: Clump, light: number) {
  for (let i = 0; i < 9; i++) {
    const angle = -0.6 + (i / 9) * 2.9 + pen.random() * 0.2,
      [dabX, dabY] = pointAt(angle, radius * (0.9 + pen.random() * 0.18), [x, y]),
      color = fadeColor(leafTone(WASH_TONES, light - 0.35), 0.75);
    pen.dab(dabX, dabY, 0.5 + pen.random() * 0.3, 0.32, angle + 1.2, color);
  }
  for (let i = 0; i < 8; i++) {
    const angle = 2.4 + (i / 8) * 2.9 + pen.random() * 0.2,
      [dabX, dabY] = pointAt(angle, radius * (0.72 + pen.random() * 0.38), [x, y]),
      color = fadeColor(leafTone(WASH_TONES, light + 0.42), 0.8);
    pen.dab(dabX, dabY, 0.48 + pen.random() * 0.3, 0.3, angle + 1.2, color);
  }
  for (let i = 0; i < 4; i++) {
    const angle = -0.1 + i * 0.42,
      hollow = [0.98, 1.03, 0.97].map((share, step) => pointAt(angle + step * 0.17, radius * share, [x, y]));
    pen.stroke(hollow, 0.2, fadeColor(pen.palette.ink, 0.6));
  }
}
