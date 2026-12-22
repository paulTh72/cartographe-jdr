/**
 * rampart
 * L'enceinte d'une ville : mur et tours devant, mur du fond pour les cités vues en entier, bastions à canons,
 * et la porte avec son chemin.
 */
import type { Point } from '../../ships/ship-surfaces.js';
import { drawBastionFace, drawWatchTurret } from '../buildings/bastions.js';
import { drawPath } from '../buildings/ground.js';
import { drawGate, drawWall } from '../buildings/walls.js';
import type { SettlementFamily } from '../families/settlement-family.js';
import type { SettlementPen } from '../tools/settlement-pen.js';
import { ellipseArc } from '../tools/shapes.js';
import { FAR_WALL_DEPTH } from './layout-tools.js';

/** Ellipse que suit l'enceinte. */
export interface RampartEllipse {
  radiusX: number;
  radiusY: number;
  centerY: number;
}

const { PI } = Math;
/** Bouts du mur avant, de part et d'autre de la porte. */
const GATE_LEFT = 0.53 * PI;
const GATE_RIGHT = 0.47 * PI;
/** Tours du mur avant : angle et rayon ; les deux dernières passent devant. */
const FRONT_TOWERS = [
  [PI, 6],
  [0, 6],
  [0.74 * PI, 5.4],
  [0.26 * PI, 5.4],
];
const BACK_TOWER_ANGLES = [1.2 * PI, 1.8 * PI];
/** Distance entre le bord d'une tour et le haut du mur. */
const TOWER_ABOVE_WALL = 11;
const BASTION_GROUND = '#dcc79a';
/** Écart entre la porte et la pointe d'un bastion, en part de la largeur de l'enceinte. */
const BASTION_POINT = 0.6;

/** Pose l'enceinte ; `hasTwinTowers` encadre la porte de deux tours (capitales). */
export function addRampart(
  pen: SettlementPen,
  family: SettlementFamily,
  ellipse: RampartEllipse,
  height: number,
  hasTwinTowers = false,
) {
  const frontY = ellipse.centerY + ellipse.radiusY;
  if (family.hasRingWall) addBackWall(pen, family, ellipse, height);
  if (family.hasBastions) addBastions(pen, ellipse, height);
  else addFrontWall(pen, family, ellipse, height);
  pen.addPart(frontY + 1, () => {
    if (!family.hasRiver)
      drawPath(
        pen,
        [
          [0, frontY],
          [3, frontY + 5],
          [-3, frontY + 12],
        ],
        12,
      );
    if (hasTwinTowers) for (const x of [-11, 11]) family.drawTower(pen, x, frontY + 1.5, 5.8, height + 13);
    const [gateWidth, gateHeight] = hasTwinTowers ? [12, height + 5] : [17, height + 9];
    drawGate(pen, -2, frontY + 2, gateWidth, gateHeight, family.wallColor);
  });
}

/** Mur du fond, à l'ombre, et ses deux tours. */
function addBackWall(pen: SettlementPen, family: SettlementFamily, ellipse: RampartEllipse, height: number) {
  const { center, radii } = arcOf(ellipse),
    { wallColor: color } = family;
  pen.addPart(FAR_WALL_DEPTH, () => {
    drawWall(pen, ellipseArc(center, radii, PI, 1.5 * PI), height, { color, dark: 0.45, shade: 0.2 });
    drawWall(pen, ellipseArc(center, radii, 1.5 * PI, 2 * PI), height, { color, dark: 0.5, shade: 0.2 });
    for (const angle of BACK_TOWER_ANGLES) {
      const [x, y] = pointAtAngle(ellipse, angle);
      family.drawTower(pen, x, y + 1, 5, height + 10);
    }
  });
}

/** Mur avant, en deux moitiés, et ses quatre tours. */
function addFrontWall(pen: SettlementPen, family: SettlementFamily, ellipse: RampartEllipse, height: number) {
  const { center, radii } = arcOf(ellipse),
    { wallColor: color } = family,
    frontY = ellipse.centerY + ellipse.radiusY;
  pen.addPart(frontY - 6, () => {
    drawWall(pen, ellipseArc(center, radii, PI, GATE_LEFT), height, { color });
    drawWall(pen, ellipseArc(center, radii, GATE_RIGHT, 0), height, { color, dark: 0.2 });
  });
  FRONT_TOWERS.forEach(([angle, radius], i) => {
    const [x, y] = pointAtAngle(ellipse, angle);
    pen.addPart(frontY - (i < 2 ? 5 : 4), () => family.drawTower(pen, x, y + 1.6, radius, height + TOWER_ABOVE_WALL));
  });
}

/** Terre-plein, puis deux bastions en pointe et leurs échauguettes. */
function addBastions(pen: SettlementPen, { radiusX, radiusY, centerY }: RampartEllipse, height: number) {
  const frontY = centerY + radiusY,
    pointX = radiusX * BASTION_POINT,
    back: Point[] = [
      [-radiusX, frontY - 20],
      [-radiusX * 0.8, centerY - 16],
      [radiusX * 0.8, centerY - 16],
      [radiusX, frontY - 20],
    ];
  pen.addPart(FAR_WALL_DEPTH, () => {
    pen.fill([...back, [pointX, frontY - 6], [0, frontY - 12], [-pointX, frontY - 6]], pen.color(BASTION_GROUND));
    pen.line(back, 0.9, 0.7, 1);
  });
  pen.addPart(frontY - 6, () => {
    drawBastionFace(pen, [-radiusX, frontY - 10], [-pointX, frontY + 4], height + 3, 0);
    drawBastionFace(pen, [-pointX, frontY + 4], [-8, frontY - 4], height + 3, 0.25);
    drawBastionFace(pen, [8, frontY - 4], [pointX, frontY + 4], height + 3, 0.05);
    drawBastionFace(pen, [pointX, frontY + 4], [radiusX, frontY - 10], height + 3, 0.45);
    for (const x of [-pointX, pointX]) drawWatchTurret(pen, x, frontY - height - 1, 3.6, 7.5);
  });
}

/** Centre et rayons d'une enceinte, comme les attend `ellipseArc`. */
function arcOf({ radiusX, radiusY, centerY }: RampartEllipse): { center: Point; radii: Point } {
  return { center: [0, centerY], radii: [radiusX, radiusY] };
}

/** Point de l'enceinte à l'angle `angle`. */
function pointAtAngle({ radiusX, radiusY, centerY }: RampartEllipse, angle: number): Point {
  return [Math.cos(angle) * radiusX, centerY + Math.sin(angle) * radiusY];
}
