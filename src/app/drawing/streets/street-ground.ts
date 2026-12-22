/**
 * street-ground
 * Le sol des rues : bas-côtés de terre usée, bandes aux bords irréguliers, ornières, gravier et touffes d'herbe.
 */
import { bladeColors } from '../footpaths/footpath-details.js';
import { fadeColor, shadeColor } from '../plazas/plaza-colors.js';
import type { QuayStrip } from '../quays/quay-strip.js';
import type { Point } from '../sea-waves/wave-brush.js';

/** Écart entre deux points d'un bord irrégulier, le long de la rue. */
const EDGE_STEP = 2.6;
/** Part de l'écart précédent gardée au point suivant : le bord ondule au lieu de trembler. */
const DRIFT_MEMORY = 0.6;
/** Terre usée le long des rues : couleur, débord et opacité. */
const VERGE_COLOR = '#a08659';
const VERGE_REACH = 1.7;
const VERGE_OPACITY = 0.3;
/** Longueur moyenne d'un trait du contour d'un chemin, et chance qu'il s'interrompe ensuite. */
const OUTLINE_LENGTH = 13;
const OUTLINE_GAP_CHANCE = 0.4;
/** Longueur d'une touche d'ornière, et recouvrement de la suivante. */
const RUT_LENGTH = 17;
const RUT_ADVANCE = 0.72;
/** Une touffe : nombre de brins, et épaisseur d'un brin en part de la hauteur. */
const BLADES_PER_TUFT = 6;
const BLADE_WIDTH = 0.13;
/** Largeurs des passes d'une ornière, en part de sa largeur. */
const RUT_PASSES = [1.3, 0.9, 0.5];

/** Un bord irrégulier, à `across` du départ de la bande. */
export function unevenEdge(strip: QuayStrip, across: number, unevenness: number): Point[] {
  const count = Math.max(2, Math.round(strip.length / EDGE_STEP));
  let drift = 0;
  return Array.from({ length: count + 1 }, (_, i) => {
    drift = drift * DRIFT_MEMORY + strip.pen.jitter(unevenness);
    return strip.pointAt((strip.length * i) / count, across + drift);
  });
}

/** Remplit la bande entre deux bords. */
export function fillBetween(strip: QuayStrip, first: Point[], second: Point[], color: string) {
  strip.pen.fillPolygon([...first, ...second.slice().reverse()], color);
}

/** La terre usée de chaque côté de la rue, qui se fond dans l'herbe. */
export function drawWornVerge(strip: QuayStrip) {
  const color = fadeColor(strip.tone(VERGE_COLOR), VERGE_OPACITY);
  for (const reach of [VERGE_REACH, VERGE_REACH / 2])
    fillBetween(strip, unevenEdge(strip, -reach, 0.9), unevenEdge(strip, strip.width + reach, 0.9), color);
}

/** Contour effilé d'un bord irrégulier, interrompu par endroits. */
export function drawBrokenEdge(strip: QuayStrip, edge: Point[], width: number) {
  const { pen } = strip,
    pointsPerStroke = OUTLINE_LENGTH / EDGE_STEP;
  let first = 0;
  while (first < edge.length - 1) {
    const last = first + 2 + Math.round(pen.random() * pointsPerStroke),
      stroke = edge.slice(first, last + 1);
    if (stroke.length > 1) pen.curve(stroke, width * (0.7 + pen.random() * 0.6));
    first = last + (pen.random() < OUTLINE_GAP_CHANCE ? 1 : 0);
  }
}

/** Trace longue et douce d'une roue, à `across` du bord : des touches qui se recouvrent, plus ou moins marquées. */
export function drawRut(strip: QuayStrip, across: number, width: number, color: string, opacity: number) {
  const { pen } = strip;
  for (let along = 0; along < strip.length - 3; along += RUT_LENGTH * RUT_ADVANCE) {
    const end = Math.min(strip.length, along + RUT_LENGTH),
      shift = pen.jitter(0.5),
      points = [0, 1 / 3, 2 / 3, 1].map((share) =>
        strip.pointAt(along + (end - along) * share, across + shift + pen.jitter(0.35)),
      );
    // trois passes de plus en plus étroites : la trace se fond dans la chaussée au lieu de faire un ruban
    const strength = (opacity / RUT_PASSES.length) * (0.7 + pen.random() * 0.6);
    for (const share of RUT_PASSES) pen.curve(points, width * share, fadeColor(color, strength), 0.15);
  }
}

/** Gravier : `density` grains par unité de surface, chacun avec son ombre. */
export function strewGravel(strip: QuayStrip, start: number, end: number, density: number, colors: string[]) {
  const { pen } = strip,
    count = strip.length * (end - start) * density;
  for (let i = 0; i < count; i++) {
    const [x, y] = strip.pointAt(pen.random() * strip.length, start + pen.random() * (end - start)),
      radius = 0.2 + pen.random() * 0.3,
      color = strip.pickTone(colors);
    pen.fillDisc(x + 0.12, y + 0.14, radius, shadeColor(color, -0.38), radius * 0.8);
    pen.fillDisc(x, y, radius, color, radius * 0.75);
  }
}

/** Touffes d'herbe à `across` du bord, une tous les `spacing` environ. */
export function growTufts(strip: QuayStrip, across: number, spacing: number, size: number, scatter = 1) {
  const { pen } = strip;
  for (let along = spacing * pen.random(); along < strip.length; along += spacing * (0.5 + pen.random())) {
    const [x, y] = strip.pointAt(along, across + pen.jitter(scatter));
    drawTuft(strip, x, y + size * 0.4, size * (0.8 + pen.random() * 0.5));
  }
}

/** Une touffe : des brins courbés en éventail, dont le pied est en (x, y). */
function drawTuft({ pen }: QuayStrip, x: number, y: number, size: number) {
  const [dark, light] = bladeColors();
  for (let blade = 0; blade < BLADES_PER_TUFT; blade++) {
    const fromMiddle = blade - (BLADES_PER_TUFT - 1) / 2,
      lean = fromMiddle * 0.34 + pen.jitter(0.3),
      height = size * (0.65 + pen.random() * 0.5),
      points: Point[] = [
        [x + fromMiddle * size * 0.1, y],
        [x + fromMiddle * size * 0.14 + lean * height * 0.3, y - height * 0.6],
        [x + lean * height, y - height],
      ];
    pen.curve(points, size * BLADE_WIDTH, blade % 3 === 1 ? light : dark);
  }
}
