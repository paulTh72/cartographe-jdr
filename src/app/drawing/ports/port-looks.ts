/**
 * port-looks
 * Les matières d'un port dans chaque style de carte : murs, toits, quai, tour de guet et arbre.
 */
import type { HouseLook } from '../settlements/buildings/houses.js';
import { drawLeafyTree, drawPalm } from '../settlements/buildings/greenery.js';
import { SETTLEMENT_COLORS } from '../settlements/tools/settlement-colors.js';
import type { SettlementPen } from '../settlements/tools/settlement-pen.js';

/** Forme de la tour de la capitainerie. */
type PortTowerKind = 'lantern' | 'domed' | 'crenel' | 'lookout';

/** Les matières d'un port. */
export interface PortLook {
  /** Maison principale ; les autres bâtiments prennent `secondRoof`. */
  house: HouseLook;
  secondRoof: string;
  quay: string;
  /** Quai de pieux et de planches, au lieu de pierre. */
  isTimberQuay?: boolean;
  flag: string;
  tower: PortTowerKind;
  towerWall: string;
  towerRoof: string;
  drawTree: (pen: SettlementPen, x: number, y: number) => void;
}

const { plaster, cream, stone, darkStone, hutWall, sand, ivory, rock, paleGold } = SETTLEMENT_COLORS,
  { red, darkRed, brown, slate, darkSlate, teal, blue, gold, thatch, darkWood, blackFlag } = SETTLEMENT_COLORS;
const TREE_RADIUS = 6.4;
const PALM_HEIGHT = 21.8;
const PALM_LEAN = -4;

const drawPortTree = (pen: SettlementPen, x: number, y: number) => drawLeafyTree(pen, x, y, TREE_RADIUS);
const drawPortPalm = (pen: SettlementPen, x: number, y: number) => drawPalm(pen, x, y, PALM_HEIGHT, PALM_LEAN);

const WATERCOLOR_LOOK: PortLook = {
  house: { wall: plaster, roof: red, roofing: 'tile', timber: true },
  secondRoof: brown,
  quay: stone,
  flag: blue,
  tower: 'lantern',
  towerWall: cream,
  towerRoof: slate,
  drawTree: drawPortTree,
};

const LOOKS_BY_STYLE: Record<string, PortLook> = {
  aquarelle: WATERCOLOR_LOOK,
  brigandine: {
    house: { wall: cream, roof: darkSlate, roofing: 'tile', stepped: true },
    secondRoof: slate,
    quay: stone,
    flag: darkWood,
    tower: 'crenel',
    towerWall: stone,
    towerRoof: darkSlate,
    drawTree: drawPortTree,
  },
  dnd_encre: {
    house: { wall: hutWall, roof: darkRed, roofing: 'plank', timber: true },
    secondRoof: brown,
    quay: darkStone,
    flag: red,
    tower: 'lantern',
    towerWall: stone,
    towerRoof: darkRed,
    drawTree: drawPortTree,
  },
  dnd_atlas: {
    house: { wall: sand, roof: teal, roofing: 'tile', arched: true },
    secondRoof: blue,
    quay: paleGold,
    flag: gold,
    tower: 'domed',
    towerWall: ivory,
    towerRoof: gold,
    drawTree: drawPortPalm,
  },
  pirate: {
    house: { wall: hutWall, roof: thatch, roofing: 'thatch' },
    secondRoof: brown,
    quay: rock,
    isTimberQuay: true,
    flag: blackFlag,
    tower: 'lookout',
    towerWall: hutWall,
    towerRoof: thatch,
    drawTree: drawPortPalm,
  },
};

/** Les matières d'un port dans le style `styleId`. */
export function portLookOf(styleId: string): PortLook {
  return LOOKS_BY_STYLE[styleId] || WATERCOLOR_LOOK;
}
