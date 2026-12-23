/**
 * sea-peril-designs
 * Le dessin de chaque modèle d'épave, de tourbillon, de serpent de mer et de créature des abysses ; leurs noms
 * sont dans `models/sea-peril.model.ts`.
 */
import type { SeaPerilType } from '../../models/sea-peril.model.js';
import type { MapStyle } from '../../models/style.model.js';
import { SettlementPen } from '../settlements/tools/settlement-pen.js';
import { shipStyleFor } from '../ships/ship-tones.js';
import { drawGiantAngler, drawKrakenHead, drawShipCrusher, drawTentacleForest } from './abyss-creatures.js';
import { drawCoiledSerpent, drawHydra, drawRearingSerpent, drawRockSerpent } from './serpents.js';
import { drawCharybdis, drawHungryWhirlpool, drawMaelstrom, drawWaterspout } from './whirlpools.js';
import { drawBrokenShip, drawSinkingBow, drawStrandedCarcass, drawSunkenMasts } from './wrecks.js';

/** Les dessins, la ligne d'eau à y = 0, dans l'ordre des noms de modèles. */
const DRAWINGS: Record<SeaPerilType, ((pen: SettlementPen) => void)[]> = {
  epave: [drawSinkingBow, drawStrandedCarcass, drawSunkenMasts, drawBrokenShip],
  tourbillon: [drawMaelstrom, drawHungryWhirlpool, drawCharybdis, drawWaterspout],
  serpent: [drawCoiledSerpent, drawRearingSerpent, drawHydra, drawRockSerpent],
  tentacules: [drawTentacleForest, drawShipCrusher, drawKrakenHead, drawGiantAngler],
};

/** Départ de la suite de nombres fixe de chaque type : un modèle garde les détails validés sur les planches. */
const SEEDS: Record<SeaPerilType, number> = { epave: 310, tourbillon: 330, serpent: 350, tentacules: 370 };

/** Dessine un modèle dans le style donné, sa ligne d'eau en (0, 0). */
export function drawSeaPeril(context: CanvasRenderingContext2D, style: MapStyle, type: SeaPerilType, model: number) {
  DRAWINGS[type][model](new SettlementPen(context, shipStyleFor(style), SEEDS[type] + model));
}
