/**
 * world-water-names
 * Génération du monde, les noms de l'eau :
 *  11. writeSeaName       le nom de la mer, au point d'eau le plus loin de la terre
 *  18. writeWaterNames    ce nom passe au large, à mi-chemin entre la terre et le bord de la carte ;
 *                         un second nom de mer s'il reste une grande étendue loin de la première,
 *                         puis les détroits et les golfes ou baies, en lettres espacées
 * Les noms de l'étape 18 sont tirés après tout le reste : ils ne changent pas les autres tirages de la génération.
 * Les mesures de l'eau (golfes, détroits, place d'un nom) sont dans world-water-shapes.
 */
import type { MapItem } from '../../../models/map.model.js';
import { GENERATED_SEA_COLOR } from '../../../models/name-colors.model.js';
import { isWater } from '../../../models/terrain.model.js';
import { round1 } from '../../../core/utils/math.util.js';
import { nameWithDe, randomName } from '../../names.service.js';
import type { WorldGen } from './world-context.js';
import { addLabel, cellCenterX, cellCenterY } from './world-labels.js';
import {
  estimateLabelLength,
  findLandmasses,
  isInsideGulf,
  labelFitsOnWater,
  measureDistanceToLand,
  measureStrait,
} from './world-water-shapes.js';

/** Taille des noms : largeur de la carte (en cases de référence) divisée par ce nombre. */
const SEA_SIZE_DIVISOR = 4.5;
const GULF_SIZE_DIVISOR = 7;
const STRAIT_SIZE_DIVISOR = 9;
/** Le second nom de mer est un peu plus petit que le premier. */
const SECOND_SEA_SIZE_SHARE = 0.85;
/** Le nom de la mer se cherche à distance des bords (en cases de référence : haut / bas, puis gauche / droite). */
const SEA_LABEL_MARGIN_Y = 4;
const SEA_LABEL_MARGIN_X = 8;
/** La mer n'est nommée que si elle s'étend à plus de tant de cases de référence de la terre et du bord. */
const SEA_LABEL_MIN_OPEN_WATER = 3;
/** Courbure des noms de mer (en arc bombé vers le haut, de 0 à 100). */
const SEA_NAME_CURVE = 22;
/** Deux noms de mer sont à au moins tant de cases de référence l'un de l'autre. */
const SECOND_SEA_MIN_SPACING = 40;
/** Deux noms d'eau (mer, golfe, détroit) sont à au moins tant de cases de référence l'un de l'autre. */
const WATER_NAMES_MIN_SPACING = 14;
/** Au plus tant de golfes et de détroits nommés : au-delà, la mer se couvre de noms. */
const MAX_GULF_NAMES = 2;
const MAX_STRAIT_NAMES = 2;
/** Un golfe garde au moins tant de cases de référence d'eau autour de son nom ; au-delà de la seconde, c'est un golfe, en deçà une baie. */
const GULF_MIN_OPEN_WATER = 1.5;
const LARGE_GULF_OPEN_WATER = 3;
/** Écart des lettres des golfes et des détroits, en part de leur taille, comme sur les cartes anciennes. */
const GULF_LETTER_SPACING = 0.3;
const STRAIT_LETTER_SPACING = 0.25;
/** Inclinaisons essayées pour faire tenir un nom de golfe sur l'eau, en radians. */
const LABEL_TILTS = [0, 0.25, -0.25, 0.5, -0.5];

/** Lettre des lacs (enregistrée dans les cartes) : un lac n'est ni une mer, ni un golfe, ni un détroit. */
const LAKE = 'l';
/** Vrai pour la mer, à toutes profondeurs. */
const isSeaWater = (letter: string) => isWater(letter) && letter !== LAKE;

/** Une place d'eau où un nom pourrait s'écrire : la case, et sa qualité (plus elle est grande, mieux c'est). */
interface WaterSpot {
  cell: number;
  score: number;
}

/** Les noms de l'eau déjà écrits, et les mesures partagées par les étapes de cette génération. */
interface WaterNaming {
  distanceToLand: Int32Array;
  namedCells: number[];
}

/**
 * 11. Le nom de la mer, d'abord au point d'eau le plus loin de toute terre. Cette place compte pour les monstres
 * marins, qui s'en écartent : l'étape 18 ne déplace le nom au large qu'après eux, sans changer leurs tirages.
 */
export function writeSeaName(c: WorldGen) {
  const { width, height, scale, cells } = c,
    distanceToLand = measureDistanceToLand(c);
  let farthest = -1;
  for (let y = SEA_LABEL_MARGIN_Y * scale; y < height - SEA_LABEL_MARGIN_Y * scale; y++)
    for (let x = SEA_LABEL_MARGIN_X * scale; x < width - SEA_LABEL_MARGIN_X * scale; x++) {
      const i = y * width + x;
      if (isWater(cells[i]) && distanceToLand[i] > (farthest < 0 ? 0 : distanceToLand[farthest])) farthest = i;
    }
  if (farthest < 0 || distanceToLand[farthest] <= SEA_LABEL_MIN_OPEN_WATER * scale) return;
  const name = 'Mer ' + nameWithDe(randomName(2));
  writeSeaLabel(c, farthest, name, Math.round(width / scale / SEA_SIZE_DIVISOR));
}

/** Écrit un nom de mer en arc, comme à la plume sur la houle. */
function writeSeaLabel(c: WorldGen, cell: number, name: string, size: number) {
  const label = addLabel(
    c,
    'water',
    name,
    cellCenterX(c, cell),
    cellCenterY(c, cell),
    size,
    'plume',
    GENERATED_SEA_COLOR,
  );
  label.curve = SEA_NAME_CURVE;
}

/**
 * La case du large la mieux placée pour un nom de mer : loin de la terre et du bord (hors des marges),
 * et à plus de `minSpacing` cases des cases `awayFrom`. Null si toute la mer est étroite.
 */
function bestOpenSeaSpot(
  c: WorldGen,
  distanceToLand: Int32Array,
  awayFrom: number[],
  minSpacing = 0,
): WaterSpot | null {
  const { width, height, scale, cells } = c,
    marginX = SEA_LABEL_MARGIN_X * scale,
    marginY = SEA_LABEL_MARGIN_Y * scale;
  let best: WaterSpot | null = null;
  for (let y = marginY; y < height - marginY; y++)
    for (let x = marginX; x < width - marginX; x++) {
      const i = y * width + x;
      if (!isSeaWater(cells[i]) || isNear(c, i, awayFrom, minSpacing)) continue;
      // le nom se tient au milieu de l'eau libre, ni collé à la côte ni rejeté dans un coin
      const score = Math.min(distanceToLand[i], x, width - 1 - x, y, height - 1 - y);
      if (!best || score > best.score) best = { cell: i, score };
    }
  return best && best.score > SEA_LABEL_MIN_OPEN_WATER * scale ? best : null;
}

/** Vrai si la case `i` est à moins de `distance` cases de l'une des cases `others`. */
function isNear(c: WorldGen, i: number, others: number[], distance: number): boolean {
  const x = i % c.width,
    y = (i / c.width) | 0;
  return others.some((other) => Math.hypot((other % c.width) - x, ((other / c.width) | 0) - y) < distance);
}

/** 18. Les autres noms de l'eau : une seconde mer, les détroits et les golfes. */
export function writeWaterNames(c: WorldGen) {
  const distanceToLand = measureDistanceToLand(c);
  moveSeaNameOffshore(c, distanceToLand);
  const naming: WaterNaming = { distanceToLand, namedCells: seaNameCells(c) };
  writeSecondSeaName(c, naming);
  // les détroits, plus rares, passent avant les golfes qui les entourent souvent
  writeStraitNames(c, naming);
  writeGulfNames(c, naming);
}

/** Le nom de mer de l'étape 11 passe au milieu du large, ni collé à la côte ni rejeté dans un coin. */
function moveSeaNameOffshore(c: WorldGen, distanceToLand: Int32Array) {
  const seaName = generatedSeaNames(c)[0],
    spot = seaName && bestOpenSeaSpot(c, distanceToLand, []);
  if (!spot) return;
  seaName.x = round1(cellCenterX(c, spot.cell));
  seaName.y = round1(cellCenterY(c, spot.cell));
}

/** Les noms de mer déjà écrits par la génération (les noms de fleuves, eux aussi bleus, n'en sont pas). */
function generatedSeaNames(c: WorldGen): MapItem[] {
  return c.worldMap.objs.filter((item) => item.t === 'text' && item.nameKind === 'water' && !item.auto);
}

/** Les cases où sont déjà écrits des noms de mer. */
function seaNameCells(c: WorldGen): number[] {
  const { cellSize, width } = c;
  return generatedSeaNames(c).map((item) => Math.floor(item.y / cellSize) * width + Math.floor(item.x / cellSize));
}

/** Un second nom de mer, s'il reste une grande étendue d'eau loin de la première. */
function writeSecondSeaName(c: WorldGen, naming: WaterNaming) {
  if (!naming.namedCells.length) return;
  const spot = bestOpenSeaSpot(c, naming.distanceToLand, naming.namedCells, SECOND_SEA_MIN_SPACING * c.scale);
  if (!spot) return;
  const name = 'Mer ' + nameWithDe(randomName(2)),
    size = Math.round((c.width / c.scale / SEA_SIZE_DIVISOR) * SECOND_SEA_SIZE_SHARE);
  writeSeaLabel(c, spot.cell, name, size);
  naming.namedCells.push(spot.cell);
}

/** Les golfes et les baies : l'eau que la terre ferme presque tout autour, nommée en lettres espacées. */
function writeGulfNames(c: WorldGen, naming: WaterNaming) {
  const { distanceToLand } = naming,
    spots: WaterSpot[] = [];
  for (let i = 0; i < c.cells.length; i++) {
    if (!isSeaWater(c.cells[i]) || distanceToLand[i] < GULF_MIN_OPEN_WATER * c.scale) continue;
    if (isInsideGulf(c, i)) spots.push({ cell: i, score: distanceToLand[i] });
  }
  const size = Math.round(c.width / c.scale / GULF_SIZE_DIVISOR);
  let named = 0;
  for (const spot of bestSpotsFirst(spots)) {
    if (named >= MAX_GULF_NAMES) break;
    if (isNear(c, spot.cell, naming.namedCells, WATER_NAMES_MIN_SPACING * c.scale)) continue;
    const isLarge = spot.score >= LARGE_GULF_OPEN_WATER * c.scale,
      name = (isLarge ? 'Golfe ' : 'Baie ') + nameWithDe(randomName(2));
    if (writeIfFits(c, naming, spot.cell, name, size, GULF_LETTER_SPACING, LABEL_TILTS)) named++;
  }
}

/** Les détroits : un passage étroit entre deux rives, nommé le long du chenal en lettres espacées. */
function writeStraitNames(c: WorldGen, naming: WaterNaming) {
  const spots: (WaterSpot & { angle: number })[] = [],
    landmasses = findLandmasses(c);
  for (let i = 0; i < c.cells.length; i++) {
    if (!isSeaWater(c.cells[i])) continue;
    const strait = measureStrait(c, i, landmasses);
    // le plus étroit d'abord ; à largeur égale, l'ordre de la carte
    if (strait) spots.push({ cell: i, score: -strait.width, angle: strait.channelAngle });
  }
  const size = Math.round(c.width / c.scale / STRAIT_SIZE_DIVISOR);
  let named = 0;
  for (const spot of bestSpotsFirst(spots)) {
    if (named >= MAX_STRAIT_NAMES) break;
    if (isNear(c, spot.cell, naming.namedCells, WATER_NAMES_MIN_SPACING * c.scale)) continue;
    const name = 'Détroit ' + nameWithDe(randomName(2));
    if (writeIfFits(c, naming, spot.cell, name, size, STRAIT_LETTER_SPACING, [spot.angle])) named++;
  }
}

/** Les places, de la meilleure à la moins bonne ; à qualité égale, l'ordre de la carte (le tri est stable). */
function bestSpotsFirst<Spot extends WaterSpot>(spots: Spot[]): Spot[] {
  return spots.sort((first, second) => second.score - first.score);
}

/** Écrit le nom en (centre de la case `cell`) s'il y tient sur l'eau, droit ou un peu incliné. Renvoie vrai s'il est écrit. */
function writeIfFits(
  c: WorldGen,
  naming: WaterNaming,
  cell: number,
  name: string,
  size: number,
  letterSpacing: number,
  angles: number[],
): boolean {
  const x = cellCenterX(c, cell),
    y = cellCenterY(c, cell),
    length = estimateLabelLength(name, size, letterSpacing),
    angle = angles.find((tilt) => labelFitsOnWater(c, x, y, tilt, length, size));
  if (angle === undefined) return false;
  const label: MapItem = addLabel(c, 'water', name, x, y, size, 'plume', GENERATED_SEA_COLOR);
  label.r = round1(angle * 100) / 100;
  if (letterSpacing) label.letterSpacing = letterSpacing;
  naming.namedCells.push(cell);
  return true;
}
