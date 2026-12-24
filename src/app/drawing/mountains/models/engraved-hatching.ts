/**
 * engraved-hatching
 * Les traits gravés d'un pic : longs traits serrés à l'ombre, reprises courtes plus bas, quelques plis au soleil, et
 * arêtes secondaires avec leur propre paquet de traits.
 */
import type { TreePen } from '../../forest/trees/tree-pen.js';
import { fadeColor } from '../../plazas/plaza-colors.js';
import type { Point } from '../../sea-waves/wave-brush.js';
import type { EngravedSlope } from './engraved-slope.js';
import { inkRock } from './mountain-lines.js';
import type { MountainLook } from './mountain-looks.js';

/** Traits à l'ombre : un nombre de base, plus une part de la hauteur du pic. */
const BASE_SHADE_LINES = 9;
const SHADE_LINES_PER_HEIGHT = 0.17;
/** Points d'un long trait d'ombre. */
const SHADE_LINE_STEPS = 6;
/** Part de reprises courtes, par rapport aux longs traits. */
const SHORT_LINE_SHARE = 0.6;
/** Plis du versant éclairé, sans compter ceux que ramènent les arêtes secondaires. */
const LIT_FOLDS = 4;
/** Traits au pied de chaque arête secondaire. */
const SPUR_HATCHES = 6;
/** Descente jusqu'où la neige couvre un pic enneigé : la plume y est rare. */
export const SNOW_DESCENT = 0.5;
const SNOW_SKIP = 0.7;

/** Grave les traits d'un pic ; le contexte est déjà découpé à sa silhouette. */
export function engraveSlope(pen: TreePen, look: MountainLook, slope: EngravedSlope, snowy: boolean) {
  /** Vrai si un trait qui part d'ici est laissé de côté, sous la neige. */
  const isHidden = (descent: number) => snowy && descent < SNOW_DESCENT && pen.random() < SNOW_SKIP;
  const lineCount = Math.round(BASE_SHADE_LINES + slope.peak.height * SHADE_LINES_PER_HEIGHT);
  for (let i = 0; i < lineCount; i++) {
    const place = (i + pen.random() * 0.6) / lineCount,
      start = 0.05 + place * 0.08 + pen.random() * 0.46 * (i % 3 ? 1 : 0.3);
    if (!isHidden(start)) drawShadeLine(pen, look, slope, place, start);
  }
  drawShortLines(pen, look, slope, lineCount * SHORT_LINE_SHARE);
  for (let i = 0; i < LIT_FOLDS + slope.peak.spurs; i++) {
    const start = 0.2 + pen.random() * 0.32;
    if (!isHidden(start)) drawLitFold(pen, look, slope, -0.22 - i * 0.17 - pen.random() * 0.07, start);
  }
  for (let i = 0; i < slope.peak.spurs; i++) drawSpur(pen, look, slope, i);
}

/** Long trait d'ombre : il part près de l'arête et s'en écarte ; plus loin d'elle (`place`), plus fin et plus court. */
function drawShadeLine(pen: TreePen, look: MountainLook, slope: EngravedSlope, place: number, start: number) {
  const reach = Math.min(1 - start, (0.28 + pen.random() * 0.4) * (1 - place * 0.35)),
    firstSide = slope.ridgeSideAt(start) + 0.05,
    startSide = firstSide + (0.97 - firstSide) * place,
    endSide = 0.12 + 0.85 * place,
    line: Point[] = [];
  for (let step = 0; step <= SHADE_LINE_STEPS; step++) {
    const down = (reach * step) / SHADE_LINE_STEPS,
      side = startSide + (endSide - startSide) * down;
    line.push(slope.pointAt(Math.max(side, slope.ridgeSideAt(start + down) + 0.03), start + down));
  }
  const width = 1.45 - place * 0.45;
  pen.ribbon(
    line,
    (t) => width * (1 - t) ** 0.75 * (0.55 + 0.45 * Math.min(1, t * 8)) + 0.12,
    fadeColor(look.ink, 0.88),
  );
}

/** Reprises courtes, dans le bas du versant à l'ombre. */
function drawShortLines(pen: TreePen, look: MountainLook, slope: EngravedSlope, count: number) {
  for (let i = 0; i < count; i++) {
    const start = 0.45 + pen.random() * 0.4,
      nearest = slope.ridgeSideAt(start) + 0.05,
      side = nearest + (0.9 - nearest) * pen.random(),
      line = slope.lineDown(side, start, start + 0.06 + pen.random() * 0.1, 3);
    pen.ribbon(line, (t) => 0.95 * (1 - t) + 0.1, fadeColor(look.ink, 0.75));
  }
}

/** Pli du versant éclairé, souvent doublé d'un trait plus fin. */
function drawLitFold(pen: TreePen, look: MountainLook, slope: EngravedSlope, side: number, start: number) {
  const end = start + 0.16 + pen.random() * 0.26,
    foldWidth = (t: number) => 1.05 * Math.sin(Math.PI * Math.min(1, t + 0.08)) + 0.1;
  pen.ribbon(slope.lineDown(side, start, end, 5), foldWidth, fadeColor(look.ink, 0.8));
  if (pen.random() > 0.75) return;
  const double = slope.lineDown(side + 0.05, start + 0.08, end - 0.03, 4);
  pen.ribbon(double, (t) => 0.7 * (1 - t) + 0.08, fadeColor(look.ink, 0.6));
}

/** Arête secondaire numéro `index` : les paires à gauche, les impaires à droite. */
function drawSpur(pen: TreePen, look: MountainLook, slope: EngravedSlope, index: number) {
  const isRight = index % 2 === 1,
    firstSide = isRight ? 0.42 : -0.36 - (index >> 1) * 0.2,
    start = 0.42 + index * 0.07 + pen.random() * 0.06,
    sideAt = (descent: number) =>
      firstSide + Math.sin(descent * 14 + index) * 0.05 + (descent - start) * (isRight ? 0.25 : -0.25),
    spur = Array.from({ length: 8 }, (_, i) => {
      const descent = start + ((0.95 - start) * i) / 7;
      return slope.pointAt(sideAt(descent), descent);
    });
  inkRock(pen, spur, (t) => 1.7 * (1 - t * 0.8), look.ink);
  for (let i = 0; i < SPUR_HATCHES; i++) {
    const top = start + 0.03 + i * 0.07 + pen.random() * 0.02,
      reach = i % 2 ? 0.17 : 0.1,
      hatch = [0, 0.33, 0.66, 1].map((share) =>
        slope.pointAt(sideAt(top) + 0.03 + share * 0.07, Math.min(1, top + share * reach)),
      );
    pen.ribbon(hatch, (t) => 1.15 * (1 - t) + 0.1, fadeColor(look.ink, 0.82));
  }
}
