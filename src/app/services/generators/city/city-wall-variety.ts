/**
 * city-wall-variety
 * Génération d'une ville : toutes les villes n'ont pas une enceinte, et une enceinte n'est pas toujours entière
 * (demandé dans #121). Une ville sans muraille garde son contour (les maisons s'y arrêtent), sans mur ni
 * porte ; une muraille en ruine a quelques brèches (celles d'un rempart de pierre sont dans `city-breaches.ts`).
 * Une capitale a toujours son enceinte entière, une grande ville 9 fois sur 10 (sinon en ruine). Une petite ville
 * qui a débordé de sa vieille muraille n'a pas de seconde enceinte autour de la ville neuve : deux murailles en
 * faisaient trop. Au bord de l'eau, seules les grandes villes et les capitales gardent leur muraille.
 * Étapes : choisir l'état de l'enceinte (avant le rempart), puis ouvrir les brèches (après les portes et les tours).
 */
import { TAU } from '../../../core/constants.js';
import { densify, newUniqueId, round1 } from '../../../core/utils/math.util.js';
import type { MapPath } from '../../../models/map.model.js';
import { FORTIFICATIONS } from './city-buildings.js';
import type { CityGen } from './city-context.js';
import { OVERFLOWED } from './city-layouts.js';

/** État de l'enceinte : part des villes sans enceinte, et des villes à l'enceinte en ruine (les autres l'ont entière). */
const WALL_STATE_SHARES: Record<string, { open: number; ruined: number }> = {
  capitale: { open: 0, ruined: 0 },
  grandeville: { open: 0, ruined: 0.1 },
};
const SMALL_TOWN_WALL_STATE_SHARES = { open: 0.35, ruined: 0.25 };
/** Nombre de brèches d'une enceinte en ruine (au moins, et en plus au hasard), et largeur d'une brèche (radians). */
const BREACH_COUNT = [1, 2];
const BREACH_WIDTH = [0.12, 0.2];
/** Une brèche reste à cette distance d'une porte. */
const BREACH_GATE_CLEARANCE = 40;
/**
 * Seules ces villes gardent leur muraille au bord de l'eau (ailleurs, l'eau suffit à défendre ce côté), et
 * seules elles ont, si elles ont débordé, une seconde enceinte autour de la ville neuve.
 */
const BIG_CITIES = ['grandeville', 'capitale'];
/** L'enceinte s'ouvre à moins de cette distance de l'eau. */
const WATERSIDE_WALL_DISTANCE = 70;
/** Écart entre les points de l'enceinte quand on y ouvre une brèche. */
const WALL_STEP = 4;

/** Une brèche : direction (vue du centre) et demi-largeur (radians). */
export interface Breach {
  angle: number;
  halfWidth: number;
}

/** Choisit l'état de l'enceinte (et si la vieille muraille d'une ville débordée reste debout). Sans enceinte, le profil de la ville est copié sans mur (comme un village). */
export function chooseWallState(c: CityGen) {
  const stateDraw = c.rand(),
    breachDraws = [c.rand(), c.rand(), c.rand()];
  c.breaches = [];
  c.oldWall = c.layout === OVERFLOWED && c.profile.walls === 'rampart';
  if (c.profile.walls === 'none') return;
  const settlement = c.opts.settlement || 'ville',
    shares = WALL_STATE_SHARES[settlement] || SMALL_TOWN_WALL_STATE_SHARES;
  if ((c.oldWall && !BIG_CITIES.includes(settlement)) || stateDraw < shares.open) {
    c.profile = { ...c.profile, walls: 'none' };
    return;
  }
  if (stateDraw >= shares.open + shares.ruined) return;
  c.breaches = breachesFrom(breachDraws);
}

/** Les brèches d'une enceinte en ruine, d'après trois tirages : leur nombre, leur direction et leur largeur. */
export function breachesFrom([countDraw, angleDraw, widthDraw]: number[]): Breach[] {
  const count = BREACH_COUNT[0] + Math.floor(countDraw * (BREACH_COUNT[1] + 1));
  return Array.from({ length: count }, (_, i) => ({
    angle: angleDraw * TAU + (i * TAU) / count,
    halfWidth: (BREACH_WIDTH[0] + ((widthDraw * (i + 1)) % 1) * BREACH_WIDTH[1]) / 2,
  }));
}

/**
 * Ouvre l'enceinte là où elle tombe : aux brèches d'une palissade en ruine (portes gardées), et au bord de l'eau
 * sauf pour une grande ville ou une capitale. Murs, tours et portes y sont ôtés, une tour ferme chaque bout du mur.
 */
export function breakWalls(c: CityGen) {
  if (c.profile.walls === 'none') return;
  const fortification = FORTIFICATIONS[c.profile.walls],
    // un rempart est percé plus tard, là où le dessin d'une brèche tient (`openBreaches`)
    breaches = c.profile.walls === 'palisade' ? breachesAwayFromGates(c, fortification.gate) : [],
    opensOnWater = !BIG_CITIES.includes(c.opts.settlement || 'ville');
  if (!breaches.length && !opensOnWater) return;
  const inGap = (x: number, y: number) =>
    breaches.some((breach) => isInBreach(c, breach, x, y, 0)) ||
    (opensOnWater && c.shoreDistance(x, y) < WATERSIDE_WALL_DISTANCE);
  openWallsWhere(c, inGap);
}

/**
 * Ouvre les enceintes partout où `inGap` le dit : murs, tours et portes y sont ôtés, une tour ferme chaque nouveau
 * bout de mur. Peut servir plusieurs fois de suite (l'eau, puis le ravin) : un mur déjà ouvert reste ouvert.
 */
export function openWallsWhere(c: CityGen, inGap: (x: number, y: number) => boolean) {
  const fortification = FORTIFICATIONS[c.profile.walls],
    kept = c.cityMap.objs.filter(
      (cityObject) =>
        !(
          (cityObject.t === fortification.tower || cityObject.t === fortification.gate) &&
          inGap(cityObject.x, cityObject.y)
        ),
    );
  c.cityMap.objs.splice(0, c.cityMap.objs.length, ...kept);
  const walls = c.paths.filter((path) => path.t === 'rempart' || path.t === 'palissade'),
    others = c.paths.filter((path) => !walls.includes(path)),
    pieces: MapPath[] = [];
  for (const wall of walls) {
    const wallPieces = splitWallAtGaps(wall, inGap);
    pieces.push(...(wallPieces || [wall]));
    for (const piece of wallPieces || []) closeWallEnds(c, wall, piece);
  }
  c.paths.splice(0, c.paths.length, ...others, ...pieces);
}

/**
 * Une tour à chaque bout du morceau de mur. Un mur déjà ouvert auparavant a déjà la tour de ses propres bouts :
 * on n'en pose pas une seconde par-dessus.
 */
function closeWallEnds(c: CityGen, wall: MapPath, piece: MapPath) {
  const fortification = FORTIFICATIONS[c.profile.walls],
    isFirstOpening = isClosedLoop(wall.pts),
    hasTowerAt = (x: number, y: number) =>
      c.cityMap.objs.some(
        (cityObject) =>
          cityObject.t === fortification.tower && cityObject.x === round1(x) && cityObject.y === round1(y),
      );
  for (const [x, y] of [piece.pts[0], piece.pts[piece.pts.length - 1]])
    if (isFirstOpening || !hasTowerAt(x, y))
      c.addItem(fortification.tower, x, y, 0, fortification.towerScale, fortification.towerFootprint);
}

/** Le tracé revient-il à son point de départ ? */
function isClosedLoop(points: number[][]): boolean {
  const first = points[0],
    last = points[points.length - 1];
  return points.length > 2 && first[0] === last[0] && first[1] === last[1];
}

/** Les brèches de l'enceinte qui ne tombent pas sur une porte. */
function breachesAwayFromGates(c: CityGen, gateType: string): Breach[] {
  const gates = c.cityMap.objs.filter((cityObject) => cityObject.t === gateType);
  return c.breaches.filter((breach) =>
    gates.every((gate) => !isInBreach(c, breach, gate.x, gate.y, BREACH_GATE_CLEARANCE)),
  );
}

/** Le point est-il dans la brèche (élargie de `margin` unités de part et d'autre) ? */
function isInBreach(c: CityGen, breach: Breach, x: number, y: number, margin: number): boolean {
  const distance = Math.hypot(x - c.centerX, y - c.centerY) || 1;
  return c.angleDiff(c.angleFromCenter(x, y), breach.angle) < breach.halfWidth + margin / distance;
}

/** Les morceaux d'une enceinte hors des ouvertures, ou null si aucune ouverture ne la touche. */
function splitWallAtGaps(wall: MapPath, inGap: (x: number, y: number) => boolean): MapPath[] | null {
  const points = densify(wall.pts, WALL_STEP),
    isLoop = isClosedLoop(points),
    loop = isLoop ? points.slice(0, -1) : points,
    gapStart = loop.findIndex(([x, y]) => inGap(x, y));
  if (gapStart < 0) return null;
  // Pour une boucle, on part d'une ouverture : aucun morceau ne fait le tour.
  const ordered = isLoop ? [...loop.slice(gapStart), ...loop.slice(0, gapStart)] : loop,
    pieces: number[][][] = [];
  let piece: number[][] = [];
  for (const point of ordered) {
    if (inGap(point[0], point[1])) {
      if (piece.length > 1) pieces.push(piece);
      piece = [];
    } else piece.push(point);
  }
  if (piece.length > 1) pieces.push(piece);
  return pieces.map((pts, index) => ({ ...wall, id: index ? newUniqueId() : wall.id, pts }));
}
