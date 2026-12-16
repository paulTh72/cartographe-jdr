/**
 * castle-icons
 * Les places fortes isolées de la carte du monde : château et tour.
 * Château : sol, arbres, donjon entre deux tours, puis courtine, tours d'angle et porte.
 * Tour : sol, rochers, tour à toit pointu ou crénelée, puis un arbre devant.
 */
import type { MapItem } from '../../models/map.model.js';
import { ellipsePath, fillShapeInMapStyle, iconRandom, seedIconRandom, W_TREES, wtree } from '../watercolor.js';
import { drawFromBackToFront } from './house-rows.js';
import { addTree, type SortedDrawing } from './settlement-details.js';
import { drawSettlementGround } from './settlement-ground.js';
import { pickBannerColor, pickKeepRoof, pickRoofFamily, pickRandomly } from './settlement-palette.js';
import { drawBanner, drawTower, drawTownTower } from './settlement-towers.js';
import { drawGatehouse, drawRampart } from './settlement-walls.js';

/** Chance que les toits des tours soient en ardoise plutôt que de la couleur d'une maison. */
const KEEP_SLATE_CHANCE = 0.55;
/** En dessous de ce tirage, la tour isolée a un toit pointu ; au-dessus, elle est crénelée. */
const ROOFED_TOWER_BELOW = 0.55;

/** Dessine un château : donjon à bannière entre deux tours, courtine, deux tours d'angle et porte. */
export function drawCastle(c: CanvasRenderingContext2D, item: Partial<MapItem>) {
  seedIconRandom(item);
  const look = iconRandom(),
    towerRoof = pickKeepRoof(pickRoofFamily(), KEEP_SLATE_CHANCE),
    banner = pickBannerColor(),
    drawings: SortedDrawing[] = [];
  drawSettlementGround(c, 0, 11.4, 17.0, 4.5);
  addTree(c, drawings, 14.4, 12.8, 2.45);
  if (look > 0.45) addTree(c, drawings, -14.8, 12.2, 2.3);
  drawings.push([
    9.2,
    () => {
      drawTower(c, -8.4, 9.2, 5.2, 10.2, towerRoof);
      drawTower(c, 8.4, 9.4, 5.2, 10.0, towerRoof);
      drawTower(c, 0, 9.6, 8.6, 15.6, null);
      drawBanner(c, 0, -8.9, banner);
    },
  ]);
  drawFromBackToFront(drawings);
  drawRampart(c, 13.4, 12.2, 4.6, 2.4);
  drawTownTower(c, -13.4, 12.6, 5.2, 9.4, towerRoof, look < 0.72 ? banner : null);
  drawTownTower(c, 13.4, 12.6, 5.2, 9.4, towerRoof, null);
  drawGatehouse(c, 0, 14.8);
}

/** Dessine une tour isolée : à toit pointu, ou crénelée et parfois pavoisée, avec des rochers et un arbre. */
export function drawLoneTower(c: CanvasRenderingContext2D, item: Partial<MapItem>) {
  seedIconRandom(item);
  const look = iconRandom(),
    towerRoof = pickKeepRoof(pickRoofFamily(), KEEP_SLATE_CHANCE),
    banner = pickBannerColor();
  drawSettlementGround(c, 0, 10.0, 10.4, 3.6);
  fillShapeInMapStyle(c, ellipsePath(c, -4.6, 10.2, 2.4, 1.1), '#b3a58c', false);
  fillShapeInMapStyle(c, ellipsePath(c, 3.8, 10.5, 2.1, 0.95), '#a99b82', false);
  if (look < ROOFED_TOWER_BELOW) {
    drawTower(c, 0, 9.2, 7.6, 13.4 + (look % 0.4) * 1.5, towerRoof);
    wtree(c, 6.9, 10.4, 2.45, pickRandomly(W_TREES));
    return;
  }
  drawTower(c, 0, 9.2, 8.2, 14.8, null);
  if (look > 0.72) drawBanner(c, 0, -8.2, banner);
  if (look > 0.68) wtree(c, -6.8, 10.5, 2.35, pickRandomly(W_TREES));
}
