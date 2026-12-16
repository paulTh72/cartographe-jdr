/**
 * city-houses
 * Génération d'une ville : les maisons.
 * 1. le long de chaque rue, des deux côtés, une maison tous les quelques pas (taverne, forge, demeure ou maison
 *    selon le quartier), posée en long, sinon pignon sur rue si elle n'a pas la place ;
 * 2. des maisons posées au hasard pour remplir les îlots.
 * Chaque maison n'est posée que si son dessin ne touche ni une rue ni un autre bâtiment (city-buildings).
 */
import { TAU } from '../../../core/constants.js';
import { pickRandom } from '../../../core/utils/math.util.js';
import type { CityGen, CityStreet } from './city-context.js';
import type { PopulationSettings } from './city-population.js';
import { buildingBodyOf } from './city-building-footprints.js';

/** Noms des auberges posées le long des rues. */
const INN_NAMES = ['du Sanglier', 'de la Licorne', 'du Dragon vert', 'des Trois Lunes', 'du Pendu'];
/** Première maison à ce nombre d'unités du début de chaque morceau de rue. */
const FIRST_HOUSE_ALONG_SEGMENT = 11;

/** Maisons, tavernes, forges et demeures le long des rues, puis maisons pour remplir les îlots. */
export function placeHouses(c: CityGen) {
  for (const street of c.streets)
    for (let i = 1; i < street.pts.length; i++) placeHousesAlongSegment(c, street, street.pts[i - 1], street.pts[i]);
  fillBlocksWithHouses(c);
}

/** Les maisons des deux côtés d'un morceau de rue, de a à b. */
function placeHousesAlongSegment(c: CityGen, street: CityStreet, a: number[], b: number[]) {
  const length = Math.hypot(b[0] - a[0], b[1] - a[1]),
    streetAngle = Math.atan2(b[1] - a[1], b[0] - a[0]),
    normal = [-Math.sin(streetAngle), Math.cos(streetAngle)];
  for (let t = FIRST_HOUSE_ALONG_SEGMENT; t < length; t += c.population.streetHouseSpacing) {
    const point = [a[0] + ((b[0] - a[0]) * t) / length, a[1] + ((b[1] - a[1]) * t) / length];
    for (const side of [-1, 1]) placeStreetHouse(c, street, point, [normal[0] * side, normal[1] * side], streetAngle);
  }
}

/** Le type d'une maison au bord de la rue (et le rayon de son emprise), selon le quartier et la distance au centre. */
function chooseStreetHouseType(c: CityGen, [x, y]: number[]): { type: string; footprint: number } {
  const district = c.districtAt(x, y),
    roll = c.rand();
  if (roll < 0.05 && Math.hypot(x - c.centerX, y - c.centerY) < c.radius * 0.55)
    return { type: 'taverne', footprint: 15 };
  if (district === '3' && roll < 0.16) return { type: 'forge', footprint: 13 };
  if (district === '1' && roll < 0.22) return { type: 'demeure', footprint: 22 };
  if (roll < 0.3) return { type: 'maisonL', footprint: 15 };
  return { type: 'maison', footprint: 12 };
}

/** Une maison d'un côté de la rue, face à elle (`away` : direction qui s'éloigne de la rue, vecteur unité). */
function placeStreetHouse(c: CityGen, street: CityStreet, point: number[], away: number[], streetAngle: number) {
  const { centerX, centerY, organic, population, rand } = c;
  const { type, footprint } = chooseStreetHouseType(c, point);
  const offset =
      c.STREET_HALF_WIDTH[street.t] * (street.w || 1) +
      (type === 'demeure' ? 18 : type === 'maisonL' ? 9 : 10) +
      rand() * 3,
    x = point[0] + away[0] * offset,
    y = point[1] + away[1] * offset,
    distanceToCenter = Math.hypot(x - centerX, y - centerY),
    direction = c.angleFromCenter(x, y);
  if (distanceToCenter > c.wallRadius(direction) - 16) {
    const skipChance = outsideWallsSkipChance(organic ? (street.t === 'rue' ? 0.3 : 1) : 0.7, population);
    if (distanceToCenter > c.outerRadius(direction) || rand() < skipChance) return;
  }
  const label = type === 'taverne' ? 'Auberge ' + pickRandom(INN_NAMES) : '',
    angle = streetAngle + (rand() - 0.5) * 0.12;
  if (c.tryPlaceBuilding(type, x, y, angle, 1, footprint, label)) return;
  placeGableOnStreet(c, type, point, away, offset, angle, footprint, label);
}

/**
 * Maison qui n'a pas la place d'être posée en long le long de la rue : on essaie de la tourner d'un quart
 * de tour, pignon sur rue, reculée d'autant qu'elle est plus longue que profonde (rues serrées des villes peuplées).
 */
function placeGableOnStreet(
  c: CityGen,
  type: string,
  [streetX, streetY]: number[],
  [awayX, awayY]: number[],
  offset: number,
  angle: number,
  footprint: number,
  label: string,
) {
  const body = buildingBodyOf(type);
  if (!body || body.halfWidth <= body.halfHeight) return;
  const gableOffset = offset + body.halfWidth - body.halfHeight;
  c.tryPlaceBuilding(
    type,
    streetX + awayX * gableOffset,
    streetY + awayY * gableOffset,
    angle + Math.PI / 2,
    1,
    footprint,
    label,
  );
}

/** Maisons posées au hasard pour remplir les îlots, en long autour du centre, sinon d'un quart de tour. */
function fillBlocksWithHouses(c: CityGen) {
  const { centerX, centerY, population, rand, tryPlaceBuilding, wallRadius } = c;
  const fillAttempts = Math.round(c.profile.houseFillAttempts * population.houseFillFactor);
  for (let t = 0; t < fillAttempts; t++) {
    const a = rand() * TAU,
      d = Math.sqrt(rand()) * (wallRadius(a) - 18),
      x = centerX + Math.cos(a) * d,
      y = centerY + Math.sin(a) * d,
      type = rand() < 0.25 ? 'maisonL' : 'maison',
      rad = type === 'maison' ? 12 : 15,
      angle = a + Math.PI / 2 + (rand() - 0.5) * 0.2;
    if (!tryPlaceBuilding(type, x, y, angle, 1, rad)) tryPlaceBuilding(type, x, y, angle + Math.PI / 2, 1, rad);
  }
}

/**
 * Chance de ne pas bâtir une maison le long d'une rue, hors des murs : plus faible dans une ville peuplée.
 * Population normale : la chance de base telle quelle (un calcul l'arrondirait autrement, et changerait les villes).
 */
function outsideWallsSkipChance(baseChance: number, population: PopulationSettings) {
  if (population.outsideWallsHouseFactor === 1) return baseChance;
  return 1 - Math.min(1, (1 - baseChance) * population.outsideWallsHouseFactor);
}
