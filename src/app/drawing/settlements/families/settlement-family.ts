/**
 * settlement-family
 * Ce qui fait une architecture : ses maisons, ses monuments, ses tours, ses arbres et son terrain. Les mises en page
 * (hameau, village, ville…) sont communes et piochent dans ces dessins.
 */
import type { TowerDrawing } from '../buildings/castles.js';
import { drawFlatHouse, type FlatHouseLook } from '../buildings/eastern.js';
import { drawCypress, drawLeafyTree, drawPalm } from '../buildings/greenery.js';
import { drawHouse, type HouseKind, type HouseLook } from '../buildings/houses.js';
import { drawChurch, type ChurchLook } from '../buildings/square-towers.js';
import { SETTLEMENT_COLORS } from '../tools/settlement-colors.js';
import type { SettlementDrawing, SettlementPen } from '../tools/settlement-pen.js';

/** Un monument et l'échelle à laquelle le poser. */
export interface Landmark {
  draw: SettlementDrawing;
  scale: number;
}

/** Dessine la maison numéro `index` d'une architecture. */
export type HouseDrawing = (pen: SettlementPen, x: number, y: number, index: number, scale?: number) => void;

/** Dessine un arbre ou un petit élément, son pied en (x, y) ; `index` en choisit la variante. */
export type PropDrawing = (pen: SettlementPen, x: number, y: number, index: number) => void;

/** Une architecture complète. */
export interface SettlementFamily {
  /** Laquelle des trois dispositions de maisons et de château suivre. */
  arrangement: 0 | 1 | 2;
  drawHouse: HouseDrawing;
  drawTree: PropDrawing;
  /** Petit élément du hameau, puis du village. */
  props: [PropDrawing, PropDrawing];
  /** Monument de chaque taille de lieu. */
  landmarks: { village: Landmark; town: Landmark; city: Landmark; capital: Landmark };
  /** Monuments à gauche et à droite du palais d'une capitale de plaine ; liste vide : aucun. */
  capitalSides?: Landmark[];
  drawCastle: SettlementDrawing;
  drawTower: TowerDrawing;
  wallColor: string;
  /** Clôture d'une petite ville ; absente, elle est ouverte. */
  townFence?: 'wall' | 'palisade';
  /** Terrain : butte d'herbe ou de rocher, rivière au premier plan. */
  hillColor?: string;
  isRocky?: boolean;
  hasRiver?: boolean;
  /** Enceinte vue en entier, bastions à canons, étals de marché. */
  hasRingWall?: boolean;
  hasBastions?: boolean;
  hasStalls?: boolean;
}

/** Un modèle de maison : sens, largeur, hauteur du mur, hauteur du toit et réglages. */
export type HouseModel = [HouseKind, number, number, number, HouseLook?];

/** Modèles de maisons à toit plat : largeur, hauteur et réglages. */
const FLAT_HOUSE_MODELS: [number, number, FlatHouseLook][] = [
  [14, 11, { hasDoor: true, awning: SETTLEMENT_COLORS.red }],
  [11, 14, { lit: true }],
  [15, 10, { hasDoor: true }],
  [12, 12, { hasDoor: true, awning: SETTLEMENT_COLORS.teal }],
  [10, 9, {}],
];
const FLAT_HOUSE_DEPTH = 8;

/** Monument posé à l'échelle `scale`. */
export function landmark(draw: SettlementDrawing, scale = 1): Landmark {
  return { draw, scale };
}

/** Maisons à toit en pente, prises tour à tour dans une liste de modèles. */
export function pitchedHouses(sharedLook: HouseLook, models: HouseModel[]): HouseDrawing {
  return (pen, x, y, index, scale = 1) => {
    const [kind, width, height, roofHeight, ownLook] = models[index % models.length],
      look = { ...sharedLook, ...ownLook, hasChimney: kind === 'eave' && index % 2 === 0 };
    drawHouse(pen, [kind, x, y, width * scale, height * scale, roofHeight * scale, look]);
  };
}

/** Maisons à toit plat, aux murs pris tour à tour dans `walls`. */
export function flatHouses(walls: string[]): HouseDrawing {
  return (pen, x, y, index, scale = 1) => {
    const [width, height, look] = FLAT_HOUSE_MODELS[index % FLAT_HOUSE_MODELS.length],
      wall = walls[index % walls.length];
    drawFlatHouse(pen, [x, y, width * scale, height * scale, { depth: FLAT_HOUSE_DEPTH, ...look, wall }]);
  };
}

/** Chapelle de village. */
export function chapel(look: ChurchLook = {}): SettlementDrawing {
  const size = { naveWidth: 14, naveHeight: 9, towerWidth: 8, towerHeight: 19, spireHeight: 16 };
  return (pen) => drawChurch(pen, -14, 0, { ...size, ...look });
}

/** Grande église de ville. */
export function greatChurch(look: ChurchLook = {}): SettlementDrawing {
  const size = { naveWidth: 21, naveHeight: 13, towerWidth: 11, towerHeight: 30, spireHeight: 25 };
  return (pen) => drawChurch(pen, -17, 0, { ...size, ...look });
}

/** Arbres feuillus de tailles et de verts variés. */
export const plantLeafyTree: PropDrawing = (pen, x, y, index) => {
  const color = index % 2 ? SETTLEMENT_COLORS.darkGreen : SETTLEMENT_COLORS.green;
  drawLeafyTree(pen, x, y, 4 + (index % 3) * 0.6, color);
};

/** Cyprès, avec un feuillu de temps en temps. */
export const plantCypress: PropDrawing = (pen, x, y, index) => {
  if (index % 3) drawCypress(pen, x, y, 13 + (index % 2) * 3);
  else plantLeafyTree(pen, x, y, index);
};

/** Palmiers penchés d'un côté ou de l'autre. */
export const plantPalm: PropDrawing = (pen, x, y, index) =>
  drawPalm(pen, x, y, 15 + (index % 3) * 3, index % 2 ? 4 : -4);
