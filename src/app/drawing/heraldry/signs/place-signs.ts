/**
 * place-signs
 * Le signe de chaque lieu, posé sur son blason tant qu'aucun emblème n'est choisi : maisons, château, ancre, tente…
 */
import { drawSkull } from '../emblems/pirate-emblems.js';
import { drawCrossedSwords, drawTower } from '../emblems/war-emblems.js';
import { type HeraldryBrush } from '../tools/heraldry-brush.js';
import { BONE, GOLD } from '../tools/heraldry-colors.js';
import { drawHarborSign, drawLighthouseSign } from './coast-signs.js';
import { drawCastleSign, drawGatehouseSign, drawTempleSign, drawTownSign } from './fortress-signs.js';
import { drawHamletSign, drawVillageSign } from './house-signs.js';
import { drawCampSign, drawCaveSign, drawMineSign, drawRuinSign } from './wild-signs.js';

/** Dessine le signe d'un lieu, aux couleurs des murs et des toits du style. */
type DrawPlaceSign = (brush: HeraldryBrush, wallColor: string, roofColor: string) => void;

const WALL = '#f1ead8';
/** Couleur des toits : elle se détache des champs de chaque style. */
const ROOF_COLORS: Record<string, string> = {
  aquarelle: '#b9543a',
  brigandine: '#7d7b78',
  dnd_encre: '#a89a86',
  dnd_atlas: GOLD,
  pirate: '#b08a5a',
};

const PLACE_SIGNS: Record<string, DrawPlaceSign> = {
  hameau: drawHamletSign,
  village: drawVillageSign,
  bourg: drawTownSign,
  ville: drawTownSign,
  grandeville: drawTownSign,
  capitale: drawCastleSign,
  chateau: drawCastleSign,
  tour: (brush, wallColor) => drawTower(brush, wallColor),
  poste: drawGatehouseSign,
  temple: drawTempleSign,
  ruine: drawRuinSign,
  grotte: drawCaveSign,
  mine: drawMineSign,
  camp: drawCampSign,
  bataille: (brush) => drawCrossedSwords(brush, GOLD),
  repere: (brush) => drawSkull(brush, BONE),
  port: drawHarborSign,
  phare: drawLighthouseSign,
};

/** Vrai si ce type de lieu a un blason. */
export function hasCoatOfArms(placeType: string): boolean {
  return placeType in PLACE_SIGNS;
}

/** Dessine le signe d'un type de lieu. */
export function drawPlaceSign(brush: HeraldryBrush, placeType: string, styleId: string) {
  PLACE_SIGNS[placeType](brush, WALL, ROOF_COLORS[styleId]);
}
