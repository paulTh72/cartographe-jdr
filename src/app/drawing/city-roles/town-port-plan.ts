/**
 * town-port-plan
 * Où mettre le port d'une ville : chercher le rivage, puis placer la jetée et les navires, toujours sur l'eau.
 */
import { RIVER_PATH_ANCHOR_Y, RIVER_PATH_START, type RiverMooring } from '../../services/river-mooring.service.js';
import { choosePortShips, type PortShip } from '../ships/port-ships.js';

/** Port d'une ville, en repère local de l'icône. */
export interface PortSpot {
  /** Côté de l'eau : -1 gauche, 1 droite, 0 devant, 2 derrière (au nord). */
  side: -1 | 0 | 1 | 2;
  /** Mer (sinon lac ou rivière). */
  sea: boolean;
  /** Place de la barque sur une rivière toute proche, s'il y en a une. */
  river?: RiverMooring | null;
  /** Port voulu par l'utilisateur, même sans eau autour. */
  isForced?: boolean;
}

/** Tests d'eau autour d'une icône de ville, en repère de l'icône. */
export interface PortWater {
  /** Le point est dans l'eau : sert à trouver le rivage, où s'arrête la terre. */
  isWater: (x: number, y: number) => boolean;
  /** Le point est dans l'eau, avec une marge vers le large : là où une coque peut flotter. */
  isOpenWater: (x: number, y: number) => boolean;
}
type WetTest = PortWater['isOpenWater'] | null;

/** Flotte d'un port : échelle de la ville, grand et petit navires. */
export interface PortFleet {
  k: number;
  big: PortShip;
  small: PortShip;
}

/**
 * Jetée en bois, vue comme une ligne : départ (x, y) au bord de la ville, direction (ux, uy) vers l'eau.
 * Un chemin de terre va du départ jusqu'à `pathLength`, puis les planches jusqu'à `length`.
 */
export interface Pier {
  x: number;
  y: number;
  ux: number;
  uy: number;
  pathLength: number;
  length: number;
}

/** Navire posé sur l'eau (ligne de flottaison en x, y) ; `ok` faux s'il n'a pas trouvé d'eau. */
export interface MooredShip {
  x: number;
  y: number;
  ok: boolean;
}

/** Rive plus loin que ça des maisons : un chemin de terre mène à la jetée. */
const LONGEST_GAP_WITHOUT_PATH = 12;
/** Ce que la jetée garde sur la terre, avant le rivage. */
const PIER_LENGTH_ON_LAND = 3;
/** Ce que la jetée avance dans l'eau, après le rivage : courte, elle ne rejoint pas un navire qui mouille au large. */
const PIER_LENGTH_IN_WATER = 6;
/** Jetée la plus courte, quand la ville a les pieds dans l'eau. */
const PIER_MIN_LENGTH = 5;
/** Distance la plus grande où l'on cherche le rivage depuis le bord de la ville. */
const SHORE_SEARCH_MAX = 90;
/** Ce que garde sur la terre une jetée qui a reculé : le trait de côte dessiné est lissé, et s'écarte un peu des cases. */
const PIER_START_ON_LAND = 6;
/** Eau cherchée aussi à cette distance de chaque côté de la jetée : une pointe de terre plus mince ne compte pas. */
const SHORE_CHECK_WIDTH = 4;
/** De combien une jetée peut reculer vers la ville pour toucher la rive, en part du rayon : plus loin, elle couvrirait les maisons. */
const PIER_STEP_BACK = { front: 0.35, side: 0.1 };
/** Largeur des planches de la jetée. */
export const PIER_WIDTH = 2.5;
/** Où l'on vérifie que la coque est dans l'eau, en part de sa longueur, et hauteur du pont : plus bas, elle mordrait sur un îlot. */
const HULL_CHECKS = [-0.45, -0.22, 0, 0.22, 0.45];
const HULL_HEIGHT = 0.25;
/** Hauteur de voile du petit navire où il faut encore de l'eau derrière, en part du mât : sinon il paraît posé sur un îlot. */
const MAST_CHECK = 0.7;
/** Le petit navire reste à moins de tant de longueurs du grand ; plus loin, il serait perdu en mer, et on s'en passe. */
const SMALL_SHIP_REACH = 2;
/** Pas du balayage qui cherche l'eau, le long de la jetée ou devant un navire. */
const WATER_SEARCH_STEP = 1.5;
/** Distance la plus grande où un navire va chercher l'eau. */
const SHIP_MAX_DRIFT = 120;
/** Longueur de coque qui chevauche le bout de la jetée, pour que le navire y soit amarré. */
const SHIP_OVERLAP_ON_PIER = 3;
/** Rivière : longueur du ponton sur la berge, et ce qu'il avance sur l'eau. */
const RIVER_PONTOON_LENGTH = 5.5;
const RIVER_PONTOON_IN_WATER = 1.5;
/** Plus long chemin de terre jusqu'à la jetée, en part du rayon : au-delà, il couperait routes et forêts. */
const LONGEST_PATH_TO_PIER = 0.6;
/** Plus grande distance de la rive au grand navire, en part du rayon : au-delà, il est loin des maisons, et on essaie un autre côté. */
const FARTHEST_SHIP = 1.8;
/** Eau au nord : ce que les maisons cachent du chemin, en part du rayon. */
const PATH_HIDDEN_BY_TOWN = 0.7;
/** Port prêt à dessiner : les navires et la jetée. */
export interface PortPlan {
  fleet: PortFleet;
  big: MooredShip;
  small: MooredShip | null;
  pier: Pier | null;
}

/** Le grand navire flotte-t-il devant une jetée, assez près de la ville, sans long chemin ? */
export function isPortNear(R: number, side: PortSpot['side'], { fleet, big, pier }: PortPlan): boolean {
  if (!big.ok || !pier) return false;
  // eau au nord : le début du chemin est caché derrière les maisons
  const longestPath = LONGEST_PATH_TO_PIER + (side === 2 ? PATH_HIDDEN_BY_TOWN : 0),
    // eau devant : le navire mouille plus bas exprès, pour que son mât ne cache pas le nom
    extraLength = side === 0 ? fleet.big.mastHeight : 0;
  return pier.pathLength <= R * longestPath && distanceToShip(pier, big, fleet) <= R * FARTHEST_SHIP + extraLength;
}

/** Places des navires et de la jetée d'un port de mer ou de lac. */
export function planOpenWaterPort(R: number, rank: number, h: PortSpot, water: PortWater | null): PortPlan {
  const wet = water ? water.isOpenWater : null,
    fleet = chooseFleet(rank, h.sea);
  let pier = h.side === 2 ? null : findPier(R, h.side, fleet.k, water);
  const big = placeBigShip(R, h.side, fleet, wet, pier),
    small = rank >= 2 ? placeSmallShip(R, h.side, fleet, wet, big) : null;
  if (h.side === 2) pier = findNorthPier(R, big, fleet, water);
  const isSmallNear = !!small?.ok && Math.hypot(small.x - big.x, small.y - big.y) < fleet.big.length * SMALL_SHIP_REACH;
  return { fleet, big, small: isSmallNear ? small : null, pier };
}

/** Navires du port selon la taille de la ville. */
export function chooseFleet(rank: number, sea: boolean): PortFleet {
  const k = 0.85 + rank * 0.05;
  return { k, ...choosePortShips(rank, sea, k) };
}

/** Chemin de la ville à la berge, puis ponton qui avance un peu sur l'eau ; null si la berge touche la ville. */
export function pierToBank(R: number, [x, y]: [number, number], k: number): Pier | null {
  const anchorY = R * RIVER_PATH_ANCHOR_Y,
    distance = Math.hypot(x, y - anchorY),
    ux = x / distance,
    uy = (y - anchorY) / distance,
    start = R * RIVER_PATH_START,
    length = distance + RIVER_PONTOON_IN_WATER * k - start;
  if (length < 2) return null;
  const pathLength = Math.max(0, length - RIVER_PONTOON_LENGTH * k);
  return { x: ux * start, y: anchorY + uy * start, ux, uy, pathLength, length };
}

/** Direction de l'eau dans le repère de l'icône. */
function waterDirection(side: -1 | 0 | 1 | 2): [number, number] {
  return side === 2 ? [0, -1] : side === 0 ? [0, 1] : [side, 0];
}

/**
 * Recul du départ d'une jetée quand il y a déjà de l'eau entre la ville et lui : sans ce recul, elle flotterait,
 * détachée de la rive. On part des maisons, à `longest` en arrière, et on avance jusqu'à la première eau.
 */
function stepBackToLand(x: number, y: number, [ux, uy]: [number, number], longest: number, water: PortWater): number {
  const isShoreAt = (back: number) =>
    [-SHORE_CHECK_WIDTH, 0, SHORE_CHECK_WIDTH].some((aside) =>
      water.isWater(x - ux * back + uy * aside, y - uy * back + ux * aside),
    );
  for (let back = longest; back >= 0; back -= WATER_SEARCH_STEP)
    if (isShoreAt(back)) return Math.min(longest, back + PIER_START_ON_LAND);
  return 0;
}

/** Jetée de (x, y) vers (ux, uy) jusqu'au rivage, un peu au-delà, précédée d'un chemin si l'eau est loin. */
function pierToShore(x: number, y: number, ux: number, uy: number, k: number, water: PortWater): Pier | null {
  for (let d = 0; d <= SHORE_SEARCH_MAX; d += WATER_SEARCH_STEP)
    if (water.isWater(x + ux * d, y + uy * d)) {
      const dryLength = Math.max(0, d - PIER_LENGTH_ON_LAND * k),
        length = Math.max(d + PIER_LENGTH_IN_WATER * k, PIER_MIN_LENGTH * k);
      if (d > LONGEST_GAP_WITHOUT_PATH * k) return { x, y, ux, uy, pathLength: dryLength, length };
      // rive toute proche : pas de chemin, la jetée commence simplement plus près de l'eau pour rester courte
      return { x: x + ux * dryLength, y: y + uy * dryLength, ux, uy, pathLength: 0, length: length - dryLength };
    }
  return null;
}

/** Jetée du bord de la ville vers l'eau, à gauche, à droite ou devant ; null s'il n'y a pas d'eau. */
function findPier(R: number, side: -1 | 0 | 1, k: number, water: PortWater | null): Pier | null {
  if (!water) return null;
  const [ux, uy] = waterDirection(side),
    halfWidth = (PIER_WIDTH * k) / 2,
    x = side === 0 ? -R * 0.05 + halfWidth : side * R * 0.9,
    y = side === 0 ? R * 1.12 : R * 0.48 + halfWidth,
    back = stepBackToLand(x, y, [ux, uy], R * (side === 0 ? PIER_STEP_BACK.front : PIER_STEP_BACK.side), water);
  return pierToShore(x - ux * back, y - uy * back, ux, uy, k, water);
}

/** Eau au nord : jetée qui sort de derrière la ville, du côté du grand navire. */
function findNorthPier(R: number, big: MooredShip, fleet: PortFleet, water: PortWater | null): Pier | null {
  if (!water || !big.ok) return null;
  const x = big.x + fleet.big.length / 2 - SHIP_OVERLAP_ON_PIER * fleet.k;
  return pierToShore(x, -R * 0.1, 0, -1, fleet.k, water);
}

/** Une coque flotte si toute sa ligne de flottaison est dans l'eau, un peu au-dessous, et derrière elle jusqu'à son pont. */
function shipFloats(wet: WetTest, x: number, y: number, length: number, k: number) {
  const isWetAcross = (height: number) => HULL_CHECKS.every((share) => wet(x + share * length, height));
  return !!wet && isWetAcross(y + 0.6) && wet(x, y + 2.6 * k) && isWetAcross(y - HULL_HEIGHT * length);
}

/** Fait glisser un navire vers le large jusqu'à ce qu'il flotte (et évite `avoid`), sinon le laisse sur place. */
function driftToWater(
  side,
  x: number,
  y: number,
  length: number,
  k: number,
  wet: WetTest,
  avoid?: (x: number, y: number) => boolean,
): MooredShip {
  const [ux, uy] = waterDirection(side);
  if (wet)
    for (let d = 0; d <= SHIP_MAX_DRIFT; d += WATER_SEARCH_STEP) {
      const px = x + ux * d,
        py = y + uy * d;
      if (shipFloats(wet, px, py, length, k) && !(avoid && avoid(px, py))) return { x: px, y: py, ok: true };
    }
  return { x, y, ok: false };
}

/**
 * Comme `driftToWater`, mais, eau devant, le navire part plus bas pour que ses mâts
 * ne montent pas sur le nom de la ville, posé sous l'icône (sauf s'il n'y a pas d'eau plus bas).
 */
function driftClearOfName(side, x: number, y: number, ship: PortShip, k: number, wet: WetTest, avoid?) {
  const { length, mastHeight } = ship,
    clearance = side === 0 ? mastHeight + 10 : 0,
    far = driftToWater(side, x, y + clearance, length, k, wet, avoid);
  return far.ok || !clearance ? far : driftToWater(side, x, y, length, k, wet, avoid);
}

/** Grand navire : amarré au bout de la jetée s'il y en a une, sinon au ras de la ville, puis vers l'eau. */
function placeBigShip(R: number, side, fleet: PortFleet, wet: WetTest, pier: Pier | null) {
  const { k } = fleet,
    { length } = fleet.big;
  let x: number, y: number;
  if (side === 2) [x, y] = [R * 0.3, -R * 0.5];
  else if (side === 0)
    [x, y] = [pier ? pier.x + (PIER_WIDTH * k) / 2 + length / 2 + 1 : R * 0.55 + length * 0.45, R * 1.1];
  else {
    const reach = pier ? pier.length - SHIP_OVERLAP_ON_PIER * k : R * 0.9;
    [x, y] = [(pier ? pier.x : 0) + side * (reach + length / 2), R * 0.75];
  }
  return driftClearOfName(side, x, y, fleet.big, k, wet);
}

/** Petit navire (bourgs et plus) : à côté de la ville, à l'écart du grand. */
function placeSmallShip(R: number, side, fleet: PortFleet, wet: WetTest, big: MooredShip) {
  const { k } = fleet,
    { length } = fleet.small,
    [x, y] =
      side === 2
        ? [-R * 0.5, -R * 0.65]
        : side === 0
          ? [-(R * 0.55 + length * 0.45), R * 1.05]
          : [side * (R * 0.9 + length / 2), R * 0.3],
    apart = (px: number, py: number) =>
      Math.abs(px - big.x) < (fleet.big.length + length) / 2 + 5 && Math.abs(py - big.y) < 15 * k,
    hasMastOverLand = (px: number, py: number) => !!wet && !wet(px, py - fleet.small.mastHeight * MAST_CHECK);
  return driftClearOfName(side, x, y, fleet.small, k, wet, (px, py) => apart(px, py) || hasMastOverLand(px, py));
}

/** Distance du départ de la jetée à la coque du grand navire, dans la direction de l'eau. */
function distanceToShip({ x, y, ux, uy }: Pier, big: MooredShip, fleet: PortFleet): number {
  const halfHull = uy ? 0 : fleet.big.length / 2;
  return (big.x - x) * ux + (big.y - y) * uy - halfHull;
}
