/**
 * reef-designs
 * Le dessin de chaque modèle de récif ; leurs noms sont dans `models/reef.model.ts`.
 */
import type { ReefType } from '../../models/reef.model.js';
import type { MapStyle } from '../../models/style.model.js';
import { SettlementPen } from '../settlements/tools/settlement-pen.js';
import { shipStyleFor } from '../ships/ship-tones.js';
import { drawAtoll } from './atoll.js';
import { drawBasaltColumns } from './basalt-reef.js';
import { drawBarrierReef, drawCoralGarden } from './coral-reefs.js';
import { type ReefTones, reefTonesOf } from './reef-tones.js';
import { drawBlackTeeth, drawPiercedArch } from './rocky-reefs.js';
import { drawTidalFlats } from './tidal-flats.js';
import { drawWreckReef } from './wreck-reef.js';

/** Un modèle : son dessin, et le départ de sa suite de nombres fixe, qui garde les détails validés sur la planche. */
interface ReefDesign {
  draw: (pen: SettlementPen, tones: ReefTones) => void;
  seed: number;
}

/** Les dessins, dans l'ordre des noms de modèles. */
const DESIGNS: Record<ReefType, ReefDesign[]> = {
  corail: [
    { draw: drawCoralGarden, seed: 310 },
    { draw: drawBarrierReef, seed: 313 },
    { draw: drawAtoll, seed: 311 },
  ],
  ecueil: [
    { draw: drawBlackTeeth, seed: 312 },
    { draw: drawBasaltColumns, seed: 314 },
    { draw: drawPiercedArch, seed: 315 },
    { draw: drawTidalFlats, seed: 316 },
    { draw: drawWreckReef, seed: 317 },
  ],
};

/** Dessine un modèle dans le style donné, autour de (0, 0). */
export function drawReef(context: CanvasRenderingContext2D, style: MapStyle, type: ReefType, model: number) {
  const { draw, seed } = DESIGNS[type][model];
  draw(new SettlementPen(context, shipStyleFor(style), seed), reefTonesOf(style));
}
