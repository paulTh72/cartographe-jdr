/**
 * market-hall
 * La halle de marché, pour les très grandes places : long toit de tuiles à quatre pans, lanterneau au faîtage et
 * poteaux tout autour.
 */
import type { Point } from '../sea-waves/wave-brush.js';
import { blendColors, fadeColor, shadeColor } from './plaza-colors.js';
import { polygonShape, rectangleAt } from './plaza-geometry.js';
import { PlazaPen } from './plaza-pen.js';

const HALL_WIDTH = 58;
const HALL_HEIGHT = 28;
/** Hauteur du faîtage sur le dessin, et abscisse de ses deux bouts (de part et d'autre du milieu). */
const RIDGE_Y = -0.8;
const RIDGE_END = 15;
/** Travées entre les poteaux d'un long côté. */
const POST_BAYS = 8;
/** Lanterneau : longueur, largeur et nombre de lattes. */
const LANTERN_WIDTH = 24;
const LANTERN_HEIGHT = 5.4;
const LANTERN_SLATS = 12;
/** Tuiles : rangs par pan, largeur d'une tuile, creux de son arc, et part des tuiles laissées à l'œil. */
const TILE_ROWS = 6;
const TILE_WIDTH = 2.1;
const TILE_DEPTH = 0.55;
const SKIPPED_TILE_SHARE = 0.22;
/** Les rangs dépassent du pan des deux côtés, et sont coupés à son bord. */
const ROW_HALF_LENGTH = 34;

/** Un pan de toit : son contour, sa couleur, et les rangs de tuiles qui vont du faîtage à l'égout. */
interface RoofSide {
  corners: Point[];
  color: string;
  ridge: number;
  eave: number;
  isLongSide: boolean;
}

/** Halle de marché à toit de tuiles. */
export function drawMarketHall(pen: PlazaPen) {
  const { wood, stone } = pen.tones,
    eaves = rectangleAt(0, 0, HALL_WIDTH, HALL_HEIGHT),
    left: Point = [-RIDGE_END, RIDGE_Y],
    right: Point = [RIDGE_END, RIDGE_Y],
    sides = roofSides(pen, eaves, left, right);
  for (let i = 0; i <= POST_BAYS; i++)
    for (const y of [-HALL_HEIGHT / 2 - 0.8, HALL_HEIGHT / 2 + 0.8])
      pen.drum(-HALL_WIDTH / 2 + 1 + (i * (HALL_WIDTH - 2)) / POST_BAYS, y, 1.1, wood, 0.35, 1);
  pen.castShadow(polygonShape(eaves), 5);
  for (const { corners, color } of sides) pen.fillPolygon(corners, color);
  for (const side of sides) drawTiles(pen, side);
  pen.outline(eaves, 0.75);
  for (const [corner, ridgeEnd] of [
    [eaves[0], left],
    [eaves[3], left],
    [eaves[1], right],
    [eaves[2], right],
  ])
    pen.line(corner, ridgeEnd, 0.62, pen.tones.ink, 0.01);
  drawLantern(pen);
  pen.line(left, [-LANTERN_WIDTH / 2, RIDGE_Y], 0.62);
  pen.line([LANTERN_WIDTH / 2, RIDGE_Y], right, 0.62);
  for (const [x, y] of [left, right]) pen.drum(x, y, 1, stone, 0.4, 0.6);
}

/** Les quatre pans, du plus éclairé (en haut) au plus sombre (en bas). */
function roofSides(pen: PlazaPen, eaves: Point[], left: Point, right: Point): RoofSide[] {
  const { tile } = pen.tones,
    [topLeft, topRight, bottomRight, bottomLeft] = eaves,
    longSide = { ridge: RIDGE_Y, isLongSide: true };
  return [
    { ...longSide, corners: [topLeft, topRight, right, left], color: shadeColor(tile[1], 0.1), eave: topLeft[1] },
    {
      ...longSide,
      corners: [bottomLeft, left, right, bottomRight],
      color: blendColors(tile[1], tile[2], 0.42),
      eave: bottomLeft[1],
    },
    { corners: [topLeft, left, bottomLeft], color: tile[1], ridge: left[0], eave: topLeft[0], isLongSide: false },
    {
      corners: [topRight, bottomRight, right],
      color: blendColors(tile[1], tile[2], 0.3),
      ridge: right[0],
      eave: topRight[0],
      isLongSide: false,
    },
  ];
}

/** Rangs de tuiles d'un pan : de petits arcs, avec des vides pour laisser respirer le dessin. */
function drawTiles(pen: PlazaPen, { corners, ridge, eave, isLongSide }: RoofSide) {
  const color = fadeColor(pen.tones.tile[2], 0.95),
    sag = TILE_DEPTH * Math.sign(eave - ridge);
  pen.inside(polygonShape(corners), () => {
    for (let row = 0; row < TILE_ROWS; row++) {
      const across = ridge + ((eave - ridge) * (row + 0.7)) / TILE_ROWS,
        offset = pen.random() * 2;
      for (let along = -ROW_HALF_LENGTH; along < ROW_HALF_LENGTH; along += TILE_WIDTH) {
        if (pen.random() < SKIPPED_TILE_SHARE) continue;
        const start = along + offset,
          tile: Point[] = [
            [start, across],
            [start + 1, across + sag],
            [start + 2, across],
          ];
        pen.curve(isLongSide ? tile : tile.map(([x, y]): Point => [y, x]), 0.3, color, 0.2);
      }
    }
  });
}

/** Le petit toit surélevé qui éclaire la halle. */
function drawLantern(pen: PlazaPen) {
  const { tile, ink } = pen.tones,
    corners = rectangleAt(0, RIDGE_Y, LANTERN_WIDTH, LANTERN_HEIGHT),
    left: Point = [-LANTERN_WIDTH / 2, RIDGE_Y],
    right: Point = [LANTERN_WIDTH / 2, RIDGE_Y];
  pen.castShadow(polygonShape(corners), 2.2);
  pen.fillPolygon([corners[0], corners[1], right, left], shadeColor(tile[1], 0.18));
  pen.fillPolygon([left, right, corners[2], corners[3]], blendColors(tile[1], tile[2], 0.3));
  for (let i = 0; i < LANTERN_SLATS; i++)
    pen.line([-11 + i * 2, -3.2], [-10.8 + i * 2, 1.6], 0.24, fadeColor(tile[2], 0.9));
  pen.outline(corners, 0.5);
  pen.line(left, right, 0.6, ink, 0.004);
}
