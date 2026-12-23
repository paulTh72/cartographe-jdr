/**
 * seamark-designs
 * Le dessin de chaque modèle de balise, de bouée et d'arche rocheuse ; leurs noms sont dans `models/seamark.model.ts`.
 */
import type { MapStyle } from '../../models/style.model.js';
import type { SeamarkType } from '../../models/seamark.model.js';
import { SettlementPen } from '../settlements/tools/settlement-pen.js';
import { shipStyleFor } from '../ships/ship-tones.js';
import { type WildPlaceLook, wildPlaceLookOf } from '../wild-places/wild-place-looks.js';
import {
  drawBrokenArch,
  drawCliffAndNeedle,
  drawDoubleArch,
  drawElephantRock,
  drawGreatArch,
  drawRuneArch,
} from './arches.js';
import {
  drawBarrelBuoy,
  drawBellBuoy,
  drawChannelPoles,
  drawFireTurret,
  drawLanternBeacon,
  drawSkullMast,
} from './buoys.js';

/** Le dessin d'un modèle, sa ligne d'eau posée en (0, 0). */
type SeamarkDrawing = (pen: SettlementPen, look: WildPlaceLook) => void;

/** Les dessins, dans l'ordre des noms de modèles. */
const DRAWINGS: Record<SeamarkType, SeamarkDrawing[]> = {
  bouee: [drawBellBuoy, drawBarrelBuoy, drawLanternBeacon, drawChannelPoles, drawFireTurret, drawSkullMast],
  arche: [drawGreatArch, drawCliffAndNeedle, drawDoubleArch, drawBrokenArch, drawRuneArch, drawElephantRock],
};

/** Départ de la suite de nombres fixe : un modèle garde les détails validés sur les planches. */
const SEEDS: Record<SeamarkType, number> = { bouee: 310, arche: 330 };

/** Dessine un modèle dans le style donné, autour de (0, 0). */
export function drawSeamark(context: CanvasRenderingContext2D, style: MapStyle, type: SeamarkType, model: number) {
  const pen = new SettlementPen(context, shipStyleFor(style), SEEDS[type] + model);
  DRAWINGS[type][model](pen, wildPlaceLookOf(style.id));
}
