/**
 * basalt-reef
 * Les orgues de basalte : des colonnes à six côtés, serrées, de hauteurs différentes.
 */
import { drawFlyingGull } from '../seamarks/surf.js';
import type { SettlementPen } from '../settlements/tools/settlement-pen.js';
import { type Point, pointsAround } from '../ships/ship-surfaces.js';
import { drawReefBoulder } from './reef-rocks.js';
import { blob, ring, shifted } from './reef-shapes.js';
import type { ReefTones } from './reef-tones.js';
import { drawFoam, drawRipples, drawShoal } from './reef-water.js';

const COLUMN_COLORS = ['#8f8a86', '#857f7c', '#98918a'];
const COLUMN_TOP = '#c9c3b8';
/** Demi-largeur d'une colonne, écart entre deux colonnes et entre deux rangs. */
const HALF_WIDTH = 3.5;
const COLUMN_SPACING = HALF_WIDTH * 1.74;
const ROW_SPACING = 2.9;
const ROWS = 6;
const COLUMNS_BESIDE = 7;
/** Hauteurs : la plus petite colonne, le socle, ce qu'ajoutent le sommet et l'épaule de droite, et le hasard. */
const LOWEST_COLUMN = 1.8;
const BASE_HEIGHT = 3;
const PEAK_HEIGHT = 33;
const SHOULDER_HEIGHT = 17;
const HEIGHT_UNEVENNESS = 2.6;
/** Hauteur entre deux cassures d'une colonne. */
const JOINT_SPACING = 6;
/** Les six coins du dessus, à partir de la gauche, en passant par le bord avant. */
const HEXAGON = '-1,0 -0.5,0.475 0.5,0.475 1,0 0.5,-0.475 -0.5,-0.475';

/** Une colonne : le milieu de son pied et sa hauteur. */
interface BasaltColumn {
  x: number;
  y: number;
  height: number;
}

/** Orgues de basalte. */
export function drawBasaltColumns(pen: SettlementPen, tones: ReefTones) {
  drawShoal(pen, tones, blob(pen, { center: [0, 3], radiusX: 48, radiusY: 15, unevenness: 0.12 }), 0.6);
  drawRipples(pen, [
    [-45, -5, 5],
    [45, -6, 5],
    [-33, 17, 6],
    [28, 19, 6],
  ]);
  const columns = placeColumns(pen);
  for (const column of columns) drawColumn(pen, column);
  for (const { x, y } of columns.filter((column) => isInFrontRow(column, columns))) {
    const reach = HALF_WIDTH * 1.5;
    drawFoam(
      pen,
      pointsAround(
        [x, y],
        [
          [-reach, 0.4],
          [-reach * 0.4, 1.75],
          [reach * 0.4, 1.75],
          [reach, 0.4],
        ],
      ),
      3,
      0.6,
    );
  }
  drawReefBoulder(pen, [-39, 4], 3.2, COLUMN_COLORS[0]);
  drawReefBoulder(pen, [37, 6], 3.6, COLUMN_COLORS[0]);
  drawFlyingGull(pen, 14, -34, 3.2);
  drawFlyingGull(pen, 21, -39, 2.4);
}

/** Les colonnes, en nid d'abeille, du rang du fond à celui de devant : hautes à gauche, une épaule à droite. */
function placeColumns(pen: SettlementPen): BasaltColumn[] {
  const columns: BasaltColumn[] = [];
  for (let row = 0; row < ROWS; row++)
    for (let i = -COLUMNS_BESIDE; i <= COLUMNS_BESIDE; i++) {
      const x = (i + (row % 2 ? 0.5 : 0)) * COLUMN_SPACING,
        y = -6 + row * ROW_SPACING;
      if (Math.hypot((x + 4) / 27, (y - 1) / 11) > 1.12) continue;
      const peak = Math.max(0, 1 - Math.hypot((x + 8) / 19, (y + 3) / 14)),
        shoulder = Math.max(0, 1 - Math.hypot((x - 17) / 13, (y + 2) / 12)),
        height = BASE_HEIGHT + PEAK_HEIGHT * peak ** 0.8 + SHOULDER_HEIGHT * shoulder;
      columns.push({
        x,
        y,
        height: Math.max(LOWEST_COLUMN, height + pen.random(-HEIGHT_UNEVENNESS, HEIGHT_UNEVENNESS)),
      });
    }
  return columns;
}

/** Vrai si aucune colonne ne cache le pied de celle-ci. */
function isInFrontRow({ x, y }: BasaltColumn, columns: BasaltColumn[]): boolean {
  return !columns.some((other) => other.y > y && Math.abs(other.x - x) < HALF_WIDTH * 1.1);
}

/** Une colonne : trois faces (éclairée, moyenne, à l'ombre), ses cassures, son dessus et son pied mouillé. */
function drawColumn(pen: SettlementPen, { x, y, height }: BasaltColumn) {
  const top = pointsAround([x, y - height], HEXAGON, HALF_WIDTH * 0.98),
    [left, frontLeft, frontRight, right] = top,
    color = COLUMN_COLORS[Math.floor(pen.random(0, COLUMN_COLORS.length - 0.01))];
  const drawSide = (start: Point, end: Point, shade: number, light = 0) => {
    const side = [start, end, ...shifted([end, start], 0, height)];
    pen.fill(side, pen.color(color));
    if (light) pen.fill(side, pen.light(light));
    pen.fill(side, pen.shadeColor(shade));
    pen.line([start, [start[0], start[1] + height]], 0.7, 0.95, 1);
  };
  drawSide(left, frontLeft, 0.2, 0.22);
  drawSide(frontLeft, frontRight, 0.7);
  drawSide(frontRight, right, 1.7);
  pen.line([right, [right[0], right[1] + height]], 0.9, 1, 1);
  drawJoints(pen, top, x, height);
  pen.fill(top, pen.color(COLUMN_TOP));
  pen.fill(top, pen.light(0.18));
  pen.line(ring(top), 0.72, 1, 1);
  if (pen.random() < 0.6) pen.line(pointsAround([x, y - height], '-1.2,0.3 -0.2,-0.4 1.1,0.2'), 0.35, 0.5, 3);
  const front = top.slice(0, 4),
    wetness = pen.context.createLinearGradient(0, y - 4, 0, y + 2);
  wetness.addColorStop(0, pen.shadeColor(0));
  wetness.addColorStop(1, pen.shadeColor(1.4));
  pen.fill([...front, ...shifted(front, 0, height).reverse()], wetness);
}

/** Cassures en travers de la face avant. */
function drawJoints(pen: SettlementPen, [, frontLeft, frontRight]: Point[], x: number, height: number) {
  for (let i = 1; i < height / JOINT_SPACING; i++) {
    const y = frontLeft[1] + i * JOINT_SPACING + pen.random(-1.5, 1.5),
      joint: Point[] = [
        [frontLeft[0], y],
        [x + pen.random(), y + 0.3],
        [frontRight[0] - pen.random(0, 1.5), y],
      ];
    pen.line(joint, 0.4, 0.6, 2);
  }
}
