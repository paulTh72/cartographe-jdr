/**
 * greenery
 * Arbres des lieux habités : feuillu, cyprès et palmier, et les touffes d'herbe.
 */
import { smoothCurve } from '../../sea-waves/wave-brush.js';
import { type Point, pointBetween, pointsAround, readPoints } from '../../ships/ship-surfaces.js';
import { SETTLEMENT_COLORS } from '../tools/settlement-colors.js';
import type { SettlementPen } from '../tools/settlement-pen.js';

/** Lobes de la couronne d'un feuillu. */
const CROWN_LOBES = 9;
/** Silhouette d'un cyprès : x en part de la demi-largeur, y en part de la hauteur. */
const CYPRESS_PROFILE = '0,0 -0.8,-0.12 -1,-0.4 -0.55,-0.75 0,-1 0.6,-0.72 1,-0.38 0.8,-0.1 0,0';
/** Palmes : angle de départ et longueur, en part de la plus longue, dans l'ordre du dessin. */
const PALM_FRONDS = '-2.9,1 -2.45,1.05 -0.1,1.05 -0.65,1 -1.5,0.75 -2,0.95 -1.05,0.95 2.9,0.75 0.35,0.8';
const FROND_LENGTH = 0.42;
/** Brins d'une touffe : écart au pied et hauteur. */
const TUFT_BLADES = '-1.5,1.7 -0.5,2.7 0.6,2.9 1.6,1.8';

/** Arbre feuillu, son pied en (x, y). */
export function drawLeafyTree(
  pen: SettlementPen,
  x: number,
  y: number,
  radius: number,
  hexColor: string = SETTLEMENT_COLORS.green,
) {
  const crownY = y - radius * 1.5,
    lobes = Array.from({ length: CROWN_LOBES }, (_, i): Point => {
      const angle = (i / CROWN_LOBES) * Math.PI * 2 + pen.random(-0.12, 0.12),
        reach = radius * pen.random(0.88, 1.12);
      return [x + Math.cos(angle) * reach, crownY + Math.sin(angle) * reach * 0.94];
    });
  const edge = lobes.flatMap((lobe, i): Point[] => {
    const [middleX, middleY] = pointBetween(lobe, lobes[(i + 1) % CROWN_LOBES], 0.5);
    return [lobe, [middleX + (middleX - x) * 0.22, middleY + (middleY - crownY) * 0.22]];
  });
  const crown = smoothCurve([...edge, edge[0]], 4);
  pen.line(
    [
      [x, y],
      [x - 0.3, y - radius],
    ],
    2,
    1,
    2,
  );
  pen.face(crown, hexColor, { shade: 0.95, shadeStart: 0.3, drawTexture: () => drawLeaves(pen, [x, crownY], radius) });
  pen.line(crown, 1.1, 1, 1);
}

/** Petits arcs de feuillage : clairs en haut à gauche, encrés en bas à droite. */
function drawLeaves(pen: SettlementPen, [centerX, centerY]: Point, radius: number) {
  for (let i = 0; i < radius * 3; i++) {
    const angle = pen.random(0, Math.PI * 2),
      reach = radius * Math.sqrt(pen.random()) * 0.9,
      leaf: Point = [centerX + Math.cos(angle) * reach, centerY + Math.sin(angle) * reach],
      isLit = Math.cos(angle) + Math.sin(angle) < 0;
    if (isLit) pen.taperedLine(pointsAround(leaf, '-1,0.3 0,-0.6 1,0.2'), 0.9, pen.light(0.35), 0.2, 3);
    else pen.line(pointsAround(leaf, '-0.9,-0.3 0,0.5 0.9,-0.2'), 0.55, 0.6, 3);
  }
}

/** Cyprès, son pied en (x, y). */
export function drawCypress(pen: SettlementPen, x: number, y: number, height: number) {
  const halfWidth = height * 0.17,
    profile = smoothCurve(
      readPoints(CYPRESS_PROFILE).map(([u, v]): Point => [x + u * halfWidth, y + v * height]),
      5,
    );
  pen.segment([x, y + 1.4], [x, y - 2], 1.6);
  pen.face(profile, SETTLEMENT_COLORS.darkGreen, {
    shade: 0.9,
    drawTexture: () => {
      for (let i = 0; i < height * 0.7; i++) {
        const leaf: Point = [x + pen.random(-halfWidth, halfWidth), y - pen.random(0.05, 0.85) * height];
        pen.line(pointsAround(leaf, '-0.5,1.6 0,0 0.2,-1.4'), 0.5, 0.55, 2);
      }
    },
  });
  pen.line(profile, 1.05, 1, 1);
}

/** Palmier, son pied en (x, y) ; `lean` est le décalage de sa tête. */
export function drawPalm(pen: SettlementPen, x: number, y: number, height: number, lean = 4) {
  const top: Point = [x + lean, y - height],
    trunk: Point[] = [[x, y], [x + lean * 0.25, y - height * 0.5], top];
  pen.taperedLine(trunk, 3 * pen.inkWidth, pen.style.ink, 0.8, 8);
  pen.taperedLine(trunk, 1.6, pen.color(SETTLEMENT_COLORS.brown), 0.8, 8);
  smoothCurve(trunk, 6).forEach((ring, i) => {
    if (i % 2) pen.line(pointsAround(ring, '-1,0 0,0.5 1,0'), 0.45, 0.8, 2);
  });
  for (const [angle, share] of readPoints(PALM_FRONDS)) drawFrond(pen, top, angle, share * height * FROND_LENGTH);
}

/** Une palme : bord d'encre, vert, et folioles qui pendent. */
function drawFrond(pen: SettlementPen, [topX, topY]: Point, angle: number, length: number) {
  const reachX = Math.cos(angle) * length,
    reachY = Math.sin(angle) * length * 0.75,
    middle: Point = [topX + reachX * 0.55, topY + reachY - length * 0.1],
    frond: Point[] = [[topX, topY], middle, [topX + reachX, topY + reachY + length * 0.42]],
    color = angle < -1.6 ? SETTLEMENT_COLORS.green : SETTLEMENT_COLORS.darkGreen;
  pen.taperedLine(frond, 4 * pen.inkWidth + 0.8, pen.style.ink, 0.12, 8);
  pen.taperedLine(frond, 3.1, pen.color(color), 0.1, 8);
  smoothCurve(frond, 8).forEach(([x, y], i) => {
    if (i > 2 && i % 2) pen.segment([x, y], [x + Math.sign(reachX) * 0.9, y + 2.3], 0.5, 0.75);
  });
}

/** Touffe d'herbe. */
export function drawTuft(pen: SettlementPen, x: number, y: number) {
  for (const [dx, height] of readPoints(TUFT_BLADES))
    pen.line(
      [
        [x + dx * 0.5, y],
        [x + dx * 0.8, y - height * 0.6],
        [x + dx * 1.3, y - height],
      ],
      0.55,
      0.65,
      3,
    );
}
