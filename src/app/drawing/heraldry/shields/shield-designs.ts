/**
 * shield-designs
 * Les quatre écus de chaque style de carte. Le dernier est celui des capitales : il porte alors la coiffe du style
 * (couronne royale, couronne murale, casque à cornes, diadème ailé, tricorne).
 */
import { type HeraldryBrush } from '../tools/heraldry-brush.js';
import { drawKiteShield, drawRivetedShield, drawRoundIronShield, drawSiegeShield } from './brigandine-shields.js';
import { drawLongShield, drawNorthernRoundShield, drawRuneStone, drawStretchedHide } from './ink-shields.js';
import { drawCrystalShield, drawGoldenCartouche, drawSunShield, drawWingedShield } from './painted-shields.js';
import { drawBarrelLid, drawPatchedSail, drawShipWheelShield, drawTurtleShell } from './pirate-shields.js';
import { type PlaceSign } from './shield-parts.js';
import { drawJoustingShield, drawLaurelShield, drawMottoShield, drawPointedShield } from './watercolor-shields.js';

/** Dessine un écu à la teinture du royaume, et y pose le signe du lieu ou son emblème. */
export type DrawShield = (brush: HeraldryBrush, dye: string, placeSign: PlaceSign, isCapital: boolean) => void;

const SHIELD_DESIGNS: Record<string, DrawShield[]> = {
  aquarelle: [drawMottoShield, drawPointedShield, drawJoustingShield, drawLaurelShield],
  brigandine: [drawRivetedShield, drawKiteShield, drawSiegeShield, drawRoundIronShield],
  dnd_encre: [drawNorthernRoundShield, drawRuneStone, drawLongShield, drawStretchedHide],
  dnd_atlas: [drawWingedShield, drawSunShield, drawGoldenCartouche, drawCrystalShield],
  pirate: [drawShipWheelShield, drawBarrelLid, drawPatchedSail, drawTurtleShell],
};

/** Les quatre écus d'un style. */
export function shieldDesignsOf(styleId: string): DrawShield[] {
  return SHIELD_DESIGNS[styleId] ?? SHIELD_DESIGNS.aquarelle;
}
