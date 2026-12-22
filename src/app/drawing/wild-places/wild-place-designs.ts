/**
 * wild-place-designs
 * Les modèles de grottes, de mines et de campements de la carte du monde : cinq de chacun, tous dans les cinq styles.
 */
import { shipStyleFor } from '../ships/ship-tones.js';
import { SettlementPen } from '../settlements/tools/settlement-pen.js';
import type { MapStyle } from '../../models/style.model.js';
import { drawArmyCamp, drawBanditCamp, drawCaravanCamp, drawHunterCamp, drawNomadCamp } from './camps.js';
import { drawBeastDen, drawCliffCave, drawDungeonGate, drawSkullCave, drawWaterfallCave } from './caves.js';
import { drawAditMine, drawDwarvenMine, drawQuarryMine, drawShaftMine, drawWaterWheelMine } from './mines.js';
import { type WildPlaceLook, wildPlaceLookOf } from './wild-place-looks.js';

/** Lieux dessinés ici. Ces clés sont enregistrées dans les cartes. */
export type WildPlaceType = 'grotte' | 'mine' | 'camp';

/** Un modèle : son nom et son dessin, le pied posé en (0, 0). */
export interface WildPlaceDesign {
  name: string;
  draw: (pen: SettlementPen, look: WildPlaceLook) => void;
}

/** Les modèles de chaque lieu ; leur ordre ne change pas. */
export const WILD_PLACE_DESIGNS: Record<WildPlaceType, WildPlaceDesign[]> = {
  grotte: [
    { name: 'Falaise', draw: drawCliffCave },
    { name: 'Rocher du crâne', draw: drawSkullCave },
    { name: 'Porte de donjon', draw: drawDungeonGate },
    { name: 'Tanière', draw: drawBeastDen },
    { name: 'Cascade', draw: drawWaterfallCave },
  ],
  mine: [
    { name: 'Galerie boisée', draw: drawAditMine },
    { name: 'Chevalement', draw: drawShaftMine },
    { name: 'Porte naine', draw: drawDwarvenMine },
    { name: 'Carrière', draw: drawQuarryMine },
    { name: 'Roue à eau', draw: drawWaterWheelMine },
  ],
  camp: [
    { name: 'Camp d’armée', draw: drawArmyCamp },
    { name: 'Caravane', draw: drawCaravanCamp },
    { name: 'Chasseurs', draw: drawHunterCamp },
    { name: 'Nomades', draw: drawNomadCamp },
    { name: 'Brigands', draw: drawBanditCamp },
  ],
};

/** Départ de la suite de nombres fixe de chaque lieu : un modèle garde toujours les mêmes détails. */
const SEEDS: Record<WildPlaceType, number> = { grotte: 210, mine: 230, camp: 250 };

/** Dessine un modèle dans le style donné, autour de (0, 0). */
export function drawWildPlace(
  context: CanvasRenderingContext2D,
  style: MapStyle,
  type: WildPlaceType,
  designIndex: number,
) {
  const pen = new SettlementPen(context, shipStyleFor(style), SEEDS[type] + designIndex);
  WILD_PLACE_DESIGNS[type][designIndex].draw(pen, wildPlaceLookOf(style.id));
  pen.drawParts();
}
