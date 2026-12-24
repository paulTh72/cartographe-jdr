/**
 * styled-wall-items
 * Tours et portes dans le style de la muraille où elles sont posées. Elles n'enregistrent rien : leur style est celui
 * du mur le plus proche, et elles le suivent quand il change.
 */
import { activeMapStyle } from '../../core/render-style.js';
import { appState } from '../../core/state.js';
import { distToPolyline } from '../../core/utils/math.util.js';
import { WALL_ITEMS, WALL_PATHS } from '../../models/city-automation.model.js';
import type { MapItem, MapPath } from '../../models/map.model.js';
import { type WallStyle, wallStyleOf } from '../../models/wall-style.model.js';
import type { PlazaPen } from '../plazas/plaza-pen.js';
import { type WallDesign, drawWallGate } from './wall-design.js';
import { WALL_DESIGNS } from './wall-designs.js';
import { type WallImage, drawWallImage, imageResolutionFor, paintWallImage } from './wall-image.js';

/** Une tour ou une porte est sur un mur s'il passe à moins de cette distance de son centre. */
const WALL_REACH = 24;
/** Le mur s'arrête au bord d'une brèche : on le cherche plus loin. */
const BREACH_TYPE = 'breche';
const WALL_REACH_OF_BREACH = 45;
/** Rayon d'une tour, et d'une tour de guet, plus petite. */
const TOWER_RADIUS = 10;
const WATCHTOWER_RADIUS = 7;
/** Demi-côté de l'image d'une tour ou d'une porte, ombre comprise. */
const IMAGE_HALF_SIZE = 30;
const DRAWING_SEED = 7;

/** Images déjà peintes, par style de muraille, élément, style de carte et finesse. */
const itemImages = new Map<string, WallImage>();

/** La muraille où est posée une tour, une porte ou une brèche, ou null. */
export function wallUnderItem(item: Pick<MapItem, 't' | 'x' | 'y'>): MapPath | null {
  if (!WALL_ITEMS.includes(item.t) || !appState.currentMap) return null;
  let nearest: MapPath | null = null,
    nearestDistance = item.t === BREACH_TYPE ? WALL_REACH_OF_BREACH : WALL_REACH;
  for (const path of appState.currentMap.paths) {
    if (!WALL_PATHS.includes(path.t)) continue;
    const distance = distToPolyline(item.x, item.y, path.pts);
    if (distance < nearestDistance) [nearest, nearestDistance] = [path, distance];
  }
  return nearest;
}

function drawItemInStyle(pen: PlazaPen, itemType: string, design: WallDesign) {
  if (itemType === 'tour') design.drawTower(pen, TOWER_RADIUS);
  else if (itemType === 'tour_guet') design.drawTower(pen, WATCHTOWER_RADIUS);
  else drawWallGate(pen, design);
}

function itemImage(itemType: string, style: WallStyle, resolution: number): WallImage {
  const key = [style, itemType, activeMapStyle.current.id, resolution].join('|'),
    side = 2 * IMAGE_HALF_SIZE,
    frame = { left: -IMAGE_HALF_SIZE, top: -IMAGE_HALF_SIZE, width: side, height: side };
  let image = itemImages.get(key);
  if (!image) {
    image = paintWallImage(frame, resolution, DRAWING_SEED, (pen) =>
      drawItemInStyle(pen, itemType, WALL_DESIGNS[style]),
    );
    itemImages.set(key, image);
  }
  return image;
}

/**
 * Dessine une tour ou une porte, centrée sur l'origine, dans le style de sa muraille.
 * Renvoie false si elle n'est sur aucun mur, ou si ce mur garde le dessin d'origine : rien n'est dessiné.
 */
export function drawStyledWallItem(c: CanvasRenderingContext2D, item?: MapItem): boolean {
  const wall = item && wallUnderItem(item),
    style = wall && wallStyleOf(wall);
  if (!style) return false;
  drawWallImage(c, itemImage(item.t, style, imageResolutionFor(c)));
  return true;
}
