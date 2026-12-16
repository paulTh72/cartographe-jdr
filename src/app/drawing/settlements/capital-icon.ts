/**
 * capital-icon
 * La capitale de la carte du monde.
 * Ordre des étapes : sol, arbres, cathédrale à gauche, palais royal au centre (trois silhouettes
 * selon la graine), trois rangées de maisons, puis grande enceinte à six tours et châtelet.
 */
import type { MapItem } from '../../models/map.model.js';
import { iconRandom, seedIconRandom } from '../watercolor.js';
import { addHouses, drawFromBackToFront, type HouseSpot } from './house-rows.js';
import { drawChurch } from './settlement-church.js';
import { addTree, type SortedDrawing } from './settlement-details.js';
import { drawSettlementGround } from './settlement-ground.js';
import { pickBannerColor, pickRoofFamily, pickTownSpireRoof } from './settlement-palette.js';
import { drawBanner, drawTower, drawTownTower } from './settlement-towers.js';
import { drawGatehouse, drawRampart } from './settlement-walls.js';

/** Chance que les flèches et les tours soient en ardoise ; sinon elles reprennent les maisons, plus sombres. */
const CAPITAL_SLATE_CHANCE = 0.6;
const CAPITAL_SPIRE_DARKENING = -0.08;
/** Seuils du tirage qui choisit la silhouette du palais. */
const THREE_SPIRES_PALACE_BELOW = 0.34;
const STEPPED_PALACE_BELOW = 0.68;

/** Les maisons de la capitale : rangée du fond, rangée du milieu, rangée de devant. */
const CAPITAL_HOUSES: HouseSpot[] = [
  { x: -23.0, y: 10.4, width: 6.2, height: 4.9, roofHeight: 4.4, jitter: 0.2, flip: false },
  { x: 15.0, y: 10.2, width: 6.4, height: 5.0, roofHeight: 4.5, jitter: 0.25, flip: true },
  { x: 21.4, y: 10.7, width: 6.2, height: 4.9, roofHeight: 4.3, jitter: 0.2, flip: false },
  { x: -21.5, y: 12.9, width: 6.8, height: 5.2, roofHeight: 4.6, jitter: 0.2, flip: true },
  { x: -14.2, y: 13.2, width: 7.0, height: 5.3, roofHeight: 4.7, jitter: 0.2, flip: false },
  { x: -6.5, y: 13.0, width: 7.2, height: 5.4, roofHeight: 4.8, jitter: 0.25, flip: true },
  { x: 1.4, y: 13.1, width: 7.4, height: 5.4, roofHeight: 4.8, jitter: 0.25, flip: false },
  { x: 9.0, y: 13.0, width: 7.2, height: 5.3, roofHeight: 4.7, jitter: 0.25, flip: true },
  { x: 16.6, y: 13.0, width: 7.0, height: 5.2, roofHeight: 4.6, jitter: 0.25, flip: false },
  { x: 22.6, y: 13.3, width: 6.2, height: 4.8, roofHeight: 4.2, jitter: 0.2, flip: true },
  { x: -18.4, y: 15.4, width: 6.6, height: 4.8, roofHeight: 4.2, jitter: 0.2, flip: false },
  { x: -10.8, y: 15.6, width: 6.8, height: 4.9, roofHeight: 4.3, jitter: 0.2, flip: true },
  { x: -3.0, y: 15.5, width: 7.0, height: 5.0, roofHeight: 4.4, jitter: 0.2, flip: false },
  { x: 4.8, y: 15.6, width: 6.8, height: 4.9, roofHeight: 4.3, jitter: 0.2, flip: true },
  { x: 12.6, y: 15.5, width: 7.0, height: 5.0, roofHeight: 4.4, jitter: 0.2, flip: false },
  { x: 20.2, y: 15.4, width: 6.4, height: 4.8, roofHeight: 4.2, jitter: 0.2, flip: true },
];

/** Le palais royal : trois flèches, tours en escalier, ou grand donjon entre quatre tourelles. */
function drawRoyalPalace(c: CanvasRenderingContext2D, look: number, towerRoof: string, banner: string) {
  if (look < THREE_SPIRES_PALACE_BELOW) {
    drawTower(c, -10.4, 11.6, 6.2, 13.6, towerRoof);
    drawTower(c, 10.4, 11.6, 6.2, 13.6, towerRoof);
    drawTower(c, 0, 12.0, 9.4, 19.5, towerRoof);
    drawBanner(c, 0, -19.8, banner);
  } else if (look < STEPPED_PALACE_BELOW) {
    drawTower(c, -8.6, 11.8, 5.8, 12.4, towerRoof);
    drawTower(c, 8.2, 11.4, 6.8, 15.4, towerRoof);
    drawTower(c, -0.4, 12.2, 9.2, 20.2, null);
    drawBanner(c, -0.4, -10.8, banner);
    drawBanner(c, 8.2, -11.6, banner);
  } else {
    for (const x of [-13.4, -5.2, 5.2, 13.4]) drawTower(c, x, 11.6, 4.8, 11.2, towerRoof);
    drawTower(c, 0, 12.0, 10.8, 20.4, null);
    drawBanner(c, 0, -10.9, banner);
    drawBanner(c, -13.4, -8.8, banner);
  }
}

/** Grande enceinte : rempart et six tours, les deux d'angle à bannière, puis le châtelet. */
function drawCapitalEnclosure(c: CanvasRenderingContext2D, towerRoof: string, banner: string) {
  drawRampart(c, 25.4, 20.2, 5.8, 4.4);
  drawTownTower(c, -25.4, 20.8, 6.6, 12.4, towerRoof, banner);
  drawTownTower(c, 25.4, 20.8, 6.6, 12.4, towerRoof, banner);
  drawTownTower(c, -15.6, 22.8, 5.6, 11.2, towerRoof, null);
  drawTownTower(c, 15.6, 22.8, 5.6, 11.2, towerRoof, null);
  drawTownTower(c, -7.6, 24.1, 5.0, 10.0, towerRoof, null);
  drawTownTower(c, 7.6, 24.1, 5.0, 10.0, towerRoof, null);
  drawGatehouse(c, 0, 25.0);
}

/** Dessine une capitale. */
export function drawCapital(c: CanvasRenderingContext2D, item: Partial<MapItem>) {
  seedIconRandom(item);
  const look = iconRandom(),
    roofs = pickRoofFamily(),
    spireRoof = pickTownSpireRoof(roofs, CAPITAL_SLATE_CHANCE, CAPITAL_SPIRE_DARKENING),
    banner = pickBannerColor(),
    drawings: SortedDrawing[] = [];
  drawSettlementGround(c, 0, 16.4, 29.6, 7.4);
  addTree(c, drawings, -27.6, 12.6, 2.7);
  addTree(c, drawings, 27.6, 12.6, 2.7);
  const cathedral = {
    x: -17.4,
    y: 10.8,
    naveWidth: 9.2,
    naveHeight: 5.6,
    towerWidth: 4.2,
    towerHeight: 11.4,
    spireHeight: 12.2,
  };
  drawings.push([cathedral.y, () => drawChurch(c, cathedral, spireRoof)]);
  drawings.push([11.8, () => drawRoyalPalace(c, look, spireRoof, banner)]);
  addHouses(c, drawings, CAPITAL_HOUSES, roofs);
  drawFromBackToFront(drawings);
  drawCapitalEnclosure(c, spireRoof, banner);
}
