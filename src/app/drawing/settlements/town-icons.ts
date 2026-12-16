/**
 * town-icons
 * Les villes fortifiées de la carte du monde : ville et grande ville.
 * Ordre des étapes : sol, champ (ville), arbres, église ou cathédrale, donjon (grande ville),
 * trois rangées de maisons, puis rempart, tours d'enceinte et châtelet de porte.
 */
import type { MapItem } from '../../models/map.model.js';
import { iconRandom, seedIconRandom } from '../watercolor.js';
import { addHouses, drawFromBackToFront, type HouseSpot } from './house-rows.js';
import { drawChurch } from './settlement-church.js';
import { addTree, drawPloughedField, type SortedDrawing } from './settlement-details.js';
import { drawSettlementGround } from './settlement-ground.js';
import { pickBannerColor, pickRoofFamily, pickTownSpireRoof } from './settlement-palette.js';
import { drawBanner, drawTower, drawTownTower } from './settlement-towers.js';
import { drawGatehouse, drawRampart } from './settlement-walls.js';

/** Chance que les flèches et les tours soient en ardoise plutôt que de la couleur des maisons. */
const TOWN_SLATE_CHANCE = 0.5;

/** Les maisons de la ville : rangée du fond, rangée du milieu, rangée de devant. */
const TOWN_HOUSES: HouseSpot[] = [
  { x: -14.8, y: 8.8, width: 6.4, height: 4.8, roofHeight: 4.4, jitter: 0.2, flip: true },
  { x: 5.2, y: 8.2, width: 6.8, height: 5.2, roofHeight: 4.7, jitter: 0.3, flip: false },
  { x: 12.6, y: 8.6, width: 6.7, height: 5.0, roofHeight: 4.5, jitter: 0.3, flip: true },
  { x: -11.2, y: 11.0, width: 7.0, height: 5.3, roofHeight: 4.7, jitter: 0.25, flip: false },
  { x: -3.2, y: 11.1, width: 7.4, height: 5.4, roofHeight: 4.9, jitter: 0.25, flip: true },
  { x: 4.4, y: 10.9, width: 7.2, height: 5.4, roofHeight: 4.8, jitter: 0.25, flip: false },
  { x: 11.6, y: 11.0, width: 7.0, height: 5.2, roofHeight: 4.6, jitter: 0.25, flip: true },
  { x: -8.4, y: 13.2, width: 6.6, height: 4.8, roofHeight: 4.2, jitter: 0.2, flip: true },
  { x: 0.2, y: 13.4, width: 6.8, height: 4.9, roofHeight: 4.3, jitter: 0.2, flip: false },
  { x: 8.6, y: 13.1, width: 6.5, height: 4.7, roofHeight: 4.2, jitter: 0.2, flip: true },
];

/** Les maisons de la grande ville : rangée du fond, rangée du milieu, rangée de devant. */
const CITY_HOUSES: HouseSpot[] = [
  { x: -14.8, y: 9.0, width: 6.4, height: 5.0, roofHeight: 4.5, jitter: 0.2, flip: true },
  { x: 6.2, y: 9.2, width: 6.4, height: 5.1, roofHeight: 4.5, jitter: 0.25, flip: false },
  { x: 17.0, y: 9.6, width: 6.2, height: 5.0, roofHeight: 4.4, jitter: 0.25, flip: true },
  { x: -17.2, y: 11.9, width: 6.8, height: 5.2, roofHeight: 4.7, jitter: 0.2, flip: false },
  { x: -9.7, y: 11.5, width: 7.2, height: 5.4, roofHeight: 4.8, jitter: 0.2, flip: true },
  { x: -2.0, y: 11.7, width: 7.4, height: 5.4, roofHeight: 4.9, jitter: 0.25, flip: false },
  { x: 5.7, y: 11.6, width: 7.2, height: 5.3, roofHeight: 4.7, jitter: 0.25, flip: true },
  { x: 13.4, y: 11.6, width: 7.0, height: 5.2, roofHeight: 4.6, jitter: 0.25, flip: false },
  { x: 19.6, y: 12.0, width: 6.0, height: 4.8, roofHeight: 4.2, jitter: 0.2, flip: true },
  { x: -13.5, y: 13.8, width: 6.6, height: 4.8, roofHeight: 4.2, jitter: 0.2, flip: true },
  { x: -5.8, y: 14.0, width: 6.8, height: 4.9, roofHeight: 4.3, jitter: 0.2, flip: false },
  { x: 1.8, y: 13.9, width: 7.0, height: 5.0, roofHeight: 4.4, jitter: 0.2, flip: true },
  { x: 9.4, y: 14.0, width: 6.8, height: 4.8, roofHeight: 4.3, jitter: 0.2, flip: false },
  { x: 16.6, y: 13.8, width: 6.4, height: 4.7, roofHeight: 4.2, jitter: 0.2, flip: true },
];

/** Enceinte de la ville : rempart, tours d'angle à bannière (si on en donne une), tours de porte, châtelet. */
function drawTownEnclosure(c: CanvasRenderingContext2D, towerRoof: string, cornerBanner: string | null) {
  drawRampart(c, 18.2, 15.6, 4.9, 3.2);
  drawTownTower(c, -18.2, 16.2, 5.4, 10.2, towerRoof, cornerBanner);
  drawTownTower(c, 18.2, 16.2, 5.4, 10.2, towerRoof, cornerBanner);
  drawTownTower(c, -6.9, 18.4, 4.6, 8.8, towerRoof, null);
  drawTownTower(c, 6.9, 18.4, 4.6, 8.8, towerRoof, null);
  drawGatehouse(c, 0, 18.8);
}

/** Dessine une ville : église à flèche, trois rangées de maisons, rempart à quatre tours. */
export function drawTown(c: CanvasRenderingContext2D, item: Partial<MapItem>) {
  seedIconRandom(item);
  const look = iconRandom(),
    roofs = pickRoofFamily(),
    spireRoof = pickTownSpireRoof(roofs, TOWN_SLATE_CHANCE),
    banner = pickBannerColor(),
    drawings: SortedDrawing[] = [];
  drawSettlementGround(c, 0, 13.0, 21.6, 6.0);
  if (look < 0.35) drawPloughedField(c, -19.2, 9.5, 6.4, 4.0, -0.12, '#d0bf86');
  addTree(c, drawings, 19.6, 9.8, 2.7);
  addTree(c, drawings, -19.8, 10.4, 2.5);
  const church = {
    x: -3.6,
    y: 8.9,
    naveWidth: 10.0,
    naveHeight: 5.4,
    towerWidth: 4.2,
    towerHeight: 10.2,
    spireHeight: 12.0,
  };
  drawings.push([church.y, () => drawChurch(c, church, spireRoof)]);
  addHouses(c, drawings, TOWN_HOUSES, roofs);
  drawFromBackToFront(drawings);
  drawTownEnclosure(c, spireRoof, look < 0.82 ? banner : null);
}

/** Enceinte de la grande ville : rempart et six tours, les deux d'angle à bannière, puis le châtelet. */
function drawCityEnclosure(c: CanvasRenderingContext2D, towerRoof: string, banner: string) {
  drawRampart(c, 23.2, 18.2, 5.4, 4.0);
  drawTownTower(c, -23.2, 18.8, 6.0, 11.5, towerRoof, banner);
  drawTownTower(c, 23.2, 18.8, 6.0, 11.5, towerRoof, banner);
  drawTownTower(c, -11.7, 21.2, 5.2, 10.2, towerRoof, null);
  drawTownTower(c, 11.7, 21.2, 5.2, 10.2, towerRoof, null);
  drawTownTower(c, -5.6, 22.0, 4.6, 9.2, towerRoof, null);
  drawTownTower(c, 5.6, 22.0, 4.6, 9.2, towerRoof, null);
  drawGatehouse(c, 0, 22.6);
}

/** Dessine une grande ville : cathédrale à deux tours, donjon crénelé, trois rangées de maisons, enceinte à six tours. */
export function drawCity(c: CanvasRenderingContext2D, item: Partial<MapItem>) {
  seedIconRandom(item);
  const roofs = pickRoofFamily(),
    spireRoof = pickTownSpireRoof(roofs, TOWN_SLATE_CHANCE),
    banner = pickBannerColor(),
    drawings: SortedDrawing[] = [];
  drawSettlementGround(c, 0, 15.0, 25.8, 6.8);
  addTree(c, drawings, -24.2, 11.8, 2.6);
  addTree(c, drawings, 24.2, 11.8, 2.6);
  const cathedral = {
    x: -2.6,
    y: 9.0,
    naveWidth: 11.4,
    naveHeight: 6.0,
    towerWidth: 3.7,
    towerHeight: 13.0,
    spireHeight: 11.2,
    twinTowers: true,
  };
  drawings.push([cathedral.y, () => drawChurch(c, cathedral, spireRoof)]);
  drawings.push([
    10.6,
    () => {
      drawTower(c, 12.6, 10.6, 6.4, 15.0, null);
      drawBanner(c, 12.6, -7.0, banner);
    },
  ]);
  addHouses(c, drawings, CITY_HOUSES, roofs);
  drawFromBackToFront(drawings);
  drawCityEnclosure(c, spireRoof, banner);
}
