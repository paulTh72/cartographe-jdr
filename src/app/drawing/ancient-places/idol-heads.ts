/**
 * idol-heads
 * Le visage des statues colossales, un par style de carte : déesse au soleil, chevalier heaumé, ancêtre à cornes,
 * masque d'or et dieu-pieuvre. Le même visage coiffe la grande idole et sort de terre dans les ruines.
 * Dessiné autour de (0, 0), le milieu du visage, dans un cadre d'environ 14 × 20 agrandi par `scale`.
 */
import { smoothCurve } from '../sea-waves/wave-brush.js';
import { SETTLEMENT_COLORS } from '../settlements/tools/settlement-colors.js';
import type { SettlementPen } from '../settlements/tools/settlement-pen.js';
import { ellipseArc } from '../settlements/tools/shapes.js';
import { type Point, pointsAround } from '../ships/ship-surfaces.js';

/** Dessine un visage ; `color` est sa pierre et `accent` l'or ou le métal de sa coiffe. */
export type IdolHeadDrawing = (pen: SettlementPen, scale: number, color: string, accent: string) => void;

const FACE = '-5.4,-5 -5.8,0 -5,4.4 -2.8,7.6 0,8.8 2.8,7.6 5,4.4 5.8,0 5.4,-5 3,-8 -3,-8 -5.4,-5';
const SUN_RAYS = 11;

/** Forme lissée, peinte et cernée. */
function drawForm(pen: SettlementPen, points: string, scale: number, color: string, width: number, shade = 0.8) {
  const form = smoothCurve(pointsAround([0, 0], points, scale), 4);
  pen.face(form, color, { shade });
  pen.line([...form, form[0]], width, 1, 1);
}

/** Trait qui suit les points d'un visage, plus épais sur un grand visage. */
function carve(pen: SettlementPen, points: string, scale: number, width = 0.7) {
  pen.line(pointsAround([0, 0], points, scale), width * (0.7 + 0.3 * scale), 0.95, 4);
}

/** Yeux clos, nez et bouche d'un visage calme. */
function drawCalmFeatures(pen: SettlementPen, scale: number) {
  for (const side of [-1, 1]) {
    pen.fill(
      smoothCurve(pointsAround([side * 2.7 * scale, -0.6 * scale], '-1.8,0 0,-1.1 1.8,0 0,1 -1.8,0', scale), 3),
      pen.shadeColor(1.3),
    );
    carve(pen, `${side * 4.4},-0.6 ${side * 2.7},0.5 ${side * 1.1},-0.4`, scale, 0.8);
    carve(pen, `${side * 4.8},-2.4 ${side * 2.9},-3.4 ${side * 1},-2.3`, scale, 0.75);
  }
  carve(pen, '0.9,-2.2 1,1 1.7,2.5 0.2,3 -0.9,2.6', scale, 0.7);
  carve(pen, '-2,5 -0.7,4.6 0,4.9 0.7,4.6 2.1,5', scale, 0.8);
  carve(pen, '-1.1,6.1 0,6.5 1.2,6', scale, 0.55);
  pen.fill(pointsAround([0, 0], '1,-1.6 1.8,2.5 3,4 1.4,3.4 0.4,3', scale), pen.shadeColor(0.6));
}

/** Déesse couronnée de rayons, ses cheveux en longues mèches (aquarelle). */
export const drawSunGoddessHead: IdolHeadDrawing = (pen, scale, color, accent) => {
  const center: Point = [0, -2.4 * scale];
  ellipseArc(center, [1, 1], Math.PI * 1.04, Math.PI * 1.96, SUN_RAYS).forEach(([tipX, tipY], i) => {
    const dx = tipX - center[0],
      dy = tipY - center[1],
      reach = (i % 2 ? 11.4 : 13.6) * scale,
      half = 1.05 * scale;
    pen.outlinedFace(
      [
        [center[0] + dx * 7 * scale - dy * half, center[1] + dy * 7 * scale + dx * half],
        [center[0] + dx * reach, center[1] + dy * reach],
        [center[0] + dx * 7 * scale + dy * half, center[1] + dy * 7 * scale - dx * half],
      ],
      accent,
      0.7,
      { shade: 0.4 },
    );
  });
  drawForm(pen, '-7,-4 -7.6,2 -8,9 -4,9.6 0,8 4,9.6 8,9 7.6,2 7,-4 4,-9.4 -4,-9.4 -7,-4', scale, color, 1);
  for (const side of [-1, 1])
    for (const x of [5.9, 6.9]) carve(pen, `${side * x * 0.92},-3 ${side * x},2 ${side * x * 0.96},8`, scale, 0.5);
  drawForm(pen, FACE, scale, color, 0.85, 0.6);
  drawForm(pen, '-6.4,-4.4 -6,-7.4 0,-9.2 6,-7.4 6.4,-4.4 0,-6 -6.4,-4.4', scale, accent, 0.8, 0.5);
  drawCalmFeatures(pen, scale);
};

/** Chevalier au grand heaume, une croix de métal sur la face (Brigandine). */
export const drawKnightHead: IdolHeadDrawing = (pen, scale, color, accent) => {
  drawForm(pen, '-1.4,-9 -3.4,-13.4 0,-17.4 3.8,-13.6 1.6,-9 -1.4,-9', scale, accent, 0.85);
  carve(pen, '-1.2,-10 -1.2,-13 0,-15.6', scale, 0.5);
  carve(pen, '0.8,-10 1.6,-12.4 1.2,-14.6', scale, 0.5);
  const helm = pointsAround([0, 0], '-6.4,-7.6 -7,5 -4,8.8 0,10.4 4,8.8 7,5 6.4,-7.6 3.4,-9.8 -3.4,-9.8', scale);
  pen.outlinedFace(helm, color, 1.1, { shade: 0.85 });
  const cross = pointsAround(
    [0, 0],
    '-0.9,-9 0.9,-9 1.1,-3.2 6.4,-3.4 6.6,-1.2 1.1,-0.8 0.9,9.6 -0.9,9.6 -1.1,-0.8 -6.6,-1.2 -6.4,-3.4 -1.1,-3.2',
    scale,
  );
  pen.outlinedFace(cross, accent, 0.7, { shade: 0.5 });
  for (const side of [-1, 1]) {
    pen.fill(
      pointsAround([0, 0], `${side * 1.7},-2.7 ${side * 5.8},-2.8 ${side * 5.8},-1.7 ${side * 1.7},-1.5`, scale),
      pen.ink(0.95),
    );
    for (const [x, y] of [
      [2.6, 2],
      [4.2, 2],
      [2.6, 4],
      [4.2, 4],
      [2.6, 6],
    ])
      pen.dot([side * x * scale, y * scale], 0.42 * scale, pen.ink(0.95));
  }
};

/** Ancêtre au casque à cornes et à la barbe tressée (DnD encre). */
export const drawHornedHead: IdolHeadDrawing = (pen, scale, color, accent) => {
  for (const side of [-1, 1]) {
    const horn = [
      [5, -6],
      [9, -7.4],
      [11.4, -10.6],
      [11, -15],
      [8.8, -11.4],
      [5.4, -9.6],
    ]
      .map(([x, y]) => `${side * x},${y}`)
      .join(' ');
    drawForm(pen, `${horn} ${side * 5},-6`, scale, SETTLEMENT_COLORS.parchment, 0.9);
    carve(pen, `${side * 7},-9.6 ${side * 7.4},-7.4`, scale, 0.5);
    carve(pen, `${side * 9},-11 ${side * 10},-8.6`, scale, 0.5);
  }
  drawForm(pen, FACE, scale, color, 0.9);
  drawForm(
    pen,
    '-5.8,1 -6.6,7 -4.4,12 -2,14 0,17.4 2,14 4.4,12 6.6,7 5.8,1 3,3.4 0,2.8 -3,3.4 -5.8,1',
    scale,
    color,
    0.95,
  );
  for (const x of [-4.2, -2.4, 2.4, 4.2]) carve(pen, `${x},4 ${x * 1.08},8 ${x * 0.7},12`, scale, 0.55);
  for (const y of [8, 10.4, 12.8]) carve(pen, `-1.4,${y - 0.6} 0,${y + 0.8} 1.4,${y - 0.6}`, scale, 0.6);
  carve(pen, '-2,5.6 0,5 2,5.6', scale, 0.9);
  drawForm(pen, '-6.2,-3.6 -6,-7.4 0,-11.4 6,-7.4 6.2,-3.6 0,-4.6 -6.2,-3.6', scale, accent, 0.95);
  pen.outlinedFace(pointsAround([0, 0], '-1.1,-11 1.1,-11 1.2,-3 0.8,1.4 -0.8,1.4 -1.2,-3', scale), accent, 0.75);
  for (const side of [-1, 1]) {
    pen.dot([side * 2.9 * scale, -1.5 * scale], 0.95 * scale, pen.ink(0.95));
    carve(pen, `${side * 4.9},-3 ${side * 2.8},-3 ${side * 1.4},-1.7`, scale, 0.95);
  }
};

/** Masque d'or à longue coiffe rayée (DnD peint). */
export const drawGoldenMaskHead: IdolHeadDrawing = (pen, scale, _color, accent) => {
  const headdress =
    '-4,-9.4 -7.4,-5 -9.4,3 -10,10 -5,10.6 -4.6,5 4.6,5 5,10.6 10,10 9.4,3 7.4,-5 4,-9.4 0,-10.6 -4,-9.4';
  drawForm(pen, headdress, scale, SETTLEMENT_COLORS.blue, 1);
  const band = pen.color(accent);
  for (const side of [-1, 1])
    for (const y of [-3, 0.4, 3.8, 7.2])
      pen.taperedLine(
        pointsAround([0, 0], `${side * 5.6},${y + 1} ${side * (8 + y * 0.16)},${y}`, scale),
        1.15 * scale,
        band,
        0.8,
        1,
      );
  drawForm(pen, FACE, scale, accent, 0.9, 0.7);
  drawCalmFeatures(pen, scale);
  drawForm(pen, '-1.5,8 -1.2,12 0,13.6 1.2,12 1.5,8 -1.5,8', scale, SETTLEMENT_COLORS.blue, 0.8);
  drawForm(pen, '-6,-4.6 -5.6,-7 0,-8.4 5.6,-7 6,-4.6 0,-5.8 -6,-4.6', scale, accent, 0.75);
  pen.dot([0, -9.4 * scale], 1.9 * scale + 0.4, pen.style.ink);
  pen.dot([0, -9.4 * scale], 1.9 * scale, pen.color(SETTLEMENT_COLORS.red));
  pen.dot([-0.6 * scale, -10 * scale], 0.6 * scale, pen.light(0.5));
};

/** Tentacules de la barbe, de la tête vers le bout enroulé. */
const OCTOPUS_TENTACLES = [
  '-4,3 -7.6,6 -8.6,10.6 -11.4,11.6 -11.2,9.4',
  '4,3 7.6,6 8.4,11 11.2,12 11.2,9.6',
  '-2.6,4 -4.8,8.6 -4,13 -6.4,15.2 -7.4,13.2',
  '2.6,4 4.8,8.6 4,13.4 6.4,15.4 7.4,13.2',
  '0,4 0.8,9 -0.8,13 0.6,16.4 2.2,15',
];

/** Barbe de tentacules à ventouses. */
function drawTentacleBeard(pen: SettlementPen, scale: number, color: string) {
  for (const points of OCTOPUS_TENTACLES) {
    const arm = pointsAround([0, 0], points, scale);
    pen.taperedLine(arm, 3.6 * scale + 1.5, pen.style.ink, 0.35, 8);
    pen.taperedLine(arm, 3.6 * scale, pen.color(color), 0.3, 8);
    pen.taperedLine(
      arm.map(([x, y]): Point => [x + 0.7 * scale, y + 0.2 * scale]),
      1.3 * scale,
      pen.shadeColor(0.7),
      0.3,
      8,
    );
    smoothCurve(arm, 3).forEach(([x, y], i) => {
      if (i > 1 && i < 10) pen.dot([x - 0.6 * scale, y], 0.42 * scale, pen.ink(0.75));
    });
  }
}

/** Dieu-pieuvre aux yeux sombres, sa barbe de tentacules (pirate). */
export const drawOctopusHead: IdolHeadDrawing = (pen, scale, color) => {
  drawTentacleBeard(pen, scale, color);
  drawForm(
    pen,
    '-5.4,4 -6.4,-1 -8.6,-6 -7.4,-12 -3,-15.4 3,-15.6 7.6,-12 8.6,-6 6.4,-1 5.4,4 0,5.6 -5.4,4',
    scale,
    color,
    1.1,
    0.95,
  );
  for (const side of [-1, 1]) {
    pen.fill(
      smoothCurve(
        pointsAround(
          [side * 3.3 * scale, -0.8 * scale],
          `${-2 * side},0.9 ${-0.6 * side},-1.3 ${2 * side},-1.4 ${1.4 * side},1.3 ${-2 * side},0.9`,
          scale,
        ),
        4,
      ),
      pen.ink(0.95),
    );
    carve(pen, `${side * 1},-1.4 ${side * 3},-3.4 ${side * 6},-3.4`, scale, 1.1);
    carve(pen, `${side * 2.6},-13 ${side * 3.8},-9.4 ${side * 2.6},-6`, scale, 0.6);
  }
  carve(pen, '0,-13.4 0.4,-9 0,-4.6', scale, 0.6);
  for (const [x, y] of [
    [-5.4, -9],
    [5.8, -8.4],
    [-4.8, -6.6],
    [1.7, -11.6],
  ])
    pen.dot([x * scale, y * scale], 0.55 * scale, pen.ink(0.5));
};
