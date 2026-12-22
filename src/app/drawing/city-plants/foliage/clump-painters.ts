/**
 * clump-painters
 * Une touffe de feuilles peinte à la manière de chaque style : lavis et petites feuilles, gravure, boucles à la plume,
 * touches de peinture ou rangs de feuilles dentelées.
 */
import { TAU } from '../../../core/constants.js';
import { leafTone, type LeafTones } from '../../forest/trees/tree-pen.js';
import { fadeColor } from '../../plazas/plaza-colors.js';
import { type PlantPen, pointAt } from '../plant-pen.js';
import type { PlantStyle } from '../plant-palettes.js';
import type { Clump } from './clump-layouts.js';
import { createLeafEdge, fillClump, inkLeafEdge, traceLeafEdge } from './leaf-edge.js';

/** Peint une touffe qui reçoit cette lumière (0 à l'ombre, 1 en pleine lumière). */
type PaintClump = (pen: PlantPen, clump: Clump, leafTones: LeafTones, light: number) => void;

/** Feuilles peintes par unité de surface d'une touffe (son rayon au carré). */
const WATERCOLOR_LEAVES = 2.4;
const PAINTED_LEAVES = 7;
/** Feuilles qui couvrent le bord d'une touffe peinte, par unité de rayon. */
const PAINTED_EDGE_LEAVES = 7;
/** Part des feuilles à l'aquarelle soulignées d'un trait. */
const INKED_LEAF_SHARE = 0.34;

/** Place d'une feuille dans une touffe (entre -1 et 1) et sa lumière. */
type LeafSpot = [across: number, down: number, light: number];

/** Range les feuilles de l'ombre à la lumière, pour que les claires passent dessus. */
const darkestFirst = (first: LeafSpot, second: LeafSpot) => first[2] - second[2];

const paintWatercolorClump: PaintClump = (pen, clump, leafTones, light) => {
  const [x, y, radius] = clump,
    context = pen.context,
    edge = createLeafEdge(pen, clump, { scallopsPerUnit: 4.6, depth: 0.62, isRound: false });
  traceLeafEdge(context, edge);
  context.globalAlpha = 0.94;
  fillClump(pen, clump, leafTones, light);
  context.globalAlpha = 1;
  context.save();
  context.clip();
  pen.dab(x + radius * 0.45, y + radius * 0.5, radius * 0.75, radius * 0.5, -0.7, fadeColor(leafTones.dark, 0.25));
  const bloomAngle = pen.random() * 3;
  pen.dab(x - radius * 0.1, y - radius * 0.2, radius * 0.55, radius * 0.4, bloomAngle, fadeColor(leafTones.light, 0.3));
  context.restore();
  paintWatercolorLeaves(pen, clump, leafTones, light);
  inkLeafEdge(pen, edge, clump, pen.palette.outlineWidth * 0.85, 0.4);
};

/** Les petites feuilles au pinceau, dont quelques-unes sont soulignées. */
function paintWatercolorLeaves(pen: PlantPen, [x, y, radius]: Clump, leafTones: LeafTones, light: number) {
  const spots: LeafSpot[] = [];
  for (let i = 0; i < radius * radius * WATERCOLOR_LEAVES; i++) {
    const [across, down] = pen.randomInDisk();
    spots.push([across, down, light - (across + down) * 0.42 + (pen.random() - 0.5) * 0.6]);
  }
  for (const [across, down, leafLight] of spots.sort(darkestFirst)) {
    const angle = Math.atan2(down, across) + (pen.random() - 0.5) * 0.9,
      length = 1 + pen.random() * 0.4,
      stem: [number, number] = [x + across * radius * 0.78, y + down * radius * 0.78];
    pen.leaf(stem, angle, { length, widthShare: 0.42, color: fadeColor(leafTone(leafTones, leafLight), 0.8) });
    if (pen.random() < INKED_LEAF_SHARE) {
      const bow = Math.cos(angle) > Math.sin(angle) ? 0.2 : -0.2;
      pen.arc(stem, pointAt(angle, length, stem), bow, 0.15, fadeColor(pen.palette.ink, 0.65));
    }
  }
}

const engraveClump: PaintClump = (pen, clump, leafTones, light) => {
  const [x, y, radius] = clump,
    { ink, outlineWidth } = pen.palette,
    context = pen.context,
    edge = createLeafEdge(pen, clump, { scallopsPerUnit: 2.3, depth: 0.62, isRound: true }),
    hatchCount = Math.round(radius * 2.2);
  traceLeafEdge(context, edge);
  fillClump(pen, clump, leafTones, light);
  context.save();
  context.clip();
  for (let i = 0; i < hatchCount; i++) {
    if (pen.random() < 0.15) continue;
    const angle = -0.35 + ((i + pen.random() * 0.5) / hatchCount) * 2.2,
      outside = radius * (0.98 + pen.random() * 0.05),
      inside = radius * (0.42 + pen.random() * 0.32);
    pen.arc(pointAt(angle, outside, [x, y]), pointAt(angle + 0.2, inside, [x, y]), 0.1, 0.2, ink, 0.1);
  }
  context.restore();
  // petites feuilles en accolades, du côté de la lumière
  for (let i = 0; i < radius * 1.5; i++) {
    const [across, down] = pen.randomInDisk(),
      leafX = x + across * radius * 0.55 - radius * 0.15,
      leafY = y + down * radius * 0.55 - radius * 0.15;
    pen.arc([leafX - 0.45, leafY], [leafX + 0.1, leafY + 0.05], -0.55, 0.17, ink);
    pen.arc([leafX + 0.1, leafY + 0.05], [leafX + 0.6, leafY + 0.1], -0.55, 0.17, ink);
  }
  inkLeafEdge(pen, edge, clump, outlineWidth, 0);
};

const penClump: PaintClump = (pen, clump, leafTones, light) => {
  const [x, y, radius] = clump,
    { ink, outlineWidth } = pen.palette,
    edge = createLeafEdge(pen, clump, { scallopsPerUnit: 3.4, depth: 0.75, isRound: true });
  traceLeafEdge(pen.context, edge);
  fillClump(pen, clump, leafTones, light + 0.12);
  // boucles en deux rangs, seulement du côté de l'ombre
  for (const ring of [0.72, 0.46])
    for (let angle = -0.9; angle < 2.6; angle += (0.62 / ring) * 0.75) {
      if (pen.random() < 0.28) continue;
      const turned = angle + pen.random() * 0.3,
        middle = pointAt(turned, radius * ring, [x, y]),
        half = 0.42 + pen.random() * 0.16,
        across = turned + Math.PI / 2;
      pen.stroke(
        [pointAt(across, -half, middle), pointAt(turned, half * 0.75, middle), pointAt(across, half, middle)],
        0.2,
        ink,
        0.25,
      );
    }
  for (let i = 0; i < 4; i++) {
    const angle = 0.1 + i * 0.36 + pen.random() * 0.15,
      insideX = x + Math.cos(angle) * radius * (0.72 - pen.random() * 0.12),
      insideY = y + Math.sin(angle) * radius * (0.72 - pen.random() * 0.1);
    pen.arc(pointAt(angle, radius * 0.98, [x, y]), [insideX, insideY], 0.12, 0.17, ink);
  }
  inkLeafEdge(pen, edge, clump, outlineWidth, 0.04);
};

const paintThickClump: PaintClump = (pen, [x, y, radius], leafTones, light) => {
  pen.dab(x + 0.35, y + 0.4, radius * 1.02, radius * 1.02, 0, fadeColor(leafTones.dark, 0.8));
  pen.dab(x, y, radius * 0.9, radius * 0.9, 0, leafTone(leafTones, light - 0.22));
  const spots: LeafSpot[] = [],
    edgeCount = radius * PAINTED_EDGE_LEAVES;
  for (let i = 0; i < radius * radius * PAINTED_LEAVES; i++) {
    const [across, down] = pen.randomInDisk();
    spots.push([across, down, 0.5 - (across + down) * 0.5 + (pen.random() - 0.5) * 0.4]);
  }
  for (let i = 0; i < edgeCount; i++) {
    const angle = (i / edgeCount) * TAU + pen.random() * 0.2,
      [across, down] = pointAt(angle, 0.86 + pen.random() * 0.12),
      edgeLight = 0.5 - (Math.cos(angle) + Math.sin(angle)) * 0.38;
    spots.push([across, down, edgeLight + (pen.random() - 0.5) * 0.35]);
  }
  for (const [across, down, leafLight] of spots.sort(darkestFirst)) {
    const angle = Math.atan2(down, across) + (pen.random() - 0.5) * 1.3,
      length = 0.95 + pen.random() * 0.5,
      color = leafTone(leafTones, (leafLight - 0.5) * 1.45 + light + 0.06);
    pen.leaf([x + across * radius * 0.95, y + down * radius * 0.95], angle, { length, widthShare: 0.42, color });
  }
};

const washClump: PaintClump = (pen, clump, leafTones, light) => {
  const [x, y, radius] = clump,
    { ink, outlineWidth } = pen.palette,
    context = pen.context,
    edge = createLeafEdge(pen, clump, { scallopsPerUnit: 3.9, depth: 0.66, isRound: false });
  traceLeafEdge(context, edge);
  fillClump(pen, clump, leafTones, light);
  context.save();
  context.clip();
  for (let i = 0; i < radius * 1.3; i++) {
    const angle = 0.05 + i * 0.33 + pen.random() * 0.2;
    if (angle > 1.7) break;
    const insideX = x + Math.cos(angle - 0.12) * radius * (0.66 + pen.random() * 0.15),
      insideY = y + Math.sin(angle - 0.12) * radius * (0.66 + pen.random() * 0.15);
    pen.arc(pointAt(angle, radius, [x, y]), [insideX, insideY], -0.12, 0.16, fadeColor(ink, 0.8));
  }
  context.restore();
  for (const ring of [0.6, 0.26]) drawToothedLeafRow(pen, clump, ring, leafTones.light);
  inkLeafEdge(pen, edge, clump, outlineWidth * 0.92, 0.02);
};

/** Un rang de feuilles dentelées, à `ring` fois le rayon, du côté de l'ombre. */
function drawToothedLeafRow(pen: PlantPen, [x, y, radius]: Clump, ring: number, highlight: string) {
  const ink = pen.palette.ink,
    step = (0.95 / ring / radius) * 1.15;
  for (let angle = -0.95; angle < 2.75; angle += step) {
    if (pen.random() < 0.2) continue;
    const turned = angle + (pen.random() - 0.5) * step * 0.5,
      middle = pointAt(turned, radius * ring, [x - 0.15, y - 0.15]),
      half = 0.55 + pen.random() * 0.25,
      across = turned + Math.PI / 2,
      left = pointAt(across, -half * 0.7, middle),
      right = pointAt(across, half * 0.7, middle),
      tip = pointAt(turned, half * 1.2, middle);
    pen.fillShape([left, tip, right], fadeColor(highlight, 0.35));
    pen.arc(left, tip, 0.18, 0.2, ink, 0.3);
    pen.arc(tip, right, 0.18, 0.17, ink, 0.3);
  }
}

/** La façon de peindre une touffe dans chaque style. */
export const CLUMP_PAINTERS: Record<PlantStyle, PaintClump> = {
  aquarelle: paintWatercolorClump,
  brigandine: engraveClump,
  dnd_encre: penClump,
  dnd_atlas: paintThickClump,
  pirate: washClump,
};
