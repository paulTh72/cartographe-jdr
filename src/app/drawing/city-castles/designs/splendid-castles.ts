/**
 * splendid-castles
 * Les châteaux d'apparat : hérissé de flèches, citadelle à six tours, et palais autour d'un grand dôme.
 */
import { TAU } from '../../../core/constants.js';
import { type Point, roundPoints } from '../../city-houses/house-pen.js';
import type { CastleBuilder } from '../castle-builder.js';
import { segment } from '../castle-geometry.js';

/** Palais au dôme : milieu du dôme, et direction de ses quatre ailes. */
const DOME_Y = -3;
const DOME_WING_ANGLES = [-0.7, 0.7, Math.PI - 0.7, Math.PI + 0.7];
/** Angles de l'enceinte du palais au dôme qui portent une tour. */
const DOME_PALACE_TOWERS = [1, 6, 9, 14];

/** Château aux flèches : un palais en fer à cheval couvert de tourelles pointues. */
export function buildSpiredCastle(castle: CastleBuilder) {
  const walls: Point[] = [
    [-21, -19],
    [21, -19],
    [25, 2],
    [20, 21],
    [-20, 21],
    [-25, 2],
  ];
  castle
    .court(walls)
    .garden(17.4, -9, 6, 9)
    .bridge([0, 23], [0, 28])
    .wall(walls)
    .hippedBuilding(0, -13, 28, 9.4, 'noble')
    .wing(-11.2, -2, 14, 8, 'hip')
    .wing(11.2, -2, 14, 8, 'hip')
    .dormers([-4, 4], -10.4);
  for (const side of [-1, 1])
    castle
      .spire(side * 15, -15, 3.6, { roof: 'accent' })
      .spire(side * 11.2, 5.8, 3.5, { tone: 1 })
      .spire(side * 6, -7.8, 2.5, { roof: 'accent' });
  castle
    .fountain(0, 6.6, 3)
    .bush(-17.6, 11, 1.9)
    .bush(17.6, 12, 1.9)
    .bush(-18.6, -6, 1.5)
    .bush(-14, 14.6, 1.4)
    .tower(0, -14.6, 8, { roof: 'noble', tone: 2, height: 11, hasFlag: true });
  walls.forEach(([x, y], rank) => {
    const isSideTower = rank % 3 === 2;
    castle.tower(x, y, isSideTower ? 4.8 : 5.8, { roof: isSideTower ? 'accent' : 'noble', tone: rank });
  });
  castle.gate(17.4, 23.6).tower(-5.6, 21, 4, { roof: 'common' }).tower(5.6, 21, 4, { roof: 'common' });
}

/** Citadelle à six tours, dans l'eau : une enceinte à six pans autour d'un donjon carré. */
export function buildSixTowerCitadel(castle: CastleBuilder) {
  const walls = roundPoints(0, 0, 24.4, 6);
  castle
    .moat(roundPoints(0, 0, 30, 12))
    .court(walls, 'earth')
    .path(segment(0, 20, 0, 8), 4)
    .bridge([0, 20], [0, 30.6])
    .wall(walls, { width: 5.2 })
    .hippedBuilding(-14.6, -7, 13, 6.6, 'common', -TAU / 6)
    .hippedBuilding(14.6, -7, 13, 6.6, 'common', TAU / 6)
    .hippedBuilding(-14, 8, 10, 5.6, 'accent', TAU / 6)
    .awning(13, 9.4, 5.4, 4.2)
    .crate(10, 14.4)
    .barrel(12.6, 14.6)
    .well(-6.8, 13.6)
    .chimney(-14, -8.4)
    .chimney(14, -8.4)
    .keep(0, -3.4, 17, 17, { roof: 'noble', height: 10, hasFlag: true, turretRadius: 3.6, turretRoof: 'accent' });
  walls.forEach(([x, y], rank) =>
    castle.tower(x * 0.97, y * 0.97, 6.2, { sides: 8, roof: rank % 2 ? 'noble' : 'common' }),
  );
  castle.gate(17, 24.6, 6);
}

/** Palais au dôme : quatre ailes en croix autour d'un grand dôme, dans une enceinte ronde plantée de buissons. */
export function buildDomedPalace(castle: CastleBuilder) {
  const walls = roundPoints(0, -1, 25.6, 16, TAU / 32),
    wingPoint = (angle: number, distance: number): Point => [
      Math.cos(angle) * distance,
      DOME_Y + Math.sin(angle) * distance,
    ];
  castle
    .court(walls, 'grass')
    .court(roundPoints(0, DOME_Y, 17.4, 24))
    .path(segment(0, 24, 0, 14), 5)
    .bridge([0, 26.5], [0, 30.4], 4.6)
    .wall(walls, { width: 4, merlon: { shape: 'square', length: 1.8, depth: 1.5, gap: 1.15 } });
  for (const angle of DOME_WING_ANGLES) castle.hippedBuilding(...wingPoint(angle, 12.2), 12, 7.4, 'noble', angle);
  for (const angle of DOME_WING_ANGLES) castle.spire(...wingPoint(angle, 18.6), 3.7, { roof: 'common' });
  castle.dome(0, DOME_Y, 9.4).fountain(0, 13.4, 2.4);
  for (const side of [-1, 1])
    castle
      .bush(side * 19, -3.6, 1.6)
      .bush(side * 20, -0.4, 1.6)
      .bush(side * 6, -20, 1.6)
      .bush(side * 2.6, -20.6, 1.6);
  for (const rank of DOME_PALACE_TOWERS) castle.tower(...walls[rank], 4.8, { roof: 'noble', tone: 1 });
  castle.gate(20.4, 27, 5).tower(-6.2, 24, 4.2, { roof: 'common' }).tower(6.2, 24, 4.2, { roof: 'common' });
}
