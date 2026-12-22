/**
 * mountain-lines
 * Le trait des montagnes : hachures dans les creux, nervures, arêtes, crête effilée et cailloux au pied.
 */
import type { TreePen } from '../../forest/trees/tree-pen.js';
import { fadeColor } from '../../plazas/plaza-colors.js';
import type { Point } from '../../sea-waves/wave-brush.js';
import { slopeStroke } from './mountain-faces.js';
import type { MountainLook } from './mountain-looks.js';
import { crestYAt, type MountainRelief, pointAlong, type RidgeLines, roughen } from './mountain-relief.js';

/** Part des hachures laissées de côté : l'ombre respire au lieu de faire une trame. */
const MISSING_HATCHES = 0.17;
/** Plus grande longueur d'une hachure, en part de la hauteur de l'arête. */
const LONGEST_HATCH = 0.42;
/** Écart moyen entre deux nervures du versant éclairé, en unités de dessin. */
const RIB_GAP = 13;
/** Où les contreforts quittent une arête, et hauteur sous laquelle une arête n'en a pas. */
const SPUR_PLACES = [0.26, 0.58];
const SHORTEST_SPURRED_RIDGE = 26;
/** Cailloux au pied, par unité de largeur. */
const PEBBLE_DENSITY = 0.055;

/** Dessine tous les traits du massif. `isSnow` dit si un point est sous la neige : la plume y est plus rare. */
export function inkMountain(
  pen: TreePen,
  look: MountainLook,
  relief: MountainRelief,
  isSnow: (point: Point) => boolean,
) {
  pen.context.save();
  pen.traceOutline(relief.outline);
  pen.context.clip();
  for (const lines of relief.ridges) hatchShade(pen, look, lines, isSnow);
  if (look.engraved) hatchUnderCrest(pen, look, relief, isSnow);
  drawRibs(pen, look, relief, isSnow);
  for (const lines of relief.ridges) drawSpurs(pen, look, lines, isSnow);
  for (const { ridge } of relief.ridges) {
    const visible = ridge.slice(0, Math.ceil(ridge.length * 0.86));
    inkRock(pen, visible, (t) => look.ridgeWidth * (1 - t * 0.85), look.ink);
  }
  pen.context.restore();
  inkCrest(pen, look, relief);
}

/** Trait qui garde les angles de la roche au lieu de les arrondir. */
function inkRock(pen: TreePen, points: Point[], widthAt: (t: number) => number, color: string) {
  const { context } = pen;
  context.strokeStyle = color;
  context.lineCap = 'round';
  context.lineJoin = 'round';
  for (let i = 1; i < points.length; i++) {
    context.lineWidth = Math.max(0.2, widthAt((i - 0.5) / (points.length - 1)));
    context.beginPath();
    context.moveTo(...points[i - 1]);
    context.lineTo(...points[i]);
    context.stroke();
  }
}

/** Hachures qui partent de l'arête et descendent dans l'ombre. */
function hatchShade(pen: TreePen, look: MountainLook, { ridge, gully }: RidgeLines, isSnow: (point: Point) => boolean) {
  const height = ridge[ridge.length - 1][1] - ridge[0][1],
    count = Math.round(height / look.hatchGap);
  for (let i = 1; i < count; i++) {
    const t = (i + pen.random() * 0.5) / count,
      start = pointAlong(ridge, t),
      across = Math.max(3, (pointAlong(gully, t)[0] - start[0]) * look.hatchLength * (0.35 + pen.random() * 0.65)),
      down = Math.min(height * LONGEST_HATCH, across * (0.9 + pen.random() * 0.5));
    if (pen.random() < (isSnow(start) ? 0.65 : MISSING_HATCHES)) continue;
    const points = slopeStroke([start[0] + 0.6, start[1]], Math.min(across, down), down);
    pen.ribbon(points, (s) => look.hatchWidth * (1.15 - s), look.hatchColor);
  }
}

/** Contreforts : petites arêtes qui se détachent à gauche de la grande, chacune avec son creux d'ombre. */
function drawSpurs(pen: TreePen, look: MountainLook, { ridge }: RidgeLines, isSnow: (point: Point) => boolean) {
  const height = ridge[ridge.length - 1][1] - ridge[0][1];
  if (height < SHORTEST_SPURRED_RIDGE) return;
  for (const place of SPUR_PLACES) {
    const start = pointAlong(ridge, place + pen.random() * 0.1),
      down = height * (0.2 + pen.random() * 0.12),
      end: Point = [start[0] - down * (0.4 + pen.random() * 0.25), start[1] + down],
      spur = roughen([start, end], 0.5, pen.random),
      tones = isSnow(end) ? look.snow : look.rock;
    // à cheval sur le bord de la neige, un creux d'une seule teinte ferait une tache : on ne garde que le trait
    if (isSnow(start) === isSnow(end)) {
      pen.traceOutline([...spur, [end[0] + down * 0.3, end[1] - down * 0.06]]);
      pen.fillGradient(
        [end[0], 0],
        [start[0], 0],
        [
          [0, fadeColor(tones.shadeNear, 0.65)],
          [1, fadeColor(tones.shadeFar, 0.15)],
        ],
      );
    }
    inkRock(pen, spur, (t) => look.ridgeWidth * 0.8 * (1 - t * 0.8), look.ink);
    for (let i = 1; i < 4; i++) {
      const hatch = slopeStroke(pointAlong(spur, i / 4), down * 0.08, down * (0.18 + pen.random() * 0.16));
      pen.ribbon(hatch, (t) => look.hatchWidth * (1.1 - t), look.hatchColor);
    }
  }
}

/** Gravure : hachures courtes qui tombent de la crête, du côté à l'ombre. */
function hatchUnderCrest(
  pen: TreePen,
  look: MountainLook,
  { crest }: MountainRelief,
  isSnow: (point: Point) => boolean,
) {
  for (let i = 1; i < crest.length - 1; i++) {
    const [x, y] = crest[i],
      isFalling = crest[i + 1][1] > y;
    if (!isFalling || isSnow([x, y + 4])) continue;
    for (const share of [0.2, 0.7]) {
      const start: Point = [x + (crest[i + 1][0] - x) * share, y + (crest[i + 1][1] - y) * share],
        down = -start[1] * (0.12 + pen.random() * 0.22);
      pen.ribbon(slopeStroke(start, down * 0.2, down), (t) => look.hatchWidth * (1.1 - t), look.hatchColor);
    }
  }
}

/** Nervures : plis courts qui descendent le versant éclairé, par endroits. */
function drawRibs(pen: TreePen, look: MountainLook, relief: MountainRelief, isSnow: (point: Point) => boolean) {
  const { crest } = relief,
    left = crest[0][0],
    right = crest[crest.length - 1][0];
  for (let x = left + 5; x < right - 6; x += RIB_GAP * (0.5 + pen.random())) {
    const top = crestYAt(crest, x),
      startY = top * (0.35 + pen.random() * 0.55),
      down = -top * (0.13 + pen.random() * 0.15),
      lean = x < relief.peak[0] ? -0.45 : 0.45;
    const color = isSnow([x, startY]) ? look.snowEdge : look.hatchColor;
    if (down < 2) continue;
    const rib = slopeStroke([x, startY], down * lean, down);
    pen.stroke(rib, look.hatchWidth * 1.25, color, 0.1);
    pen.stroke(
      slopeStroke([x + 2.4, startY + down * 0.4], down * lean * 0.5, down * 0.55),
      look.hatchWidth,
      color,
      0.1,
    );
  }
}

/** Crête : épaisse au sommet et du côté à l'ombre, fine aux pieds. */
function inkCrest(pen: TreePen, look: MountainLook, { crest, peak }: MountainRelief) {
  const peakShare = crest.indexOf(peak) / (crest.length - 1);
  inkRock(
    pen,
    crest,
    (t) => {
      const distance = t < peakShare ? (peakShare - t) / peakShare : (t - peakShare) / (1 - peakShare),
        sideWeight = t < peakShare ? 0.82 : 1;
      return look.crestWidth * sideWeight * (0.28 + 0.72 * Math.cos((distance * Math.PI) / 2));
    },
    look.ink,
  );
}

/** Quelques pierres tombées au pied du modèle, de `left` à `right`, avec leur côté à l'ombre. */
export function scatterPebbles(pen: TreePen, look: MountainLook, left: number, right: number) {
  const width = right - left,
    count = Math.round(width * PEBBLE_DENSITY);
  for (let i = 0; i < count; i++) {
    const x = left + width * (0.06 + ((i + pen.random()) / count) * 0.88),
      y = 2 + pen.random() * 3.5,
      radius = 0.7 + pen.random() ** 2 * 2.3;
    pen.traceOutline([
      [x - radius, y],
      [x - radius * (0.4 + pen.random() * 0.5), y - radius * (0.5 + pen.random() * 0.4)],
      [x + radius * (pen.random() - 0.3), y - radius * 1.2],
      [x + radius * 0.8, y - radius * 0.6],
      [x + radius, y],
    ]);
    pen.outlinePath(look.ink, look.hatchWidth);
    pen.context.fillStyle = look.rock.litFoot;
    pen.context.fill();
    pen.stroke(slopeStroke([x + radius * 0.4, y - radius], radius * 0.3, radius), radius * 0.6, look.rock.shadeNear);
  }
}
