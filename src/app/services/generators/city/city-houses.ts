/**
 * city-houses
 * Génération d'une ville : les maisons.
 * 1. des sentes, petits chemins de terre, là où un terrain est trop loin des rues (city-footpaths) ;
 * 2. le long de chaque rue et de chaque sente, des deux côtés, une maison tous les quelques pas (taverne, forge, demeure ou maison
 *    selon le quartier), posée en long, sinon pignon sur rue si elle n'a pas la place ;
 * 3. des maisons posées au hasard pour remplir les îlots.
 * Chaque maison n'est posée que si son dessin ne touche ni une rue ni un autre bâtiment (city-buildings).
 * Une ville bâtie en îlots serrés n'a pas ces maisons : ses îlots viennent de blocks/city-blocks.
 */
import { TAU } from '../../../core/constants.js';
import { distToSegment, pickRandom } from '../../../core/utils/math.util.js';
import { CITY_MARKS, FOOTPATH } from '../../../models/city-automation.model.js';
import { SEPARATE_HOUSES } from '../../../models/city-block.model.js';
import { placeCityBlocks } from './blocks/city-blocks.js';
import type { CityGen, CityStreet } from './city-context.js';
import { traceFootpaths } from './city-footpaths.js';
import type { PopulationSettings } from './city-population.js';
import { buildingBodyOf } from './city-building-footprints.js';

/** Noms des auberges posées le long des rues. */
const INN_NAMES = ['du Sanglier', 'de la Licorne', 'du Dragon vert', 'des Trois Lunes', 'du Pendu'];
/** Essais de remplissage des îlots, en plus de ceux du type de lieu : les toits ne s'empilent plus, il en faut plus. */
const FILL_ATTEMPTS_FACTOR = 2;
/** Écart entre deux maisons d'une même rangée, en unités de dessin (avant la taille des maisons). */
const TERRACE_GAP = 1;
/**
 * Recul du centre d'un bâtiment par rapport au bord de la rue, en unités de dessin : un peu plus que sa demi-profondeur,
 * sinon son toit mord sur la rue et il n'est pas posé (la taverne, plus profonde qu'une maison, ne trouvait jamais de place).
 */
const STREET_SETBACK: Record<string, number> = { demeure: 18, maisonL: 9, taverne: 13 };
/** Recul d'une maison ordinaire et d'une forge. */
const DEFAULT_STREET_SETBACK = 10;
/** Première maison à ce nombre d'unités du début de chaque morceau de rue. */
const FIRST_HOUSE_ALONG_SEGMENT = 11;

/** Le long d'une sente, on essaie une maison plus souvent : ses morceaux sont courts, et il resterait des trous. */
const FOOTPATH_SPACING_SHARE = 1 / 3;

/** Le bâti de la ville : ses maisons séparées, ou ses îlots serrés. */
export function buildFabric(c: CityGen) {
  if (c.fabric === SEPARATE_HOUSES) placeHouses(c);
  else placeCityBlocks(c, c.fabric);
}

/** Les sentes, puis maisons, tavernes, forges et demeures le long des rues et des sentes, puis maisons pour remplir les îlots. */
function placeHouses(c: CityGen) {
  const itemCountBefore = c.items.length;
  traceFootpaths(c);
  for (const street of c.streets)
    for (let i = 1; i < street.pts.length; i++) placeHousesAlongSegment(c, street, street.pts[i - 1], street.pts[i]);
  fillBlocksWithHouses(c);
  for (const house of c.items.slice(itemCountBefore)) house.auto = CITY_MARKS.house;
}

/** Les maisons des deux côtés d'un morceau de rue, de a à b. */
function placeHousesAlongSegment(c: CityGen, street: CityStreet, a: number[], b: number[]) {
  const length = Math.hypot(b[0] - a[0], b[1] - a[1]),
    streetAngle = Math.atan2(b[1] - a[1], b[0] - a[0]),
    normal = [-Math.sin(streetAngle), Math.cos(streetAngle)];
  const spacing = c.population.streetHouseSpacing * (street.t === FOOTPATH ? FOOTPATH_SPACING_SHARE : 1);
  for (let t = Math.min(FIRST_HOUSE_ALONG_SEGMENT, spacing); t < length; t += spacing) {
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
  // une ville peuplée a de petites maisons au bord des sentes, comme au fond de ses îlots
  const scale = street.t === FOOTPATH ? population.fillHouseScale : 1,
    offset =
      c.STREET_HALF_WIDTH[street.t] * (street.w || 1) +
      (STREET_SETBACK[type] ?? DEFAULT_STREET_SETBACK) * scale +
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
  if (c.tryPlaceBuilding(type, x, y, angle, scale, footprint, label)) return;
  placeGableOnStreet(c, { type, footprint, label, scale }, point, away, offset, angle);
}

/**
 * Maison qui n'a pas la place d'être posée en long le long de la rue : on essaie de la tourner d'un quart
 * de tour, pignon sur rue, reculée d'autant qu'elle est plus longue que profonde (rues serrées des villes peuplées).
 */
function placeGableOnStreet(
  c: CityGen,
  { type, footprint, label, scale }: { type: string; footprint: number; label: string; scale: number },
  [streetX, streetY]: number[],
  [awayX, awayY]: number[],
  offset: number,
  angle: number,
) {
  const body = buildingBodyOf(type);
  if (!body || body.halfWidth <= body.halfHeight) return;
  const gableOffset = offset + (body.halfWidth - body.halfHeight) * scale;
  c.tryPlaceBuilding(
    type,
    streetX + awayX * gableOffset,
    streetY + awayY * gableOffset,
    angle + Math.PI / 2,
    scale,
    footprint,
    label,
  );
}

/** Direction de la rue la plus proche d'un point (angle de son morceau le plus proche). */
function nearestStreetAngle(c: CityGen, x: number, y: number): number | null {
  let bestDistance = Infinity,
    bestAngle: number | null = null;
  for (const street of c.streets)
    for (let i = 1; i < street.pts.length; i++) {
      const [ax, ay] = street.pts[i - 1],
        [bx, by] = street.pts[i],
        distance = distToSegment(x, y, ax, ay, bx, by);
      if (distance < bestDistance) {
        bestDistance = distance;
        bestAngle = Math.atan2(by - ay, bx - ax);
      }
    }
  return bestAngle;
}

/**
 * Maisons posées au hasard pour remplir les îlots : alignées sur la rue la plus proche (en long, puis pignon
 * sur rue), sinon en long autour du centre. Une ville peuplée fait plus d'essais, et ses maisons sont plus petites.
 */
function fillBlocksWithHouses(c: CityGen) {
  const { centerX, centerY, population, rand, tryPlaceBuilding, wallRadius } = c;
  const fillAttempts = Math.round(c.profile.houseFillAttempts * population.houseFillFactor * FILL_ATTEMPTS_FACTOR);
  for (let t = 0; t < fillAttempts; t++) {
    const a = rand() * TAU,
      d = Math.sqrt(rand()) * (wallRadius(a) - 18),
      x = centerX + Math.cos(a) * d,
      y = centerY + Math.sin(a) * d,
      type = rand() < 0.25 ? 'maisonL' : 'maison',
      rad = type === 'maison' ? 12 : 15,
      jitter = (rand() - 0.5) * 0.2,
      streetAngle = nearestStreetAngle(c, x, y);
    const angles = [a + Math.PI / 2 + jitter];
    if (streetAngle !== null) angles.unshift(streetAngle + jitter, streetAngle + Math.PI / 2 + jitter);
    const placed = angles.find((angle) => tryPlaceBuilding(type, x, y, angle, population.fillHouseScale, rad));
    if (placed !== undefined) extendIntoTerrace(c, type, x, y, placed, rad);
  }
}

/**
 * Après une maison des îlots, ses voisines mitoyennes de chaque côté, dans son axe (plus nombreuses dans une
 * ville peuplée) : des rangées de maisons, plutôt que des maisons semées au hasard.
 */
function extendIntoTerrace(c: CityGen, type: string, x: number, y: number, angle: number, footprint: number) {
  const body = buildingBodyOf(type),
    scale = c.population.fillHouseScale;
  if (!body) return;
  const step = (2 * body.halfWidth + TERRACE_GAP) * scale;
  for (const side of [-1, 1])
    for (let k = 1; k <= c.population.terraceLength; k++) {
      const nextX = x + Math.cos(angle) * step * k * side,
        nextY = y + Math.sin(angle) * step * k * side;
      if (!c.tryPlaceBuilding(type, nextX, nextY, angle, scale, footprint)) break;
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
