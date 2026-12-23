/**
 * ancient-place-designs
 * Le dessin de chaque modèle de temple et de ruines ; leurs noms sont dans `models/ancient-place.model.ts`.
 */
import type { AncientPlaceType } from '../../models/ancient-place.model.js';
import type { MapStyle } from '../../models/style.model.js';
import { SettlementPen } from '../settlements/tools/settlement-pen.js';
import { shipStyleFor } from '../ships/ship-tones.js';
import { type AncientPlaceLook, ancientPlaceLookOf } from './ancient-place-looks.js';
import {
  drawBreachedKeep,
  drawBrokenAqueduct,
  drawBrokenColumns,
  drawBuriedColossus,
  drawRuinedAbbey,
} from './ruins.js';
import { drawColumnTemple } from './column-temple.js';
import { drawGreatIdol, drawPagoda, drawRotunda, drawStepPyramid } from './temples.js';

/** Le dessin d'un modèle, son pied posé en (0, 0). */
type AncientPlaceDrawing = (pen: SettlementPen, look: AncientPlaceLook) => void;

/** Les dessins de chaque lieu, dans l'ordre des noms de modèles. */
const DRAWINGS: Record<AncientPlaceType, AncientPlaceDrawing[]> = {
  temple: [drawColumnTemple, drawRotunda, drawStepPyramid, drawPagoda, drawGreatIdol],
  ruine: [drawBreachedKeep, drawBrokenColumns, drawRuinedAbbey, drawBrokenAqueduct, drawBuriedColossus],
};

/** Départ de la suite de nombres fixe de chaque lieu : un modèle garde les détails validés sur les planches. */
const SEEDS: Record<AncientPlaceType, number> = { temple: 310, ruine: 330 };

/** Dessine un modèle dans le style donné, autour de (0, 0). */
export function drawAncientPlace(
  context: CanvasRenderingContext2D,
  style: MapStyle,
  type: AncientPlaceType,
  model: number,
) {
  const pen = new SettlementPen(context, shipStyleFor(style), SEEDS[type] + model);
  DRAWINGS[type][model](pen, ancientPlaceLookOf(style.id));
}
