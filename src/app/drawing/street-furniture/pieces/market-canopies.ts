/**
 * market-canopies
 * Les toiles des étals : auvent rayé à l'ourlet festonné, parasol à huit pans, et tente carrée à fanion.
 */
import { TAU } from '../../../core/constants.js';
import { boxPoints, type Point, roundPoints, shiftTone } from '../../city-houses/house-pen.js';
import type { SacredPen } from '../../sacred-buildings/sacred-pen.js';
import { pointAround } from '../../trade-houses/hand-shapes.js';
import { addPlacedPiece, type FurnitureScene, type Placement } from '../furniture-scene.js';
import { drawBeam, drawRimmedDisc, smoothClosed } from '../shape-tools.js';

const STRIPE_WIDTH = 1.55;
/** Un feston de l'ourlet : part de sa largeur, puis ce qui dépasse vers le bas. */
const SCALLOP: Point[] = [
  [0, 0],
  [0.25, 0.42],
  [0.5, 0.6],
  [0.75, 0.42],
];
/** Plis de l'auvent, en part de sa largeur. */
const AWNING_FOLDS = [-0.3, 0.02, 0.33];
const CLOTH_GLINT = 'rgba(255,250,232,.22)';
const PARASOL_PANELS = 8;
/** Creux de l'ourlet entre deux baleines, en part du rayon. */
const PARASOL_HEM = [1, 0.955, 0.94, 0.955];
/** Rayures d'un pan de tente, et creux de son bord tendu. */
const TENT_STRIPES = 7;
const TENT_SLACK = 0.1;
/** Le sommet de la tente, un peu de travers. */
const TENT_TOP: Point = [0.15, -0.1];
const PENNANT = smoothClosed(
  [
    [0.2, -0.2],
    [1.4, -0.75],
    [2.6, -0.35],
    [3.7, -0.9],
    [3.2, -0.15],
    [3.6, 0.55],
    [2.4, 0.45],
    [1.3, 0.2],
  ],
  3,
);

/** Éclaire ou assombrit un pan de toile selon son orientation. */
function shadePanel(pen: SacredPen, panel: Point[], shadow: number) {
  const { shadeAlpha, lightAlpha } = pen.look;
  if (shadow > 0.5) pen.fill(panel, pen.shade(shadeAlpha * shadow * 1.05));
  else pen.fill(panel, `rgba(255,250,230,${lightAlpha * (0.8 - shadow)})`);
}

/** Ajoute un auvent rayé, ourlet vers le bas ; `clothRank` choisit sa couleur. */
export function addAwning(
  scene: FurnitureScene,
  x: number,
  y: number,
  width: number,
  height: number,
  clothRank: number,
) {
  const { pen, look } = scene,
    // un nombre impair de rayures : les deux bords sont de couleur
    stripeCount = Math.round(width / STRIPE_WIDTH) | 1,
    hemY = height / 2 - 0.3,
    hem = Array.from({ length: stripeCount }, (_, i) =>
      SCALLOP.map(([share, drop]): Point => [width / 2 - (width * (i + share)) / stripeCount, hemY + drop]),
    ).flat(),
    cloth: Point[] = [[-width / 2, -height / 2], [width / 2, -height / 2], ...hem, [-width / 2, hemY]];
  const draw = () => {
    pen.castShadow(cloth, 1.5);
    pen.fill(cloth, shiftTone(look.canvas, 0.1));
    pen.inside(cloth, () => {
      drawStripes(pen, width, height, stripeCount, look.cloths[clothRank]);
      drawAwningFolds(pen, width, height);
    });
    pen.shadeAcross(cloth, 0, 0, width, height + 1, 0.9);
    pen.stroke([-width / 2, height / 2 - 0.75], [width / 2, height / 2 - 0.75], 0.2, pen.ink(0.65), 0.004);
    cloth.forEach((from, i) =>
      pen.stroke(from, cloth[(i + 1) % cloth.length], pen.look.outlineWidth * 0.6, pen.ink(), 0.004, 0.95),
    );
    drawBeam(pen, [-width / 2 - 0.2, 0.1 - height / 2], [width / 2 + 0.2, 0.1 - height / 2], 0.28);
  };
  addPlacedPiece(scene, { x, y }, { outlines: [boxPoints(0, 0, width, height)], rise: 2.4, draw });
}

function drawStripes(pen: SacredPen, width: number, height: number, stripeCount: number, color: string) {
  const stripeWidth = width / stripeCount;
  for (let i = 0; i < stripeCount; i++) {
    const left = i * stripeWidth - width / 2;
    if (i % 2 === 0)
      pen.fill(boxPoints(left + stripeWidth / 2, 0, stripeWidth, height + 3), shiftTone(color, pen.random(-0.04, 0.1)));
    if (i) pen.detail([left, -height / 2], [left, height / 2], 0.9, 0.7, 0.012);
  }
}

function drawAwningFolds(pen: SacredPen, width: number, height: number) {
  for (const place of AWNING_FOLDS) {
    const foldX = width * place;
    pen.stroke([foldX, 0.4 - height / 2], [foldX + 0.25, height / 2 - 0.6], 1, pen.shade(0.1), 0.05);
    pen.stroke([foldX + 0.7, 0.6 - height / 2], [foldX + 0.75, height / 2 - 1], 0.5, CLOTH_GLINT, 0.05);
  }
}

/** Ajoute un parasol, un pan de couleur sur deux. */
export function addParasol(scene: FurnitureScene, placement: Placement, radius: number, clothRank: number) {
  const { pen, look } = scene,
    hemLength = PARASOL_HEM.length,
    pointCount = PARASOL_PANELS * hemLength,
    hem = Array.from({ length: pointCount }, (_, i) =>
      pointAround(0, 0, ((i + hemLength / 2) / pointCount) * TAU, radius * PARASOL_HEM[i % hemLength]),
    );
  const draw = () => {
    pen.castShadow(hem, 1.6);
    for (let i = 0; i < PARASOL_PANELS; i++) {
      const edge = Array.from({ length: hemLength + 1 }, (_, step) => hem[(i * hemLength + step) % pointCount]),
        panel: Point[] = [[0, 0], ...edge],
        middle = ((i + 1) / PARASOL_PANELS) * TAU;
      pen.fill(panel, i % 2 ? shiftTone(look.canvas, 0.1) : shiftTone(look.cloths[clothRank], 0.04));
      shadePanel(pen, panel, pen.shadowOf(Math.cos(middle), Math.sin(middle)));
      pen.stroke(
        pointAround(0, 0, middle, radius * 0.45),
        pointAround(0, 0, middle + 0.05, radius * 0.86),
        0.17,
        pen.ink(0.45),
        0.08,
      );
    }
    for (let i = 0; i < PARASOL_PANELS; i++)
      pen.stroke([0, 0], hem[i * hemLength], pen.look.outlineWidth * 0.5, pen.ink(0.95), 0.012, 0.6);
    pen.outline(
      hem.map(([x, y]) => [x * 0.84, y * 0.84]),
      0.15,
    );
    pen.outline(hem, pen.look.outlineWidth * 0.65);
    drawRimmedDisc(pen, 0, 0, 0.44, 0.24, pen.accents.gold);
  };
  addPlacedPiece(scene, placement, { outlines: [roundPoints(0, 0, radius, 8, Math.PI / 8)], rise: 2.8, draw });
}

/** Ajoute une tente carrée en pointe, tendue par ses quatre coins, et son fanion. */
export function addPeakedTent(scene: FurnitureScene, x: number, y: number, side: number, clothRank: number) {
  const { pen, look } = scene,
    corners = boxPoints(0, 0, side, side);
  const draw = () => {
    pen.castShadow(corners, 1.4);
    corners.forEach((from, i) =>
      drawTentPanel(pen, from, corners[(i + 1) % corners.length], look.cloths[clothRank], look.canvas),
    );
    for (const corner of corners) {
      pen.stroke(TENT_TOP, corner, pen.look.outlineWidth * 0.6, pen.ink(), 0.012, 0.65);
      pen.stroke(corner, [corner[0] * 1.13, corner[1] * 1.13], 0.22, pen.ink(0.9));
      drawRimmedDisc(pen, ...corner, 0.24, 0.18, pen.accents.gold);
    }
    drawRimmedDisc(pen, ...TENT_TOP, 0.38, 0.22, pen.accents.gold);
    pen.castShadow(PENNANT, 1);
    pen.fill(PENNANT, shiftTone(pen.accents.gold, 0.05));
    pen.stroke([0.5, -0.15], [2.9, -0.1], 0.15, pen.ink(0.6), 0.05);
    pen.outline(PENNANT, 0.28);
  };
  addPlacedPiece(scene, { x, y }, { outlines: [corners], rise: 3.6, draw });
}

/** Un des quatre pans : ses rayures en éventail et son bord creusé. */
function drawTentPanel(pen: SacredPen, from: Point, to: Point, color: string, canvas: string) {
  const middle: Point = [(from[0] + to[0]) / 2, (from[1] + to[1]) / 2],
    edge = Array.from({ length: TENT_STRIPES + 1 }, (_, i): Point => {
      const share = i / TENT_STRIPES,
        slack = TENT_SLACK * Math.sin(Math.PI * share);
      return [
        from[0] + (to[0] - from[0]) * share - middle[0] * slack,
        from[1] + (to[1] - from[1]) * share - middle[1] * slack,
      ];
    });
  for (let i = 0; i < TENT_STRIPES; i++) {
    pen.fill(
      [TENT_TOP, edge[i], edge[i + 1]],
      i % 2 ? shiftTone(canvas, 0.1) : shiftTone(color, pen.random(-0.02, 0.08)),
    );
    if (i) pen.detail(TENT_TOP, edge[i], 0.9, 0.6, 0.01);
  }
  shadePanel(pen, [TENT_TOP, ...edge], pen.shadowOf(...middle));
  for (let i = 0; i < TENT_STRIPES; i++)
    pen.stroke(edge[i], edge[i + 1], pen.look.outlineWidth * 0.68, pen.ink(), 0.01, 0.95);
}
