/**
 * submerged-corals
 * Les coraux vus d'en haut, sous la surface : branchu, cerveau, en table, laitue et éponges en tuyaux.
 */
import { TAU } from '../../core/constants.js';
import type { SettlementPen } from '../settlements/tools/settlement-pen.js';
import type { Point } from '../ships/ship-surfaces.js';
import { closedCurve, disc, pointOnEllipse, ring, shifted, shrunk } from './reef-shapes.js';
import { CORAL_COLORS, type CoralColor } from './reef-tones.js';
import { fillSoft } from './reef-water.js';

/** Sortes de coraux. */
export type CoralKind = 'branching' | 'brain' | 'table' | 'lettuce' | 'tubes';

/** Un corail : sa sorte, son centre, son rayon et sa couleur. */
export type PlacedCoral = [kind: CoralKind, x: number, y: number, radius: number, color: CoralColor];

/** Un rond vu de biais : sa hauteur en part de sa largeur. */
const FLATNESS = 0.8;
/** Corail branchu : branches qui partent du centre, et fourches d'une branche. */
const MAIN_BRANCHES = 7;
const BRANCH_FORKS = 2;
/** Un corail cerveau plus petit que cela a moins de sillons, et plus fins. */
const SMALL_BRAIN_RADIUS = 4.5;
/** Corail en table : distance au centre des trois cercles de nervures. */
const TABLE_RINGS = [0.3, 0.52, 0.74];
/** Corail laitue : taille de chaque feuille, de la plus grande à la plus petite. */
const LETTUCE_LEAVES = [1, 0.74, 0.5, 0.27];
/** Éponges : place et rayon de chaque tuyau, en part du rayon de la touffe. */
const TUBES = [
  [-0.55, -0.45, 0.4],
  [0.3, -0.6, 0.36],
  [-0.75, 0.25, 0.32],
  [0.72, 0.05, 0.4],
  [-0.05, -0.02, 0.46],
  [-0.2, 0.62, 0.36],
  [0.45, 0.55, 0.33],
];

type CoralDrawing = (pen: SettlementPen, center: Point, radius: number, color: string) => void;

const DRAWINGS: Record<CoralKind, CoralDrawing> = {
  branching: drawBranchingCoral,
  brain: drawBrainCoral,
  table: drawTableCoral,
  lettuce: drawLettuceCoral,
  tubes: drawTubeSponges,
};

/** Dessine des coraux, du fond vers l'avant. */
export function drawCorals(pen: SettlementPen, corals: PlacedCoral[]) {
  const ordered = [...corals].sort((first, second) => first[2] - second[2]);
  for (const [kind, x, y, radius, color] of ordered) DRAWINGS[kind](pen, [x, y], radius, CORAL_COLORS[color]);
}

/** Ombre d'un corail sur le fond, à sa droite. */
function drawCoralShadow(pen: SettlementPen, [x, y]: Point, radius: number) {
  const center: Point = [x + radius * 0.22, y + radius * 0.3];
  fillSoft(pen, disc(pen, { center, radius, bumps: 10, hollow: 1, bump: 1 }), pen.shadeColor(2.4), radius * 0.12, 0.8);
}

/** Une branche : sa courbe et sa largeur. */
type Branch = [points: Point[], width: number];

/** Corail branchu, en trois passes (encre, couleur, rehaut) pour que les branches se fondent entre elles. */
function drawBranchingCoral(pen: SettlementPen, center: Point, radius: number, color: string) {
  drawCoralShadow(pen, center, radius * 0.85);
  const branches: Branch[] = [];
  for (let i = 0; i < MAIN_BRANCHES; i++) {
    const angle = (i / MAIN_BRANCHES) * TAU + pen.random(-0.2, 0.2);
    growBranch(pen, branches, {
      from: center,
      angle,
      length: radius * 0.42,
      width: radius * 0.15,
      forks: BRANCH_FORKS,
    });
  }
  const contour = 0.95 * pen.inkWidth;
  for (const [points, width] of branches) {
    pen.taperedLine(points, width + contour, pen.style.ink, 0.9, 4);
    pen.dot(points[2], (width * 0.9 + contour) / 2, pen.style.ink);
  }
  for (const [points, width] of branches) {
    pen.taperedLine(points, width, pen.color(color), 0.9, 4);
    pen.dot(points[2], width * 0.45, pen.color(color));
  }
  for (const [points, width] of branches)
    pen.taperedLine(shifted(points, -width * 0.16, -width * 0.18), width * 0.32, pen.light(0.6), 0.3, 4);
}

/** Départ d'une branche ; `forks` : combien de fois elle se divise encore. */
interface BranchStart {
  from: Point;
  angle: number;
  length: number;
  width: number;
  forks: number;
}

/** Ajoute une branche, puis les deux qui en partent. */
function growBranch(pen: SettlementPen, branches: Branch[], { from, angle, length, width, forks }: BranchStart) {
  const end = pointOnEllipse(from, length, length * FLATNESS, angle),
    middle: Point = [
      (from[0] + end[0]) / 2 + pen.random(-0.08, 0.08) * length,
      (from[1] + end[1]) / 2 + pen.random(-0.08, 0.08) * length,
    ];
  branches.push([[from, middle, end], width]);
  if (!forks) return;
  for (const turn of [-0.45, 0.42])
    growBranch(pen, branches, {
      from: end,
      angle: angle + turn * pen.random(0.75, 1.25),
      length: length * pen.random(0.6, 0.8),
      width: width * 0.78,
      forks: forks - 1,
    });
}

/** Corail cerveau : un dôme aux sillons en zigzag. */
function drawBrainCoral(pen: SettlementPen, center: Point, radius: number, color: string) {
  drawCoralShadow(pen, center, radius);
  const [x, y] = center,
    isSmall = radius <= SMALL_BRAIN_RADIUS,
    outline = closedCurve(
      Array.from({ length: 12 }, (_, i) => {
        const angle = ((i + 0.5) / 12) * TAU,
          reach = radius * (1 + 0.025 * Math.sin(angle * 2 + x) + 0.02 * Math.sin(angle * 3 + y));
        return pointOnEllipse(center, reach, reach * 0.84, angle);
      }),
      5,
    );
  pen.face(outline, color, {
    shadeStart: 0.4,
    shade: 0.8,
    drawTexture: () => {
      const rows = isSmall ? 3 : 6;
      for (let row = 0; row < rows; row++) {
        const groove = brainGroove(center, radius, row, -0.7 + (row * 1.45) / (rows - 1));
        pen.taperedLine(shifted(groove, -0.2, 0.5), 0.65, pen.light(0.42), 0.4, 4);
        pen.line(groove, isSmall ? 0.45 : 0.6, 0.8, 4);
      }
    },
  });
  pen.line(ring(outline), 0.95, 1, 1);
}

/** Un sillon de corail cerveau, à la hauteur `height` (de -1 en haut à 1 en bas). */
function brainGroove([x, y]: Point, radius: number, row: number, height: number): Point[] {
  return Array.from({ length: 15 }, (_, i): Point => {
    const across = -1 + i / 7,
      wiggle = (i % 2 ? 0.09 : -0.09) * (1 + 0.4 * Math.sin(i * 2 + row));
    return [x + across * radius, y + (height * (1 - 0.18 * across * across) + wiggle) * radius * 0.84];
  });
}

/** Corail en table : un plateau rond aux fines nervures. */
function drawTableCoral(pen: SettlementPen, center: Point, radius: number, color: string) {
  drawCoralShadow(pen, center, radius);
  const outline = disc(pen, { center, radius, bumps: 26, hollow: 0.93, bump: 1.03 });
  pen.face(outline, color, {
    shadeStart: 0.4,
    shade: 0.7,
    drawTexture: () => {
      for (const distance of TABLE_RINGS) {
        const count = 8 + distance * 22;
        for (let i = 0; i < count; i++)
          drawTableRib(pen, center, radius, distance, (i / count) * TAU + pen.random(-0.1, 0.1));
      }
    },
  });
  pen.line(ring(outline), 0.85, 1, 1);
}

/** Une nervure de corail en table, un peu tournante, avec un rehaut du côté éclairé. */
function drawTableRib(pen: SettlementPen, center: Point, radius: number, distance: number, angle: number) {
  const at = (extra: number) => {
    const reach = radius * (distance + extra);
    return pointOnEllipse(center, reach, reach * FLATNESS, angle + extra * 0.3);
  };
  pen.line([at(0), at(0.08), at(0.17)], 0.5, 0.75, 2);
  if (Math.cos(angle) + Math.sin(angle) < 0)
    pen.taperedLine(shifted([at(0.05), at(0.2)], 0.5, 0.3), 0.5, pen.light(0.55), 0.3, 1);
}

/** Corail laitue : des feuilles ondulées en rosace. */
function drawLettuceCoral(pen: SettlementPen, center: Point, radius: number, color: string) {
  drawCoralShadow(pen, center, radius);
  LETTUCE_LEAVES.forEach((size, leaf) => {
    const leafCenter: Point = [center[0] - leaf * 0.02 * radius, center[1] - leaf * 0.03 * radius],
      outline = disc(pen, {
        center: leafCenter,
        radius: radius * size,
        bumps: 18 - leaf * 3,
        hollow: 0.88,
        bump: 1.06,
      }),
      folds = 16 - leaf * 3;
    pen.face(outline, color, { shadeStart: 0.35, shade: 0.9 });
    pen.fill(outline, pen.light(0.08 + leaf * 0.07));
    pen.line(ring(outline), leaf ? 0.7 : 0.95, leaf ? 0.85 : 1, 1);
    for (let i = 0; i < folds; i++) {
      const at = (share: number) =>
        pointOnEllipse(center, radius * size * share, radius * size * share * FLATNESS, (i / folds) * TAU + leaf * 0.2);
      pen.line([at(0.92), at(0.83), at(0.76)], 0.4, 0.6, 2);
    }
  });
}

/** Éponges en tuyaux : des bouches rondes serrées. */
function drawTubeSponges(pen: SettlementPen, [x, y]: Point, radius: number, color: string) {
  drawCoralShadow(pen, [x, y], radius);
  const roundness = { bumps: 8, hollow: 0.97, bump: 1.03, flatness: 0.86 };
  for (const [dx, dy, size] of TUBES) {
    const center: Point = [x + dx * radius, y + dy * radius * 0.85],
      rim = disc(pen, { center, radius: radius * size, ...roundness });
    pen.face(rim, color, { shadeStart: 0.35, shade: 1 });
    pen.line(ring(rim), 0.75, 1, 1);
    const mouth: Point = [center[0] + 0.1, center[1] + 0.1];
    pen.fill(disc(pen, { center: mouth, radius: radius * size * 0.52, ...roundness }), pen.ink(0.82));
    pen.taperedLine(shrunk(rim.slice(16, 28), center, 0.78), 0.6, pen.light(0.7), 0.2, 1);
  }
}
