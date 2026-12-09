/**
 * world-places
 * Génération du monde, les lieux : capitale, villes (avec un navire si elles sont au bord de l'eau),
 * villages, puis château, ruines, tour, antre, temple et campement.
 */
import { newUniqueId, shuffle } from '../../../core/utils/math.util.js';
import { NEIGHBORS_8, isWater } from '../../../models/terrain.model.js';
import { nameWithDe, randomName } from '../../names.service.js';
import { cellCenter, isCoastal } from './world-context.js';
import type { GridCell, WorldGen } from './world-context.js';

/** Aucun lieu à moins de tant de cases de référence du bord de la carte. */
const EDGE_MARGIN = 3;
/** Terrains où l'on peut poser un lieu : prairie, forêt, toundra, plage, collines. */
const SETTLEABLE_TERRAINS = 'pftbh';
/** La capitale est tirée parmi les tant de cases les plus proches du centre. */
const CAPITAL_CANDIDATES = 8;
/** Une ville par tant de cases de référence, un village par tant. */
const CELLS_PER_TOWN = 1500;
const CELLS_PER_VILLAGE = 700;
/** Écart minimal entre deux lieux, en cases de référence. */
const TOWN_SPACING = 11;
const VILLAGE_SPACING = 6;
/** Où chercher de l'eau pour le navire d'une ville côtière, dans cet ordre (en cases de référence). */
const SHIP_OFFSETS = [
  [2, 0],
  [-2, 0],
  [0, 2],
  [0, -2],
  [2, 2],
  [-2, -2],
  [3, 0],
  [-3, 0],
];

/** 5. Les cases de terre où poser des lieux, dans un ordre tiré au hasard. */
export function listLandCells(c: WorldGen) {
  const { width, height, scale, cells } = c;
  const landCells: GridCell[] = [],
    margin = EDGE_MARGIN * scale;
  for (let y = margin; y < height - margin; y++)
    for (let x = margin; x < width - margin; x++)
      if (SETTLEABLE_TERRAINS.includes(cells[y * width + x])) landCells.push([x, y]);
  shuffle(landCells);
  Object.assign(c, { landCells, placedCells: [], towns: [], villages: [] });
}

/** Pose un lieu au centre d'une case, et marque la case comme occupée. */
function addPlace(c: WorldGen, type: string, x: number, y: number, label: string, size?: number) {
  const [px, py] = cellCenter(x, y);
  c.items.push({ id: newUniqueId(), t: type, x: px, y: py, r: 0, s: size || 1, v: c.random(), label: label || '' });
  c.placedCells.push([x, y]);
}

/** Vrai si aucun lieu n'est à moins de `spacing` cases de référence. */
function isFarFromPlaces(c: WorldGen, x: number, y: number, spacing: number): boolean {
  return c.placedCells.every((p) => Math.hypot(p[0] - x, p[1] - y) >= spacing * c.scale);
}

/** Parcourt les cases de terre et appelle `place` sur les `count` premières qui conviennent. */
function placeOnLand(
  c: WorldGen,
  count: number,
  spacing: number,
  accepts: (x: number, y: number) => boolean,
  place: (x: number, y: number) => void,
) {
  let placed = 0;
  for (const [x, y] of c.landCells) {
    if (placed >= count) break;
    if (!accepts(x, y) || !isFarFromPlaces(c, x, y, spacing)) continue;
    place(x, y);
    placed++;
  }
}

/** Nombre de cases de référence de la carte : les quantités de lieux en dépendent. */
const referenceArea = (c: WorldGen) => (c.width * c.height) / (c.scale * c.scale);

/** 6. La capitale, près du centre, à l'intérieur des terres. */
export function placeCapital(c: WorldGen) {
  const { width, height, cells, random } = c;
  const capital = [...c.landCells]
    .filter(([x, y]) => cells[y * width + x] !== 'b' && !isCoastal(c, x, y))
    .sort((a, b) => Math.hypot(a[0] - width / 2, a[1] - height / 2) - Math.hypot(b[0] - width / 2, b[1] - height / 2))[
    Math.floor(random() * CAPITAL_CANDIDATES)
  ];
  c.capital = capital;
  if (capital) {
    addPlace(c, 'capitale', capital[0], capital[1], randomName(2), 1.05);
    c.towns.push(capital);
  }
}

/** 7. Les villes, et les villages. */
export function placeTownsAndVillages(c: WorldGen) {
  const { width, cells } = c;
  placeOnLand(
    c,
    Math.round(referenceArea(c) / CELLS_PER_TOWN),
    TOWN_SPACING,
    (x, y) => cells[y * width + x] !== 'b',
    (x, y) => {
      addPlace(c, 'ville', x, y, randomName(2));
      c.towns.push([x, y]);
      if (isCoastal(c, x, y)) addShipNear(c, x, y);
    },
  );
  placeOnLand(
    c,
    Math.round(referenceArea(c) / CELLS_PER_VILLAGE),
    VILLAGE_SPACING,
    (x, y) => 'pfb'.includes(cells[y * width + x]),
    (x, y) => {
      addPlace(c, 'village', x, y, randomName(2));
      c.villages.push([x, y]);
    },
  );
}

/** Un navire sur la première case d'eau trouvée près d'une ville côtière. */
function addShipNear(c: WorldGen, x: number, y: number) {
  const { width, height, scale, cells } = c;
  for (const [dx, dy] of SHIP_OFFSETS) {
    const nx = x + dx * scale,
      ny = y + dy * scale;
    if (nx > 1 && ny > 1 && nx < width - 2 && ny < height - 2 && isWater(cells[ny * width + nx])) {
      const [px, py] = cellCenter(nx, ny);
      c.items.push({ id: newUniqueId(), t: 'navire', x: px, y: py, r: 0, s: 0.75, v: c.random(), label: '' });
      return;
    }
  }
}

/** 8. Lieux remarquables, chacun sur son terrain : château, ruines, tour, antre, temple, campement. */
export function placeLandmarks(c: WorldGen) {
  const { width, scale, cells } = c;
  const terrainIs = (letters: string) => (x: number, y: number) => letters.includes(cells[y * width + x]);
  const name = (prefix: string) => () => prefix + nameWithDe(randomName(2));
  const landmarks: [string, number, number, (x: number, y: number) => boolean, () => string][] = [
    ['chateau', 2, 6, (x, y) => cells[y * width + x] === 'h', () => 'Fort ' + randomName(2)],
    ['ruine', 2, 6, terrainIs('hf'), name('Ruines ')],
    ['tour', 1, 5, terrainIs('pf'), name('Tour ')],
    [
      'grotte',
      1,
      5,
      (x, y) => NEIGHBORS_8.some(([dx, dy]) => cells[(y + dy * scale) * width + x + dx * scale] === 'm'),
      name('Antre '),
    ],
    ['temple', 1, 6, terrainIs('ph'), name('Temple ')],
    ['camp', 1, 5, (x, y) => cells[y * width + x] === 'f', () => ''],
  ];
  for (const [type, count, spacing, accepts, label] of landmarks)
    placeOnLand(c, count, spacing, accepts, (x, y) => addPlace(c, type, x, y, label()));
}
