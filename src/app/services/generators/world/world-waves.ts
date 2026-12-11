/**
 * world-waves
 * Génération du monde, dernière étape : quelques grandes vagues au large, comme le cartographe qui
 * finit sa carte. Une seule famille de vagues par carte (gravées ou peintes), posées dans les grandes
 * étendues de mer, loin des côtes, du bord de la carte et des autres éléments.
 */
import { newUniqueId } from '../../../core/utils/math.util.js';
import { isWater } from '../../../models/terrain.model.js';
import { WAVE_FAMILIES } from '../../../drawing/sea-waves/wave-assets.js';
import { cellCenter } from './world-context.js';
import type { WorldGen } from './world-context.js';

/** Distance minimale à la terre, en cases de référence (comptées en pas horizontaux et verticaux). */
const MIN_COAST_DISTANCE = 6;
/** Marge laissée au bord de la carte, en cases de référence : une vague y serait coupée. */
const EDGE_MARGIN = 5;
/** Une vague pour autant de cases de référence de mer libre ; plus petit, la mer est plus chargée. */
const OPEN_SEA_CELLS_PER_WAVE = 260;
/** Jamais plus de vagues que cela sur une carte. */
const MAX_WAVES = 5;
/** Écart minimal entre deux vagues, en cases de référence. */
const WAVE_SPACING = 20;
/** Écart minimal entre une vague et un autre élément (nom de la mer, rose des vents, navire), en unités de carte. */
const ITEM_CLEARANCE = 90;
/** Essais pour trouver une place libre avant d'abandonner. */
const PLACEMENT_ATTEMPTS = 80;
/** Taille des vagues : entre ces deux valeurs. */
const MIN_WAVE_SIZE = 0.85;
const MAX_WAVE_SIZE = 1.15;

/** 16. Grandes vagues au large, toutes de la même famille. */
export function addSeaWaves(c: WorldGen) {
  const openSea = listOpenSeaCells(c),
    wanted = Math.min(MAX_WAVES, Math.floor(openSea.length / (OPEN_SEA_CELLS_PER_WAVE * c.scale * c.scale)));
  if (!wanted) return;
  // Les étapes précédentes ont pu remplacer la liste des éléments de la carte : on prend la liste actuelle.
  const items = c.worldMap.objs,
    family = WAVE_FAMILIES[Math.floor(c.random() * WAVE_FAMILIES.length)],
    placed: [number, number][] = [],
    spacing = WAVE_SPACING * c.scale;
  for (let attempt = 0; attempt < PLACEMENT_ATTEMPTS && placed.length < wanted; attempt++) {
    const [x, y] = openSea[Math.floor(c.random() * openSea.length)];
    if (placed.some(([placedX, placedY]) => Math.hypot(placedX - x, placedY - y) < spacing)) continue;
    const [pixelX, pixelY] = cellCenter(x, y);
    if (items.some((item) => Math.hypot(item.x - pixelX, item.y - pixelY) < ITEM_CLEARANCE)) continue;
    placed.push([x, y]);
    const type = family[Math.floor(c.random() * family.length)],
      size = MIN_WAVE_SIZE + c.random() * (MAX_WAVE_SIZE - MIN_WAVE_SIZE);
    items.push({ id: newUniqueId(), t: type, x: pixelX, y: pixelY, r: 0, s: size, v: c.random(), label: '' });
  }
}

/** Cases de mer à au moins `minCoastDistance` cases de référence de toute terre, et loin du bord de la carte. */
export function listOpenSeaCells(c: WorldGen, minCoastDistance = MIN_COAST_DISTANCE): [number, number][] {
  const { width, height, scale } = c,
    distance = distanceToLand(c),
    margin = EDGE_MARGIN * scale,
    cells: [number, number][] = [];
  for (let y = margin; y < height - margin; y++)
    for (let x = margin; x < width - margin; x++)
      if (distance[y * width + x] >= minCoastDistance * scale) cells.push([x, y]);
  return cells;
}

/** Distance de chaque case à la terre la plus proche, en pas horizontaux et verticaux. */
function distanceToLand(c: WorldGen): Int32Array {
  const { width, height, cells } = c,
    distance = new Int32Array(width * height).fill(-1),
    queue: number[] = [];
  for (let i = 0; i < width * height; i++)
    if (!isWater(cells[i])) {
      distance[i] = 0;
      queue.push(i);
    }
  for (let head = 0; head < queue.length; head++) {
    const index = queue[head],
      x = index % width,
      y = (index / width) | 0;
    for (const [dx, dy] of [
      [1, 0],
      [-1, 0],
      [0, 1],
      [0, -1],
    ]) {
      const nextX = x + dx,
        nextY = y + dy,
        next = nextY * width + nextX;
      if (nextX < 0 || nextY < 0 || nextX >= width || nextY >= height || distance[next] >= 0) continue;
      distance[next] = distance[index] + 1;
      queue.push(next);
    }
  }
  return distance;
}
