/**
 * wild-place-designs
 * Le dessin de chaque modèle de grotte, de mine et de campement ; leurs noms sont dans `models/wild-place.model.ts`.
 */
import type { MapStyle } from '../../models/style.model.js';
import type { WildPlaceType } from '../../models/wild-place.model.js';
import { SettlementPen } from '../settlements/tools/settlement-pen.js';
import { shipStyleFor } from '../ships/ship-tones.js';
import { drawArmyCamp, drawBanditCamp, drawCaravanCamp, drawHunterCamp, drawNomadCamp } from './camps.js';
import { drawBeastDen, drawCliffCave, drawDungeonGate, drawSkullCave, drawWaterfallCave } from './caves.js';
import { drawAditMine, drawDwarvenMine, drawQuarryMine, drawShaftMine, drawWaterWheelMine } from './mines.js';
import { type WildPlaceLook, wildPlaceLookOf } from './wild-place-looks.js';

/** Le dessin d'un modèle, son pied posé en (0, 0). */
type WildPlaceDrawing = (pen: SettlementPen, look: WildPlaceLook) => void;

/** Les dessins de chaque lieu, dans l'ordre des noms de modèles. */
const DRAWINGS: Record<WildPlaceType, WildPlaceDrawing[]> = {
  grotte: [drawCliffCave, drawSkullCave, drawDungeonGate, drawBeastDen, drawWaterfallCave],
  mine: [drawAditMine, drawShaftMine, drawDwarvenMine, drawQuarryMine, drawWaterWheelMine],
  camp: [drawArmyCamp, drawCaravanCamp, drawHunterCamp, drawNomadCamp, drawBanditCamp],
};

/** Départ de la suite de nombres fixe de chaque lieu : un modèle garde les détails validés sur les planches. */
const SEEDS: Record<WildPlaceType, number> = { grotte: 210, mine: 230, camp: 250 };

/** Dessine un modèle dans le style donné, autour de (0, 0). */
export function drawWildPlace(context: CanvasRenderingContext2D, style: MapStyle, type: WildPlaceType, model: number) {
  const pen = new SettlementPen(context, shipStyleFor(style), SEEDS[type] + model);
  DRAWINGS[type][model](pen, wildPlaceLookOf(style.id));
  pen.drawParts();
}
