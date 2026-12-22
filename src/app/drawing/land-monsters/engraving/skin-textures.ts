/**
 * skin-textures
 * Ce qui habille le relief d'un monstre terrestre : hachures, poils et écailles. Tout suit l'ombre du relief, et
 * s'interrompt par endroits pour rester irrégulier (voir « Des ombres douces » dans la charte graphique).
 */
import { valueNoise } from '../../../core/utils/math.util.js';
import { fixedSequence } from '../../sea-monsters/styles/style-brush.js';
import { BeastPoint, smoothRamp } from './beast-points.js';
import type { BeastPen } from './beast-pen.js';
import { CELL_SIZE } from './outline-depth.js';
import { darknessAt, heightAt, NO_VOLUME, ownerAt, Relief } from './relief.js';
import { Tube, tubePoint, Volume } from './volumes.js';

/** Longueur d'un pas le long d'une hachure. */
const HATCH_STEP = 0.45;
/** De combien le relief bombe les hachures : elles épousent la rondeur du corps. */
const HATCH_BEND = 0.3;
/** Une hachure plus fine que cela s'interrompt. */
const THINNEST_HATCH = 0.03;
/** Ombre où les hachures atteignent leur pleine largeur. */
const FULL_HATCH_DARKNESS = 0.95;
/** Taches où les hachures s'effacent : rien sous le premier nombre, tout au-dessus du second. */
const HATCH_PATCHES = { empty: 0.42, full: 0.67 };

/** Réglages d'un passage de hachures. */
export interface HatchSettings {
  angle: number;
  spacing: number;
  width: number;
  /** Ombre à partir de laquelle on hachure : plus haut, seuls les creux sont hachurés. */
  startDarkness: number;
  /** Hachures sans interruption, pour un dessin plus simple. */
  isRegular?: boolean;
}

/** Hachures parallèles dont la largeur suit l'ombre. */
export function drawHatches(pen: BeastPen, relief: Relief, hatch: HatchSettings) {
  const { left, top, columns, rows } = relief.area,
    centerX = (left + columns / 2) * CELL_SIZE,
    centerY = (top + rows / 2) * CELL_SIZE,
    radius = Math.hypot(columns, rows) * CELL_SIZE * 0.5,
    dx = Math.cos(hatch.angle),
    dy = Math.sin(hatch.angle),
    centerOffset = dx * centerY - dy * centerX,
    centerAlong = dx * centerX + dy * centerY,
    firstLine = Math.ceil((centerOffset - radius) / hatch.spacing);
  for (let line = firstLine; line * hatch.spacing < centerOffset + radius; line++) {
    const offset = line * hatch.spacing;
    let stroke: BeastPoint[] = [],
      widths: number[] = [];
    for (let along = centerAlong - radius; along < centerAlong + radius; along += HATCH_STEP) {
      const straightX = dx * along - dy * offset,
        straightY = dy * along + dx * offset,
        bend = heightAt(relief, straightX, straightY) * HATCH_BEND,
        x = straightX + dy * bend,
        y = straightY - dx * bend,
        width = hatchWidth(relief, hatch, x, y, offset);
      if (width > THINNEST_HATCH) {
        stroke.push([x, y]);
        widths.push(width);
        continue;
      }
      strokeWithWidths(pen, stroke, widths, pen.tones.hatch);
      [stroke, widths] = [[], []];
    }
    strokeWithWidths(pen, stroke, widths, pen.tones.hatch);
  }
}

function hatchWidth(relief: Relief, hatch: HatchSettings, x: number, y: number, offset: number): number {
  if (ownerAt(relief, x, y) === NO_VOLUME) return 0;
  const depth = smoothRamp(hatch.startDarkness, FULL_HATCH_DARKNESS, darknessAt(relief, x, y));
  if (!depth) return 0;
  if (hatch.isRegular) return depth * hatch.width;
  const patches = valueNoise(x * 0.22 + 40, y * 0.22, 0) * 0.75 + valueNoise(x * 0.9, offset * 1.7, 0) * 0.25;
  return depth * hatch.width * smoothRamp(HATCH_PATCHES.empty, HATCH_PATCHES.full, patches);
}

/** Moins de points que cela ne ferait qu'un grain. */
const FEWEST_STROKE_POINTS = 4;

/** Trait dont la largeur est donnée à chaque point ; un trait trop court n'est pas dessiné. */
export function strokeWithWidths(pen: BeastPen, stroke: BeastPoint[], widths: number[], color?: string) {
  if (stroke.length < FEWEST_STROKE_POINTS) return;
  pen.strokeCurve(stroke, (t) => widths[Math.round(t * (widths.length - 1))], color);
}

/** Longueur et densité du poil d'un groupe. */
export interface FurSettings {
  length: number;
  /** Écart entre deux poils possibles : plus petit, le pelage est plus fourni. */
  spacing: number;
}

/** Part des poils dessinés en pleine lumière, et ajoutée dans l'ombre. */
const FUR_DENSITY = { inLight: 0.2, inShade: 0.62 };
/** Taches sans poils : plus haut, elles sont plus grandes ; l'ombre les réduit. */
const FUR_GAPS = { inLight: 0.34, lessInShade: 0.2 };
/** Au-delà de cette ombre, le poil passe à l'encre pleine. */
const INKED_FUR_DARKNESS = 0.72;
/** Écart maximal (en radians) de la direction d'un poil à celle de ses voisins. */
const FUR_DISORDER = 0.25;

/** Poils couchés, plus nombreux et plus foncés dans l'ombre. */
export function drawFur(pen: BeastPen, relief: Relief, volumes: Volume[], fur: FurSettings) {
  const nextRandom = fixedSequence(5),
    { left, top, columns, rows } = relief.area;
  for (let row = 0; row * fur.spacing < rows * CELL_SIZE; row++)
    for (let column = 0; column * fur.spacing < columns * CELL_SIZE; column++) {
      const x = left * CELL_SIZE + (column + nextRandom()) * fur.spacing,
        y = top * CELL_SIZE + (row + nextRandom()) * fur.spacing,
        chance = nextRandom(),
        randomLength = nextRandom(),
        disorder = nextRandom() * 2 - 1,
        volume = volumes[ownerAt(relief, x, y)];
      if (!volume || !hasHairAt(relief, x, y, chance)) continue;
      const darkness = darknessAt(relief, x, y),
        angle = furAngleAt(volume, x, y) + disorder * FUR_DISORDER,
        tipAngle = angle + disorder * FUR_DISORDER + 0.15,
        length = fur.length * (0.6 + randomLength * 0.8) * (volume.furLength || 1);
      pen.flick(
        [
          [x, y],
          [x + Math.cos(angle) * length * 0.5, y + Math.sin(angle) * length * 0.5],
          [x + Math.cos(tipAngle) * length, y + Math.sin(tipAngle) * length],
        ],
        0.16 + 0.16 * darkness,
        darkness > INKED_FUR_DARKNESS ? pen.tones.ink : pen.tones.hatch,
      );
    }
}

function hasHairAt(relief: Relief, x: number, y: number, chance: number): boolean {
  const darkness = darknessAt(relief, x, y);
  if (chance > FUR_DENSITY.inLight + darkness * FUR_DENSITY.inShade) return false;
  return valueNoise(x * 0.2 + 3, y * 0.2, 0) >= FUR_GAPS.inLight - darkness * FUR_GAPS.lessInShade;
}

/** Direction du poil : celle du volume, sinon le long du tube. */
function furAngleAt(volume: Volume | Tube, x: number, y: number): number {
  if (volume.furAngle !== undefined || !('centerline' in volume)) return volume.furAngle || 0;
  let nearest = 0,
    shortest = Infinity;
  volume.centerline.forEach(([centerX, centerY], i) => {
    const distance = (centerX - x) ** 2 + (centerY - y) ** 2;
    if (distance >= shortest) return;
    shortest = distance;
    nearest = i;
  });
  return angleAlong(volume, nearest);
}

/** Direction du tube au point `index` de sa ligne centrale, dans le sens où pousse le poil. */
function angleAlong(body: Tube, index: number): number {
  const [normalX, normalY] = body.normals[index];
  return Math.atan2(-normalX, normalY) + (body.growsBackward ? Math.PI : 0);
}

/** Écart entre deux rangs d'écailles, en part de leur taille : elles se chevauchent. */
const SCALE_ROW_SPACING = 0.72;
/** Rayon d'une écaille, en part de sa taille. */
const SCALE_RADIUS = 0.56;
/** Demi-ouverture de l'arc d'une écaille, en radians. */
const SCALE_ARC = 1.45;
/** Segments de l'arc d'une écaille. */
const SCALE_FACETS = 8;
/** Largeur du trait d'une écaille, en lumière, et ajoutée dans l'ombre. */
const SCALE_LINE = { inLight: 0.154, inShade: 0.21 };
/** Taches sans écailles : plus haut, elles sont plus grandes ; l'ombre les réduit. */
const SCALE_GAPS = { inLight: 0.42, lessInShade: 0.35 };
/** Au-delà de cette ombre, l'écaille passe à l'encre pleine. */
const INKED_SCALE_DARKNESS = 0.3;

/** Un rang d'écailles en travers d'un tube. */
interface ScaleRow {
  center: BeastPoint;
  normal: BeastPoint;
  halfWidth: number;
}

/** Écailles d'un autre style : grandes, toutes dessinées, d'une seule couleur. */
export interface ScaleLook {
  color: string;
  /** Taille par rapport aux écailles détaillées. */
  sizeScale: number;
  lineWidth: number;
}

/** Écailles couchées le long du volume de rang `rank`, là où il est visible. */
export function drawScales(pen: BeastPen, relief: Relief, body: Tube, rank: number, look?: ScaleLook) {
  const { from, to } = body.scales,
    size = body.scales.size * (look?.sizeScale ?? 1);
  scaleRows(body, size * SCALE_ROW_SPACING).forEach(({ center, normal, halfWidth }, row) => {
    const count = Math.max(2, Math.round((halfWidth * (to - from)) / size)),
      angle = Math.atan2(-normal[0], normal[1]) + (body.growsBackward ? Math.PI : 0);
    for (let i = 0; i <= count; i++) {
      // Un rang sur deux est décalé d'une demi-écaille.
      const side = from + ((to - from) * (i + (row % 2) * 0.5)) / count,
        x = center[0] + normal[0] * halfWidth * side,
        y = center[1] + normal[1] * halfWidth * side;
      if (side > to || ownerAt(relief, x, y) !== rank) continue;
      drawScale(pen, relief, [x, y], angle, size, side, look);
    }
  });
}

function drawScale(
  pen: BeastPen,
  relief: Relief,
  [x, y]: BeastPoint,
  angle: number,
  size: number,
  side: number,
  look?: ScaleLook,
) {
  const darkness = darknessAt(relief, x, y);
  if (!look && valueNoise(x * 0.16 + 7, y * 0.16, 0) < SCALE_GAPS.inLight - darkness * SCALE_GAPS.lessInShade) return;
  // Près des bords, l'écaille est vue de côté : elle se resserre.
  const squeeze = Math.sqrt(Math.max(0.25, 1 - side * side * 0.7)),
    arc = Array.from({ length: SCALE_FACETS + 1 }, (_, i): BeastPoint => {
      const facetAngle = angle + ((i * 2) / SCALE_FACETS - 1) * SCALE_ARC;
      return [x + Math.cos(facetAngle) * size * SCALE_RADIUS * squeeze, y + Math.sin(facetAngle) * size * SCALE_RADIUS];
    }),
    width = look?.lineWidth ?? SCALE_LINE.inLight + darkness * SCALE_LINE.inShade;
  pen.strokeCurve(
    arc,
    (t) => width * Math.sin(Math.PI * (0.12 + 0.76 * t)),
    look?.color ?? (darkness > INKED_SCALE_DARKNESS ? pen.tones.ink : pen.tones.hatch),
  );
}

/** Tous les rangs d'écailles d'un tube, ses deux bouts arrondis compris. */
function scaleRows(body: Tube, spacing: number): ScaleRow[] {
  const last = body.centerline.length - 1,
    rows: ScaleRow[] = [];
  let travelled = 0;
  for (let i = 1; i <= last; i++) {
    const [x, y] = body.centerline[i],
      [previousX, previousY] = body.centerline[i - 1];
    travelled += Math.hypot(x - previousX, y - previousY);
    if (travelled < spacing) continue;
    travelled = 0;
    rows.push({ center: [x, y], normal: body.normals[i], halfWidth: body.widths[i] / 2 });
  }
  return [...capScaleRows(body, 0, -1, spacing).reverse(), ...rows, ...capScaleRows(body, last, 1, spacing)];
}

/** Rangs d'écailles dans l'arrondi au bout d'un tube : de plus en plus étroits. */
function capScaleRows(body: Tube, index: number, direction: 1 | -1, spacing: number): ScaleRow[] {
  const [x, y] = tubePoint(body, index, 0),
    normal = body.normals[index],
    radius = body.widths[index] / 2,
    rows: ScaleRow[] = [];
  for (let outward = spacing; outward < radius * 0.97; outward += spacing)
    rows.push({
      center: [x + normal[1] * direction * outward, y - normal[0] * direction * outward],
      normal,
      halfWidth: Math.sqrt(radius * radius - outward * outward),
    });
  return rows;
}
