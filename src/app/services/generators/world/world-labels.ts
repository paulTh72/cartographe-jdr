/**
 * world-labels
 * Génération du monde, les noms écrits sur la carte : royaume, chaîne de montagnes, forêt,
 * et la rose des vents. Les noms de l'eau (mers, golfes, détroits, lacs) sont dans world-water-names.
 */
import { INK } from '../../../core/constants.js';
import { GENERATED_KINGDOM_COLOR, type NameKind } from '../../../models/name-colors.model.js';
import { appState } from '../../../core/state.js';
import { newUniqueId, pickRandom, round1 } from '../../../core/utils/math.util.js';
import type { MapItem } from '../../../models/map.model.js';
import { NEIGHBORS_8 } from '../../../models/terrain.model.js';
import { nameWithDe, randomName } from '../../names.service.js';
import type { GridCell, WorldGen } from './world-context.js';
import { connectedCells, shapeAlongChain } from './world-label-shapes.js';
import { findLandmasses } from './world-water-shapes.js';

/** Taille des noms : largeur de la carte (en cases de référence) divisée par ce nombre. */
const KINGDOM_SIZE_DIVISOR = 3.4;
/** Terrains qui forment une chaîne de montagnes (montagnes et sommets enneigés). */
const MOUNTAIN_LETTERS = 'ma';
/** Taille du nom d'une chaîne de montagnes. */
const RANGE_NAME_SIZE = 15;
/** Distance de la rose des vents au coin bas droit, en pixels. */
export const COMPASS_ROSE_INSET = 96;

/** Écrit sur la carte le nom de ce que désigne `nameKind` : il prendra la couleur que le style donne à ce type. */
export function addLabel(
  c: WorldGen,
  nameKind: NameKind,
  text: string,
  x: number,
  y: number,
  size: number,
  font: string,
  color?: string,
) {
  const position = { x: round1(x), y: round1(y), r: 0 },
    label: MapItem = { id: newUniqueId(), t: 'text', ...position, text, size, font, col: color || INK, nameKind };
  // la carte elle-même : les rivières remplacent le tableau de ses éléments, que `c.items` ne suit plus
  c.worldMap.objs.push(label);
  return label;
}

/** Centre d'une case, en pixels (sans arrondi). */
export const cellCenterX = (c: WorldGen, i: number) => ((i % c.width) + 0.5) * appState.cellSize;
export const cellCenterY = (c: WorldGen, i: number) => (((i / c.width) | 0) + 0.5) * appState.cellSize;

/**
 * Les cases de terre que le nom du royaume désigne : toutes, sauf entre des continents, où leur centre tomberait
 * en plein océan ; le nom se pose alors sur le continent de la capitale.
 */
function kingdomLandCells(c: WorldGen): GridCell[] {
  const capital = c.placedCells[0];
  if (c.landform !== 'continents' || !capital) return c.landCells;
  const { landmassOfCell } = findLandmasses(c),
    landmassAt = ([x, y]: GridCell) => landmassOfCell[y * c.width + x];
  return c.landCells.filter((cell) => landmassAt(cell) === landmassAt(capital));
}

/** 10. Le nom du royaume, en grand, un peu au-dessus du centre des terres. */
export function writeKingdomName(c: WorldGen) {
  const { scale, width } = c;
  let sumX = 0,
    sumY = 0,
    count = 0;
  for (const [x, y] of kingdomLandCells(c)) {
    sumX += x;
    sumY += y;
    count++;
  }
  if (count)
    addLabel(
      c,
      'kingdom',
      c.kingdom.toUpperCase(),
      (sumX / count + 0.5) * appState.cellSize,
      (sumY / count - 4 * scale) * appState.cellSize,
      Math.round(width / scale / KINGDOM_SIZE_DIVISOR),
      'titre',
      GENERATED_KINGDOM_COLOR,
    );
}

/** Les cases de terrain `letter` (loin des bords) dont les voisines, à une case de référence, vérifient `neighborsOk`. */
function findCellsAmong(
  c: WorldGen,
  letter: string,
  neighborsOk: (isSame: (dx: number, dy: number) => boolean) => boolean,
) {
  const { width, height, scale, cells } = c;
  const found = [];
  for (let i = width * scale + scale; i < width * height - width * scale - scale; i++)
    if (cells[i] === letter && neighborsOk((dx, dy) => cells[i + dy * width * scale + dx * scale] === letter))
      found.push(i);
  return found;
}

/** 12. Le nom d'une chaîne de montagnes, sous une montagne entourée de montagnes. */
export function writeMountainRangeName(c: WorldGen) {
  const mountainCells = findCellsAmong(c, 'm', (isSame) => NEIGHBORS_8.filter(([dx, dy]) => isSame(dx, dy)).length > 4);
  if (!mountainCells.length) return;
  const i = pickRandom(mountainCells),
    name = 'Monts ' + randomName(2),
    shape = shapeAlongChain(c, connectedCells(c, i, MOUNTAIN_LETTERS), name.length, RANGE_NAME_SIZE);
  addLabel(c, 'relief', name, shape.x, shape.y, RANGE_NAME_SIZE, 'plume');
  const label = c.items[c.items.length - 1];
  // le nom suit l'axe de la chaîne et se courbe avec elle
  label.r = round1(shape.angle * 100) / 100;
  label.curve = shape.curve;
  // nom de chaîne : il disparaît si ses montagnes sont effacées
  label.auto = 'range';
}

/** 13. Le nom d'une forêt, au cœur d'un bois. */
export function writeForestName(c: WorldGen) {
  const forestCells = findCellsAmong(c, 'f', (isSame) => NEIGHBORS_8.every(([dx, dy]) => isSame(dx, dy)));
  if (!forestCells.length) return;
  const i = pickRandom(forestCells);
  addLabel(c, 'forest', 'Forêt ' + nameWithDe(randomName(2)), cellCenterX(c, i), cellCenterY(c, i), 14, 'plume');
}

/** 14. La rose des vents, dans le coin en bas à droite. */
export function addCompassRose(c: WorldGen) {
  const { width, height } = c;
  c.items.push({
    id: newUniqueId(),
    t: 'rose',
    x: width * appState.cellSize - COMPASS_ROSE_INSET,
    y: height * appState.cellSize - COMPASS_ROSE_INSET,
    r: 0,
    s: 0.9,
    v: 0.5,
    label: '',
  });
}
