/**
 * port-models
 * Les quatre ports, dans l'ordre de `PORT_MODEL_NAMES` : comptoir marchand, port de pêche, chantier naval et
 * capitainerie. Repère : le pied du quai vers y = 8, la jetée part vers +x, où mouille le navire.
 */
import { drawHouse, type HouseLook, type HouseRow } from '../settlements/buildings/houses.js';
import { drawDeck } from '../settlements/buildings/stilts.js';
import type { SettlementPen } from '../settlements/tools/settlement-pen.js';
import { drawDryingNets, drawFishRack } from './pieces/fishing-gear.js';
import { drawBarrel, drawCrate, drawFishBasket, drawSack } from './pieces/goods.js';
import { drawCrane, drawLogPile, drawStandingAnchor, drawWarehouseDoor } from './pieces/harbor-gear.js';
import { drawHarborTower } from './pieces/harbor-tower.js';
import { drawHullFrame } from './pieces/hull-frame.js';
import { drawBollard, drawPortQuay, drawRopeCoil } from './pieces/quay.js';
import type { PortLook } from './port-looks.js';

/** Un navire de port, en unités de dessin du port. */
export interface MooredShip {
  /** Sa clé dans `SHIP_ASSETS`. */
  key: string;
  /** Échelle de son dessin, demi-longueur de sa coque et hauteur de son mât. */
  scale: number;
  halfLength: number;
  mastHeight: number;
}

/** Un modèle de port : ses bâtiments, l'endroit d'où part sa jetée et son navire. */
export interface PortModel {
  draw: (pen: SettlementPen, look: PortLook, isWet: boolean) => void;
  jettyX: number;
  ship: MooredShip;
}

/** La plus petite : c'est aussi elle qui mouille sur les rivières, trop étroites pour les autres. */
export const FISHING_BOAT: MooredShip = { key: 'barque', scale: 0.85, halfLength: 13.6, mastHeight: 31 };
const COG: MooredShip = { key: 'navire', scale: 0.72, halfLength: 18.7, mastHeight: 56 };
const CARAVEL: MooredShip = { key: 'caravelle', scale: 0.66, halfLength: 19.8, mastHeight: 58 };
/** Coin avant gauche des quais. */
const QUAY_CORNER = { x: -46, y: 8 };

/** Une maison du port, dans les matières du style. */
function drawPortHouse(pen: SettlementPen, look: PortLook, row: HouseRow, ownLook: HouseLook = {}) {
  drawHouse(pen, row, { ...look.house, ...ownLook });
}

/** Entrepôt, comptoir, grue et marchandises. */
function drawTradingPost(pen: SettlementPen, look: PortLook, isWet: boolean) {
  look.drawTree(pen, -45, 2);
  drawPortQuay(pen, look, { ...QUAY_CORNER, width: 66, height: 8, depth: 28 }, isWet);
  drawPortHouse(pen, look, ['eave', -20, -7, 20, 13, 9], { roof: look.secondRoof, hasDoor: false });
  drawPortHouse(pen, look, ['gable', -42, -2, 18, 15, 12], { depth: 15, hasDoor: false });
  drawWarehouseDoor(pen, -36.4, -2, 7, 8);
  drawCrane(pen, 17, -6, 31, 17);
  drawCrate(pen, -19, -2.4, 5);
  drawCrate(pen, -13.4, -2, 5.6);
  drawCrate(pen, -17, -7.2, 4.6);
  drawBarrel(pen, -3.6, -2);
  drawBarrel(pen, 0.8, -1.2);
  drawBarrel(pen, 5, -2);
  drawSack(pen, -20, 1);
  drawSack(pen, -15, 1.4);
  drawBollard(pen, 10, 0.2);
  drawRopeCoil(pen, 4, 0.2);
}

/** Deux cabanes sur pilotis, filets et poissons qui sèchent. */
function drawFishingPort(pen: SettlementPen, look: PortLook) {
  look.drawTree(pen, -43, 1);
  drawDeck(pen, -46, 6, 66, 8);
  drawDeck(pen, -40, 0.6, 60, 8);
  drawPortHouse(pen, look, ['eave', -14, -2.4, 15, 10, 9], { roof: look.secondRoof, timber: false, depth: 7 });
  drawPortHouse(pen, look, ['gable', -38, 0.6, 13, 11, 10], { depth: 11 });
  drawDryingNets(pen, 5, -0.4, 24);
  drawFishRack(pen, -22, 5);
  drawFishBasket(pen, -3, 4.4);
  drawFishBasket(pen, 4, 4.8);
  drawBarrel(pen, 10.6, 4.6, 1.9);
}

/** Atelier, navire en construction et troncs. */
function drawShipyard(pen: SettlementPen, look: PortLook, isWet: boolean) {
  look.drawTree(pen, -45, 2);
  drawPortQuay(pen, look, { ...QUAY_CORNER, width: 68, height: 6, depth: 26 }, isWet);
  drawPortHouse(pen, look, ['eave', -37, -6, 24, 11, 10], { hasDoor: false });
  drawWarehouseDoor(pen, -29, -6, 8, 8);
  drawHullFrame(pen, 2, -1.5);
  drawLogPile(pen, -44, 1.4);
}

/** Maison du capitaine, tour de guet et grande ancre. */
function drawHarborOffice(pen: SettlementPen, look: PortLook, isWet: boolean) {
  look.drawTree(pen, -46, 2);
  drawPortQuay(pen, look, { ...QUAY_CORNER, width: 66, height: 9, depth: 26 }, isWet);
  drawHarborTower(pen, look, 10, -8);
  drawPortHouse(pen, look, ['eave', -25, -5, 22, 14, 10], { lit: true });
  drawStandingAnchor(pen, -33, -0.6);
  drawBarrel(pen, -4, -2);
  drawBarrel(pen, 0.2, -1.4);
  drawCrate(pen, 8, -1, 5);
  drawBollard(pen, 16, 0.2);
  drawRopeCoil(pen, -11, 0.6);
}

/** Les modèles, dans l'ordre enregistré. */
export const PORT_MODELS: PortModel[] = [
  { draw: drawTradingPost, jettyX: 28, ship: COG },
  { draw: drawFishingPort, jettyX: 26, ship: FISHING_BOAT },
  { draw: drawShipyard, jettyX: 27, ship: CARAVEL },
  { draw: drawHarborOffice, jettyX: 26, ship: CARAVEL },
];
