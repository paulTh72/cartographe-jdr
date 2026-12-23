/**
 * city-roles
 * Vocation des lieux habités : ville côtière (port), place forte, cité sainte,
 * cité minière. Chaque vocation ajoute des éléments à l'icône de la ville,
 * dans le style courant (aquarelle, encre, peint…), ou un petit signe à côté
 * du blason pour les cartes qui n'illustrent pas les villes.
 */
import { TAU } from '../core/constants.js';
import { lightenOrDarken } from '../core/utils/color.util.js';
import { choosePortShips, drawPortShip, type PortShip, riverBoat } from './ships/port-ships.js';
import { RIVER_PATH_ANCHOR_Y, RIVER_PATH_START, type RiverMooring } from '../services/river-mooring.service.js';
import { W_DARK, W_GOLD, W_RED, W_ROCK, W_ROCKS, W_SLATE, W_STONE, W_WOOD, ellipsePath, polyPath, rectPath, wbanner, fillShapeInMapStyle, wline, wtower, wwall } from './watercolor.js';

export type CityRole = 'port' | 'fort' | 'sainte' | 'mine';

/** Vocations choisies à la main (champ `role` du lieu). */
export const ROLES: [string, string][] = [
  ['', 'Aucune'],
  ['fort', 'Place forte'],
  ['sainte', 'Cité sainte'],
  ['mine', 'Cité minière'],
];

/** Port (champ `port` du lieu) : automatique près de l'eau, ou forcé. */
export const PORT_MODES: [string, string][] = [
  ['', 'Automatique'],
  ['oui', 'Toujours'],
  ['non', 'Jamais'],
];

/** Lavis d'eau avec deux vaguelettes. */
function water(c, x, y, rx, ry) {
  c.globalAlpha = 0.45;
  c.fillStyle = '#7fb0c8';
  c.beginPath();
  c.ellipse(x, y, rx, ry, 0, 0, TAU);
  c.fill();
  c.globalAlpha = 0.75;
  c.strokeStyle = '#eef6fa';
  c.lineWidth = 0.7;
  c.beginPath();
  for (const k of [-0.35, 0.3]) {
    const yy = y + k * ry;
    c.moveTo(x - rx * 0.55, yy);
    c.quadraticCurveTo(x - rx * 0.25, yy - 1.3, x, yy);
    c.quadraticCurveTo(x + rx * 0.25, yy + 1.3, x + rx * 0.5, yy);
  }
  c.stroke();
  c.globalAlpha = 1;
}

/** Phare trapu à rayures (grandes villes portuaires). */
function lighthouse(c, x, y, k) {
  fillShapeInMapStyle(c, polyPath(c, [x - 2.6 * k, y, x - 1.6 * k, y - 11 * k, x + 1.6 * k, y - 11 * k, x + 2.6 * k, y]), '#f3ead6');
  fillShapeInMapStyle(c, rectPath(c, x - 2.2 * k, y - 4.5 * k, 4.4 * k, 2 * k), W_RED, false);
  fillShapeInMapStyle(c, rectPath(c, x - 1.9 * k, y - 8.6 * k, 3.8 * k, 1.8 * k), W_RED, false);
  fillShapeInMapStyle(c, rectPath(c, x - 1.8 * k, y - 14 * k, 3.6 * k, 3 * k), '#f6d36a');
  fillShapeInMapStyle(c, polyPath(c, [x - 2.3 * k, y - 14 * k, x, y - 16.5 * k, x + 2.3 * k, y - 14 * k]), W_RED);
}

/** Port d'une ville, en repère local de l'icône. */
interface PortSpot {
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
interface PortFleet {
  k: number;
  big: PortShip;
  small: PortShip;
}

/**
 * Jetée en bois, vue comme une ligne : départ (x, y) au bord de la ville, direction (ux, uy) vers l'eau.
 * Un chemin de terre va du départ jusqu'à `pathLength`, puis les planches jusqu'à `length`.
 */
interface Pier {
  x: number;
  y: number;
  ux: number;
  uy: number;
  pathLength: number;
  length: number;
}

/** Navire posé sur l'eau (ligne de flottaison en x, y) ; `ok` faux s'il n'a pas trouvé d'eau. */
interface MooredShip {
  x: number;
  y: number;
  ok: boolean;
}

/** Au-delà de cette longueur de terre jusqu'à l'eau, un chemin mène à la jetée, qui ne garde qu'un bout sur la terre. */
const PIER_MAX_LENGTH_OVER_LAND = 12;
/** Ce que la jetée garde sur la terre quand un chemin y mène. */
const PIER_LENGTH_ON_LAND_AFTER_PATH = 3;
/** Ce que la jetée avance au moins dans l'eau, après le rivage (elle va plus loin si le navire mouille plus loin). */
const PIER_LENGTH_IN_WATER = 4;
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
const PIER_WIDTH = 2.5;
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
/** Eau au nord : hauteur de coque (au-dessus de la ligne de flottaison) où le ponton touche le navire. */
const SHIP_HULL_HEIGHT_AT_PIER = 2.5;
/** Rivière : longueur du ponton sur la berge, et ce qu'il avance sur l'eau. */
const RIVER_PONTOON_LENGTH = 5.5;
const RIVER_PONTOON_IN_WATER = 1.5;
/** Plus long chemin de terre jusqu'à la jetée, en part du rayon : au-delà, il couperait routes et forêts. */
const LONGEST_PATH_TO_PIER = 0.6;
/** Plus longue jetée, chemin compris, en part du rayon : au-delà, le navire est loin des maisons, et on essaie un autre côté. */
const LONGEST_PIER = 1.8;
/** Eau au nord : ce que les maisons cachent du chemin, en part du rayon. */
const PATH_HIDDEN_BY_TOWN = 0.7;
/** Côtés où essayer le port, après celui où il y a le plus d'eau. */
const PORT_SIDES = [-1, 1, 0, 2] as const;

/** Hauteur du pied des maisons, en part du rayon : une barque plus haut que cette ligne est derrière la ville. */
const TOWN_FOOT_Y = 0.5;
/** Place forte : hauteur de l'enceinte devant la ville, en part du rayon, au ras des dernières maisons. */
const FORT_WALL_Y = 0.82;

/** Bassin d'un port forcé sans eau autour, pour que le navire flotte vraiment. */
function basin(c, x, y, rx, ry) {
  fillShapeInMapStyle(c, ellipsePath(c, x, y, rx, ry), '#7fb0c8');
  water(c, x, y, rx * 0.85, ry * 0.75);
}

/** Port prêt à dessiner : les navires et la jetée qui les relie à la ville. */
interface PortPlan {
  fleet: PortFleet;
  big: MooredShip;
  small: MooredShip | null;
  pier: Pier | null;
}

/**
 * Port : jetée et navires posés sur l'eau, du côté de l'eau.
 * `R` : rayon de l'icône ; `rank` : 0 (hameau) à 5 (capitale).
 * En mer, les navires grandissent avec la ville jusqu'au galion ou à la caraque ; sur un lac, la caravelle au plus.
 * Une jetée en bois relie la ville à son grand navire, amarré à son bout ; si l'eau est un peu loin, un chemin de
 * terre mène à la jetée ; bien plus loin, on essaie
 * les autres côtés de la ville, puis la rivière. Sur une rivière, une barque dans le lit, tout près. Aucun navire n'est jamais posé sur la terre.
 * `layer` : 'back' dessine ce qui passe derrière la ville (eau au nord, rivière au-dessus du pied des maisons),
 * 'front' le reste.
 */
export function drawPort(c, R: number, rank: number, h: PortSpot, water: PortWater | null, layer: 'back' | 'front') {
  const isBack = layer === 'back',
    spots = [h, ...PORT_SIDES.filter((side) => side !== h.side).map((side): PortSpot => ({ ...h, side }))],
    spot = spots.find((candidate) => isPortNear(R, candidate.side, planOpenWaterPort(R, rank, candidate, water))) ?? null;
  if (!spot && h.river) {
    if (h.river.ship[1] < R * TOWN_FOOT_Y === isBack) drawRiverMooring(c, R, h.river, chooseFleet(rank, h.sea).k);
    return;
  }
  if (!spot && !h.isForced) return;
  const chosen = spot ?? h;
  if ((chosen.side === 2) !== isBack) return;
  drawOpenWaterPort(c, planOpenWaterPort(R, rank, chosen, water), chosen, rank >= 4 && h.sea && chosen.side !== 2);
}

/** Le grand navire flotte-t-il au bout d'une jetée, assez près de la ville, sans long chemin ? */
function isPortNear(R: number, side: PortSpot['side'], { fleet, big, pier }: PortPlan): boolean {
  if (!big.ok || !pier) return false;
  // eau au nord : le début du chemin est caché derrière les maisons
  const longestPath = LONGEST_PATH_TO_PIER + (side === 2 ? PATH_HIDDEN_BY_TOWN : 0),
    // eau devant : le navire mouille plus bas exprès, pour que son mât ne cache pas le nom
    extraLength = side === 0 ? fleet.big.mastHeight : 0;
  return pier.pathLength <= R * longestPath && pier.length <= R * LONGEST_PIER + extraLength;
}

/** Places des navires et de la jetée d'un port de mer ou de lac. */
function planOpenWaterPort(R: number, rank: number, h: PortSpot, water: PortWater | null): PortPlan {
  const wet = water ? water.isOpenWater : null,
    fleet = chooseFleet(rank, h.sea);
  let pier = h.side === 2 ? null : findPier(R, h.side, fleet.k, water);
  const big = placeBigShip(R, h.side, fleet, wet, pier),
    small = rank >= 2 ? placeSmallShip(R, h.side, fleet, wet, big) : null;
  if (h.side === 2) pier = findPierToNorthShip(R, big, fleet, water);
  else if (pier) extendPierToShip(pier, big, fleet);
  const isSmallNear = !!small?.ok && Math.hypot(small.x - big.x, small.y - big.y) < fleet.big.length * SMALL_SHIP_REACH;
  return { fleet, big, small: isSmallNear ? small : null, pier };
}

/** Dessine la jetée, puis les navires d'un port de mer ou de lac. */
function drawOpenWaterPort(c, { fleet, big, small, pier }: PortPlan, h: PortSpot, hasLighthouse: boolean) {
  if (pier) {
    drawPier(c, pier, fleet.k);
    if (hasLighthouse) drawPierLighthouse(c, pier, fleet.k);
  }
  // seul un port forcé loin de l'eau a un navire qui ne flotte pas : on lui creuse un bassin
  if (!big.ok) basin(c, big.x, big.y + 1, fleet.big.length / 2 + 3, 4 * fleet.k);
  if (small) drawPortShip(c, fleet.small, small.x, small.y, small.x < big.x ? -1 : 1);
  drawPortShip(c, fleet.big, big.x, big.y, h.side === -1 ? -1 : 1);
}

/** Navires du port selon la taille de la ville. */
function chooseFleet(rank: number, sea: boolean): PortFleet {
  const k = 0.85 + rank * 0.05;
  return { k, ...choosePortShips(rank, sea, k) };
}

/** Rivière : une barque, assez petite pour le lit, et un ponton sur la berge si la ville n'y touche pas. */
function drawRiverMooring(c, R: number, { ship, bank }: RiverMooring, k: number) {
  const pier = bank && pierToBank(R, bank, k),
    [x, y] = ship;
  if (pier) drawPier(c, pier, k);
  drawPortShip(c, riverBoat(k), x, y + 1, x < 0 ? 1 : -1);
}

/** Chemin de la ville à la berge, puis ponton qui avance un peu sur l'eau ; null si la berge touche la ville. */
function pierToBank(R: number, [x, y]: [number, number], k: number): Pier | null {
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
      const pathLength = d > PIER_MAX_LENGTH_OVER_LAND * k ? d - PIER_LENGTH_ON_LAND_AFTER_PATH * k : 0;
      return { x, y, ux, uy, pathLength, length: Math.max(d + PIER_LENGTH_IN_WATER * k, PIER_MIN_LENGTH * k) };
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

/** Eau au nord : ponton qui monte de derrière la ville jusqu'au bout de la coque du grand navire. */
function findPierToNorthShip(R: number, big: MooredShip, fleet: PortFleet, water: PortWater | null): Pier | null {
  if (!water || !big.ok) return null;
  const { k } = fleet,
    x = big.x + fleet.big.length / 2 - SHIP_OVERLAP_ON_PIER * k,
    y = -R * 0.1,
    pier = pierToShore(x, y, 0, -1, k, water);
  if (pier) pier.length = Math.max(pier.pathLength + PIER_MIN_LENGTH * k, y - big.y + SHIP_HULL_HEIGHT_AT_PIER * k);
  return pier;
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

/** Si le grand navire a dû glisser plus loin vers le large, la jetée l'y rejoint. */
function extendPierToShip(pier: Pier, big: MooredShip, fleet: PortFleet) {
  if (!big.ok) return;
  const reach = pier.uy
    ? big.y - pier.y
    : Math.abs(big.x - pier.x) - fleet.big.length / 2 + SHIP_OVERLAP_ON_PIER * fleet.k;
  pier.length = Math.max(pier.length, reach);
}

/** Chemin de terre puis planches de la jetée, avec leurs joints (ou leurs pilotis, vue de côté). */
function drawPier(c, pier: Pier, k: number) {
  const { x, y, ux, uy, pathLength, length } = pier,
    width = PIER_WIDTH * k,
    seenFromSide = Math.abs(ux) > Math.abs(uy);
  if (pathLength > 0) drawDirtPath(c, x, y, x + ux * pathLength, y + uy * pathLength);
  c.save();
  c.translate(x, y);
  c.rotate(Math.atan2(uy, ux));
  fillShapeInMapStyle(c, rectPath(c, pathLength, -width / 2, length - pathLength, width), W_WOOD);
  const joints = [];
  if (!seenFromSide)
    for (let t = pathLength + 2; t < length; t += 3.2) joints.push([t, -width / 2 - 0.6, t, width / 2 + 0.6]);
  wline(c, '#5b4128', 0.5, 0.7, joints);
  c.restore();
  if (!seenFromSide) return;
  const piles = [];
  for (let t = pathLength + 2; t < length; t += 3.2)
    piles.push([x + ux * t, y + width / 2, x + ux * t, y + width / 2 + 2.2 * k]);
  wline(c, '#5b4128', 0.5, 0.7, piles);
}

/** Chemin de terre en pointillés, de la ville jusqu'à la jetée. */
function drawDirtPath(c, x0: number, y0: number, x1: number, y1: number) {
  c.setLineDash([3, 2]);
  wline(c, '#8a6a44', 1.7, 0.9, [[x0, y0, x1, y1]]);
  c.setLineDash([]);
}

/** Phare au bout de la jetée (grandes villes portuaires de mer). */
function drawPierLighthouse(c, pier: Pier, k: number) {
  lighthouse(c, pier.x + pier.ux * pier.length, pier.y + pier.uy * pier.length, k * 0.85);
}

/** Place forte : enceinte bastionnée devant la ville, donjon et oriflamme. */
export function drawFortBack(c, R, rank) {
  const k = 0.8 + rank * 0.07;
  wtower(c, 0, -R * 0.15, 9 * k, 15 * k, null);
  wbanner(c, 0, -R * 0.15 - 19 * k, W_RED);
}
export function drawFortFront(c, R, rank) {
  const k = 0.8 + rank * 0.07,
    hw = R * 1.08,
    y = R * FORT_WALL_Y;
  wwall(c, hw, y, 5 * k, 3);
  for (const s of [-1, 1]) {
    // bastion en pointe
    const bx = s * hw;
    fillShapeInMapStyle(c, polyPath(c, [bx - 4 * k, y, bx, y + 4 * k, bx + 4 * k, y, bx + 3 * k, y - 6 * k, bx - 3 * k, y - 6 * k]), W_STONE);
    wline(c, '#7d6c58', 0.4, 0.5, [[bx - 3 * k, y - 3 * k, bx + 3 * k, y - 3 * k]]);
  }
  // fossé
  c.globalAlpha = 0.35;
  c.strokeStyle = '#6f97a8';
  c.lineWidth = 1.6;
  c.beginPath();
  c.moveTo(-hw - 5, y + 2.5);
  c.quadraticCurveTo(0, y + 9, hw + 5, y + 2.5);
  c.stroke();
  c.globalAlpha = 1;
}

/** Cité sainte : grande basilique à coupole dorée qui domine la ville, et un halo. */
export function drawSainteBack(c, R, rank) {
  const k = 0.85 + rank * 0.07,
    y = -R * 0.05;
  const g = c.createRadialGradient(0, y - 14 * k, 1, 0, y - 14 * k, 18 * k);
  g.addColorStop(0, 'rgba(255,236,170,.55)');
  g.addColorStop(1, 'rgba(255,236,170,0)');
  c.fillStyle = g;
  c.beginPath();
  c.arc(0, y - 14 * k, 18 * k, 0, TAU);
  c.fill();
  // nef
  fillShapeInMapStyle(c, rectPath(c, -8 * k, y - 8 * k, 16 * k, 8 * k), '#f2e8d2');
  // tambour et coupole
  fillShapeInMapStyle(c, rectPath(c, -4.5 * k, y - 12 * k, 9 * k, 4 * k), '#efe3c8');
  fillShapeInMapStyle(
    c,
    () => {
      c.moveTo(-5 * k, y - 12 * k);
      c.quadraticCurveTo(-5 * k, y - 20 * k, 0, y - 21 * k);
      c.quadraticCurveTo(5 * k, y - 20 * k, 5 * k, y - 12 * k);
      c.closePath();
    },
    W_GOLD,
  );
  wline(c, W_GOLD, 0.9, 1, [
    [0, y - 21 * k, 0, y - 25 * k],
    [-1.6 * k, y - 23.5 * k, 1.6 * k, y - 23.5 * k],
  ]);
  // clochetons
  for (const s of [-1, 1]) {
    fillShapeInMapStyle(c, rectPath(c, s * 8 * k - 1.6 * k, y - 13 * k, 3.2 * k, 13 * k), '#efe3c8');
    fillShapeInMapStyle(c, polyPath(c, [s * 8 * k - 2 * k, y - 13 * k, s * 8 * k, y - 17.5 * k, s * 8 * k + 2 * k, y - 13 * k]), W_SLATE);
  }
  // rosace et portail
  c.fillStyle = 'rgba(60,75,90,.8)';
  c.beginPath();
  c.arc(0, y - 5 * k, 1.5 * k, 0, TAU);
  c.fill();
}

/** Cité minière : terril, chevalement à molette et wagonnet, sur le côté. */
export function drawMineBack(c, R, rank, side) {
  const k = 0.8 + rank * 0.06,
    s = side || -1,
    x = s * (R + 6 * k),
    y = R * 0.45;
  // terril
  fillShapeInMapStyle(c, polyPath(c, [x - 9 * k, y + 2, x - 2 * k, y - 8 * k, x + 2 * k, y - 7 * k, x + 9 * k, y + 2]), W_ROCKS);
  fillShapeInMapStyle(c, polyPath(c, [x - 2 * k, y - 8 * k, x + 9 * k, y + 2, x + 2 * k, y + 2]), lightenOrDarken(W_ROCKS, -0.2), false);
}
export function drawMineFront(c, R, rank, side) {
  const k = 0.8 + rank * 0.06,
    s = side || -1,
    x = s * (R + 2 * k),
    y = R * 0.8;
  // chevalement
  wline(c, '#5b4128', 1.1, 1, [
    [x - 4 * k, y, x, y - 13 * k],
    [x + 4 * k, y, x, y - 13 * k],
    [x - 2.6 * k, y - 5 * k, x + 2.6 * k, y - 5 * k],
  ]);
  c.strokeStyle = '#4a3a30';
  c.lineWidth = 0.9;
  c.beginPath();
  c.arc(x, y - 13 * k, 2.4 * k, 0, TAU);
  c.stroke();
  // entrée de galerie
  fillShapeInMapStyle(c, polyPath(c, [x - 3 * k, y + 1, x - 3 * k, y - 2.5 * k, x, y - 4 * k, x + 3 * k, y - 2.5 * k, x + 3 * k, y + 1]), W_DARK);
  // wagonnet de minerai
  const wx = x - s * 7 * k;
  fillShapeInMapStyle(c, polyPath(c, [wx - 3 * k, y - 2.6 * k, wx + 3 * k, y - 2.6 * k, wx + 2.2 * k, y, wx - 2.2 * k, y]), '#6b6056');
  fillShapeInMapStyle(c, ellipsePath(c, wx, y - 3 * k, 2.6 * k, 1.1 * k), W_ROCK, false);
  c.fillStyle = W_DARK;
  for (const d of [-1.4, 1.4]) {
    c.beginPath();
    c.arc(wx + d * k, y + 0.4, 0.8 * k, 0, TAU);
    c.fill();
  }
}

/* ---- signes (blasons) ---------------------------------------- */

/** Signe de vocation centré en (0, 0), d'environ 2 × s de côté. */
export function roleGlyph(c, role: CityRole, s: number, ink: string, halo: string) {
  c.save();
  c.lineCap = 'round';
  c.lineJoin = 'round';
  const path = () => {
    c.beginPath();
    if (role === 'port') {
      // ancre
      c.moveTo(0, -s * 0.55);
      c.lineTo(0, s * 0.85);
      c.moveTo(-s * 0.45, -s * 0.25);
      c.lineTo(s * 0.45, -s * 0.25);
      c.moveTo(-s * 0.8, s * 0.25);
      c.quadraticCurveTo(-s * 0.7, s * 0.9, 0, s * 0.85);
      c.quadraticCurveTo(s * 0.7, s * 0.9, s * 0.8, s * 0.25);
      c.moveTo(s * 0.2, -s * 0.78);
      c.arc(0, -s * 0.78, s * 0.2, 0, TAU);
    } else if (role === 'fort') {
      // tour crénelée
      c.moveTo(-s * 0.6, s * 0.85);
      c.lineTo(-s * 0.6, -s * 0.45);
      c.lineTo(-s * 0.8, -s * 0.45);
      c.lineTo(-s * 0.8, -s * 0.9);
      c.lineTo(-s * 0.4, -s * 0.9);
      c.lineTo(-s * 0.4, -s * 0.65);
      c.lineTo(-s * 0.15, -s * 0.65);
      c.lineTo(-s * 0.15, -s * 0.9);
      c.lineTo(s * 0.15, -s * 0.9);
      c.lineTo(s * 0.15, -s * 0.65);
      c.lineTo(s * 0.4, -s * 0.65);
      c.lineTo(s * 0.4, -s * 0.9);
      c.lineTo(s * 0.8, -s * 0.9);
      c.lineTo(s * 0.8, -s * 0.45);
      c.lineTo(s * 0.6, -s * 0.45);
      c.lineTo(s * 0.6, s * 0.85);
      c.closePath();
    } else if (role === 'sainte') {
      // soleil rayonnant
      c.moveTo(s * 0.38, 0);
      c.arc(0, 0, s * 0.38, 0, TAU);
      for (let i = 0; i < 8; i++) {
        const a = (i * TAU) / 8;
        c.moveTo(Math.cos(a) * s * 0.58, Math.sin(a) * s * 0.58);
        c.lineTo(Math.cos(a) * s * 0.95, Math.sin(a) * s * 0.95);
      }
    } else {
      // pics croisés
      for (const d of [-1, 1]) {
        c.moveTo(-d * s * 0.7, s * 0.8);
        c.lineTo(d * s * 0.45, -s * 0.5);
        c.moveTo(d * s * 0.05, -s * 0.85);
        c.quadraticCurveTo(d * s * 0.6, -s * 0.75, d * s * 0.9, -s * 0.15);
      }
    }
  };
  const filled = role === 'fort';
  path();
  c.strokeStyle = halo;
  c.lineWidth = s * 0.55;
  c.stroke();
  if (filled) {
    c.fillStyle = halo;
    c.fill();
  }
  path();
  c.strokeStyle = ink;
  c.lineWidth = s * 0.22;
  c.stroke();
  if (filled) {
    c.fillStyle = ink;
    c.fill();
  }
  if (role === 'sainte') {
    c.beginPath();
    c.arc(0, 0, s * 0.38, 0, TAU);
    c.fillStyle = ink;
    c.fill();
  }
  c.restore();
}
