/**
 * path-sinuosity.service
 * Rend un tracé (route, rivière, frontière…) plus droit ou plus sinueux, et adoucit ses angles et ses crans
 * (un raccord entre deux tracés par exemple), en entier ou sur une partie.
 *
 * Étapes :
 * 1. le tracé est repris à pas réguliers le long de la courbe dessinée (followDrawnCurve, resampleEvenly),
 *    pour que l'effet soit le même partout et que les parties qui ne bougent pas gardent leurs courbes ;
 * 2. pour « Adoucir », le tracé repris est lissé un peu (sur quelques cases), d'autant plus que le réglage est fort :
 *    c'est de ce tracé adouci que partent les étapes suivantes (smoothedBase) ;
 * 3. on en tire deux lignes moyennes (smoothCenterLine) : une très lissée, qui ne garde que le chemin général,
 *    et une peu lissée, qui garde les grands détours ;
 * 4. plus droit : l'écart du tracé à la ligne très lissée est réduit ;
 *    plus sinueux : l'écart à la ligne peu lissée est agrandi, pour accentuer les petits virages sans jeter
 *    les grands détours à la mer ;
 * 5. pour « plus sinueux », des méandres s'ajoutent, pour qu'un trait tout droit puisse onduler aussi ;
 * 6. sur une partie seulement, l'effet s'estompe aux deux bouts de la partie pour que le tracé reste continu.
 *
 * Le réglage part toujours du tracé tel qu'il était au début : revenir à 0 le rend intact.
 * Les deux bouts du tracé ne bougent jamais, ni ses points d'attache (affluent, route qui s'y raccorde, pont…),
 * pour que le reste de la carte reste raccordé.
 * Un tracé terrestre (route, sentier, rue…) n'entre jamais dans l'eau où il n'était pas : là où il y entrerait,
 * l'effet est réduit (keepOutOfWater).
 */
import type { MapPath } from '../models/map.model.js';
import { randomAt, round1 } from '../core/utils/math.util.js';

/** Écart entre deux points du tracé repris, en cases. Plus petit, les méandres sont plus doux mais le tracé plus lourd. */
const RESAMPLE_STEP_IN_CELLS = 0.5;
/** Points pris sur chaque arc de la courbe dessinée, avant la reprise à pas réguliers. */
const POINTS_PER_CURVE_ARC = 8;
/** Portée du lissage de « Adoucir » à 100, en cases : un cran ou un angle plus court que ça disparaît. */
const MAX_SOFTENING_IN_CELLS = 2.5;
/** Longueur, en cases, adoucie de chaque côté d'un raccord entre deux tracés. */
const JOIN_SOFTENING_LENGTH_IN_CELLS = 6;
/** Pour redresser, la ligne moyenne lisse les détours plus courts que la longueur du tracé divisée par ce nombre. */
const STRAIGHT_LINE_LENGTH_DIVISOR = 8;
/** Lissage minimal de la ligne qui sert à redresser, en cases, pour qu'un petit tracé ait aussi des détours à redresser. */
const MIN_STRAIGHT_LINE_SMOOTHING_IN_CELLS = 3;
/** Lissage de la ligne qui sert à faire serpenter, en cases : seuls les virages plus courts sont accentués. */
const WINDING_LINE_SMOOTHING_IN_CELLS = 2;
/** Limite le calcul de la ligne moyenne sur les très longs tracés. */
const MAX_SMOOTHING_PASSES = 800;
/** À +100, les détours existants sont agrandis de ce facteur en plus (×2,5). Au-delà, le tracé se recoupe souvent. */
const MAX_DETOUR_GAIN = 1.5;
/** Écart des méandres ajoutés de part et d'autre de la ligne moyenne à +100, en cases. */
const MEANDER_AMPLITUDE_IN_CELLS = 1.4;
/** Longueur d'une ondulation complète des méandres ajoutés, en cases. */
const MEANDER_WAVELENGTH_IN_CELLS = 10;
/** Un tracé court ondule quand même : au moins ce nombre d'ondulations sur sa longueur. */
const MIN_MEANDERS_PER_PATH = 2;
/** Réductions de l'effet essayées, de la plus faible à la plus forte, pour qu'un point sorte de l'eau. */
const WATER_RETREAT_FACTORS = [1, 0.75, 0.5, 0.25, 0];
/** Portée, en cases, sur laquelle une réduction due à l'eau s'étend autour du point, pour garder une courbe douce. */
const WATER_RETREAT_SPREAD_IN_CELLS = 1.5;
/** Un point d'attache à moins de cette distance du tracé, en cases, le tient en place. */
const ANCHOR_DISTANCE_IN_CELLS = 1;
/** Longueur, en cases, sur laquelle le tracé se libère autour d'un point d'attache. */
const ANCHOR_FADE_IN_CELLS = 3;
/** Part d'une seconde vague plus courte dans les méandres : plus grande, ils paraissent moins réguliers. */
const SECOND_WAVE_SHARE = 0.25;
/** Longueur de la seconde vague, par rapport à la première (pas une fraction simple, pour ne pas se répéter). */
const SECOND_WAVE_LENGTH_RATIO = 0.37;
/** Longueur, en cases, sur laquelle l'effet s'estompe au bord d'une partie modifiée. */
const PORTION_FADE_IN_CELLS = 4;

/** Un réglage de sinuosité en cours sur un tracé, gardé tant que le tracé reste sélectionné. */
export interface SinuosityEdit {
  /** Le tracé modifié. */
  path: MapPath;
  /** Points et largeurs du tracé au début du réglage, pour le rendre intact à 0. */
  originalPoints: number[][];
  originalWidths: number[] | null;
  /** Le même tracé repris à pas réguliers, et ses largeurs reprises au même pas. */
  evenPoints: number[][];
  evenWidths: number[] | null;
  /** Lignes moyennes du tracé repris (même nombre de points) : très lissée pour redresser, peu lissée pour serpenter. */
  straightLine: number[][];
  windingLine: number[][];
  /** Écart entre deux points repris, en unités de dessin. */
  step: number;
  /** Longueur d'une ondulation des méandres ajoutés, en unités de dessin. */
  meanderWavelength: number;
  /** Indices des points repris qui ne bougent pas : là où s'attachent un affluent, une route, un pont… */
  anchorIndices: number[];
  /** Dit si un point de la carte est dans l'eau, pour un tracé qui doit rester à terre ; null pour un tracé d'eau. */
  isWaterAt: ((x: number, y: number) => boolean) | null;
  /** Taille d'une case, en unités de dessin. */
  cellSize: number;
  /** Réglage actuel, de -100 (droit) à 100 (très sinueux). */
  amount: number;
  /** Réglage « Adoucir », de 0 (tel quel) à 100 (angles et crans bien arrondis). */
  softness: number;
  /** Tracé repris et adouci au réglage `softness`, gardé pour ne pas le recalculer à chaque mouvement de la sinuosité. */
  softenedPoints: number[][];
  /** Partie modifiée : indices du premier et du dernier point repris (tout le tracé par défaut). */
  firstIndex: number;
  lastIndex: number;
}

/**
 * Prépare le réglage de sinuosité d'un tracé, à partir de sa forme actuelle.
 * `anchors` : points de la carte qui doivent rester sur le tracé (bouts des tracés qui s'y raccordent, ponts…).
 * `isWaterAt` : pour un tracé terrestre, dit où est l'eau qu'il ne doit pas gagner ; null pour un tracé d'eau.
 */
export function startSinuosityEdit(
  path: MapPath,
  cellSize: number,
  anchors: number[][],
  isWaterAt: ((x: number, y: number) => boolean) | null,
): SinuosityEdit {
  const step = RESAMPLE_STEP_IN_CELLS * cellSize,
    originalWidths = Array.isArray(path.wd) && path.wd.length === path.pts.length ? path.wd.slice() : null,
    curve = followDrawnCurve(path.pts, originalWidths),
    even = resampleEvenly(curve.points, curve.widths, step),
    length = pathLength(path.pts),
    straightSmoothing = Math.max(
      MIN_STRAIGHT_LINE_SMOOTHING_IN_CELLS * cellSize,
      length / STRAIGHT_LINE_LENGTH_DIVISOR,
    );
  return {
    path,
    originalPoints: path.pts.map((point) => point.slice()),
    originalWidths,
    evenPoints: even.points,
    evenWidths: even.widths,
    straightLine: smoothCenterLine(even.points, straightSmoothing / step),
    windingLine: smoothCenterLine(even.points, (WINDING_LINE_SMOOTHING_IN_CELLS * cellSize) / step),
    step,
    meanderWavelength: Math.min(MEANDER_WAVELENGTH_IN_CELLS * cellSize, length / MIN_MEANDERS_PER_PATH),
    anchorIndices: findAnchorIndices(even.points, anchors, ANCHOR_DISTANCE_IN_CELLS * cellSize),
    isWaterAt,
    cellSize,
    amount: 0,
    softness: 0,
    softenedPoints: even.points,
    firstIndex: 0,
    lastIndex: even.points.length - 1,
  };
}

/** Donne au tracé la sinuosité voulue, de -100 (droit) à 100 (très sinueux), 0 le laissant tel qu'au début. */
export function applySinuosity(edit: SinuosityEdit, amount: number) {
  edit.amount = amount;
  redrawPathShape(edit);
}

/** Adoucit les angles et les crans du tracé, de 0 (tel qu'au début) à 100 (bien arrondis). */
export function applySoftness(edit: SinuosityEdit, softness: number) {
  edit.softness = softness;
  edit.softenedPoints =
    softness === 0
      ? edit.evenPoints
      : smoothCenterLine(edit.evenPoints, ((softness / 100) * MAX_SOFTENING_IN_CELLS * edit.cellSize) / edit.step);
  redrawPathShape(edit);
}

/**
 * Adoucit le tracé autour d'un point de raccord (un bout raccordé, ou la jonction de deux tracés mis bout à bout) :
 * le cran laissé par le raccord devient un virage doux. Les bouts du tracé ne bougent pas.
 */
export function softenPathAround(
  path: MapPath,
  cellSize: number,
  joint: number[],
  isWaterAt: ((x: number, y: number) => boolean) | null,
) {
  const edit = startSinuosityEdit(path, cellSize, [], isWaterAt),
    lastIndex = edit.evenPoints.length - 1,
    reach = Math.round(JOIN_SOFTENING_LENGTH_IN_CELLS / RESAMPLE_STEP_IN_CELLS),
    jointIndex = nearestPointIndex(edit.evenPoints, joint);
  if (lastIndex < 2) return;
  edit.firstIndex = Math.max(0, jointIndex - reach);
  edit.lastIndex = Math.min(lastIndex, jointIndex + reach);
  applySoftness(edit, 100);
}

/** Indice du point de la liste le plus proche de `target`. */
function nearestPointIndex(points: number[][], target: number[]): number {
  let nearestIndex = 0;
  points.forEach((point, index) => {
    const nearest = points[nearestIndex];
    if (
      Math.hypot(point[0] - target[0], point[1] - target[1]) <
      Math.hypot(nearest[0] - target[0], nearest[1] - target[1])
    )
      nearestIndex = index;
  });
  return nearestIndex;
}

/** Donne au tracé la forme des deux réglages (sinuosité et douceur) ; tous deux à 0, il redevient intact. */
function redrawPathShape(edit: SinuosityEdit) {
  const path = edit.path;
  if ((edit.amount === 0 && edit.softness === 0) || edit.evenPoints.length < 2) {
    path.pts = edit.originalPoints.map((point) => point.slice());
    if (edit.originalWidths) path.wd = edit.originalWidths.slice();
    return;
  }
  const reshaped = reshapePoints(edit, edit.amount / 100),
    kept = edit.isWaterAt ? keepOutOfWater(edit, reshaped) : reshaped;
  path.pts = kept.map((point) => [round1(point[0]), round1(point[1])]);
  if (edit.evenWidths) path.wd = edit.evenWidths.slice();
}

/** Points du tracé adouci, puis redressé (strength < 0) ou rendu plus sinueux (strength > 0), strength de -1 à 1. */
function reshapePoints(edit: SinuosityEdit, strength: number): number[][] {
  const detourFactor = strength < 0 ? 1 + strength : 1 + strength * MAX_DETOUR_GAIN,
    // un tracé court a des méandres plus serrés, donc moins larges, pour garder leur allure
    meanderScale = edit.meanderWavelength / (MEANDER_WAVELENGTH_IN_CELLS * edit.cellSize),
    meanderAmplitude = Math.max(0, strength) * MEANDER_AMPLITUDE_IN_CELLS * edit.cellSize * meanderScale,
    seed = seedOfPath(edit.path.id),
    centerLine = strength < 0 ? edit.straightLine : edit.windingLine;
  return edit.evenPoints.map((start, index) => {
    const weight = portionWeight(edit, index) * anchorWeight(edit, index);
    if (weight === 0) return start;
    const point = edit.softenedPoints[index],
      center = centerLine[index],
      normal = normalAt(centerLine, index),
      meander = meanderAmplitude * meanderWave(edit, index, seed) * endFade(edit, index),
      x = center[0] + (point[0] - center[0]) * detourFactor + normal[0] * meander,
      y = center[1] + (point[1] - center[1]) * detourFactor + normal[1] * meander;
    return [start[0] + (x - start[0]) * weight, start[1] + (y - start[1]) * weight];
  });
}

/**
 * Ramène vers sa place d'origine chaque point qui entrerait dans l'eau où le tracé n'était pas.
 * La réduction s'étend un peu autour du point (plus forte réduction des voisins, puis moyenne) : le tracé
 * longe l'eau en douceur au lieu de se casser, et aucun point ne se retrouve moins réduit qu'il ne le faut.
 */
function keepOutOfWater(edit: SinuosityEdit, reshaped: number[][]): number[][] {
  const needed = reshaped.map((point, index) => waterRetreatFactor(edit, edit.evenPoints[index], point)),
    spread = Math.max(1, Math.round((WATER_RETREAT_SPREAD_IN_CELLS * edit.cellSize) / edit.step)),
    strictest = needed.map((_, index) => Math.min(...needed.slice(Math.max(0, index - spread), index + spread + 1))),
    factors = strictest.map((_, index) => {
      const around = strictest.slice(Math.max(0, index - spread), index + spread + 1);
      return around.reduce((sum, factor) => sum + factor, 0) / around.length;
    });
  return reshaped.map((point, index) => {
    const start = edit.evenPoints[index],
      factor = factors[index],
      // arrondi avant de vérifier : un dixième peut faire passer un point posé au bord dans la case d'eau voisine
      kept = [round1(start[0] + (point[0] - start[0]) * factor), round1(start[1] + (point[1] - start[1]) * factor)];
    // rare : la moyenne a remis le point dans une autre eau ; il reste alors à sa place
    return waterRetreatFactor(edit, start, kept) === 1 ? kept : start;
  });
}

/** Part du déplacement de `start` vers `target` que le point peut faire sans entrer dans l'eau (1 = tout). */
function waterRetreatFactor(edit: SinuosityEdit, start: number[], target: number[]): number {
  // un tracé qui était déjà dans l'eau (gué, pont) peut y rester
  if (edit.isWaterAt(start[0], start[1])) return 1;
  for (const factor of WATER_RETREAT_FACTORS) {
    const x = start[0] + (target[0] - start[0]) * factor,
      y = start[1] + (target[1] - start[1]) * factor;
    if (!edit.isWaterAt(x, y)) return factor;
  }
  return 0;
}

/**
 * Limite le réglage à la partie du tracé comprise dans le cadre [x0, y0, x1, y1] : du premier au dernier point
 * du tracé qui y tombent. Renvoie false si le cadre ne contient pas au moins deux points du tracé.
 */
export function restrictSinuosityToBox(edit: SinuosityEdit, box: number[]): boolean {
  const [x0, y0, x1, y1] = box,
    insideIndices: number[] = [];
  edit.evenPoints.forEach((point, index) => {
    if (point[0] >= x0 && point[0] <= x1 && point[1] >= y0 && point[1] <= y1) insideIndices.push(index);
  });
  if (insideIndices.length < 2) return false;
  edit.firstIndex = insideIndices[0];
  edit.lastIndex = insideIndices[insideIndices.length - 1];
  return true;
}

/** Points de la partie choisie, tels qu'ils sont dessinés, pour la montrer ; null si le réglage porte sur tout le tracé. */
export function sinuosityPortionPoints(edit: SinuosityEdit): number[][] | null {
  if (edit.firstIndex === 0 && edit.lastIndex === edit.evenPoints.length - 1) return null;
  // à 0, le tracé a repris ses points d'origine : la partie se montre sur sa copie à pas réguliers, de même forme
  const points = edit.amount === 0 ? edit.evenPoints : edit.path.pts;
  return points.slice(edit.firstIndex, edit.lastIndex + 1);
}

/**
 * Points de la courbe telle que le tracé est dessiné (voir tracePolyline) : un arc de parabole autour de chaque
 * point intérieur, d'un milieu de segment au suivant. Les largeurs suivent.
 */
function followDrawnCurve(points: number[][], widths: number[] | null) {
  if (points.length < 3) return { points, widths };
  const curvePoints = [points[0]],
    curveWidths = widths ? [widths[0]] : null,
    middle = (a: number, b: number) => (a + b) / 2;
  for (let i = 1; i < points.length - 1; i++) {
    const start =
        i === 1 ? points[0] : [middle(points[i - 1][0], points[i][0]), middle(points[i - 1][1], points[i][1])],
      end = [middle(points[i][0], points[i + 1][0]), middle(points[i][1], points[i + 1][1])],
      startWidth = widths && (i === 1 ? widths[0] : middle(widths[i - 1], widths[i])),
      endWidth = widths && middle(widths[i], widths[i + 1]);
    for (let k = 1; k <= POINTS_PER_CURVE_ARC; k++) {
      const t = k / POINTS_PER_CURVE_ARC,
        u = 1 - t;
      curvePoints.push([
        u * u * start[0] + 2 * u * t * points[i][0] + t * t * end[0],
        u * u * start[1] + 2 * u * t * points[i][1] + t * t * end[1],
      ]);
      if (curveWidths) curveWidths.push(startWidth + (endWidth - startWidth) * t);
    }
  }
  curvePoints.push(points[points.length - 1]);
  if (curveWidths) curveWidths.push(widths[widths.length - 1]);
  return { points: curvePoints, widths: curveWidths };
}

/** Reprend le tracé avec des points espacés de `step`, en gardant ses deux bouts ; les largeurs suivent. */
function resampleEvenly(points: number[][], widths: number[] | null, step: number) {
  const evenPoints = [points[0].slice()],
    evenWidths = widths ? [widths[0]] : null;
  let carried = 0;
  for (let i = 1; i < points.length; i++) {
    const start = points[i - 1],
      end = points[i],
      segment = Math.hypot(end[0] - start[0], end[1] - start[1]);
    let along = step - carried;
    for (; along < segment; along += step) {
      const t = along / segment;
      evenPoints.push([start[0] + (end[0] - start[0]) * t, start[1] + (end[1] - start[1]) * t]);
      if (evenWidths) evenWidths.push(widths[i - 1] + (widths[i] - widths[i - 1]) * t);
    }
    carried = segment - (along - step);
  }
  evenPoints.push(points[points.length - 1].slice());
  if (evenWidths) evenWidths.push(widths[widths.length - 1]);
  return { points: evenPoints, widths: evenWidths };
}

/**
 * Ligne moyenne : le tracé lissé de nombreuses fois par la moyenne de chaque point avec ses voisins,
 * bouts fixes. `smoothingInPoints` est la portée du lissage, en nombre de points.
 */
function smoothCenterLine(points: number[][], smoothingInPoints: number): number[][] {
  // chaque passe (¼, ½, ¼) étale comme une cloche de variance ½ : il en faut 2 × portée² pour cette portée
  const passes = Math.min(MAX_SMOOTHING_PASSES, Math.round(2 * smoothingInPoints * smoothingInPoints));
  let line = points.map((point) => point.slice());
  for (let pass = 0; pass < passes; pass++) {
    const next = line.map((point) => point.slice());
    for (let i = 1; i < line.length - 1; i++) {
      next[i][0] = (line[i - 1][0] + 2 * line[i][0] + line[i + 1][0]) / 4;
      next[i][1] = (line[i - 1][1] + 2 * line[i][1] + line[i + 1][1]) / 4;
    }
    line = next;
  }
  return line;
}

/** Direction perpendiculaire à la ligne moyenne au point `index` (longueur 1). */
function normalAt(line: number[][], index: number): number[] {
  const before = line[Math.max(0, index - 1)],
    after = line[Math.min(line.length - 1, index + 1)],
    dx = after[0] - before[0],
    dy = after[1] - before[1],
    length = Math.hypot(dx, dy) || 1;
  return [-dy / length, dx / length];
}

/** Ondulation des méandres ajoutés, entre -1 et 1 : deux vagues de longueurs différentes, pour qu'elle soit moins régulière. */
function meanderWave(edit: SinuosityEdit, index: number, seed: number): number {
  const distance = index * edit.step,
    wavelength = edit.meanderWavelength,
    phase = randomAt(1, 0, seed) * Math.PI * 2,
    secondPhase = randomAt(2, 0, seed) * Math.PI * 2;
  return (
    (1 - SECOND_WAVE_SHARE) * Math.sin((distance / wavelength) * Math.PI * 2 + phase) +
    SECOND_WAVE_SHARE * Math.sin((distance / (wavelength * SECOND_WAVE_LENGTH_RATIO)) * Math.PI * 2 + secondPhase)
  );
}

/** Les méandres ajoutés s'éteignent près des bouts du tracé, sur un quart d'ondulation, pour que les bouts ne bougent pas. */
function endFade(edit: SinuosityEdit, index: number): number {
  const fadeInPoints = Math.max(1, edit.meanderWavelength / 4 / edit.step),
    fromEnd = Math.min(index, edit.evenPoints.length - 1 - index);
  return smoothStep(fromEnd / fadeInPoints);
}

/** Part de l'effet appliquée au point `index` : 1 dans la partie modifiée, 0 hors d'elle, en fondu à ses bords. */
function portionWeight(edit: SinuosityEdit, index: number): number {
  if (index < edit.firstIndex || index > edit.lastIndex) return 0;
  const fadeInPoints = Math.max(
      1,
      Math.min((PORTION_FADE_IN_CELLS * edit.cellSize) / edit.step, (edit.lastIndex - edit.firstIndex) / 2),
    ),
    lastPoint = edit.evenPoints.length - 1,
    // un bord de partie qui est aussi un bout du tracé n'a pas besoin de fondu : le bout est déjà fixe
    fromStart = edit.firstIndex === 0 ? Infinity : index - edit.firstIndex,
    fromEnd = edit.lastIndex === lastPoint ? Infinity : edit.lastIndex - index;
  return smoothStep(Math.min(fromStart, fromEnd) / fadeInPoints);
}

/** Indices des points du tracé les plus proches de chaque point d'attache qui touche le tracé ailleurs qu'à ses bouts. */
function findAnchorIndices(points: number[][], anchors: number[][], maxDistance: number): number[] {
  const indices: number[] = [];
  for (const anchor of anchors) {
    let nearestIndex = -1,
      nearestDistance = maxDistance;
    points.forEach((point, index) => {
      const distance = Math.hypot(point[0] - anchor[0], point[1] - anchor[1]);
      if (distance <= nearestDistance) {
        nearestDistance = distance;
        nearestIndex = index;
      }
    });
    // les bouts du tracé sont déjà fixes : un tracé qui s'y raccorde ne retient pas le reste
    if (nearestIndex > 0 && nearestIndex < points.length - 1) indices.push(nearestIndex);
  }
  return indices;
}

/** Part de l'effet laissée au point `index` par les points d'attache : 0 sur eux, 1 assez loin d'eux. */
function anchorWeight(edit: SinuosityEdit, index: number): number {
  const fadeInPoints = Math.max(1, (ANCHOR_FADE_IN_CELLS * edit.cellSize) / edit.step);
  let weight = 1;
  for (const anchorIndex of edit.anchorIndices)
    weight = Math.min(weight, smoothStep(Math.abs(index - anchorIndex) / fadeInPoints));
  return weight;
}

/** Passage en douceur de 0 à 1 quand `t` va de 0 à 1. */
function smoothStep(t: number): number {
  const clamped = Math.max(0, Math.min(1, t));
  return clamped * clamped * (3 - 2 * clamped);
}

/** Longueur totale d'une ligne brisée. */
function pathLength(points: number[][]): number {
  let length = 0;
  for (let i = 1; i < points.length; i++)
    length += Math.hypot(points[i][0] - points[i - 1][0], points[i][1] - points[i - 1][1]);
  return length;
}

/** Graine tirée de l'identifiant du tracé : le même tracé ondule toujours de la même façon. */
function seedOfPath(id: string): number {
  let seed = 0;
  for (let i = 0; i < id.length; i++) seed = (Math.imul(seed, 31) + id.charCodeAt(i)) | 0;
  return seed;
}
