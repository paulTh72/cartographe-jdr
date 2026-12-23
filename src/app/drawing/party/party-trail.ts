/**
 * party-trail
 * Le chemin parcouru par le groupe : cinq aspects, chacun avec sa marque répétée et son signe d'étape.
 */
import { STYLES } from '../../models/style.model.js';
import type { PartyTrail } from '../../models/party.model.js';
import { QuayCourse } from '../quays/quay-course.js';
import type { Point } from '../sea-waves/wave-brush.js';
import { SettlementPen } from '../settlements/tools/settlement-pen.js';
import { shipStyleFor } from '../ships/ship-tones.js';
import { drawCairnHalt, drawCampfireHalt, drawCrossHalt, drawPinHalt, drawTentHalt } from './trail-halts.js';
import {
  drawFootprints,
  drawHoofprints,
  drawPebbles,
  drawPenDashes,
  drawStitches,
  type TrailDrawing,
} from './trail-marks.js';
import { trailTones } from './trail-tones.js';

/** Départ de la suite de nombres fixes : il garde les détails validés sur la planche. */
const TRAIL_SEED = 3;

/** Sous ce zoom, les marques gardent leur taille à l'écran : plus petites, on ne les reconnaît plus. */
const FULL_SIZE_ZOOM = 1;

/** Agrandissement des marques sur la carte à l'écran ; `zoom` : pixels par unité de carte. */
export const partyTrailGrowth = (zoom: number): number => Math.max(1, FULL_SIZE_ZOOM / zoom);

/** Les marques d'un aspect, puis son signe d'étape. */
interface TrailDesign {
  drawMarks: (drawing: TrailDrawing) => void;
  drawHalt: (drawing: TrailDrawing, place: Point) => void;
}

const TRAIL_DESIGNS: Record<PartyTrail, TrailDesign> = {
  pas: { drawMarks: drawFootprints, drawHalt: drawCampfireHalt },
  tirets: { drawMarks: drawPenDashes, drawHalt: drawCrossHalt },
  sabots: { drawMarks: drawHoofprints, drawHalt: drawTentHalt },
  fil: { drawMarks: drawStitches, drawHalt: drawPinHalt },
  cailloux: { drawMarks: drawPebbles, drawHalt: drawCairnHalt },
};

/** Un chemin à dessiner : tous ses points, ceux qui portent un signe d'étape, son aspect et le style de la carte. */
interface DrawnTrail {
  course: number[][];
  halts: number[][];
  trail: PartyTrail;
  styleId: string;
  /** Agrandissement des marques et des signes ; le tracé, lui, ne change pas. */
  growth?: number;
}

/** Dessine un chemin, puis le signe de chaque étape. */
export function drawPartyTrail(c: CanvasRenderingContext2D, { course, halts, trail, styleId, growth = 1 }: DrawnTrail) {
  if (course.length < 2) return;
  const shrink = ([x, y]: number[]): Point => [x / growth, y / growth];
  const drawing: TrailDrawing = {
    c,
    course: new QuayCourse(course.map(shrink)),
    tones: trailTones(styleId),
    pen: new SettlementPen(c, shipStyleFor(STYLES[styleId] ?? STYLES.aquarelle), TRAIL_SEED),
    halts: halts.map(shrink),
  };
  // un trajet dont tous les points se confondent n'a pas de direction
  if (!drawing.course.length) return;
  const { drawMarks, drawHalt } = TRAIL_DESIGNS[trail];
  c.save();
  c.scale(growth, growth);
  drawMarks(drawing);
  for (const halt of drawing.halts) drawHalt(drawing, halt);
  c.restore();
}
