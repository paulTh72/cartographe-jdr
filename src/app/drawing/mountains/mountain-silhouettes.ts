/**
 * mountain-silhouettes
 * Les silhouettes fixes des montagnes peintes (aquarelle, brigandine, atlas) : pic, double sommet
 * et épaulée, choisies par Paul. Elles s'ajoutent au dessin classique de chaque style, qui reste
 * la quatrième forme possible.
 *
 * Une silhouette ne change que de taille et de sens (miroir) : sa crête est dessinée une fois pour toutes.
 * Ce fichier transforme une silhouette en points sur la carte, avec l'arête qui sépare le versant
 * éclairé (à gauche, la lumière vient d'en haut à gauche) du versant à l'ombre.
 */
import { randomAt } from '../../core/utils/math.util.js';

/** Un point du dessin. */
export type Point = [number, number];

/** Une silhouette en coordonnées normalisées : u de -1 (pied gauche) à 1, v de 0 (pied) à 1 (sommet). */
interface Silhouette {
  points: Point[];
  peakIndex: number;
}

/* Une silhouette par ligne : plus lisible que les coordonnées une à une. Aucune n'est symétrique. */
// prettier-ignore
const SILHOUETTES: Silhouette[] = [
  // pic : un sommet pointu, un petit cran sur chaque pente
  { points: [[-1, 0], [-0.8, 0.16], [-0.66, 0.3], [-0.56, 0.33], [-0.42, 0.54], [-0.3, 0.64], [-0.2, 0.8], [-0.04, 1], [0.1, 0.86], [0.18, 0.8], [0.32, 0.64], [0.44, 0.58], [0.6, 0.38], [0.78, 0.2], [1, 0]], peakIndex: 7 },
  // double sommet : deux pointes, la droite plus haute
  { points: [[-1, 0], [-0.8, 0.2], [-0.62, 0.46], [-0.5, 0.62], [-0.38, 0.86], [-0.3, 0.82], [-0.18, 0.66], [-0.06, 0.7], [0.06, 0.84], [0.18, 1], [0.3, 0.82], [0.44, 0.68], [0.6, 0.46], [0.8, 0.2], [1, 0]], peakIndex: 9 },
  // épaulée : sommet à gauche, longue épaule qui descend à droite
  { points: [[-1, 0], [-0.84, 0.24], [-0.68, 0.58], [-0.54, 0.8], [-0.4, 1], [-0.28, 0.88], [-0.12, 0.8], [0.04, 0.75], [0.2, 0.7], [0.36, 0.58], [0.52, 0.5], [0.7, 0.32], [0.86, 0.14], [1, 0]], peakIndex: 4 },
];

/** Formes possibles d'une montagne : le dessin classique du style, puis chaque silhouette. */
const SHAPE_COUNT = SILHOUETTES.length + 1;

/** Où l'arête d'ombre descend du sommet, en part de la demi-largeur (x) et de la hauteur (y) sous le sommet. */
const SPINE_BENDS: Point[] = [
  [0.12, 0.34],
  [0.05, 0.66],
];
/** Pied de l'arête d'ombre, à droite du sommet, en part de la demi-largeur. */
const SPINE_FOOT_SHIFT = 0.22;
/** Pied de l'arête au plus loin du milieu : elle ne sort pas du massif. */
const SPINE_FOOT_MAX = 0.6;

/** Une montagne posée sur la carte : sa crête, son sommet et l'arête d'ombre. */
export interface MountainOutline {
  /** Crête, du pied gauche au pied droit. */
  points: Point[];
  peakIndex: number;
  /** Indices des sommets secondaires (plus hauts que leurs deux voisins), sommet principal exclu. */
  summitIndices: number[];
  /** Indices des creux de la crête (plus bas que leurs deux voisins). */
  valleyIndices: number[];
  /** Arête qui descend du sommet au pied, côté ombre. */
  spine: Point[];
  centerX: number;
  base: number;
  halfWidth: number;
  height: number;
}

/** Choix d'une montagne : laquelle des silhouettes (null : le dessin classique du style), et retournée ou non. */
export interface MountainVariant {
  silhouetteIndex: number | null;
  mirrored: boolean;
}

/** Le dessin classique du style, tel qu'il était avant les silhouettes. */
export const CLASSIC_MOUNTAIN: MountainVariant = { silhouetteIndex: null, mirrored: false };

/** Place la silhouette choisie, pied centré en (centerX, base), sur la carte. */
export function buildMountainOutline(
  variant: { silhouetteIndex: number; mirrored: boolean },
  centerX: number,
  base: number,
  halfWidth: number,
  height: number,
): MountainOutline {
  const silhouette = SILHOUETTES[variant.silhouetteIndex % SILHOUETTES.length],
    last = silhouette.points.length - 1;
  let normalized = silhouette.points.map(([u, v]): Point => [variant.mirrored ? -u : u, v]);
  if (variant.mirrored) normalized = normalized.reverse();
  const peakIndex = variant.mirrored ? last - silhouette.peakIndex : silhouette.peakIndex;
  const points = normalized.map(([u, v]): Point => [centerX + u * halfWidth, base - v * height]);
  const [peakX, peakY] = points[peakIndex];
  const footX = Math.min(peakX + halfWidth * SPINE_FOOT_SHIFT, centerX + halfWidth * SPINE_FOOT_MAX);
  const spine: Point[] = [
    [peakX, peakY],
    ...SPINE_BENDS.map(([dx, dy]): Point => [peakX + dx * halfWidth, peakY + dy * (base - peakY)]),
    [footX, base],
  ];
  return {
    points,
    peakIndex,
    summitIndices: findTurns(points, peakIndex, -1),
    valleyIndices: findTurns(points, peakIndex, 1),
    spine,
    centerX,
    base,
    halfWidth,
    height,
  };
}

/** Indices où la crête change de sens : sommets (direction -1, plus haut que ses voisins) ou creux (1). */
function findTurns(points: Point[], peakIndex: number, direction: number) {
  const indices: number[] = [];
  for (let i = 1; i < points.length - 1; i++) {
    if (i === peakIndex) continue;
    const before = points[i - 1][1] - points[i][1],
      after = points[i + 1][1] - points[i][1];
    if (before * direction < 0 && after * direction < 0) indices.push(i);
  }
  return indices;
}

/** Trace la crête (sans beginPath), du point `from` au point `to` inclus. */
export function traceCrest(c: CanvasRenderingContext2D, points: Point[], from = 0, to = points.length - 1) {
  c.moveTo(points[from][0], points[from][1]);
  for (let i = from + 1; i <= to; i++) c.lineTo(points[i][0], points[i][1]);
}

/** Trace tout le massif, fermé par un pied légèrement bombé (`baseBulge` sous la base, au milieu). */
export function traceMassif(c: CanvasRenderingContext2D, outline: MountainOutline, baseBulge = 0) {
  const { points, centerX, base } = outline;
  traceCrest(c, points);
  c.quadraticCurveTo(centerX, base + baseBulge, points[0][0], points[0][1]);
  c.closePath();
}

/** Trace le versant à l'ombre : de l'arête jusqu'au pied droit, en suivant la crête. */
export function traceShadowSide(c: CanvasRenderingContext2D, outline: MountainOutline) {
  const { points, peakIndex, spine } = outline;
  c.moveTo(spine[0][0], spine[0][1]);
  for (let i = peakIndex + 1; i < points.length; i++) c.lineTo(points[i][0], points[i][1]);
  for (let i = spine.length - 1; i >= 0; i--) c.lineTo(spine[i][0], spine[i][1]);
  c.closePath();
}

/**
 * Petite facette d'ombre sous un sommet secondaire : du sommet vers son voisin de droite,
 * puis vers un point sous le sommet. Renvoie ses trois coins.
 */
export function secondaryFacet(outline: MountainOutline, summitIndex: number): Point[] {
  const { points, base, halfWidth } = outline,
    [x, y] = points[summitIndex],
    next = points[summitIndex + 1];
  return [[x, y], next, [x + halfWidth * 0.08, y + (base - y) * 0.5]];
}

/** Graine des tirages du choix des montagnes, distincte de celles du reste du décor. */
const SEED_SILHOUETTE = 231;
const SEED_MIRROR = 232;

/** Forme tirée pour la case (cellX, cellY), avant d'écarter celle des voisines : 0 est le dessin classique. */
function drawnShape(cellX: number, cellY: number, layer: number) {
  return Math.floor(randomAt(cellX, cellY, SEED_SILHOUETTE + layer * 10) * SHAPE_COUNT);
}

/** Formes déjà choisies, par couche puis par case : le choix d'une case dépend de ses voisines. */
const chosenShapes = new Map<string, number>();
/** Au-delà, on vide la mémoire des formes : elle ne grossit pas sans fin d'une carte à l'autre. */
const MAX_REMEMBERED_SHAPES = 200000;

/**
 * Forme de la case : celle tirée, décalée tant qu'elle reprend la forme choisie pour la case de gauche
 * ou du dessus. Elle ne dépend que de la position : la même carte se dessine toujours pareil.
 */
function chosenShape(cellX: number, cellY: number, layer: number): number {
  const key = `${layer}:${cellX}:${cellY}`;
  const remembered = chosenShapes.get(key);
  if (remembered !== undefined) return remembered;
  // hors de la carte, pas de voisine à éviter : la récursion s'arrête au bord
  const neighbors =
    cellX < 0 || cellY < 0 ? [] : [chosenShape(cellX - 1, cellY, layer), chosenShape(cellX, cellY - 1, layer)];
  let shape = drawnShape(cellX, cellY, layer);
  while (neighbors.includes(shape)) shape = (shape + 1) % SHAPE_COUNT;
  if (chosenShapes.size > MAX_REMEMBERED_SHAPES) chosenShapes.clear();
  chosenShapes.set(key, shape);
  return shape;
}

/**
 * Montagne de la case (cellX, cellY) : jamais la même forme que les cases de gauche et du dessus.
 * `layer` distingue plusieurs montagnes d'une même case (sommet d'arrière-plan, contrefort…).
 */
export function chooseMountainVariant(cellX: number, cellY: number, layer = 0): MountainVariant {
  const shape = chosenShape(cellX, cellY, layer);
  if (shape === 0) return CLASSIC_MOUNTAIN;
  return { silhouetteIndex: shape - 1, mirrored: randomAt(cellX, cellY, SEED_MIRROR + layer * 10) < 0.5 };
}
