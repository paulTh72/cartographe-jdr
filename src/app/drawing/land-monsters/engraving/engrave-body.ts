/**
 * engrave-body
 * Dessine un groupe de volumes fondus ensemble : un seul contour, une seule ombre.
 *
 * Étapes : contour plus épais à l'ombre, aplats, ventre et marques, lavis d'ombre et de lumière, habillage (hachures, poils,
 * écailles), puis contour des membres qui passent devant le corps.
 */
import type { BeastToneName } from '../land-monster-tones.js';
import { BeastPoint, distanceToOutline, isClockwise, isInside, smoothRamp } from './beast-points.js';
import type { BeastPen } from './beast-pen.js';
import { CELL_SIZE } from './outline-depth.js';
import { computeRelief, darknessAt, NO_VOLUME, Relief } from './relief.js';
import { drawFur, drawHatches, drawScales, strokeWithWidths } from './skin-textures.js';
import { reliefOutline, Tube, tubePoint, tubeSide, Volume } from './volumes.js';
import { createMemoryCanvas } from '../../../core/utils/canvas.util.js';

/** Réglages d'un groupe de volumes, tous facultatifs. */
export interface EngravingSettings {
  tone?: BeastToneName;
  /** Épaisseur du contour. */
  outline?: number;
  /** Adoucit le relief : plus haut, les bosses se fondent. */
  smoothing?: number;
  hatchAngle?: number;
  hatchSpacing?: number;
  /** Longueur des poils ; sans elle, la peau est nue et hachurée. */
  furLength?: number;
  furSpacing?: number;
  /** Peint le ventre ou les marques du pelage, sous le lavis, les poils et les écailles. */
  paintMarkings?: () => void;
}

/** Force du lavis d'ombre et du lavis de lumière. */
const WASH = { shade: 0.26, glow: 0.1 };
/** Ombre où le lavis commence, et où il est au plus fort. */
const SHADE_RANGE = { start: 0.2, full: 1.1 };
/** Ombre où la lumière disparaît, et où elle est au plus fort. */
const GLOW_RANGE = { gone: 0.3, full: 0.04 };
/** Ombre des mèches qui dépassent du relief. */
const TUFT_DARKNESS = 0.75;
/** Flou ajouté au relief de tous les groupes : plus haut, les ombres sont plus douces. */
const EXTRA_SMOOTHING = 3;
/** Hachures de la peau nue : espacées, dans les creux seulement. */
const SKIN_HATCH = { width: 0.21, startDarkness: 0.42, spacingScale: 1.5 };
/** Hachures sous le poil : dans les ombres profondes seulement. */
const FUR_HATCH = { width: 0.22, startDarkness: 0.62, spacing: 0.8, extraAngle: 0.3 };
/** Contour d'un bord en mèches : fin et régulier. */
const SHAGGY_LINE_WIDTH = 0.42;

/** Dessine un groupe de volumes et rend son relief. */
export function engraveBody(pen: BeastPen, parts: Volume[], settings: EngravingSettings = {}): Relief {
  const { tone = 'base', outline = 0.55, smoothing = 2 } = settings,
    { rendering } = pen,
    volumes = rendering?.hasSmoothEdges ? parts.map(withoutShaggyEdge) : parts,
    relief = computeRelief(volumes, smoothing + EXTRA_SMOOTHING),
    fillVolume = (volume: Volume) => pen.fillOutline(volume.outline, pen.tones[volume.tone || tone]);
  for (const volume of volumes) {
    if (rendering) rendering.strokeOutline(pen, volume, outline);
    else strokeOutline(pen, volume, outline);
  }
  volumes.forEach(fillVolume);
  if (settings.paintMarkings) {
    pen.inside(volumes, settings.paintMarkings);
    volumes.filter((volume) => volume.coversBelly).forEach(fillVolume);
  }
  pen.inside(volumes, () => {
    if (rendering) {
      rendering.dressSkin(pen, relief, volumes, settings);
      return;
    }
    paintWash(pen, relief, WASH);
    dressSkin(pen, relief, volumes, settings);
  });
  for (const volume of volumes) if (volume.creaseReach) drawCrease(pen, relief, volume, volumes, outline * 1.25);
  return relief;
}

/** Le même volume avec un bord lisse, pour les styles sans mèches. */
function withoutShaggyEdge(volume: Volume): Volume {
  return { ...volume, outline: reliefOutline(volume), smoothOutline: undefined };
}

/** Contour d'un volume, plus épais du côté de l'ombre (à droite et dessous). */
function strokeOutline(pen: BeastPen, volume: Volume, width: number) {
  const { context, tones } = pen,
    points = volume.outline,
    outward = isClockwise(points) ? 1 : -1;
  context.strokeStyle = tones.ink;
  context.lineCap = volume.smoothOutline ? 'butt' : 'round';
  points.forEach(([x, y], i) => {
    const [nextX, nextY] = points[(i + 1) % points.length],
      length = Math.hypot(nextX - x, nextY - y) || 1,
      towardShade = (((nextY - y) * 0.6 - (nextX - x) * 0.7) / length) * outward;
    context.lineWidth = volume.smoothOutline ? SHAGGY_LINE_WIDTH : width * (1.26 + 1.02 * towardShade) + 0.25;
    context.beginPath();
    context.moveTo(x, y);
    context.lineTo(nextX, nextY);
    context.stroke();
  });
}

/** Lavis d'ombre et de lumière : une petite image, une case par point, agrandie en douceur sur le corps. */
export function paintWash(pen: BeastPen, relief: Relief, wash: { shade: number; glow: number }) {
  const { left, top, columns, rows } = relief.area,
    { shade, glow } = pen.tones,
    canvas = createMemoryCanvas();
  canvas.width = columns;
  canvas.height = rows;
  const canvasContext = canvas.getContext('2d'),
    pixels = canvasContext.createImageData(columns, rows);
  relief.owners.forEach((owner, cell) => {
    const darkness = owner === NO_VOLUME ? TUFT_DARKNESS : relief.darkness[cell],
      shadeAlpha = smoothRamp(SHADE_RANGE.start, SHADE_RANGE.full, darkness) * wash.shade,
      glowAlpha = smoothRamp(GLOW_RANGE.gone, GLOW_RANGE.full, darkness) * wash.glow;
    pixels.data.set(shadeAlpha > 0 ? shade : glow, cell * 4);
    pixels.data[cell * 4 + 3] = 255 * Math.max(shadeAlpha, glowAlpha);
  });
  canvasContext.putImageData(pixels, 0, 0);
  pen.context.imageSmoothingEnabled = true;
  pen.context.imageSmoothingQuality = 'high';
  const x = (left - 0.5) * CELL_SIZE,
    y = (top - 0.5) * CELL_SIZE;
  pen.context.drawImage(canvas, x, y, columns * CELL_SIZE, rows * CELL_SIZE);
}

/** Poils ou hachures, puis écailles des volumes qui en ont. */
function dressSkin(pen: BeastPen, relief: Relief, volumes: Volume[], settings: EngravingSettings) {
  const { hatchAngle = 0.5, hatchSpacing = 0.62, furLength, furSpacing = 0.95 } = settings;
  if (furLength) {
    drawFur(pen, relief, volumes, { length: furLength, spacing: furSpacing });
    drawHatches(pen, relief, { ...FUR_HATCH, angle: hatchAngle + FUR_HATCH.extraAngle });
  } else {
    drawHatches(pen, relief, { ...SKIN_HATCH, angle: hatchAngle, spacing: hatchSpacing * SKIN_HATCH.spacingScale });
  }
  volumes.forEach((volume, rank) => {
    if (volume.scales && 'centerline' in volume) drawScales(pen, relief, volume as Tube, rank);
  });
}

/** Le contour d'un membre qui cache le ventre reste au moins aussi marqué que cela. */
const COVERING_CREASE = 0.55;
/** Un morceau de contour plus court (en points) paraîtrait un accident ; il y en a plus devant un ventre peint. */
const SHORTEST_CREASE = { plain: 4, covering: 10 };

/** Contour d'un membre posé sur le corps : net au bord, il s'éteint en montant dans le corps. */
function drawCrease(pen: BeastPen, relief: Relief, limb: Volume, volumes: Volume[], width: number) {
  const outline = reliefOutline(limb),
    others = volumes.filter((volume) => volume !== limb).map(reliefOutline),
    depths = outline.map(([x, y]) => depthInside(others, x, y)),
    // On part d'un point hors du corps, pour ne pas couper un trait en deux.
    start = Math.max(0, depths.indexOf(0)),
    shortest = limb.coversBelly ? SHORTEST_CREASE.covering : SHORTEST_CREASE.plain,
    faintest = limb.coversBelly ? COVERING_CREASE : 0;
  let stroke: BeastPoint[] = [],
    widths: number[] = [];
  for (let step = 0; step <= outline.length; step++) {
    const i = (start + step) % outline.length,
      [x, y] = outline[i];
    if (depths[i] > 0 && depths[i] < limb.creaseReach) {
      const strength = Math.max(faintest, smoothRamp(0.12, 0.5, darknessAt(relief, x, y)));
      stroke.push([x, y]);
      widths.push(width * (1 - depths[i] / limb.creaseReach) ** 0.7 * strength);
      continue;
    }
    if (stroke.length >= shortest) strokeWithWidths(pen, stroke, widths, pen.tones.line);
    [stroke, widths] = [[], []];
  }
}

/** Distance au bord le plus éloigné des contours qui contiennent ce point ; 0 s'il est en dehors de tous. */
function depthInside(outlines: BeastPoint[][], x: number, y: number): number {
  let depth = 0;
  for (const outline of outlines)
    if (isInside(outline, x, y)) depth = Math.max(depth, distanceToOutline(outline, x, y));
  return depth;
}

/** Opacité de la couleur du ventre. */
const BELLY_ALPHA = 0.75;

/** Réglages des plaques du ventre. */
export interface BellySettings {
  /** Côté du tube où le ventre commence ; il va jusqu'au bord. */
  from: number;
  /** Écart entre deux plaques. */
  spacing: number;
  /** Nombre de points du tube sur lesquels la couleur apparaît peu à peu. */
  fadeLength?: number;
}

/** Ventre d'un tube : bande claire en travers de laquelle sont dessinées des plaques. */
export function paintBellyPlates(pen: BeastPen, body: Tube, belly: BellySettings) {
  const { context, tones } = pen,
    { from, spacing, fadeLength = 0 } = belly,
    upper = tubeSide(body, from),
    lower = tubeSide(body, 1);
  for (let i = 0; i < fadeLength; i++) {
    context.globalAlpha = (BELLY_ALPHA * i) / fadeLength;
    pen.fillOutline([upper[i], upper[i + 1], lower[i + 1], lower[i]], tones.belly);
  }
  context.globalAlpha = BELLY_ALPHA;
  pen.fillOutline([...upper.slice(fadeLength), ...lower.slice(fadeLength).reverse()], tones.belly);
  context.globalAlpha = 1;
  let travelled = 0;
  for (let i = 1; i < upper.length - 1; i++) {
    const [x, y] = body.centerline[i],
      [previousX, previousY] = body.centerline[i - 1];
    travelled += Math.hypot(x - previousX, y - previousY);
    if (travelled < spacing || i < fadeLength / 2) continue;
    travelled = 0;
    pen.line([upper[i], tubePoint(body, Math.min(upper.length - 1, i + 2), (from + 1) / 2), lower[i]], 0.34, tones.ink);
  }
  pen.line(
    upper.slice(fadeLength).filter((_, i) => i % 6 === 0),
    0.3,
    tones.ink,
  );
}
