/**
 * camp-props
 * Ce qui donne vie à un lieu sauvage : feu, fumée, torche, bannière, caisse, tonneau, échelle, ossements.
 */
import { smoothCurve } from '../sea-waves/wave-brush.js';
import { SETTLEMENT_COLORS } from '../settlements/tools/settlement-colors.js';
import type { SettlementPen } from '../settlements/tools/settlement-pen.js';
import { boxFaces } from '../settlements/tools/shapes.js';
import { type Point, pointBetween, pointsAround } from '../ships/ship-surfaces.js';
import { drawBoulder } from './rocks.js';
import type { BannerSign, WildPlaceLook } from './wild-place-looks.js';

const FLAME_COLOR = '#e8843a';
const FLAME_HEART = '#ffd976';
const BONE_COLOR = '#f2e8cf';
const IRON_COLOR = '#6d6a68';
/** Traverses d'une échelle, par unité de longueur. */
const RUNGS_PER_LENGTH = 0.32;

/** Flamme en langues, sa base en (x, y). */
export function drawFlame(pen: SettlementPen, x: number, y: number, height: number) {
  const outer = smoothCurve(
      pointsAround(
        [x, y],
        '0,0 -0.36,-0.12 -0.42,-0.42 -0.2,-0.62 -0.24,-0.86 0.04,-0.66 0.1,-1.12 0.36,-0.62 0.34,-0.24 0,0',
        height,
      ),
      5,
    ),
    heart = smoothCurve(pointsAround([x, y], '0,0 -0.18,-0.16 -0.12,-0.4 0.06,-0.62 0.18,-0.28 0,0', height), 5);
  pen.fill(outer, pen.color(FLAME_COLOR));
  pen.fill(heart, pen.color(FLAME_HEART));
  pen.line(outer, 0.75, 1, 1);
}

/** Fumée ourlée, poussée vers la droite. */
export function drawSmoke(pen: SettlementPen, x: number, y: number, height: number) {
  const at = (points: string) => pointsAround([x, y], points, height),
    plume = smoothCurve(
      at(
        '0,0 -0.1,-0.2 0.02,-0.36 -0.06,-0.55 0.1,-0.72 0.12,-0.95 0.34,-1.02 0.42,-0.86 0.28,-0.7 0.3,-0.52 0.14,-0.38 0.16,-0.18 0.04,0',
      ),
      6,
    );
  pen.fill(plume, pen.light(0.5));
  for (const curl of [
    '0,-0.02 -0.1,-0.2 0.02,-0.36 -0.05,-0.52',
    '0.04,-0.6 0.08,-0.76 0.14,-0.95 0.34,-1.02 0.4,-0.88 0.28,-0.84',
    '0.06,-0.04 0.16,-0.18 0.14,-0.34 0.28,-0.5',
  ])
    pen.line(at(curl), 0.6, 0.6, 6);
}

/** Feu de camp : cercle de pierres, bûches croisées et flammes. */
export function drawCampfire(pen: SettlementPen, x: number, y: number, size: number) {
  drawSmoke(pen, x + size * 0.1, y - size * 1.5, size * 3.6);
  for (const [dx, dy] of [
    [-0.8, -0.3],
    [0, -0.5],
    [0.8, -0.3],
  ])
    drawBoulder(pen, x + dx * size, y + dy * size, size * 0.3);
  for (const side of [-1, 1])
    pen.post([x - side * size * 0.8, y], [x + side * size * 0.6, y - size * 0.5], 2.4, 1.3, SETTLEMENT_COLORS.wood);
  drawFlame(pen, x, y - size * 0.1, size * 1.5);
  for (const [dx, dy] of [
    [-1, 0.15],
    [-0.4, 0.4],
    [0.35, 0.42],
    [1, 0.12],
  ])
    drawBoulder(pen, x + dx * size, y + dy * size, size * 0.32);
}

/** Marmite pendue à un trépied, au-dessus d'un feu posé en (x, y). */
export function drawCookingPot(pen: SettlementPen, x: number, y: number, height: number) {
  const top: Point = [x, y - height];
  for (const dx of [-0.55, 0.12, 0.58])
    pen.post(
      [x + dx * height, y + (dx === 0.12 ? -1.5 : 1)],
      [x + dx * 0.02 * height, y - height - 1.5],
      1.9,
      0.9,
      SETTLEMENT_COLORS.wood,
    );
  pen.segment(top, [x, y - height * 0.6], 0.5);
  const pot = smoothCurve(pointsAround([x, y - height * 0.6], '-3.4,0 -3.8,2.4 -2,4.4 2,4.4 3.8,2.4 3.4,0 -3.4,0'), 4);
  pen.face(pot, IRON_COLOR, { shade: 0.9 });
  pen.line(pot, 0.9, 1, 1);
}

/** Torche plantée ou fixée, son pied en (x, y). */
export function drawTorch(pen: SettlementPen, x: number, y: number, height: number) {
  pen.post([x, y], [x, y - height], 2, 1, SETTLEMENT_COLORS.darkWood);
  pen.segment([x - 1.3, y - height + 0.4], [x + 1.3, y - height + 0.4], 1.1);
  drawFlame(pen, x, y - height, height * 0.62);
}

/** Bannière étroite qui flotte à droite de sa hampe. */
export function drawBanner(pen: SettlementPen, x: number, y: number, height: number, look: WildPlaceLook) {
  const length = height * 0.5,
    top: Point = [x + 0.4, y - height + 1],
    cloth = smoothCurve(pointsAround(top, '0,0 0.35,0.08 0.7,-0.06 1.05,0.04', length), 5),
    hem = smoothCurve(pointsAround(top, '1.05,0.04 0.8,0.3 1.02,0.6 0.7,0.5 0.35,0.62 0,0.56', length), 2),
    outline = [...cloth, ...hem];
  pen.post([x, y], [x, y - height - 1], 1.8, 0.9, SETTLEMENT_COLORS.wood);
  pen.face(outline, look.bannerSign === 'skull' ? look.secondCloth : look.cloth, { shade: 0.7 });
  pen.line(pointsAround(top, '0.36,0.12 0.4,0.32 0.35,0.54', length), 0.5, 0.6, 3);
  drawBannerSign(pen, [top[0] + length * 0.5, top[1] + length * 0.29], length * 0.17, look.bannerSign);
  pen.line([...outline, outline[0]], 0.95, 1, 1);
  pen.dot([x, y - height - 1.5], 1, pen.color(SETTLEMENT_COLORS.gold));
}

/** Emblème clair d'une bannière. */
function drawBannerSign(pen: SettlementPen, center: Point, size: number, sign: BannerSign) {
  const color = pen.color(SETTLEMENT_COLORS.parchment),
    stroke = (points: string) => pen.taperedLine(pointsAround(center, points, size), size * 0.5, color, 0.8, 1);
  if (sign === 'cross') {
    stroke('0,-1.1 0,1.1');
    stroke('-1.1,-0.1 1.1,-0.1');
  } else if (sign === 'chevron') stroke('-1.1,0.7 0,-0.7 1.1,0.7');
  else {
    pen.dot(center, size * 0.8, color);
    if (sign === 'skull') {
      stroke('-1.2,1.2 1.2,0.5');
      for (const side of [-0.32, 0.32]) pen.dot([center[0] + side * size, center[1]], size * 0.22);
    } else for (const ray of ['-1.4,0 1.4,0', '0,-1.4 0,1.4']) stroke(ray);
  }
}

/** Caisse de bois cerclée de planches, son coin avant gauche en (x, y). */
export function drawCrate(pen: SettlementPen, x: number, y: number, size: number) {
  const { front, side, top } = boxFaces(x, y, size, size * 0.82, size * 0.6);
  pen.outlinedFace(side, SETTLEMENT_COLORS.wood, 0.8, { dark: 0.55, shade: 0.3 });
  pen.outlinedFace(top, SETTLEMENT_COLORS.hutWall, 0.8, { shade: 0.3 });
  pen.outlinedFace(front, SETTLEMENT_COLORS.wood, 0.9, { shade: 0.4 });
  for (const share of [0.33, 0.66])
    pen.segment([x, y - size * 0.82 * share], [x + size, y - size * 0.82 * share], 0.45, 0.8);
  pen.segment([x + size * 0.12, y - size * 0.1], [x + size * 0.88, y - size * 0.72], 0.9, 0.9);
}

/** Tonneau debout, le milieu de son pied en (x, y). */
export function drawBarrel(pen: SettlementPen, x: number, y: number, height: number) {
  const at = (points: string) => pointsAround([x, y], points, height),
    body = smoothCurve(at('-0.32,-0.96 -0.44,-0.5 -0.33,0 0,0.08 0.33,0 0.44,-0.5 0.32,-0.96'), 5),
    lid = smoothCurve(at('-0.32,-0.96 0,-0.86 0.32,-0.96 0,-1.06 -0.32,-0.96'), 4);
  pen.face(body, SETTLEMENT_COLORS.wood, { shade: 0.85 });
  for (const share of [-0.14, 0.12]) pen.line(at(`${share},-0.88 ${share * 1.3},-0.5 ${share},0.04`), 0.4, 0.7, 3);
  for (const level of [-0.74, -0.2]) pen.line(at(`-0.42,${level} 0,${level + 0.1} 0.42,${level}`), 0.95, 1, 4);
  pen.line(body, 0.95, 1, 1);
  pen.fill(lid, pen.color(SETTLEMENT_COLORS.hutWall));
  pen.line(lid, 0.7, 1, 1);
}

/** Échelle de bois, du pied vers le haut. */
export function drawLadder(pen: SettlementPen, foot: Point, top: Point, width: number) {
  const rungs = Math.round(Math.hypot(top[0] - foot[0], top[1] - foot[1]) * RUNGS_PER_LENGTH);
  for (let i = 1; i < rungs; i++) {
    const [x, y] = pointBetween(foot, top, i / rungs);
    pen.post([x - width / 2, y], [x + width / 2, y + 0.2], 1.3, 0.6, SETTLEMENT_COLORS.hutWall);
  }
  for (const side of [-0.5, 0.5])
    pen.post([foot[0] + side * width, foot[1]], [top[0] + side * width, top[1]], 1.7, 0.85, SETTLEMENT_COLORS.wood);
}

/** Os long, ses deux têtes rondes, d'un point à un autre. */
export function drawBone(pen: SettlementPen, from: Point, to: Point, width: number) {
  const color = pen.color(BONE_COLOR),
    ends = [from, to].flatMap(([x, y]): Point[] => [
      [x - width * 0.3, y - width * 0.35],
      [x + width * 0.3, y + width * 0.35],
    ]);
  for (const end of ends) pen.dot(end, width * 0.62 + 0.45);
  pen.taperedLine([from, to], width + 0.9, pen.ink(), 1, 1);
  for (const end of ends) pen.dot(end, width * 0.62, color);
  pen.taperedLine([from, to], width, color, 1, 1);
}

/** Crâne humain posé au sol, de face. */
export function drawSkull(pen: SettlementPen, x: number, y: number, size: number) {
  const at = (points: string) => pointsAround([x, y], points, size),
    outline = smoothCurve(
      at('-0.5,0 -0.52,-0.42 -0.95,-0.7 -0.85,-1.5 0,-1.95 0.85,-1.5 0.95,-0.7 0.52,-0.42 0.5,0 -0.5,0'),
      4,
    );
  pen.face(outline, BONE_COLOR, { shade: 0.6 });
  pen.line(outline, 0.85, 1, 1);
  for (const side of [-0.4, 0.4]) pen.dot([x + side * size, y - size * 0.95], size * 0.26);
  pen.fill(at('0,-0.72 -0.13,-0.46 0.13,-0.46'), pen.ink());
  for (const side of [-0.2, 0, 0.2]) pen.segment([x + side * size, y - size * 0.26], [x + side * size, y], 0.4, 0.9);
}
