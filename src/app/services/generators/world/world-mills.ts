/**
 * world-mills
 * Génération du monde, les moulins qui moulent le grain des champs : un moulin pour chaque lieu qui cultive assez.
 * Si une rivière traverse ses champs, c'est un moulin à eau posé sur la rive, la roue dans le courant ;
 * sinon, un moulin à vent au milieu des champs. Seul le dessin du moulin tire au hasard.
 */
import { newUniqueId } from '../../../core/utils/math.util.js';
import type { MapItem } from '../../../models/map.model.js';
import { cellCenter } from './world-context.js';
import type { FarmlandMap, GridCell } from './world-context.js';

/** Types des moulins, enregistrés dans les cartes (ne pas changer). */
export const WINDMILL = 'moulinavent';
export const WATERMILL = 'moulinaeau';
/** Il faut tant de cases de référence de champs pour avoir un moulin. */
const FIELD_CELLS_FOR_A_MILL = 20;
/** Taille des moulins par rapport à un hameau. */
const MILL_SIZE = 0.9;
/** Écart minimal entre un moulin et tout autre lieu, en cases de référence. */
const MILL_SPACING = 3;
/** Décalage du moulin à eau depuis la rive, en unités du dessin : sa roue est à droite et un peu plus bas. */
const WHEEL_OFFSET_X = 5;
const WHEEL_OFFSET_Y = 3;
/** Le moulin à vent se pose dans la partie des champs qui va de tant à tant de leur étendue (depuis le lieu). */
const WINDMILL_RING_START = 0.35;
const WINDMILL_RING_END = 0.75;

/** Vrai si aucun lieu n'est à moins de `spacing` cases de référence du point (x, y), en pixels. */
function isFarFromItems(c: FarmlandMap, x: number, y: number, spacing: number): boolean {
  const minimum = spacing * c.scale * c.cellSize;
  return c.worldMap.objs.every((item) => item.t === 'text' || Math.hypot(item.x - x, item.y - y) >= minimum);
}

/** Pose un moulin en (x, y). */
function addMill(c: FarmlandMap, type: string, x: number, y: number) {
  const mill: MapItem = { id: newUniqueId(), t: type, x, y, r: 0, s: MILL_SIZE, v: c.random(), label: '' };
  c.worldMap.objs.push(mill);
}

/** Un point de rivière qui passe dans les champs, loin des autres lieux, ou null. */
function riversideSpot(c: FarmlandMap, fieldIndexes: Set<number>): [number, number] | null {
  for (const path of c.worldMap.paths) {
    if (path.t !== 'riviere') continue;
    for (const [x, y] of path.pts) {
      const index = Math.floor(y / c.cellSize) * c.width + Math.floor(x / c.cellSize);
      const millX = x - WHEEL_OFFSET_X * MILL_SIZE,
        millY = y - WHEEL_OFFSET_Y * MILL_SIZE;
      if (fieldIndexes.has(index) && isFarFromItems(c, millX, millY, MILL_SPACING)) return [millX, millY];
    }
  }
  return null;
}

/** Une case au milieu des champs, hors des bords de route et de rivière, loin des autres lieux, ou null. */
function fieldSpot(c: FarmlandMap, fields: GridCell[], corridors: Uint8Array): [number, number] | null {
  const ring = fields.slice(
    Math.floor(fields.length * WINDMILL_RING_START),
    Math.ceil(fields.length * WINDMILL_RING_END),
  );
  for (const [x, y] of ring) {
    if (corridors[y * c.width + x]) continue;
    const [pixelX, pixelY] = cellCenter(x, y);
    if (isFarFromItems(c, pixelX, pixelY, MILL_SPACING)) return [pixelX, pixelY];
  }
  return null;
}

/**
 * Le moulin des champs d'un lieu (`fields` rangés du plus proche au plus loin du lieu), s'il en cultive assez :
 * à eau sur une rivière qui traverse ses champs, à vent sinon.
 */
export function placeMill(c: FarmlandMap, fields: GridCell[], corridors: Uint8Array) {
  if (fields.length < FIELD_CELLS_FOR_A_MILL * c.scale * c.scale) return;
  const riverside = riversideSpot(c, new Set(fields.map(([x, y]) => y * c.width + x)));
  if (riverside) return addMill(c, WATERMILL, riverside[0], riverside[1]);
  const spot = fieldSpot(c, fields, corridors);
  if (spot) addMill(c, WINDMILL, spot[0], spot[1]);
}
