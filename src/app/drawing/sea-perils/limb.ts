/**
 * limb
 * Les longs corps souples des créatures : anneaux et cous de serpent, tentacules. Une ligne centrale et une largeur
 * qui varie ; la lumière tourne autour du corps, puis viennent les écailles, le ventre, les ventouses et le contour.
 */
import { smoothCurve } from '../sea-waves/wave-brush.js';
import type { SettlementPen } from '../settlements/tools/settlement-pen.js';
import { interpolate, type Point, type PointList, readPoints } from '../ships/ship-surfaces.js';
import { cssColor, mixColors, type Rgb, rgbOf, shipColor } from '../ships/ship-tones.js';

/** Un corps souple, de sa base à son bout. */
export interface Limb {
  spine: PointList;
  /** Largeurs réparties de la base au bout. */
  widths: number[];
  color: string;
  belly?: string;
  /** Bouts où le ventre s'amincit, parce que le corps y tourne derrière autre chose. */
  bellyFades?: { start?: boolean; end?: boolean };
  /** Côté du ventre et des ventouses, dans le sens de la marche : 1 à droite, -1 à gauche. */
  bellySide?: 1 | -1;
  skin?: 'scales' | 'suckers';
  /** Couleur de la crête, du côté opposé au ventre. */
  crest?: string;
}

/** Une tranche du corps : son centre, sa normale (à droite dans le sens de la marche) et sa demi-largeur. */
interface Slice {
  center: Point;
  normal: Point;
  half: number;
  /** Le ventre commence à cette part de la demi-largeur ; à 1, on ne le voit pas. */
  bellyStart: number;
}

/** Tranches entre deux points de la ligne centrale. */
const SLICES_PER_SEGMENT = 9;
/** Bandes de lumière en travers du corps. */
const LIGHT_BANDS = 9;
/** Écart de l'ombre et du rehaut avec la couleur du corps. */
const SHADOW_AMOUNT = 0.36;
const GLOW_AMOUNT = 0.2;
const GLOW_COLOR = [255, 248, 226];
/** Part de la demi-largeur où commence le ventre, et part de la longueur où il s'amincit. */
const BELLY_START = 0.3;
const BELLY_FADE_LENGTH = 0.2;
/** Écart entre deux rangs d'écailles, deux plaques du ventre, deux pointes de crête, en unités de dessin. */
const SCALE_SPACING = 1.9;
const PLATE_SPACING = 2.1;
const CREST_SPACING = 4.2;
/** Part des écailles laissées en blanc, pour ne pas faire une trame. */
const MISSING_SCALES = 0.38;
/** Diamètre d'une ventouse et écart jusqu'à la suivante, en part de la largeur du corps. */
const SUCKER_SIZE = 0.27;
const SUCKER_SPACING = 0.72;
const SUCKER_COLOR = '#f2dcc6';

/** Dessine un corps souple. */
export function drawLimb(pen: SettlementPen, limb: Limb) {
  const slices = slicesOf(limb),
    bellySide = limb.bellySide ?? 1;
  if (limb.crest) drawCrest(pen, slices, limb.crest, -bellySide);
  paintRoundBody(pen, slices, limb, bellySide);
  if (limb.skin === 'scales') drawScales(pen, slices, bellySide);
  if (limb.belly) drawBellyPlates(pen, slices, bellySide);
  if (limb.skin === 'suckers') drawSuckers(pen, slices, bellySide);
  for (const side of [-1, 1]) {
    const middle = slices[Math.floor(slices.length / 2)].normal,
      isShaded = (middle[0] + middle[1]) * side > 0;
    pen.taperedLine(
      slices.map((slice) => across(slice, side)),
      (isShaded ? 1.35 : 1) * pen.inkWidth,
      pen.style.ink,
      0.45,
      1,
    );
  }
}

/** Point de la tranche à `share` de sa demi-largeur, de -1 à 1. */
function across({ center, normal, half }: Slice, share: number): Point {
  return [center[0] + normal[0] * half * share, center[1] + normal[1] * half * share];
}

function slicesOf({ spine, widths, bellyFades = {} }: Limb): Slice[] {
  const curve = smoothCurve(readPoints(spine), SLICES_PER_SEGMENT),
    last = curve.length - 1,
    lengths = [0];
  for (let i = 1; i <= last; i++)
    lengths.push(lengths[i - 1] + Math.hypot(curve[i][0] - curve[i - 1][0], curve[i][1] - curve[i - 1][1]));
  return curve.map((center, i) => {
    const before = curve[Math.max(0, i - 1)],
      after = curve[Math.min(last, i + 1)],
      length = Math.hypot(after[0] - before[0], after[1] - before[1]) || 1,
      along = lengths[i] / lengths[last],
      place = along * (widths.length - 1),
      shown = Math.min(
        1,
        bellyFades.start ? along / BELLY_FADE_LENGTH : 1,
        bellyFades.end ? (1 - along) / BELLY_FADE_LENGTH : 1,
      ),
      from = Math.min(widths.length - 2, Math.floor(place));
    return {
      center,
      normal: [-(after[1] - before[1]) / length, (after[0] - before[0]) / length],
      half: interpolate(widths[from], widths[from + 1], place - from) / 2,
      bellyStart: interpolate(1, BELLY_START, shown),
    };
  });
}

/** Couleur du corps, tranche par tranche : la lumière d'en haut à gauche glisse sur sa rondeur. */
function paintRoundBody(pen: SettlementPen, slices: Slice[], { color, belly }: Limb, bellySide: number) {
  const back = shipColor(pen.style, color),
    front = belly ? shipColor(pen.style, belly) : back,
    { context } = pen;
  for (let i = 0; i < slices.length - 1; i++)
    for (let band = 0; band < LIGHT_BANDS; band++) {
      const from = (band / LIGHT_BANDS) * 2 - 1,
        to = ((band + 1) / LIGHT_BANDS) * 2 - 1,
        middle = (from + to) / 2,
        { normal } = slices[i],
        turnedAway = (normal[0] * 0.75 + normal[1] * 0.66) * middle,
        base = middle * bellySide > slices[i].bellyStart ? front : back;
      pen.trace([
        [across(slices[i], from), across(slices[i + 1], from), across(slices[i + 1], to), across(slices[i], to)],
      ]);
      context.fillStyle = context.strokeStyle = cssColor(litColor(pen, base, turnedAway));
      context.lineWidth = 0.3;
      context.fill();
      context.stroke();
    }
}

/** Couleur assombrie si la peau tourne le dos à la lumière (`turnedAway` positif), éclaircie sinon. */
function litColor(pen: SettlementPen, base: Rgb, turnedAway: number): Rgb {
  return turnedAway > 0
    ? mixColors(base, pen.style.shade, SHADOW_AMOUNT * turnedAway)
    : mixColors(base, GLOW_COLOR, -GLOW_AMOUNT * turnedAway);
}

/** Appelle `draw` à intervalles réguliers le long du corps, avec la tranche et son rang. */
function everyDistance(
  slices: Slice[],
  spacingAt: (slice: Slice) => number,
  draw: (slice: Slice, rank: number) => void,
) {
  let travelled = 0,
    rank = 0;
  for (let i = 1; i < slices.length; i++) {
    const [x, y] = slices[i].center,
      [previousX, previousY] = slices[i - 1].center;
    travelled += Math.hypot(x - previousX, y - previousY);
    if (travelled < spacingAt(slices[i])) continue;
    travelled = 0;
    draw(slices[i], rank++);
  }
}

/** Direction de la marche dans une tranche. */
const forwardOf = ({ normal }: Slice): Point => [normal[1], -normal[0]];

/** Écailles en petits arcs décalés d'un rang à l'autre, plus rares du côté éclairé. */
function drawScales(pen: SettlementPen, slices: Slice[], bellySide: number) {
  everyDistance(
    slices,
    () => SCALE_SPACING,
    (slice, rank) => {
      const [forwardX, forwardY] = forwardOf(slice),
        step = 1.7 / Math.max(1.5, slice.half);
      for (let share = -0.9 + (rank % 2) * step * 0.5; share < BELLY_START - 0.1; share += step) {
        if (pen.random() < MISSING_SCALES) continue;
        const [x, y] = across(slice, share * bellySide),
          [nextX, nextY] = across(slice, (share + step * 0.85) * bellySide),
          tip: Point = [(x + nextX) / 2 + forwardX, (y + nextY) / 2 + forwardY];
        pen.line([[x, y], tip, [nextX, nextY]], 0.42, 0.55, 4);
      }
    },
  );
}

/** Plaques du ventre, en travers du corps. */
function drawBellyPlates(pen: SettlementPen, slices: Slice[], bellySide: number) {
  pen.line(
    slices.map((slice) => across(slice, slice.bellyStart * bellySide)),
    0.55,
    0.6,
    1,
  );
  everyDistance(
    slices,
    () => PLATE_SPACING,
    (slice) => {
      const [forwardX, forwardY] = forwardOf(slice),
        [x, y] = across(slice, ((slice.bellyStart + 1) / 2) * bellySide);
      pen.line(
        [
          across(slice, slice.bellyStart * bellySide),
          [x - forwardX * 0.5, y - forwardY * 0.5],
          across(slice, 0.97 * bellySide),
        ],
        0.5,
        0.65,
        4,
      );
    },
  );
}

/** Deux rangs de ventouses, de plus en plus petites vers le bout. */
function drawSuckers(pen: SettlementPen, slices: Slice[], bellySide: number) {
  everyDistance(
    slices,
    ({ half }) => Math.max(1, half * 2 * SUCKER_SPACING * 0.55),
    (slice, rank) => {
      const radius = slice.half * SUCKER_SIZE;
      if (radius < 0.22) return;
      const place = across(slice, (rank % 2 ? 0.78 : 0.3) * bellySide);
      pen.dot(place, radius + 0.32 * pen.inkWidth);
      pen.dot(place, radius, pen.color(SUCKER_COLOR));
      pen.dot([place[0] + radius * 0.15, place[1] + radius * 0.15], radius * 0.42, pen.ink(0.6));
    },
  );
  everyDistance(
    slices,
    () => 3.1,
    (slice) => {
      if (pen.random() < 0.3 || slice.half < 1) return;
      const share = -pen.random(0.25, 0.8) * bellySide;
      pen.dot(across(slice, share), pen.random(0.25, 0.55), pen.shadeColor(1.3));
    },
  );
}

/** Crête de nageoires couchées vers la base, chacune avec son arête. */
function drawCrest(pen: SettlementPen, slices: Slice[], hexColor: string, side: number) {
  everyDistance(
    slices,
    () => CREST_SPACING,
    (slice) => {
      const { half, normal } = slice,
        [forwardX, forwardY] = forwardOf(slice),
        height = half * pen.random(0.95, 1.25);
      const at = (along: number, out: number): Point => {
        const [x, y] = across(slice, side * 0.8);
        return [x + forwardX * along + normal[0] * side * out, y + forwardY * along + normal[1] * side * out];
      };
      pen.shape([at(2.4, 0), at(0.4, height * 0.75), at(-2.6, height), at(-1.9, height * 0.5), at(-2.8, 0)], hexColor, {
        steps: 3,
        outline: 0.95,
      });
      pen.line([at(1, 0.3), at(-0.6, height * 0.55), at(-1.9, height * 0.85)], 0.4, 0.6, 4);
    },
  );
}

/** Teinte d'eau du style, plus ou moins mêlée d'encre. */
export function deepWaterColor(pen: SettlementPen, inkShare: number, alpha = 1): string {
  return cssColor(mixColors(rgbOf(pen.style.water), rgbOf(pen.style.ink), inkShare), alpha);
}
