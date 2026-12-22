/**
 * settlement-designs
 * Les architectures proposées par chaque style de carte, dans l'ordre du bouton « Aspect », et celle que porte un lieu.
 * Un lieu qui n'a pas d'architecture choisie en tire une avec son propre hasard, toujours la même.
 */
import type { MapItem } from '../../models/map.model.js';
import { standsNearWater } from './near-water.js';
import { BRIGANDINE_CITIES } from './cities/brigandine-cities.js';
import { INK_CITIES } from './cities/ink-cities.js';
import { PAINTED_CITIES } from './cities/painted-cities.js';
import { PIRATE_CITIES } from './cities/pirate-cities.js';
import { WATERCOLOR_CITIES } from './cities/watercolor-cities.js';
import { BRIGANDINE_FAMILIES } from './families/brigandine-families.js';
import { INK_FAMILIES } from './families/ink-families.js';
import { PAINTED_FAMILIES } from './families/painted-families.js';
import { PIRATE_FAMILIES } from './families/pirate-families.js';
import type { SettlementFamily } from './families/settlement-family.js';
import { WATERCOLOR_FAMILIES } from './families/watercolor-families.js';
import { drawCastleSite, drawHamlet, drawTowerSite, drawVillage } from './layouts/small-layouts.js';
import {
  drawStiltCapital,
  drawStiltCastle,
  drawStiltHamlet,
  drawStiltLargeTown,
  drawStiltSmallTown,
  drawStiltTower,
  drawStiltVillage,
} from './layouts/stilt-layouts.js';
import {
  drawTerraceCapital,
  drawTerraceHamlet,
  drawTerraceLargeTown,
  drawTerraceSmallTown,
  drawTerraceVillage,
} from './layouts/terrace-layouts.js';
import { drawCapital, drawLargeTown, drawSmallTown } from './layouts/town-layouts.js';
import type { SettlementDrawing, SettlementPen } from './tools/settlement-pen.js';

/** Lieux dessinés ici : les six lieux habités, le château et la tour. Ces clés sont enregistrées dans les cartes. */
export type SettlementType = 'hameau' | 'village' | 'bourg' | 'ville' | 'grandeville' | 'capitale' | 'chateau' | 'tour';

/** Une architecture : le dessin de chaque lieu. */
export interface SettlementDesign {
  drawings: Record<SettlementType, SettlementDrawing>;
  /** Architecture bâtie sur l'eau : elle n'est tirée au hasard qu'au bord de l'eau, mais peut se choisir partout. */
  needsWater?: boolean;
}

/** Toutes les mises en page communes, avec les bâtiments d'une architecture. */
function designOf(family: SettlementFamily, ville: SettlementDrawing): SettlementDesign {
  const withFamily = (draw: (pen: SettlementPen, family: SettlementFamily) => void) => (pen: SettlementPen) =>
    draw(pen, family);
  return {
    drawings: {
      hameau: withFamily(drawHamlet),
      village: withFamily(drawVillage),
      bourg: withFamily(drawSmallTown),
      ville,
      grandeville: withFamily(drawLargeTown),
      capitale: withFamily(drawCapital),
      chateau: withFamily(drawCastleSite),
      tour: withFamily(drawTowerSite),
    },
  };
}

const TERRACE_DESIGN: SettlementDesign = {
  drawings: {
    ...designOf(PAINTED_FAMILIES.terraces, PAINTED_CITIES.terraces).drawings,
    hameau: drawTerraceHamlet,
    village: drawTerraceVillage,
    bourg: drawTerraceSmallTown,
    grandeville: drawTerraceLargeTown,
    capitale: drawTerraceCapital,
  },
};

const STILT_DESIGN: SettlementDesign = {
  needsWater: true,
  drawings: {
    hameau: drawStiltHamlet,
    village: drawStiltVillage,
    bourg: drawStiltSmallTown,
    ville: PIRATE_CITIES.stilts,
    grandeville: drawStiltLargeTown,
    capitale: drawStiltCapital,
    chateau: drawStiltCastle,
    tour: drawStiltTower,
  },
};

const WATERCOLOR_DESIGNS = WATERCOLOR_FAMILIES.map((family, i) => designOf(family, WATERCOLOR_CITIES[i]));

/** Les architectures de chaque style ; un style absent de la table prend celles de l'aquarelle. */
const DESIGNS_BY_STYLE: Record<string, SettlementDesign[]> = {
  aquarelle: WATERCOLOR_DESIGNS,
  brigandine: BRIGANDINE_FAMILIES.map((family, i) => designOf(family, BRIGANDINE_CITIES[i])),
  dnd_encre: INK_FAMILIES.map((family, i) => designOf(family, INK_CITIES[i])),
  dnd_atlas: [
    designOf(PAINTED_FAMILIES.whiteCity, PAINTED_CITIES.whiteCity),
    designOf(PAINTED_FAMILIES.domes, PAINTED_CITIES.domes),
    TERRACE_DESIGN,
    designOf(PAINTED_FAMILIES.desert, PAINTED_CITIES.desert),
  ],
  pirate: [
    designOf(PIRATE_FAMILIES.colonial, PIRATE_CITIES.colonial),
    STILT_DESIGN,
    designOf(PIRATE_FAMILIES.bastions, PIRATE_CITIES.bastions),
  ],
};

/** Part du hasard d'un lieu utilisée quand il n'en a pas (vignettes sans tirage). */
const DEFAULT_CHANCE = 0;

/** Les architectures du style `styleId`. */
export function settlementDesignsOf(styleId: string | undefined): SettlementDesign[] {
  return DESIGNS_BY_STYLE[styleId || 'aquarelle'] || WATERCOLOR_DESIGNS;
}

/** Numéro de l'architecture d'un lieu : celle qu'on a choisie, sinon celle que tire son hasard. */
export function settlementDesignIndex(item: Partial<MapItem>, styleId: string | undefined): number {
  const designs = settlementDesignsOf(styleId);
  if (item.settlementDesign !== undefined) return item.settlementDesign % designs.length;
  const fitting = designs.map((_, i) => i).filter((i) => !designs[i].needsWater || standsNearWater(item));
  return fitting[Math.floor((item.v ?? DEFAULT_CHANCE) * fitting.length) % fitting.length];
}

/** Numéro de l'architecture suivante du style, en revenant à la première après la dernière. */
export function nextSettlementDesign(item: Partial<MapItem>, styleId: string | undefined): number {
  return (settlementDesignIndex(item, styleId) + 1) % settlementDesignsOf(styleId).length;
}
