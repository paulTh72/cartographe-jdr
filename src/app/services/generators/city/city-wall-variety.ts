/**
 * city-wall-variety
 * Génération d'une ville : toutes les villes n'ont pas une enceinte, et une enceinte n'est pas toujours entière
 * (demande de Paul sur #121). Une ville sans muraille garde son contour (les maisons s'y arrêtent), sans mur ni
 * porte ; une muraille en ruine a quelques brèches, une tour de chaque côté, là où le mur s'est écroulé.
 * Étapes : choisir l'état de l'enceinte (avant le rempart), puis ouvrir les brèches (après les portes et les tours).
 */
import { TAU } from '../../../core/constants.js';
import { densify, newUniqueId } from '../../../core/utils/math.util.js';
import type { MapPath } from '../../../models/map.model.js';
import { FORTIFICATIONS } from './city-buildings.js';
import type { CityGen } from './city-context.js';
import { OVERFLOWED } from './city-layouts.js';

/** État de l'enceinte : part des villes sans enceinte, et des villes à l'enceinte en ruine (les autres l'ont entière). */
const OPEN_TOWN_SHARE = 0.2;
const RUINED_WALL_SHARE = 0.3;
/** Une capitale garde toujours son enceinte (entière ou en ruine). */
const ALWAYS_WALLED = ['capitale'];
/** Nombre de brèches d'une enceinte en ruine (au moins, et en plus au hasard), et largeur d'une brèche (radians). */
const BREACH_COUNT = [1, 2];
const BREACH_WIDTH = [0.12, 0.2];
/** Une brèche reste à cette distance d'une porte. */
const BREACH_GATE_CLEARANCE = 40;
/** Écart entre les points de l'enceinte quand on y ouvre une brèche. */
const WALL_STEP = 4;

/** Une brèche : direction (vue du centre) et demi-largeur (radians). */
interface Breach {
  angle: number;
  halfWidth: number;
}

/** Choisit l'état de l'enceinte. Sans enceinte, le profil de la ville est copié sans mur (comme un village). */
export function chooseWallState(c: CityGen) {
  const stateDraw = c.rand(),
    breachDraws = [c.rand(), c.rand(), c.rand()];
  c.breaches = [];
  if (c.profile.walls === 'none') return;
  // Une ville qui a débordé a besoin de son enceinte : elle n'est jamais sans muraille.
  const canBeOpen = !ALWAYS_WALLED.includes(c.opts.settlement || '') && c.layout !== OVERFLOWED;
  if (canBeOpen && stateDraw < OPEN_TOWN_SHARE) {
    c.profile = { ...c.profile, walls: 'none' };
    return;
  }
  if (stateDraw >= OPEN_TOWN_SHARE + RUINED_WALL_SHARE) return;
  const count = BREACH_COUNT[0] + Math.floor(breachDraws[0] * (BREACH_COUNT[1] + 1));
  for (let i = 0; i < count; i++)
    c.breaches.push({
      angle: breachDraws[1] * TAU + (i * TAU) / count,
      halfWidth: (BREACH_WIDTH[0] + ((breachDraws[2] * (i + 1)) % 1) * BREACH_WIDTH[1]) / 2,
    });
}

/** Ouvre les brèches d'une enceinte en ruine : murs et tours ôtés, une tour à chaque bout du mur, portes gardées. */
export function breakWalls(c: CityGen) {
  if (!c.breaches.length || c.profile.walls === 'none') return;
  const fortification = FORTIFICATIONS[c.profile.walls],
    gates = c.cityMap.objs.filter((cityObject) => cityObject.t === fortification.gate),
    breaches = c.breaches.filter((breach) =>
      gates.every((gate) => !isInBreach(c, breach, gate.x, gate.y, BREACH_GATE_CLEARANCE)),
    );
  if (!breaches.length) return;
  const inBreach = (x: number, y: number) => breaches.some((breach) => isInBreach(c, breach, x, y, 0));
  const kept = c.cityMap.objs.filter(
    (cityObject) => !(cityObject.t === fortification.tower && inBreach(cityObject.x, cityObject.y)),
  );
  c.cityMap.objs.splice(0, c.cityMap.objs.length, ...kept);
  const walls = c.paths.filter((path) => path.t === 'rempart' || path.t === 'palissade'),
    others = c.paths.filter((path) => !walls.includes(path)),
    pieces: MapPath[] = [];
  for (const wall of walls) {
    const wallPieces = splitWallAtBreaches(wall, inBreach);
    pieces.push(...(wallPieces || [wall]));
    // Une tour au bout de chaque morceau de mur, au bord de la brèche.
    for (const piece of wallPieces || [])
      for (const [x, y] of [piece.pts[0], piece.pts[piece.pts.length - 1]])
        c.addItem(fortification.tower, x, y, 0, fortification.towerScale, fortification.towerFootprint);
  }
  c.paths.splice(0, c.paths.length, ...others, ...pieces);
}

/** Le point est-il dans la brèche (élargie de `margin` unités de part et d'autre) ? */
function isInBreach(c: CityGen, breach: Breach, x: number, y: number, margin: number): boolean {
  const distance = Math.hypot(x - c.centerX, y - c.centerY) || 1;
  return c.angleDiff(c.angleFromCenter(x, y), breach.angle) < breach.halfWidth + margin / distance;
}

/** Les morceaux d'une enceinte hors des brèches, ou null si aucune brèche ne la touche. */
function splitWallAtBreaches(wall: MapPath, inBreach: (x: number, y: number) => boolean): MapPath[] | null {
  const points = densify(wall.pts, WALL_STEP),
    isLoop =
      points.length > 2 &&
      points[0][0] === points[points.length - 1][0] &&
      points[0][1] === points[points.length - 1][1],
    loop = isLoop ? points.slice(0, -1) : points,
    gapStart = loop.findIndex(([x, y]) => inBreach(x, y));
  if (gapStart < 0) return null;
  // Pour une boucle, on part d'une brèche : aucun morceau ne fait le tour.
  const ordered = isLoop ? [...loop.slice(gapStart), ...loop.slice(0, gapStart)] : loop,
    pieces: number[][][] = [];
  let piece: number[][] = [];
  for (const point of ordered) {
    if (inBreach(point[0], point[1])) {
      if (piece.length > 1) pieces.push(piece);
      piece = [];
    } else piece.push(point);
  }
  if (piece.length > 1) pieces.push(piece);
  return pieces.map((pts, index) => ({ ...wall, id: index ? newUniqueId() : wall.id, pts }));
}
