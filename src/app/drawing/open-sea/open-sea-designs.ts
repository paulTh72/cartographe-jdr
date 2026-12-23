/**
 * open-sea-designs
 * Le dessin de chaque modèle des glaces et du grand large ; leurs noms sont dans `models/open-sea.model.ts`.
 */
import type { OpenSeaType } from '../../models/open-sea.model.js';
import type { MapStyle } from '../../models/style.model.js';
import { SettlementPen } from '../settlements/tools/settlement-pen.js';
import { shipStyleFor, type ShipStyle } from '../ships/ship-tones.js';
import { drawBrashIce, drawBrokenFloe, drawDriftingFloes, drawIceTrail } from './drift-ice.js';
import { drawFishBall, drawFlyingFish, drawGullHunt, drawSwiftSchool } from './fish.js';
import { drawArchIceberg, drawPeakIceberg, drawTableIceberg, drawWreckIceberg } from './icebergs.js';
import { drawGiantKelp, drawRibbonKelp, drawWeedRaft, drawWeedyRock } from './kelp.js';
import { drawLostShip, drawMistSheets, drawMistWall, drawMistyReef } from './mist-banks.js';
import { drawBreathingHole, drawSealAndPup, drawSealColony, drawWalruses } from './seal-scenes.js';
import { drawBlackSmokers, drawBoilingSea, drawEmergingCrater, drawSeaEruption } from './undersea-volcanoes.js';

/** Le dessin d'un modèle, sa ligne d'eau posée en (0, 0). */
type OpenSeaDrawing = (pen: SettlementPen) => void;

/** Les dessins, dans l'ordre des noms de modèles. */
const DRAWINGS: Record<OpenSeaType, OpenSeaDrawing[]> = {
  iceberg: [drawPeakIceberg, drawTableIceberg, drawArchIceberg, drawWreckIceberg],
  glacons: [drawDriftingFloes, drawBrashIce, drawBrokenFloe, drawIceTrail],
  phoques: [drawSealAndPup, drawSealColony, drawWalruses, drawBreathingHole],
  poissons: [drawSwiftSchool, drawFlyingFish, drawFishBall, drawGullHunt],
  varech: [drawRibbonKelp, drawGiantKelp, drawWeedRaft, drawWeedyRock],
  fumerolle: [drawEmergingCrater, drawBlackSmokers, drawSeaEruption, drawBoilingSea],
  brume: [drawMistSheets, drawMistWall, drawLostShip, drawMistyReef],
};

/** Départ de la suite de nombres fixe : un modèle garde les détails validés sur les planches. */
const FIRST_SEED = 410;
const SEEDS_PER_TYPE = 10;

/** Les dessins de glace et de brume ont l'ombre et l'encre bleues, dans les styles en couleurs. */
const COLD_TYPES: OpenSeaType[] = ['iceberg', 'glacons', 'phoques', 'brume'];
const COLD_INK = '#24414f';
const COLD_SHADE = [38, 88, 116];

/** Plume de la glace et de la brume : encre, ombre et lumière bleutées. */
class ColdPen extends SettlementPen {
  constructor(context: CanvasRenderingContext2D, style: ShipStyle, seed: number) {
    super(context, { ...style, ink: COLD_INK, shade: COLD_SHADE }, seed);
  }

  /** Voile clair d'un blanc froid, au lieu du crème des autres dessins. */
  light(alpha: number): string {
    return `rgba(250,254,255,${alpha})`;
  }
}

/** Dessine un modèle dans le style donné, autour de (0, 0). */
export function drawOpenSea(context: CanvasRenderingContext2D, style: MapStyle, type: OpenSeaType, model: number) {
  const seed = FIRST_SEED + Object.keys(DRAWINGS).indexOf(type) * SEEDS_PER_TYPE + model,
    penStyle = shipStyleFor(style),
    isCold = COLD_TYPES.includes(type) && (penStyle.mode === 'wash' || penStyle.mode === 'paint');
  DRAWINGS[type][model](new (isCold ? ColdPen : SettlementPen)(context, penStyle, seed));
}
