/**
 * village-icons
 * Les petits lieux habités de la carte du monde : hameau, village et bourg (« petite ville »).
 * Ordre des étapes de chaque icône : sol, champ, arbres, église, maisons, puits ou étal,
 * puis (pour le bourg) palissade et tour de guet.
 */
import type { MapItem } from '../../models/map.model.js';
import { iconRandom, seedIconRandom } from '../watercolor.js';
import { addHouses, drawFromBackToFront, type HouseSpot } from './house-rows.js';
import { drawChurch } from './settlement-church.js';
import {
  addTree,
  drawMarketStall,
  drawPastureFence,
  drawPloughedField,
  drawWell,
  type SortedDrawing,
} from './settlement-details.js';
import { drawSettlementGround } from './settlement-ground.js';
import { pickBannerColor, pickRoofFamily, pickTownSpireRoof } from './settlement-palette.js';
import { drawTownTower } from './settlement-towers.js';
import { drawPalisade } from './settlement-walls.js';

/** Chance que le clocher du village ou du bourg soit en ardoise plutôt que de la couleur des maisons. */
const VILLAGE_SLATE_CHANCE = 0.5;
const BOURG_SLATE_CHANCE = 0.55;

/** Dessine un hameau : deux ou trois chaumières, un ou deux arbres, parfois un champ, un puits ou une clôture. */
export function drawHamlet(c: CanvasRenderingContext2D, item: Partial<MapItem>) {
  seedIconRandom(item);
  const look = iconRandom(),
    roofs = pickRoofFamily(),
    drawings: SortedDrawing[] = [];
  drawSettlementGround(c, 0, 8.4, 12.6, 4.1);
  if (look < 0.5) drawPloughedField(c, -8.8, 8.6, 6.8, 3.8, -0.08, '#d3c188');
  else if (look > 0.78) drawPloughedField(c, 8.4, 7.6, 6.4, 3.6, 0.1, '#cdc07d');
  addTree(c, drawings, look < 0.5 ? 8.6 : -9.2, 6.5 + look * 0.4, 2.55 + (look % 0.3));
  if (look > 0.4) addTree(c, drawings, -7.4, 6.8, 2.3);
  const cottages: HouseSpot[] = [
    { x: -3.2, y: 7.1, width: 7.2, height: 5.0, roofHeight: 4.5, jitter: 0.3, flip: look > 0.55 },
    { x: 4.5, y: 10.4, width: 7.6, height: 5.4, roofHeight: 4.8, jitter: 0.25, flip: look < 0.55 },
  ];
  if (look > 0.32) cottages.push({ x: -6.9, y: 10.9, width: 6.0, height: 4.4, roofHeight: 4.0, flip: look > 0.7 });
  addHouses(c, drawings, cottages, roofs);
  if (look < 0.42) drawings.push([12.4, () => drawWell(c, 0.8, 12.2)]);
  else if (look > 0.6) drawings.push([12.2, () => drawPastureFence(c)]);
  drawFromBackToFront(drawings);
}

/** Les maisons du village, autour de la place. */
function villageHouses(look: number): HouseSpot[] {
  return [
    { x: -9.3, y: 8.1, width: 6.6, height: 4.8, roofHeight: 4.4, jitter: 0.3, flip: look > 0.5 },
    { x: 8.5, y: 8.4, width: 6.7, height: 5.0, roofHeight: 4.5, jitter: 0.3, flip: look < 0.5 },
    { x: -5.2, y: 11.8, width: 7.2, height: 5.2, roofHeight: 4.6, flip: false },
    { x: 2.4, y: 12.0, width: 7.4, height: 5.3, roofHeight: 4.8, jitter: 0.25, flip: true },
    { x: 9.2, y: 11.4, width: 6.4, height: 4.9, roofHeight: 4.3, jitter: 0.25, flip: false },
  ];
}

/** Dessine un village : une église au fond, cinq maisons autour de la place, un puits ou un étal. */
export function drawVillage(c: CanvasRenderingContext2D, item: Partial<MapItem>) {
  seedIconRandom(item);
  const look = iconRandom(),
    roofs = pickRoofFamily(),
    spireRoof = pickTownSpireRoof(roofs, VILLAGE_SLATE_CHANCE),
    drawings: SortedDrawing[] = [];
  drawSettlementGround(c, 0, 10.2, 16.4, 4.7);
  if (look < 0.42) drawPloughedField(c, -12.6, 9.4, 6.4, 4.0, -0.14, '#d4c38a');
  else if (look > 0.62) drawPloughedField(c, 12.0, 9.0, 6.4, 4.0, 0.14, '#cbc07c');
  addTree(c, drawings, -12.4, 7.6, 2.6, 1);
  if (look > 0.35) addTree(c, drawings, 12.8, 8.2, 2.45);
  const church = {
    x: -2.4,
    y: 8.3,
    naveWidth: 8.6,
    naveHeight: 4.9,
    towerWidth: 3.6,
    towerHeight: 7.6,
    spireHeight: 9.2,
  };
  drawings.push([church.y, () => drawChurch(c, church, spireRoof)]);
  addHouses(c, drawings, villageHouses(look), roofs);
  if (look < 0.62) drawings.push([13.8, () => drawWell(c, -1.3, 13.9)]);
  else if (look > 0.74) drawings.push([13.8, () => drawMarketStall(c, -0.8, 13.9)]);
  drawFromBackToFront(drawings);
}

/** Les maisons du bourg : rangée du fond, puis rangée du milieu. */
const BOURG_HOUSES: HouseSpot[] = [
  { x: 2.6, y: 8.2, width: 7.1, height: 5.2, roofHeight: 4.7, jitter: 0.3, flip: false },
  { x: 10.3, y: 8.8, width: 6.8, height: 5.0, roofHeight: 4.5, jitter: 0.3, flip: true },
  { x: -12.3, y: 11.4, width: 6.6, height: 4.8, roofHeight: 4.4, flip: true },
  { x: -4.3, y: 11.8, width: 7.4, height: 5.4, roofHeight: 4.8, jitter: 0.2, flip: false },
  { x: 4.2, y: 11.6, width: 7.2, height: 5.2, roofHeight: 4.6, jitter: 0.2, flip: true },
  { x: 11.8, y: 11.6, width: 6.6, height: 5.0, roofHeight: 4.4, jitter: 0.2, flip: false },
];
/** La maison qui s'ajoute parfois devant la place du bourg. */
const BOURG_FRONT_HOUSE: HouseSpot = { x: -1.2, y: 13.9, width: 6.2, height: 4.5, roofHeight: 4.1, flip: true };

/** Dessine un bourg : église, deux rangées de maisons, place, palissade et tour de guet. */
export function drawMarketTown(c: CanvasRenderingContext2D, item: Partial<MapItem>) {
  seedIconRandom(item);
  const look = iconRandom(),
    roofs = pickRoofFamily(),
    spireRoof = pickTownSpireRoof(roofs, BOURG_SLATE_CHANCE),
    banner = pickBannerColor(),
    drawings: SortedDrawing[] = [];
  drawSettlementGround(c, 0, 11.2, 19.4, 5.2);
  if (look < 0.35) drawPloughedField(c, 16.2, 10.2, 5.8, 3.4, 0.12, '#d0bf86');
  addTree(c, drawings, -15.8, 8.4, 2.6);
  const church = {
    x: -6.4,
    y: 8.7,
    naveWidth: 9.3,
    naveHeight: 5.2,
    towerWidth: 4.0,
    towerHeight: 9.0,
    spireHeight: 10.8,
  };
  drawings.push([church.y, () => drawChurch(c, church, spireRoof)]);
  addHouses(c, drawings, BOURG_HOUSES, roofs);
  if (look < 0.6) drawings.push([14.6, () => drawWell(c, 0.2, 14.5)]);
  else drawings.push([14.6, () => drawMarketStall(c, 0.4, 14.5)]);
  if (look > 0.52) addHouses(c, drawings, [BOURG_FRONT_HOUSE], roofs);
  drawFromBackToFront(drawings);
  drawPalisade(c, 18.4, 15.4, 1.8, 3.3);
  drawTownTower(c, 17.6, 14.8, 5.2, 11.2, spireRoof, look < 0.7 ? banner : null);
}
