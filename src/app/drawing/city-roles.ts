/**
 * city-roles
 * Vocation des lieux habités : ville côtière (port), place forte, cité sainte,
 * cité minière. Chaque vocation ajoute des éléments à l'icône de la ville,
 * dans le style courant (aquarelle, encre, peint…), ou un petit signe à côté
 * de l'étoile / du point / du blason pour les styles qui n'illustrent pas les villes.
 */
import { TAU } from '../core/constants.js';
import { lightenOrDarken } from '../core/utils/color.util.js';
import { W_DARK, W_GOLD, W_RED, W_ROCK, W_ROCKS, W_SLATE, W_STONE, W_WOOD, circPath, ellipsePath, polyPath, rectPath, wbanner, fillShapeInMapStyle, wline, iconRandom, wtower, wwall } from './watercolor.js';

type CityRole = 'port' | 'fort' | 'sainte' | 'mine';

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

/* ---- navires ---------------------------------------------------------- */

const HULL = '#7a5234',
  HULL_D = '#5a3a24',
  SAIL = '#f3e9d2',
  ROPE = '#4a3a30';

/** Coque vue de profil, proue vers +x : longueur L, franc-bord h, tirant d. */
function hull(c, L, h, d, sternUp, bowUp, col) {
  const a = -L / 2,
    b = L / 2;
  fillShapeInMapStyle(
    c,
    () => {
      c.moveTo(a, -h - sternUp);
      c.quadraticCurveTo(0, -h + 0.8, b + 1.6, -h - bowUp);
      c.quadraticCurveTo(b * 0.9, d * 0.9, b * 0.55, d);
      c.lineTo(a * 0.7, d);
      c.quadraticCurveTo(a * 0.98, d * 0.6, a - 0.6, -h - sternUp);
      c.closePath();
    },
    col,
  );
}

/** Voile carrée gonflée par le vent, entre deux vergues. */
function squareSail(c, x, top, w, h, col, stripe?) {
  fillShapeInMapStyle(
    c,
    () => {
      c.moveTo(x - w / 2, top);
      c.lineTo(x + w / 2, top);
      c.quadraticCurveTo(x + w / 2 + w * 0.18, top + h * 0.55, x + w / 2 - w * 0.06, top + h);
      c.lineTo(x - w / 2 + w * 0.06, top + h);
      c.quadraticCurveTo(x - w / 2 + w * 0.22, top + h * 0.55, x - w / 2, top);
      c.closePath();
    },
    col,
  );
  if (stripe) {
    c.save();
    c.beginPath();
    c.rect(x - w * 0.12, top, w * 0.24, h);
    c.clip();
    fillShapeInMapStyle(
      c,
      () => {
        c.moveTo(x - w / 2, top);
        c.lineTo(x + w / 2, top);
        c.quadraticCurveTo(x + w / 2 + w * 0.18, top + h * 0.55, x + w / 2 - w * 0.06, top + h);
        c.lineTo(x - w / 2 + w * 0.06, top + h);
        c.closePath();
      },
      stripe,
      false,
    );
    c.restore();
  }
  wline(c, ROPE, 0.7, 1, [
    [x - w / 2 - 0.6, top, x + w / 2 + 0.6, top],
    [x - w / 2 + 0.4, top + h, x + w / 2 - 0.4, top + h],
  ]);
}

function mast(c, x, base, top) {
  wline(c, HULL_D, 1, 1, [[x, base, x, top]]);
}

function pennant(c, x, y, col, long = false) {
  fillShapeInMapStyle(c, polyPath(c, long ? [x, y, x - 7, y + 1, x, y + 2.2] : [x, y, x - 4.5, y + 1.1, x, y + 2.2]), col, false);
}

/** Barque de pêcheur : coque, rames, un pêcheur. */
function barque(c) {
  hull(c, 10, 1.2, 1.6, 0.6, 1.2, HULL);
  wline(c, '#d9b48a', 0.5, 0.9, [[-4, -0.4, 4.4, -0.6]]);
  wline(c, ROPE, 0.6, 1, [
    [-1.5, -1, -4.5, 3],
    [1.5, -1, 4, 3.2],
  ]);
  fillShapeInMapStyle(c, circPath(c, 0, -3, 0.9), '#d9a07a', false);
  fillShapeInMapStyle(c, polyPath(c, [-1, -2.2, 1, -2.2, 1.1, -0.9, -1.1, -0.9]), '#6d8299', false);
}

/** Cogue : un mât, une voile carrée rayée, petits châteaux. */
function cogue(c, stripe) {
  mast(c, 0, -1.5, -17);
  squareSail(c, 0, -15.5, 10, 10, SAIL, stripe);
  hull(c, 15, 2.2, 2.4, 2.2, 2, HULL);
  // châteaux avant et arrière
  fillShapeInMapStyle(c, rectPath(c, -7, -5.4, 4.2, 2.4), lightenOrDarken(HULL, 0.12));
  fillShapeInMapStyle(c, rectPath(c, 3.6, -5, 3.4, 2), lightenOrDarken(HULL, 0.12));
  wline(c, HULL_D, 0.5, 0.8, [[-6.5, -0.8, 7, -1.1]]);
  pennant(c, 0, -17, stripe, true);
  wline(c, ROPE, 0.35, 0.7, [
    [0, -17, -7, -5.4],
    [0, -17, 7.5, -4.6],
  ]);
}

/** Caravelle : trois mâts, deux voiles carrées (la grande frappée d'une croix), artimon latin, château arrière à deux étages. */
function caravelle(c, flag) {
  // gréement
  wline(c, ROPE, 0.35, 0.65, [
    [0, -24, -9, -6.5],
    [0, -24, 6, -19],
    [6, -19, 14.5, -5],
    [-7.5, -18, -11, -8],
  ]);
  mast(c, -7.5, -6, -18);
  mast(c, 0, -2, -24);
  mast(c, 6, -2, -19);
  // artimon : voile latine sur une antenne oblique
  fillShapeInMapStyle(c, polyPath(c, [-13, -7.5, -4, -21, -3.2, -7.5]), SAIL);
  wline(c, ROPE, 0.6, 1, [[-14, -6.6, -3.5, -22]]);
  // grand-voile et hunier
  squareSail(c, 0, -22.5, 4.6, 3.6, SAIL);
  squareSail(c, 0, -17.5, 10, 11, SAIL);
  wline(c, flag, 1.3, 0.95, [
    [0, -15, 0, -9],
    [-2.6, -12.2, 2.6, -12.2],
  ]);
  // misaine
  squareSail(c, 6, -16, 7, 8.5, SAIL);
  // beaupré
  wline(c, HULL_D, 0.9, 1, [[10.5, -4, 15.5, -7.5]]);
  // coque
  hull(c, 21, 2.8, 2.8, 3.6, 2.6, HULL);
  // château arrière à deux étages et gaillard d'avant
  fillShapeInMapStyle(c, polyPath(c, [-11, -3, -11.8, -8.6, -5, -8.4, -5, -3]), lightenOrDarken(HULL, 0.1));
  fillShapeInMapStyle(c, polyPath(c, [-11.8, -8.6, -12.4, -11.6, -8, -11.4, -8, -8.5]), lightenOrDarken(HULL, 0.18));
  fillShapeInMapStyle(c, polyPath(c, [7, -4.2, 7, -6.6, 11.6, -6.9, 11.2, -4.4]), lightenOrDarken(HULL, 0.1));
  wline(c, W_GOLD, 0.5, 0.9, [
    [-12.4, -11.6, -8, -11.4],
    [-11.8, -8.6, -5, -8.4],
  ]);
  c.fillStyle = '#f2d58a';
  for (const x of [-10.4, -8.4, -6.4]) c.fillRect(x, -6.6, 0.9, 1.3);
  c.fillRect(-11, -10.5, 0.9, 1.1);
  // préceinte et boucliers peints le long du bastingage
  wline(c, W_GOLD, 0.7, 1, [[-10.5, -1.4, 10.5, -2]]);
  for (const [x, col] of [[-2.5, flag], [0.5, '#f1e6cf'], [3.5, flag]]) fillShapeInMapStyle(c, circPath(c, x, -3.6, 0.9), col, false);
  // fanions
  pennant(c, 0, -24, flag, true);
  pennant(c, 6, -19, flag);
  pennant(c, -7.5, -18, flag);
  fillShapeInMapStyle(c, circPath(c, -12.6, -12.6, 0.7), '#f6d36a', false);
}

/** Galion : trois mâts à voiles carrées étagées, sabords, château arrière à fenêtres. */
function galion(c, flag) {
  const masts = [
    [-6, -30, 10, 1],
    [2, -34, 12, 1.15],
    [9.5, -26, 8.5, 0.9],
  ];
  // gréement d'abord, derrière les voiles
  wline(c, ROPE, 0.35, 0.65, [
    [-6, -30, -13, -9],
    [2, -34, -6, -30],
    [2, -34, 9.5, -26],
    [9.5, -26, 17.5, -8],
    [2, -34, 12, -6],
  ]);
  for (const [x, top] of masts) mast(c, x, -3, top);
  for (const [x, top, w, f] of masts) {
    squareSail(c, x, top + 3, w * 0.75, 7 * f, SAIL);
    squareSail(c, x, top + 11 * f, w, 10 * f, SAIL, x === 2 ? W_RED : undefined);
    pennant(c, x, top, flag, x === 2);
  }
  // foc et beaupré
  wline(c, HULL_D, 1, 1, [[13, -5, 19, -9]]);
  fillShapeInMapStyle(c, polyPath(c, [18.5, -8.6, 10, -25, 12, -8]), SAIL);
  // coque
  hull(c, 29, 3.4, 3.2, 5.2, 3, HULL_D);
  // château arrière et gaillard d'avant
  fillShapeInMapStyle(c, polyPath(c, [-14.5, -3.2, -15.5, -11.5, -8, -11, -7.5, -3.2]), HULL);
  fillShapeInMapStyle(c, rectPath(c, 9, -7.2, 5, 3), HULL);
  c.fillStyle = '#f2d58a';
  for (const x of [-14, -12.2, -10.4]) c.fillRect(x, -9.6, 1.1, 1.5);
  // préceinte dorée et sabords
  wline(c, W_GOLD, 0.8, 1, [[-14, -2.6, 14.5, -3.6]]);
  wline(c, W_GOLD, 0.5, 0.9, [[-15.3, -11.6, -7.8, -11.1]]);
  c.fillStyle = '#1e1610';
  for (let x = -10; x < 11; x += 3.3) c.fillRect(x, -1.5, 1.3, 1.2);
  // lanterne de poupe
  fillShapeInMapStyle(c, circPath(c, -15.5, -13, 0.9), '#f6d36a', false);
}

/** Taille de navire selon la ville : 0 barque, 1 cogue, 2 caravelle, 3 galion. */
const SHIP_SEA = [0, 0, 1, 1, 2, 3];
const SHIP_LEN = [9, 14, 19, 28];
/** Hauteur des mâts au-dessus de la ligne de flottaison. */
const MAST_H = [4, 18, 25, 35];

/**
 * Navire de taille `tier` posé sur l'eau, ligne de flottaison en (x, y),
 * proue vers `dir` (1 droite, -1 gauche), à l'échelle k.
 */
function wship(c, x, y, tier, dir, k, flag) {
  c.save();
  c.translate(x, y);
  // reflet et sillage
  c.globalAlpha = 0.35;
  c.fillStyle = '#5f93ad';
  c.beginPath();
  c.ellipse(0, 1.5 * k, (SHIP_LEN[tier] / 2 + 3) * k, 2.2 * k, 0, 0, TAU);
  c.fill();
  c.globalAlpha = 0.8;
  c.strokeStyle = '#f2f8fa';
  c.lineWidth = 0.6;
  c.beginPath();
  const L = (SHIP_LEN[tier] / 2) * k;
  c.moveTo(dir * L * 0.9, 0.8 * k);
  c.quadraticCurveTo(-dir * L * 0.2, 2.6 * k, -dir * (L + 3 * k), 1.6 * k);
  c.stroke();
  c.globalAlpha = 1;
  c.scale(dir * k, k);
  if (tier === 0) barque(c);
  else if (tier === 1) cogue(c, flag);
  else if (tier === 2) caravelle(c, flag);
  else galion(c, flag);
  c.restore();
}

/** Couleurs des fanions et des croix de voile, tirées au hasard pour chaque icône. */
const SHIP_FLAG_COLORS = [W_RED, '#3d6c9c', W_GOLD];
/** Profondeur du reflet sous la ligne de flottaison, pour centrer un navire seul sur son point. */
const SHIP_REFLECTION_DEPTH = 4;

/**
 * Navire seul posé en mer (outil Lieux), avec le même dessin que dans les ports :
 * `tier` 0 barque, 1 cogue, 2 caravelle, 3 galion. Le navire est centré sur le point du lieu.
 */
export function drawLoneShip(c: CanvasRenderingContext2D, tier: number) {
  const direction = iconRandom() < 0.5 ? -1 : 1,
    flag = SHIP_FLAG_COLORS[(iconRandom() * SHIP_FLAG_COLORS.length) | 0],
    waterlineY = (MAST_H[tier] - SHIP_REFLECTION_DEPTH) / 2;
  wship(c, 0, waterlineY, tier, direction, 1, flag);
}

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
  /** Point le plus proche d'une rivière, si c'est une rivière qui borde la ville. */
  river?: [number, number] | null;
}

/** Tests d'eau autour d'une icône de ville, en repère de l'icône. */
export interface PortWater {
  /** Le point est dans l'eau : sert à trouver le rivage, où s'arrête la terre. */
  isWater: (x: number, y: number) => boolean;
  /** Le point est dans l'eau, avec une marge vers le large : là où une coque peut flotter. */
  isOpenWater: (x: number, y: number) => boolean;
}
type WetTest = PortWater['isOpenWater'] | null;

/** Flotte d'un port : échelle, tailles et longueurs des deux navires, couleur des fanions. */
interface PortFleet {
  k: number;
  bigTier: number;
  smallTier: number;
  bigLength: number;
  smallLength: number;
  flag: string;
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
/** Largeur des planches de la jetée. */
const PIER_WIDTH = 2.5;
/** Pas du balayage qui cherche l'eau, le long de la jetée ou devant un navire. */
const WATER_SEARCH_STEP = 1.5;
/** Distance la plus grande où un navire va chercher l'eau. */
const SHIP_MAX_DRIFT = 120;
/** Longueur de coque qui chevauche le bout de la jetée, pour que le navire y soit amarré. */
const SHIP_OVERLAP_ON_PIER = 3;
/** Eau au nord : hauteur de coque (au-dessus de la ligne de flottaison) où le ponton touche le navire. */
const SHIP_HULL_HEIGHT_AT_PIER = 2.5;
/** Rivière : longueur du ponton au bord du bassin, et ce qu'il avance sur l'eau. */
const RIVER_PONTOON_LENGTH = 5.5;
const RIVER_PONTOON_IN_WATER = 1.5;
/** Rivière : point de la ville d'où part le chemin vers le bassin (fraction du rayon, vers le bas de l'icône). */
const RIVER_PATH_ANCHOR_Y = 0.3;
const RIVER_PATH_START = 0.85;

/** Bassin dragué au bord d'une rivière, pour que le navire flotte vraiment. */
function basin(c, x, y, rx, ry) {
  fillShapeInMapStyle(c, ellipsePath(c, x, y, rx, ry), '#7fb0c8');
  water(c, x, y, rx * 0.85, ry * 0.75);
}

/**
 * Port : jetée et navires posés sur l'eau, du côté de l'eau.
 * `R` : rayon de l'icône ; `rank` : 0 (hameau) à 5 (capitale).
 * En mer, les navires grandissent avec la ville jusqu'au galion ; sur un lac ou une rivière,
 * la caravelle au plus. Une jetée en bois relie toujours la ville à son grand navire, amarré à son bout ;
 * si l'eau est loin, un chemin de terre mène à la jetée. Sur une rivière, le chemin mène à un ponton au bassin.
 * `layer` : 'back' dessine ce qui passe derrière la ville (eau au nord), 'front' le reste.
 */
export function drawPort(c, R: number, rank: number, h: PortSpot, water: PortWater | null, layer: 'back' | 'front') {
  if ((h.side === 2) !== (layer === 'back')) return;
  const wet = water ? water.isOpenWater : null;
  const fleet = chooseFleet(rank, h.sea);
  if (h.river) return drawRiverMooring(c, R, h.river, fleet);
  let pier = h.side === 2 ? null : findPier(R, h.side, fleet.k, water);
  const big = placeBigShip(R, h.side, fleet, wet, pier),
    small = rank >= 2 ? placeSmallShip(R, h.side, fleet, wet, big) : null;
  if (h.side === 2) pier = findPierToNorthShip(R, big, fleet, water);
  else if (pier) extendPierToShip(pier, big, fleet);
  if (pier) {
    drawPier(c, pier, fleet.k);
    if (rank >= 4 && h.sea && h.side !== 2) drawPierLighthouse(c, pier, fleet.k);
  }
  // un navire qui ne trouve pas d'eau (port forcé loin de la côte) a son bassin
  for (const [ship, length] of [
    [small, fleet.smallLength],
    [big, fleet.bigLength],
  ] as const)
    if (ship && !ship.ok) basin(c, ship.x, ship.y + 1, length / 2 + 3, 4 * fleet.k);
  if (small) wship(c, small.x, small.y, fleet.smallTier, small.x < big.x ? -1 : 1, fleet.k, fleet.flag);
  wship(c, big.x, big.y, fleet.bigTier, h.side === -1 ? -1 : 1, fleet.k, fleet.flag);
}

/** Navires du port selon la taille de la ville, et la couleur de leurs fanions. */
function chooseFleet(rank: number, sea: boolean): PortFleet {
  const k = 0.85 + rank * 0.05,
    bigTier = Math.min(SHIP_SEA[rank], sea ? 3 : 2),
    smallTier = Math.max(0, bigTier - 2),
    flag = SHIP_FLAG_COLORS[(iconRandom() * SHIP_FLAG_COLORS.length) | 0];
  return { k, bigTier, smallTier, bigLength: SHIP_LEN[bigTier] * k, smallLength: SHIP_LEN[smallTier] * k, flag };
}

/** Rivière : un seul navire, dans un bassin creusé au bord du lit, entre deux pieux, relié à la ville. */
function drawRiverMooring(c, R: number, [x, y]: [number, number], fleet: PortFleet) {
  const tier = Math.min(fleet.bigTier, 2),
    length = SHIP_LEN[tier] * fleet.k,
    radiusX = length / 2 + 3.5,
    radiusY = 4.2 * fleet.k;
  basin(c, x, y + 1, radiusX, radiusY);
  const pier = findPierToBasin(R, x, y + 1, radiusX, radiusY, fleet.k);
  if (pier) drawPier(c, pier, fleet.k);
  const postX = length / 2 + 1.5;
  wline(c, '#5b4128', 0.6, 0.8, [
    [x - postX, y - 1, x - postX, y + 2.5],
    [x + postX, y - 1, x + postX, y + 2.5],
  ]);
  wship(c, x, y + 1, tier, x < 0 ? 1 : -1, fleet.k, fleet.flag);
}

/** Chemin de la ville au bassin, et ponton qui avance sur l'eau ; null si le bassin touche la ville. */
function findPierToBasin(R: number, x: number, y: number, radiusX: number, radiusY: number, k: number): Pier | null {
  const anchorY = R * RIVER_PATH_ANCHOR_Y,
    distance = Math.hypot(x, y - anchorY),
    ux = x / distance,
    uy = (y - anchorY) / distance,
    // distance du centre au bord de l'ellipse du bassin, dans cette direction
    rim = (radiusX * radiusY) / Math.hypot(radiusY * ux, radiusX * uy),
    start = R * RIVER_PATH_START,
    end = distance - rim + RIVER_PONTOON_IN_WATER * k;
  if (end - start < 2) return null;
  const pathLength = Math.max(0, end - start - RIVER_PONTOON_LENGTH * k);
  return { x: ux * start, y: anchorY + uy * start, ux, uy, pathLength, length: end - start };
}

/** Direction de l'eau dans le repère de l'icône. */
function waterDirection(side: -1 | 0 | 1 | 2): [number, number] {
  return side === 2 ? [0, -1] : side === 0 ? [0, 1] : [side, 0];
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
    y = side === 0 ? R * 1.12 : R * 0.48 + halfWidth;
  return pierToShore(x, y, ux, uy, k, water);
}

/** Eau au nord : ponton qui monte de derrière la ville jusqu'au bout de la coque du grand navire. */
function findPierToNorthShip(R: number, big: MooredShip, fleet: PortFleet, water: PortWater | null): Pier | null {
  if (!water || !big.ok) return null;
  const { k } = fleet,
    x = big.x + fleet.bigLength / 2 - SHIP_OVERLAP_ON_PIER * k,
    y = -R * 0.1,
    pier = pierToShore(x, y, 0, -1, k, water);
  if (pier) pier.length = Math.max(pier.pathLength + PIER_MIN_LENGTH * k, y - big.y + SHIP_HULL_HEIGHT_AT_PIER * k);
  return pier;
}

/** Une coque flotte si toute sa ligne de flottaison est dans l'eau, et un peu au-dessous. */
function shipFloats(wet: WetTest, x: number, y: number, length: number, k: number) {
  return !!wet && [-0.45, -0.22, 0, 0.22, 0.45].every((t) => wet(x + t * length, y + 0.6)) && wet(x, y + 2.6 * k);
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
function driftClearOfName(side, x: number, y: number, tier: number, length: number, k: number, wet: WetTest, avoid?) {
  const clearance = side === 0 ? MAST_H[tier] * k + 10 : 0,
    far = driftToWater(side, x, y + clearance, length, k, wet, avoid);
  return far.ok || !clearance ? far : driftToWater(side, x, y, length, k, wet, avoid);
}

/** Grand navire : amarré au bout de la jetée s'il y en a une, sinon au ras de la ville, puis vers l'eau. */
function placeBigShip(R: number, side, fleet: PortFleet, wet: WetTest, pier: Pier | null) {
  const { k, bigLength: length } = fleet;
  let x: number, y: number;
  if (side === 2) [x, y] = [R * 0.3, -R * 0.5];
  else if (side === 0)
    [x, y] = [pier ? pier.x + (PIER_WIDTH * k) / 2 + length / 2 + 1 : R * 0.55 + length * 0.45, R * 1.1];
  else {
    const reach = pier ? pier.length - SHIP_OVERLAP_ON_PIER * k : R * 0.9;
    [x, y] = [(pier ? pier.x : 0) + side * (reach + length / 2), R * 0.75];
  }
  return driftClearOfName(side, x, y, fleet.bigTier, length, k, wet);
}

/** Petit navire (bourgs et plus) : à côté de la ville, à l'écart du grand. */
function placeSmallShip(R: number, side, fleet: PortFleet, wet: WetTest, big: MooredShip) {
  const { k, smallLength: length } = fleet,
    [x, y] =
      side === 2
        ? [-R * 0.5, -R * 0.65]
        : side === 0
          ? [-(R * 0.55 + length * 0.45), R * 1.05]
          : [side * (R * 0.9 + length / 2), R * 0.3],
    apart = (px: number, py: number) =>
      Math.abs(px - big.x) < (fleet.bigLength + length) / 2 + 5 && Math.abs(py - big.y) < 15 * k;
  return driftClearOfName(side, x, y, fleet.smallTier, length, k, wet, apart);
}

/** Si le grand navire a dû glisser plus loin vers le large, la jetée l'y rejoint. */
function extendPierToShip(pier: Pier, big: MooredShip, fleet: PortFleet) {
  if (!big.ok) return;
  const reach = pier.uy
    ? big.y - pier.y
    : Math.abs(big.x - pier.x) - fleet.bigLength / 2 + SHIP_OVERLAP_ON_PIER * fleet.k;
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
    y = R * 0.98;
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

/* ---- signes (étoiles, points, blasons) ------------------------------ */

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
