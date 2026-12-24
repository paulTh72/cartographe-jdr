/**
 * style-furniture
 * Les fontaines et les étals que certains styles de carte dessinent à leur façon. Un style absent d'ici, ou une pièce
 * qu'il ne donne pas, garde le dessin commun à tous les styles.
 */
import type { StreetFurnitureType } from '../../../models/street-furniture.model.js';
import type { FurnitureScene, Placement } from '../furniture-scene.js';
import type { MarketGoods } from '../pieces/market-goods.js';
import { addCounter } from '../pieces/market-stalls.js';
import { buildCannonFountain } from './cannon-fountain.js';
import { buildRoseFountain, buildSpireFountain } from './gothic-fountains.js';
import { addSlateRoof } from './gothic-stall-roof.js';
import { buildShellFountain } from './shell-fountain.js';

type BuildFurniture = (scene: FurnitureScene) => void;

/** Ce qu'un style dessine à sa façon. */
export interface StyleFurniture {
  /** Grande fontaine d'une place, dans un cercle de rayon 19. */
  buildGrandFountain: BuildFurniture;
  /** Petite fontaine, dans un cercle de rayon 12. */
  buildSmallFountain: BuildFurniture;
  /** Toit d'un étal, posé derrière son comptoir. */
  addStallRoof?: (scene: FurnitureScene, placement: Placement) => void;
}

/** Les styles qui ont leurs propres pièces, par identifiant de style. */
export const STYLE_FURNITURE: Record<string, StyleFurniture | undefined> = {
  brigandine: {
    buildGrandFountain: buildRoseFountain,
    buildSmallFountain: buildSpireFountain,
    addStallRoof: addSlateRoof,
  },
  pirate: { buildGrandFountain: buildShellFountain, buildSmallFountain: buildCannonFountain },
};

/** Rang des modèles remplacés parmi ceux de leur type (voir `STREET_FURNITURE_MODEL_NAMES`). */
const JET_FOUNTAIN_MODEL = 1;
const COVERED_MARKET_MODEL = 0;
/** Écart entre deux étals d'un marché, et leurs marchandises. */
const STALL_SPACING = 13.2;
const MARKET_GOODS: MarketGoods[] = ['breads', 'pots', 'cheeses'];
/** Le comptoir d'un étal devant son toit : place et taille. */
const COUNTER = { y: 3.9, width: 10.8, height: 4 };
const ROOF_Y = -2.6;

/** Le dessin propre à ce style pour ce modèle de fontaine ou d'étals, s'il y en a un. */
export function styledDesignOf(styleId: string, type: StreetFurnitureType, model: number): BuildFurniture | undefined {
  const furniture = STYLE_FURNITURE[styleId];
  if (type === 'fontaine' && model === JET_FOUNTAIN_MODEL) return furniture?.buildSmallFountain;
  if (type === 'marche' && model === COVERED_MARKET_MODEL && furniture?.addStallRoof)
    return (scene) => MARKET_GOODS.forEach((goods, rank) => addStyledStall(scene, furniture, goods, rank - 1));
  return undefined;
}

/** Ajoute un étal, son comptoir puis son toit ; `column` compte les étals depuis le centre. */
export function addStyledStall(scene: FurnitureScene, furniture: StyleFurniture, goods: MarketGoods, column = 0) {
  const x = column * STALL_SPACING;
  addCounter(scene, { x, y: COUNTER.y }, COUNTER.width, COUNTER.height, goods);
  furniture.addStallRoof?.(scene, { x, y: ROOF_Y });
}
