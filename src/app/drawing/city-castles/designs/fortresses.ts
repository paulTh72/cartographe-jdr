/**
 * fortresses
 * Les châteaux de guerre : le gros donjon carré, la double enceinte et la forteresse en triangle.
 */
import type { Point } from '../../city-houses/house-pen.js';
import type { CastleBuilder } from '../castle-builder.js';
import { rectangleBetween, segment } from '../castle-geometry.js';

const QUARTER_TURN = Math.PI / 2;
/** Les tours d'angle rentrent un peu dans l'enceinte. */
const CORNER_SHARE = 0.98;

/** Donjon carré : quatre tourelles au donjon, une enceinte aux tours carrées, une chapelle et une grande salle. */
export function buildSquareKeepCastle(castle: CastleBuilder) {
  const walls = rectangleBetween(-24, -23, 24, 22);
  castle
    .court(walls, 'earth')
    .path(segment(0, 22, 0, 8), 4)
    .bridge([0, 25.5], [0, 30])
    .wall(walls, { width: 5.4 })
    .building(-17.2, 2, 20, 7.6, 'common', { angle: QUARTER_TURN })
    .chimney(-17.2, -3)
    .chapel(16.4, 9, 12, 7, -QUARTER_TURN)
    .hippedBuilding(12.8, -17.3, 12, 6, 'common')
    .well(9.6, 16)
    .crate(-9, 15.5)
    .crate(-11.2, 16.2, 0.7)
    .barrel(-9.8, 13.2)
    .keep(-0.5, -5.5, 21, 20, { roof: 'noble', turretRadius: 4, height: 9.5, hasFlag: true })
    .building(-0.5, 7, 7.4, 5.4, 'noble', { angle: QUARTER_TURN, start: 'valley' })
    .gate(18.8, 26)
    .tower(-6, 23, 5, { sides: 4 })
    .tower(6, 23, 5, { sides: 4 });
  for (const [x, y] of walls) castle.tower(x * CORNER_SHARE, y * CORNER_SHARE, 7.4, { sides: 4 });
  castle.tower(-24, 0, 5.2, { sides: 4 }).tower(24, -3, 5.2, { sides: 4 });
}

/** L'enceinte extérieure du château à double enceinte. */
const CONCENTRIC_OUTER_WALLS: Point[] = [
  [27, 9.5],
  [6.4, 27],
  [-6.4, 27],
  [-27, 9.5],
  [-27, -12],
  [-12, -27],
  [12, -27],
  [27, -12],
];

/** Double enceinte : un mur bas à huit tours autour d'un château carré plus haut. */
export function buildConcentricCastle(castle: CastleBuilder) {
  const innerWalls = rectangleBetween(-14, -14.5, 14, 13);
  castle
    .court(CONCENTRIC_OUTER_WALLS, 'grass')
    .path(segment(0, 27, 0, 14), 4)
    .court(innerWalls)
    .wall(CONCENTRIC_OUTER_WALLS, { width: 3.6, merlon: { shape: 'square', length: 1.7, depth: 1.5, gap: 1.15 } });
  for (const [x, y] of CONCENTRIC_OUTER_WALLS) castle.tower(x * CORNER_SHARE, y * CORNER_SHARE, 3.6, { height: 4.5 });
  castle
    .wall(innerWalls, { width: 5, height: 5 })
    .building(-6.6, -7.4, 13, 7, 'noble')
    .building(-9, 3.2, 9, 5.6, 'common', { angle: QUARTER_TURN })
    .well(1.8, 4.6)
    .chimney(-9, -7.4, 2)
    .tower(-14.4, -14.8, 5.6, { roof: 'noble' })
    .tower(-14.4, 13.2, 5.6, { roof: 'noble' })
    .tower(14.4, 13.2, 5.6, { roof: 'noble' })
    .tower(9.8, -9.6, 9.4, { roof: 'noble', tone: 1, height: 10, hasFlag: true, crownWidth: 2.4 })
    .gate(10, 16)
    .tower(-5, 14.6, 3.7)
    .tower(5, 14.6, 3.7)
    .gate(23.6, 29, 4.4)
    .bush(-20, 8, 1.7)
    .bush(-21, 3.6, 1.3)
    .bush(20.6, -7, 1.8);
}

/** Forteresse en triangle, dans l'eau : le donjon à la pointe, la porte entre deux tours à la base. */
export function buildTriangularFortress(castle: CastleBuilder) {
  const walls: Point[] = [
      [0, -20],
      [21, 14.5],
      [-21, 14.5],
    ],
    moat: Point[] = [
      [-7, -30],
      [7, -30],
      [13, -24],
      [30, 8],
      [30, 19],
      [24, 25],
      [-24, 25],
      [-30, 19],
      [-30, 8],
      [-13, -24],
    ];
  castle
    .moat(moat)
    .court(walls)
    .bridge([0, 16], [0, 29.5])
    .wall(walls, { width: 5.6 })
    .hippedBuilding(9.4, 1, 18, 7.2, 'noble', 1.02)
    .hippedBuilding(-9.4, 1, 18, 7.2, 'noble', -1.02)
    .chimney(8, -1.4, 2)
    .chimney(-10.6, 3.2)
    .well(0, 5.4)
    .crate(-6.5, 10.6)
    .barrel(6.6, 10.4)
    .tower(0, -18.6, 9.4, { roof: 'noble', height: 10, hasFlag: true, crownWidth: 2.4 })
    .tower(21, 14.4, 6.8)
    .tower(-21, 14.4, 6.8)
    .gate(11, 18.4, 5)
    .tower(-6, 16, 4.7, { roof: 'noble', tone: 1 })
    .tower(6, 16, 4.7, { roof: 'noble', tone: 1 });
}
