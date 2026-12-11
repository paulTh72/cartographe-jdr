/**
 * world-monsters
 * Génération du monde, toute dernière étape : quand la carte a reçu des vagues gravées, le cartographe
 * y ajoute deux ou trois monstres marins gravés, de la même famille de dessin. Ils vont au grand large,
 * loin des côtes, du bord de la carte, des vagues et des autres éléments. Une carte aux vagues peintes
 * n'en reçoit pas : on ne mélange pas la gravure et la peinture.
 */
import { newUniqueId } from '../../../core/utils/math.util.js';
import { WAVE_FAMILIES } from '../../../drawing/sea-waves/wave-assets.js';
import { MONSTER_KEYS } from '../../../drawing/sea-monsters/monster-assets.js';
import { cellCenter } from './world-context.js';
import type { WorldGen } from './world-context.js';
import { listOpenSeaCells } from './world-waves.js';

/** Les vagues gravées : une carte qui en a reçu est une carte « gravée ». */
const ENGRAVED_WAVES = WAVE_FAMILIES[0];
/** Distance minimale à la terre, en cases de référence : les monstres vivent au grand large. */
const MIN_COAST_DISTANCE = 8;
/** Un monstre pour autant de cases de référence de grand large ; plus petit, la mer est plus peuplée. */
const OPEN_SEA_CELLS_PER_MONSTER = 300;
/** Jamais plus de monstres que cela sur une carte. */
const MAX_MONSTERS = 3;
/** Écart minimal entre un monstre et un autre élément (vague, nom de la mer, rose des vents…), en unités de carte. */
const ITEM_CLEARANCE = 170;
/** Écart minimal entre un monstre et le bord de la carte, en unités de carte : il y serait coupé. */
const EDGE_CLEARANCE = 130;
/** Essais pour trouver une place libre avant d'abandonner. */
const PLACEMENT_ATTEMPTS = 80;
/** Taille des monstres : entre ces deux valeurs. */
const MIN_MONSTER_SIZE = 0.85;
const MAX_MONSTER_SIZE = 1.1;

/** 17. Monstres marins gravés au grand large, sur les cartes aux vagues gravées. */
export function addSeaMonsters(c: WorldGen) {
  const items = c.worldMap.objs;
  if (!items.some((item) => ENGRAVED_WAVES.includes(item.t))) return;
  const mapWidth = c.width * c.cellSize,
    mapHeight = c.height * c.cellSize,
    openSea = listOpenSeaCells(c, MIN_COAST_DISTANCE).filter(([x, y]) => {
      const [pixelX, pixelY] = cellCenter(x, y);
      return Math.min(pixelX, pixelY, mapWidth - pixelX, mapHeight - pixelY) >= EDGE_CLEARANCE;
    }),
    wanted = Math.min(MAX_MONSTERS, Math.floor(openSea.length / (OPEN_SEA_CELLS_PER_MONSTER * c.scale * c.scale)));
  // Chaque monstre est d'une espèce différente : on les tire dans une liste qu'on vide.
  const species = [...MONSTER_KEYS];
  let placed = 0;
  for (let attempt = 0; attempt < PLACEMENT_ATTEMPTS && placed < wanted; attempt++) {
    const [x, y] = openSea[Math.floor(c.random() * openSea.length)],
      [pixelX, pixelY] = cellCenter(x, y);
    if (items.some((item) => Math.hypot(item.x - pixelX, item.y - pixelY) < ITEM_CLEARANCE)) continue;
    const type = species.splice(Math.floor(c.random() * species.length), 1)[0],
      size = MIN_MONSTER_SIZE + c.random() * (MAX_MONSTER_SIZE - MIN_MONSTER_SIZE);
    items.push({ id: newUniqueId(), t: type, x: pixelX, y: pixelY, r: 0, s: size, v: c.random(), label: '' });
    placed++;
  }
}
