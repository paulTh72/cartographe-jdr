/**
 * stately-castles
 * Les châteaux de seigneurs : dans ses douves, autour d'un vieux donjon rond, et le palais avec ses jardins.
 */
import type { Point } from '../../city-houses/house-pen.js';
import type { CastleBuilder } from '../castle-builder.js';
import { rectangleBetween, segment } from '../castle-geometry.js';

const QUARTER_TURN = Math.PI / 2;

/** Château dans ses douves : quatre tours, dont un gros donjon rond, et un logis en équerre. */
export function buildMoatedCastle(castle: CastleBuilder) {
  const walls: Point[] = [
      [-17.5, -17],
      [17, -18],
      [18, 15],
      [-18, 15.5],
    ],
    moat: Point[] = [
      [-26, -28],
      [25, -28.5],
      [28.6, -25],
      [28.5, 21],
      [25, 24.5],
      [-25, 24.8],
      [-28.6, 21],
      [-28.5, -25],
    ];
  castle
    .moat(moat)
    .court(walls)
    .bridge([0, 15], [0, 28])
    .wall(walls)
    .building(-3, -9.8, 20, 8.6, 'noble', { end: 'hip' })
    .wing(-10.6, 0, 14, 7.6, 'hip')
    .dormers([-3, 2.5], -7.6)
    .chimney(-6, -9.8, 2)
    .hippedBuilding(10.8, 5.5, 9, 6, 'common', QUARTER_TURN)
    .well(1.6, 3.2)
    .barrel(5.4, 11)
    .bush(-4, 9.5, 1.4)
    .gate(11.8, 18.4)
    .tower(-5.4, 16.6, 3.7, { roof: 'noble', tone: 1 })
    .tower(5.4, 16.6, 3.7, { roof: 'noble', tone: 1 })
    .tower(-17.8, -17.2, 5.8, { roof: 'noble' })
    .tower(-18.2, 15.6, 5.8, { roof: 'noble' })
    .tower(18.2, 15.2, 5.8, { roof: 'noble' })
    .tower(15.6, -16.4, 8.6, { roof: 'noble', tone: 1, height: 9, hasFlag: true });
}

/** L'enceinte du vieux donjon rond, de la porte à la porte. */
const ROUND_KEEP_WALLS: Point[] = [
  [7, 24],
  [22, 12.5],
  [24.4, -6],
  [11.5, -23],
  [-11.5, -23],
  [-24.4, -6],
  [-22, 12.5],
  [-7, 24],
];

/** Vieux donjon rond : une enceinte à huit pans autour d'une grosse tour, sur une cour d'herbe. */
export function buildRoundKeepCastle(castle: CastleBuilder) {
  castle
    .court(ROUND_KEEP_WALLS, 'grass')
    .path(segment(0, 24, 0, 12), 3.4)
    .path(segment(0, 14, 9, 9), 2)
    .wall(ROUND_KEEP_WALLS, { merlon: { shape: 'rough', length: 1.9, depth: 1.5, gap: 1.15 } })
    .hippedBuilding(-15.4, -1.6, 13, 6.6, 'common', QUARTER_TURN + 0.1)
    .hippedBuilding(-1.5, -17, 13, 6.2, 'common', 0.03)
    .building(14.8, -6, 12, 6.4, 'common', { angle: 0.32 - QUARTER_TURN, start: 'halfHip', end: 'halfHip' })
    .chimney(-15.4, -3.5)
    .chimney(1, -17)
    .bush(13.4, 7.4, 2)
    .bush(16.4, 4.6, 1.5)
    .well(9.4, 11.6)
    .tower(-0.5, -2.5, 10.2, { roof: 'noble', height: 9.5, hasFlag: true, crownWidth: 2.6 });
  // les tours du haut ont un toit, celles d'en bas une terrasse
  for (const [x, y] of ROUND_KEEP_WALLS.slice(1, -1))
    castle.tower(x, y, 4.4, { roof: y < 0 ? 'noble' : undefined, tone: 1 });
  castle.gate(19.6, 26.4, 5).tower(-7, 23.6, 4.8).tower(7, 23.6, 4.8);
}

/** Palais et jardins : un corps de logis et deux ailes autour d'une cour d'honneur, des parterres derrière. */
export function buildPalace(castle: CastleBuilder) {
  castle
    .court(rectangleBetween(-28, -28, 28, -8), 'grass')
    .parterre(-14, -19.6, 23, 15)
    .parterre(14, -19.6, 23, 15)
    .court(rectangleBetween(-15, 1, 15, 24));
  buildPalaceWings(castle);
  castle
    .wall(segment(-19, 23.4, 19, 23.4), { isClosed: false, width: 3.4 })
    .fountain(0, 12.4, 3.1)
    .fountain(0, -19.6, 2.2);
  for (const side of [-1, 1])
    castle
      .bush(side * 9, 19.4, 1.5)
      .bush(side * 9, 6, 1.5)
      .spire(side * 27.4, -27.4, 2.7, { tone: 1 });
  castle.gate(20.6, 26);
  for (const side of [-1, 1])
    castle.spire(side * 25, -7.4, 4.6, { tone: 1 }).spire(side * 22.6, 22.4, 4.6, { tone: 1 });
  castle.tower(0, -4.6, 6.6, { sides: 8, roof: 'noble', tone: 2, height: 8, hasFlag: true });
}

/** Le mur du jardin, puis les toits du palais. */
function buildPalaceWings(castle: CastleBuilder) {
  const gardenWall: Point[] = [
    [-28, -8],
    [-28, -28],
    [28, -28],
    [28, -8],
  ];
  castle
    .wall(gardenWall, { isClosed: false, width: 2.6, merlon: { shape: 'square', length: 1.4, depth: 1.5, gap: 2 } })
    .hippedBuilding(0, -3.6, 48.4, 11.5, 'noble')
    .wing(-19, 9.6, 24, 10.4, 'hip')
    .wing(19, 9.6, 24, 10.4, 'hip')
    .dormers([-9, -4.6, 4.6, 9], 0.2)
    .dormers([-20, -15, -10, 10, 15, 20], -7.4, true)
    .chimney(-13, -3.6, 2)
    .chimney(13, -3.6, 2)
    .chimney(-19, 11)
    .chimney(19, 11);
}
