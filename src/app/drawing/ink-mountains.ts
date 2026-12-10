/**
 * ink-mountains
 * Montagnes des styles à l'encre, aux formes naturelles plutôt qu'en pyramides.
 *
 * Chaque montagne prend une silhouette parmi quatre (pic, double sommet, épaulée, dôme),
 * retournée ou non, avec des points décalés au hasard et des petits crans sur la crête.
 * Deux manières de la dessiner :
 *  - crêtes dentelées : contour fermé, versant à l'ombre teinté et hachuré le long de la pente ;
 *  - gravure ancienne : seule la crête est encrée, des contreforts descendent des creux,
 *    hachures denses et courtes côté ombre, le pied reste ouvert.
 */
import { inkColor } from '../core/render-style.js';
import { randomAt } from '../core/utils/math.util.js';

/** Manière de dessiner les montagnes d'un style à l'encre. */
export type InkMountainShape = 'jaggedCrests' | 'engraving';

type Point = [number, number];

/** Crête d'une montagne : points du pied gauche au pied droit, et position du sommet principal. */
interface MountainOutline {
  points: Point[];
  peakIndex: number;
  /** Tirage propre à cette montagne (même montagne, même forme à chaque rendu). */
  random: (key: number) => number;
}

/** Une silhouette de base, en coordonnées normalisées : u de -1 (pied gauche) à 1, v de 0 (pied) à 1 (sommet). */
interface Silhouette {
  points: Point[];
  peakIndex: number;
}

/* Une silhouette par ligne : plus lisible que les coordonnées une à une. */
// prettier-ignore
const SILHOUETTES: Silhouette[] = [
  // pic
  { points: [[-1, 0], [-0.85, 0.12], [-0.55, 0.42], [-0.3, 0.62], [-0.05, 1], [0.2, 0.74], [0.45, 0.55], [0.72, 0.28], [1, 0]], peakIndex: 4 },
  // double sommet
  { points: [[-1, 0], [-0.82, 0.16], [-0.55, 0.6], [-0.35, 0.86], [-0.15, 0.66], [0.12, 1], [0.38, 0.7], [0.7, 0.32], [1, 0]], peakIndex: 5 },
  // épaulée
  { points: [[-1, 0], [-0.8, 0.22], [-0.5, 0.78], [-0.3, 1], [-0.05, 0.78], [0.25, 0.66], [0.55, 0.5], [0.8, 0.22], [1, 0]], peakIndex: 3 },
  // dôme
  { points: [[-1, 0], [-0.86, 0.14], [-0.6, 0.5], [-0.3, 0.86], [0.02, 1], [0.32, 0.88], [0.62, 0.52], [0.86, 0.16], [1, 0]], peakIndex: 4 },
];

/** Décalage maximal des points de la silhouette, en largeur (part de la demi-largeur). */
const SILHOUETTE_SHIFT = 0.14;
/** Les points autres que le sommet gardent entre 90 % et 110 % de leur hauteur, plafonnée sous le sommet. */
const HEIGHT_SPREAD = 0.2;
const MAX_SHOULDER_HEIGHT = 0.95;
/** Hauteur des crans de la crête (part de la hauteur) : plus grand, la crête paraît déchiquetée. */
const CRESTS_NOTCH_DEPTH = 0.09;
const ENGRAVING_NOTCH_DEPTH = 0.12;
/** La gravure déborde un peu de la place prévue : sans contour au pied, elle paraît sinon plus petite. */
const ENGRAVING_WIDTH_FACTOR = 1.1;
const ENGRAVING_HEIGHT_FACTOR = 1.08;
const CRESTS_SIZE_FACTOR = 1.05;
/** Écart entre deux hachures du versant à l'ombre (crêtes dentelées). */
const CRESTS_HATCH_GAP = 1.8;
/** Écart le long de la crête entre deux hachures de la gravure. */
const ENGRAVING_HATCH_GAP = 1.3;
/** Un contrefort plus court que cette part de la hauteur n'est pas tracé : il ferait une tache. */
const MIN_SPUR_LENGTH = 0.15;

const MOUNTAIN_INK = '#241a12';
/** Couleurs d'origine du flanc éclairé, du flanc à l'ombre et de la neige, passées au parchemin par `inkColor`. */
const ROCK_LIGHT = '#d7cbb4';
const ROCK_SHADOW = '#9a8b76';
const SNOW_LIGHT = '#eef2f5';
const SNOW_SHADOW = '#aebccb';

/** Clé de tirage des montagnes, pour ne pas reprendre les tirages des autres décors. */
const RANDOM_KEY = 71;

/** Dessine une montagne à l'encre, pied centré en (cx, base), de demi-largeur halfWidth. */
export function drawInkMountain(
  c: CanvasRenderingContext2D,
  cx: number,
  base: number,
  halfWidth: number,
  height: number,
  snowy: boolean,
  shape: InkMountainShape,
) {
  if (shape === 'engraving') drawEngraving(c, cx, base, halfWidth, height, snowy);
  else drawJaggedCrests(c, cx, base, halfWidth, height, snowy);
}

/** Crête de la montagne : silhouette tirée au hasard, décalée, puis crantée. */
function buildOutline(
  cx: number,
  base: number,
  halfWidth: number,
  height: number,
  notchDepth: number,
): MountainOutline {
  // La position de la montagne lui sert de graine : elle garde sa forme d'un rendu à l'autre.
  const random = (key: number) => randomAt(Math.round(cx * 8), Math.round(base * 8), RANDOM_KEY * 100 + key);
  const silhouette = SILHOUETTES[Math.floor(random(1) * SILHOUETTES.length)];
  const mirrored = random(2) < 0.5;
  const last = silhouette.points.length - 1;
  const normalized: Point[] = silhouette.points.map(([u, v], i) => {
    if (i === 0 || i === last) return [mirrored ? -u : u, v];
    const shiftedU = (mirrored ? -u : u) + (random(10 + i) - 0.5) * SILHOUETTE_SHIFT;
    const heightFactor = 1 - HEIGHT_SPREAD / 2 + random(20 + i) * HEIGHT_SPREAD;
    return [shiftedU, i === silhouette.peakIndex ? 1 : Math.min(v * heightFactor, MAX_SHOULDER_HEIGHT)];
  });
  if (mirrored) normalized.reverse();
  const peakIndex = mirrored ? last - silhouette.peakIndex : silhouette.peakIndex;
  const corners = normalized.map(([u, v]): Point => [cx + u * halfWidth, base - v * height]);
  return addNotches(corners, peakIndex, halfWidth, height, notchDepth, random);
}

/** Ajoute un point un peu décalé entre deux points de la crête (pas aux pieds), pour la rendre irrégulière. */
function addNotches(
  corners: Point[],
  peakIndex: number,
  halfWidth: number,
  height: number,
  notchDepth: number,
  random: (key: number) => number,
): MountainOutline {
  const points: Point[] = [];
  let newPeakIndex = 0;
  for (let i = 0; i < corners.length; i++) {
    if (i === peakIndex) newPeakIndex = points.length;
    points.push(corners[i]);
    if (i === 0 || i >= corners.length - 2) continue;
    const [x0, y0] = corners[i],
      [x1, y1] = corners[i + 1];
    // le cran descend plus souvent qu'il ne monte : la crête reste sous ses sommets
    points.push([
      (x0 + x1) / 2 + (random(40 + i) - 0.5) * halfWidth * 0.08,
      (y0 + y1) / 2 + (random(50 + i) - 0.3) * height * notchDepth,
    ]);
  }
  return { points, peakIndex: newPeakIndex, random };
}

/** Trace la ligne brisée de la crête (sans beginPath), du point `from` au point `to` inclus. */
function traceRidge(c: CanvasRenderingContext2D, points: Point[], from = 0, to = points.length - 1) {
  c.moveTo(points[from][0], points[from][1]);
  for (let i = from + 1; i <= to; i++) c.lineTo(points[i][0], points[i][1]);
}

/* ------------------------------------------------------------------ */
/* Crêtes dentelées                                                    */
/* ------------------------------------------------------------------ */

/** Arête qui descend du sommet au pied, côté ombre, avec deux coudes. */
function shadowSpine(outline: MountainOutline, base: number, halfWidth: number, height: number): Point[] {
  const [x, y] = outline.points[outline.peakIndex],
    random = outline.random;
  return [
    [x, y],
    [x + halfWidth * (0.08 + random(60) * 0.1), y + height * 0.35],
    [x + halfWidth * (0.02 + random(61) * 0.1), y + height * 0.65],
    [x + halfWidth * (0.18 + random(62) * 0.12), base],
  ];
}

/** Trace le versant à l'ombre : de l'arête jusqu'au pied droit, en suivant la crête. */
function traceShadowSide(c: CanvasRenderingContext2D, outline: MountainOutline, spine: Point[]) {
  c.beginPath();
  c.moveTo(spine[0][0], spine[0][1]);
  for (let i = outline.peakIndex + 1; i < outline.points.length; i++)
    c.lineTo(outline.points[i][0], outline.points[i][1]);
  for (let i = spine.length - 1; i >= 0; i--) c.lineTo(spine[i][0], spine[i][1]);
  c.closePath();
}

/** Montagne aux crêtes dentelées : contour fermé, versant à l'ombre teinté et hachuré. */
function drawJaggedCrests(
  c: CanvasRenderingContext2D,
  cx: number,
  base: number,
  halfWidth: number,
  height: number,
  snowy: boolean,
) {
  const outline = buildOutline(
    cx,
    base,
    halfWidth * CRESTS_SIZE_FACTOR,
    height * CRESTS_SIZE_FACTOR,
    CRESTS_NOTCH_DEPTH,
  );
  const spine = shadowSpine(outline, base, halfWidth, height);
  c.beginPath();
  traceRidge(c, outline.points);
  c.closePath();
  c.fillStyle = inkColor(snowy ? SNOW_LIGHT : ROCK_LIGHT);
  c.fill();
  c.save();
  c.clip();
  traceShadowSide(c, outline, spine);
  c.fillStyle = inkColor(snowy ? SNOW_SHADOW : ROCK_SHADOW);
  c.fill();
  c.restore();
  if (!snowy) hatchShadowSide(c, outline, spine, base, halfWidth, height);
  drawLitSideRidges(c, outline, spine, base, halfWidth);
  c.strokeStyle = MOUNTAIN_INK;
  c.lineWidth = 0.8;
  c.lineJoin = 'round';
  c.beginPath();
  traceRidge(c, outline.points);
  c.stroke();
}

/** Hachures du versant à l'ombre, parallèles, qui suivent la pente. */
function hatchShadowSide(
  c: CanvasRenderingContext2D,
  outline: MountainOutline,
  spine: Point[],
  base: number,
  halfWidth: number,
  height: number,
) {
  c.save();
  traceShadowSide(c, outline, spine);
  c.clip();
  c.strokeStyle = MOUNTAIN_INK;
  c.globalAlpha = 0.6;
  c.lineWidth = 0.4;
  c.beginPath();
  const count = Math.max(4, Math.round((halfWidth * 2) / CRESTS_HATCH_GAP)),
    left = spine[0][0],
    right = outline.points[outline.points.length - 1][0];
  for (let k = 0; k <= count; k++) {
    const x = left + ((right - left) * k) / count;
    c.moveTo(x, base - height * 1.1);
    c.lineTo(x + halfWidth * 0.22, base + 1);
  }
  c.stroke();
  c.restore();
}

/** Arêtes secondaires du versant éclairé, et haut de l'arête d'ombre. */
function drawLitSideRidges(
  c: CanvasRenderingContext2D,
  outline: MountainOutline,
  spine: Point[],
  base: number,
  halfWidth: number,
) {
  c.strokeStyle = MOUNTAIN_INK;
  c.lineWidth = 0.45;
  c.globalAlpha = 0.7;
  c.beginPath();
  for (let i = 1; i < outline.peakIndex; i += 2) {
    const [x, y] = outline.points[i];
    c.moveTo(x, y);
    c.lineTo(x + halfWidth * 0.06, y + (base - y) * 0.45);
  }
  traceRidge(c, spine, 0, 2);
  c.stroke();
  c.globalAlpha = 1;
}

/* ------------------------------------------------------------------ */
/* Gravure ancienne                                                    */
/* ------------------------------------------------------------------ */

/** Montagne gravée : crête encrée, contreforts et hachures denses, pied ouvert. */
function drawEngraving(
  c: CanvasRenderingContext2D,
  cx: number,
  base: number,
  halfWidth: number,
  height: number,
  snowy: boolean,
) {
  const outline = buildOutline(
    cx,
    base,
    halfWidth * ENGRAVING_WIDTH_FACTOR,
    height * ENGRAVING_HEIGHT_FACTOR,
    ENGRAVING_NOTCH_DEPTH,
  );
  c.beginPath();
  traceRidge(c, outline.points);
  c.closePath();
  c.fillStyle = inkColor(snowy ? SNOW_LIGHT : ROCK_LIGHT);
  c.globalAlpha = 0.85;
  c.fill();
  c.globalAlpha = 1;
  drawSpurs(c, outline, base, halfWidth, height);
  if (!snowy) hatchBelowRidge(c, outline, base, halfWidth);
  drawEngravedRidge(c, outline);
}

/** Contreforts : de chaque point de la crête, un trait qui descend en s'écartant du sommet. */
function drawSpurs(
  c: CanvasRenderingContext2D,
  outline: MountainOutline,
  base: number,
  halfWidth: number,
  height: number,
) {
  const { points, peakIndex, random } = outline;
  c.strokeStyle = MOUNTAIN_INK;
  c.lineWidth = 0.5;
  c.globalAlpha = 0.75;
  c.beginPath();
  for (let i = 1; i < points.length - 1; i++) {
    if (i === peakIndex) continue;
    const [x, y] = points[i],
      side = i < peakIndex ? -1 : 1,
      length = (base - y) * (0.45 + random(80 + i) * 0.3);
    if (length < height * MIN_SPUR_LENGTH) continue;
    c.moveTo(x, y);
    c.quadraticCurveTo(x + side * halfWidth * 0.04, y + length * 0.5, x + side * halfWidth * 0.16, y + length);
  }
  // l'arête principale descend du sommet presque jusqu'au pied
  const [peakX, peakY] = points[peakIndex];
  c.moveTo(peakX, peakY);
  c.quadraticCurveTo(peakX + halfWidth * 0.12, peakY + height * 0.45, peakX + halfWidth * 0.08, base - height * 0.08);
  c.stroke();
  c.globalAlpha = 1;
}

/** Hachures courtes et serrées qui tombent de la crête, du sommet au pied droit (côté ombre). */
function hatchBelowRidge(c: CanvasRenderingContext2D, outline: MountainOutline, base: number, halfWidth: number) {
  const { points, peakIndex, random } = outline;
  c.strokeStyle = MOUNTAIN_INK;
  c.lineWidth = 0.38;
  c.globalAlpha = 0.6;
  c.beginPath();
  for (let i = peakIndex; i < points.length - 1; i++) {
    const [x0, y0] = points[i],
      [x1, y1] = points[i + 1],
      count = Math.max(2, Math.round(Math.hypot(x1 - x0, y1 - y0) / ENGRAVING_HATCH_GAP));
    for (let k = 0; k < count; k++) {
      const t = k / count,
        x = x0 + (x1 - x0) * t,
        y = y0 + (y1 - y0) * t,
        length = (base - y) * (0.35 + random(200 + i * 10 + k) * 0.45);
      c.moveTo(x, y + 0.4);
      c.lineTo(x - halfWidth * 0.05, y + length);
    }
  }
  c.stroke();
  c.globalAlpha = 1;
}

/** Encre la crête d'un trait net, et les deux pentes du pied d'un trait plus léger. */
function drawEngravedRidge(c: CanvasRenderingContext2D, outline: MountainOutline) {
  const { points } = outline,
    last = points.length - 1;
  c.save();
  c.strokeStyle = MOUNTAIN_INK;
  c.lineWidth = 0.85;
  c.lineJoin = 'round';
  c.lineCap = 'round';
  c.beginPath();
  traceRidge(c, points, 1, last - 1);
  c.stroke();
  c.lineWidth = 0.5;
  c.globalAlpha = 0.7;
  c.beginPath();
  traceRidge(c, points, 0, 1);
  traceRidge(c, points, last - 1, last);
  c.stroke();
  c.restore();
}
