/**
 * watchtowers
 * Les tours de guet du poste-frontière qui n'existent pas ailleurs : la tour de rondins et le mât de vigie.
 * Toutes ont le pied centré en (0, 0).
 */
import { SETTLEMENT_COLORS } from '../../settlements/tools/settlement-colors.js';
import type { SettlementPen } from '../../settlements/tools/settlement-pen.js';
import { boxFaces } from '../../settlements/tools/shapes.js';
import { drawRoofing, surfaceBetween } from '../../settlements/tools/textures.js';
import { drawCone, drawDrum, drawFlag } from '../../settlements/buildings/round-towers.js';
import { type Point, pointsAround, readPoints } from '../../ships/ship-surfaces.js';
import { drawPostFoot } from './barrier.js';

const { wood: WOOD, darkWood: DARK_WOOD, brown: BROWN, blackFlag: BLACK_FLAG } = SETTLEMENT_COLORS;
/** Hauteur du plancher de la tour de rondins. */
const LOG_TOWER_FLOOR = -32;
/** Pieds et têtes des quatre poteaux, du fond vers l'avant. */
const LOG_TOWER_POSTS: [Point, Point][] = [
  [
    [-3, -6],
    [-1, LOG_TOWER_FLOOR],
  ],
  [
    [14, -5],
    [11, LOG_TOWER_FLOOR],
  ],
  [
    [-10, 0],
    [-7, LOG_TOWER_FLOOR + 3],
  ],
  [
    [8, 1],
    [5, LOG_TOWER_FLOOR + 3],
  ],
];
/** Mât de vigie : hauteur, et nid où se tient le guetteur. */
const MAST_TOP = -62;
const NEST_Y = -44;

/** Tour de rondins : quatre poteaux croisillonnés, une loge de planches et un toit débordant. */
export function drawLogTower(pen: SettlementPen, flag: string) {
  for (const [foot, head] of LOG_TOWER_POSTS) pen.post(foot, head, 3.4, 2.1, WOOD);
  pen.post([-9, -8], [5, -26], 1.9, 0.9, WOOD);
  pen.post([7, -8], [-6, -26], 1.9, 0.9, WOOD);
  pen.post([-10, -16], [8, -16], 2, 1, WOOD);
  drawLadder(pen, [11, 1], [9, LOG_TOWER_FLOOR + 4]);
  const { front, side } = boxFaces(-10, LOG_TOWER_FLOOR + 3, 18, 9, 9);
  pen.fill(readPoints('-9,-36 -9,-47 8,-47 16,-50 16,-40 8,-36'), pen.color(SETTLEMENT_COLORS.opening));
  pen.outlinedFace(side, WOOD, 1, { dark: 0.6 });
  pen.outlinedFace(front, WOOD, 1.15, {
    shade: 0.45,
    drawTexture: () => {
      for (const y of [-31.2, -33.6, -36])
        pen.line(
          [
            [-10, y],
            [-1, y + 0.3],
            [8, y],
          ],
          0.55,
          0.75,
          3,
        );
    },
  });
  for (const x of [-9, 7, 16]) pen.post([x, x > 10 ? -40 : -37], [x, x > 10 ? -50 : -48], 2.1, 1.1, WOOD);
  drawOverhangingRoof(pen);
  drawFlag(pen, 4, -65, 11, flag);
}

/** Toit de bardeaux de la tour de rondins, à deux pans, ses chevrons croisés au sommet. */
function drawOverhangingRoof(pen: SettlementPen) {
  const peak: Point = [4, -66],
    left: Point = [-14, -46],
    middle: Point = [10, -45],
    right: Point = [21, -51];
  pen.outlinedFace([middle, peak, right], BROWN, 1, {
    dark: 0.55,
    drawTexture: () => drawRoofing(pen, 'tile', surfaceBetween(peak, peak, right, middle), 11, 18),
  });
  pen.outlinedFace([left, peak, middle], BROWN, 1.2, {
    shade: 0.5,
    drawTexture: () => drawRoofing(pen, 'tile', surfaceBetween(peak, peak, middle, left), 20, 20),
  });
}

/** Échelle entre deux points. */
function drawLadder(pen: SettlementPen, [footX, footY]: Point, [topX, topY]: Point) {
  const rungs = Math.round((footY - topY) / 3.4);
  for (const dx of [0, 4]) pen.segment([footX + dx, footY], [topX + dx, topY], 1);
  for (let i = 1; i < rungs; i++) {
    const share = i / rungs,
      x = footX + (topX - footX) * share,
      y = footY + (topY - footY) * share;
    pen.segment([x, y], [x + 4, y + 0.2], 0.75);
  }
}

/** Mât de navire planté en terre : haubans, vergue à la voile déchirée, nid-de-pie et pavillon noir. */
export function drawMastLookout(pen: SettlementPen) {
  for (const x of [-15, -10, 11, 16]) pen.segment([x, 1], [x > 0 ? 2 : -2, NEST_Y + 6], 0.75, 0.9);
  for (const share of [0.15, 0.3, 0.45, 0.6, 0.75])
    for (const side of [-1, 1]) {
      const y = 1 + (NEST_Y + 5) * share,
        near = side * (10 - 8 * share),
        far = side * (15.5 - 13.5 * share);
      pen.line(
        [
          [near, y],
          [(near + far) / 2, y + 0.6],
          [far, y],
        ],
        0.5,
        0.8,
        2,
      );
    }
  pen.post([0, 2], [0.6, MAST_TOP], 4.6, 3, WOOD, 0.6);
  drawPostFoot(pen, 0, 2);
  drawTornSail(pen);
  for (const y of [-8, -13]) pen.line(pointsAround([0, y], '-2.4,-0.4 0,0.7 2.4,-0.4'), 1.1, 1, 3);
  drawDrum(pen, 0.5, NEST_Y, 7, 7, WOOD, { hasStones: false });
  for (const dx of [-5, -2.4, 0.4, 3, 5.4]) pen.segment([0.5 + dx, NEST_Y - 5.6], [0.5 + dx, NEST_Y + 1.2], 0.55, 0.9);
  for (const dx of [-4.5, 5]) pen.segment([0.5 + dx, NEST_Y - 6], [0.5 + dx, NEST_Y - 13], 1.2);
  drawCone(pen, 0.5, NEST_Y - 12, 8.4, 9, SETTLEMENT_COLORS.thatch);
  drawFlag(pen, 0.6, -64, 12, BLACK_FLAG);
  pen.dot([4, -73], 1, pen.color(SETTLEMENT_COLORS.parchment));
}

/** Voile déchirée qui pend de sa vergue, d'un seul côté du mât. */
function drawTornSail(pen: SettlementPen) {
  const sail: Point[] = [
    [1, -33],
    [15, -31],
    [15.6, -24],
    [13, -19],
    [11.4, -22],
    [9, -14],
    [6.6, -19],
    [4, -15],
    [1.6, -21],
  ];
  pen.outlinedFace(sail, SETTLEMENT_COLORS.parchment, 0.95, {
    shade: 0.6,
    drawTexture: () => {
      for (const x of [5, 9.4])
        pen.line(
          [
            [x, -33],
            [x + 1, -26],
            [x + 0.2, -16],
          ],
          0.5,
          0.6,
        );
    },
  });
  pen.post([-13, -34.4], [17, -31], 2.2, 1.2, DARK_WOOD);
}
