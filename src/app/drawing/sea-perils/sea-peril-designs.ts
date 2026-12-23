/**
 * sea-peril-designs
 * Le dessin de chaque modèle d'épave, de tourbillon, de serpent de mer et de créature des abysses, avec son nom.
 */
import type { MapStyle } from '../../models/style.model.js';
import { SettlementPen } from '../settlements/tools/settlement-pen.js';
import { shipStyleFor } from '../ships/ship-tones.js';
import { drawGiantAngler, drawKrakenHead, drawShipCrusher, drawTentacleForest } from './abyss-creatures.js';
import { drawCoiledSerpent, drawHydra, drawRearingSerpent, drawRockSerpent } from './serpents.js';
import { drawCharybdis, drawHungryWhirlpool, drawMaelstrom, drawWaterspout } from './whirlpools.js';
import { drawBrokenShip, drawSinkingBow, drawStrandedCarcass, drawSunkenMasts } from './wrecks.js';

/** Types de ces dangers, valeurs enregistrées dans les cartes. */
export type SeaPerilType = 'epave' | 'tourbillon' | 'serpent' | 'tentacules';

/** Un modèle : son nom et son dessin, la ligne d'eau à y = 0. */
interface SeaPerilDesign {
  name: string;
  draw: (pen: SettlementPen) => void;
}

export const SEA_PERIL_DESIGNS: Record<SeaPerilType, SeaPerilDesign[]> = {
  epave: [
    { name: 'Proue dressée', draw: drawSinkingBow },
    { name: 'Carcasse échouée', draw: drawStrandedCarcass },
    { name: 'Mâts engloutis', draw: drawSunkenMasts },
    { name: 'Navire brisé', draw: drawBrokenShip },
  ],
  tourbillon: [
    { name: 'Grand gouffre', draw: drawMaelstrom },
    { name: 'Avaleur de navires', draw: drawHungryWhirlpool },
    { name: 'Gueule de Charybde', draw: drawCharybdis },
    { name: 'Trombe marine', draw: drawWaterspout },
  ],
  serpent: [
    { name: 'Anneaux', draw: drawCoiledSerpent },
    { name: 'Cou dressé', draw: drawRearingSerpent },
    { name: 'Hydre', draw: drawHydra },
    { name: 'Gardien du rocher', draw: drawRockSerpent },
  ],
  tentacules: [
    { name: 'Tentacules', draw: drawTentacleForest },
    { name: 'Broyeur de navires', draw: drawShipCrusher },
    { name: 'Tête de kraken', draw: drawKrakenHead },
    { name: 'Baudroie géante', draw: drawGiantAngler },
  ],
};

/** Départ de la suite de nombres fixe de chaque type : un modèle garde les détails validés sur les planches. */
const SEEDS: Record<SeaPerilType, number> = { epave: 310, tourbillon: 330, serpent: 350, tentacules: 370 };

/** Dessine un modèle dans le style donné, sa ligne d'eau en (0, 0). */
export function drawSeaPeril(context: CanvasRenderingContext2D, style: MapStyle, type: SeaPerilType, model: number) {
  SEA_PERIL_DESIGNS[type][model].draw(new SettlementPen(context, shipStyleFor(style), SEEDS[type] + model));
}
