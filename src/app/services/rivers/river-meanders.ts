/**
 * river-meanders
 * Les méandres d'une rivière : une onde le long de son cours, plus longue et plus ample quand la rivière
 * grossit, presque nulle en montagne (torrent), ample en plaine et plus encore dans les marais.
 *
 * Dans l'ordre : mesurer le cours, décaler chaque point sur le côté, retirer ce qui déborde, adoucir.
 */
import { fractalNoise, randomAt } from '../../core/utils/math.util.js';
import { isMarsh } from '../../models/terrain.model.js';
import { ALT } from './river-terrain.js';
import {
  noiseSeed,
  POINTS_PER_CELL_STEP,
  type Point,
  type RiverLine,
  type RiverTracing,
} from './river-tracing-context.js';

/** Ce qu'il faut savoir de la rivière pour calculer ses méandres. */
interface MeanderGen {
  tracing: RiverTracing;
  line: RiverLine;
  /** Distance de chaque point à la source, le long du cours. */
  distances: number[];
  /** Même distance, pour les points où arrive un affluent. */
  junctionDistances: number[];
  /** Graines des bruits qui font varier la longueur et l'ampleur des méandres. */
  lengthSeed: number;
  amplitudeSeed: number;
}

/** Ampleur des méandres selon le terrain : torrent de montagne, collines, plaine, marais. */
const MOUNTAIN_FREEDOM = 0.12;
const HILL_FREEDOM = 0.45;
const PLAIN_FREEDOM = 1;
const MARSH_FREEDOM = 1.3;
/** Altitudes (voir ALT) à partir desquelles on est en montagne, ou dans les collines. */
const MOUNTAIN_ALTITUDE = 7;
const HILL_ALTITUDE = 4;
/** Parts du point précédent et du terrain traversé dans l'ampleur : le torrent devient peu à peu une rivière de plaine. */
const PREVIOUS_FREEDOM_SHARE = 0.85;
const TERRAIN_FREEDOM_SHARE = 0.15;
/** Longueur d'un méandre, en grandes cases : une part fixe, et une part qui suit la largeur de la rivière. */
const BASE_WAVELENGTH_CELLS = 1.7;
const WAVELENGTH_PER_WIDTH = 0.9;
/** Ampleur normale et ampleur maximale d'un méandre, en part de sa longueur. */
const AMPLITUDE_SHARE = 0.27;
const MAX_AMPLITUDE_SHARE = 0.32;
/** Distance (en part de la longueur d'un méandre) où la rivière reste droite, à ses bouts et près d'un affluent. */
const STRAIGHT_END_SHARE = 0.6;
const STRAIGHT_JUNCTION_SHARE = 0.2;
/** Ampleur maximale dans un virage, en part de son rayon : au-delà, le tracé fait un nœud. */
const MAX_BEND_RADIUS_SHARE = 0.45;
/** Virage (en radians) si faible que la rivière compte comme droite. */
const STRAIGHT_BEND_ANGLE = 1e-3;
/** Force de la seconde onde, qui rend les boucles légèrement dissymétriques. */
const ASYMMETRY = 0.22;
/** Le hasard fait varier la vitesse de l'onde (de 0,7 à 1,3 fois) et l'ampleur (de 0,5 à 1,5 fois). */
const MIN_WAVE_SPEED = 0.7;
const WAVE_SPEED_VARIATION = 0.6;
const MIN_AMPLITUDE_FACTOR = 0.5;
/** Taille des taches de bruit, en grandes cases, qui font varier la longueur et l'ampleur. */
const LENGTH_NOISE_CELLS = 6;
const AMPLITUDE_NOISE_CELLS = 4;
/** Écarts ajoutés à la graine du réseau : un bruit différent pour chaque usage. */
const LENGTH_SEED_SHIFT = 919;
const AMPLITUDE_SEED_SHIFT = 1231;
const PHASE_SEED = 21;
/** Nombre de passages pour adoucir les méandres. */
const SMOOTHING_PASSES = 2;

/**
 * Rend les points de la ligne avec leurs méandres ; ses deux bouts ne bougent pas.
 * `junctionRanks` : rangs des points où arrive un affluent. `firstCell` : première case de la rivière, qui choisit
 * de quel côté part le premier méandre.
 */
export function addMeanders(
  tracing: RiverTracing,
  line: RiverLine,
  junctionRanks: number[],
  firstCell: number,
): Point[] {
  const { network } = tracing,
    distances = measureDistances(line.points),
    firstPhase = randomAt(firstCell, network.seed, PHASE_SEED) * Math.PI * 2;
  const meander: MeanderGen = {
    tracing,
    line,
    distances,
    junctionDistances: junctionRanks.map((rank) => distances[rank]),
    lengthSeed: noiseSeed(network, LENGTH_SEED_SHIFT),
    amplitudeSeed: noiseSeed(network, AMPLITUDE_SEED_SHIFT),
  };
  const sideways = findSidewaysDirections(line.points),
    offsets = computeMeanderOffsets(meander, firstPhase);
  removeSpills(tracing, line.points, sideways, offsets);
  smoothOffsets(offsets);
  // l'adoucissement a pu faire déborder de nouveau un point
  removeSpills(tracing, line.points, sideways, offsets);
  return line.points.map((point, i) => (sideways[i] ? shiftPoint(point, sideways[i], offsets[i]) : point));
}

/** Distance de chaque point au premier, le long de la ligne. */
function measureDistances(points: Point[]): number[] {
  const distances = [0];
  for (let i = 1; i < points.length; i++)
    distances.push(distances[i - 1] + Math.hypot(points[i][0] - points[i - 1][0], points[i][1] - points[i - 1][1]));
  return distances;
}

/** Direction perpendiculaire au courant, en chaque point ; `null` aux deux bouts, qui ne bougent pas. */
function findSidewaysDirections(points: Point[]): (Point | null)[] {
  return points.map((_, i) => {
    if (i === 0 || i === points.length - 1) return null;
    const dx = points[i + 1][0] - points[i - 1][0],
      dy = points[i + 1][1] - points[i - 1][1],
      length = Math.hypot(dx, dy) || 1;
    return [-dy / length, dx / length];
  });
}

/** Décalage de chaque point sur le côté : une onde, dont la longueur et l'ampleur changent le long du cours. */
function computeMeanderOffsets(meander: MeanderGen, firstPhase: number): Float32Array {
  const { line, distances, lengthSeed, tracing } = meander,
    noiseLength = tracing.largeCellSize * LENGTH_NOISE_CELLS,
    offsets = new Float32Array(line.points.length);
  let phase = firstPhase,
    freedom = -1;
  for (let i = 1; i < line.points.length - 1; i++) {
    const terrainFreedom = meanderFreedomOf(tracing.network.terrainCells[line.cells[i]]);
    // passage en douceur du torrent à la plaine
    freedom = freedom < 0 ? terrainFreedom : freedom * PREVIOUS_FREEDOM_SHARE + terrainFreedom * TERRAIN_FREEDOM_SHARE;
    const [x, y] = line.points[i],
      wavelength =
        tracing.largeCellSize * (BASE_WAVELENGTH_CELLS + WAVELENGTH_PER_WIDTH * (line.widths[i] / tracing.drawScale)),
      lengthNoise = fractalNoise(x / noiseLength, y / noiseLength, lengthSeed);
    phase +=
      ((Math.PI * 2 * (distances[i] - distances[i - 1])) / wavelength) *
      (MIN_WAVE_SPEED + WAVE_SPEED_VARIATION * lengthNoise);
    const amplitude = Math.min(meanderAmplitude(meander, i, wavelength, freedom), maxAmplitudeInBend(line.points, i));
    offsets[i] = amplitude * (Math.sin(phase) + ASYMMETRY * Math.sin(2 * phase + 1));
  }
  return offsets;
}

/** Ampleur que ce terrain laisse aux méandres. */
function meanderFreedomOf(terrain: string): number {
  const altitude = ALT[terrain] ?? 1;
  if (altitude >= MOUNTAIN_ALTITUDE) return MOUNTAIN_FREEDOM;
  if (altitude >= HILL_ALTITUDE) return HILL_FREEDOM;
  return isMarsh(terrain) ? MARSH_FREEDOM : PLAIN_FREEDOM;
}

/** Ampleur du méandre en ce point, avant de tenir compte du virage. */
function meanderAmplitude(meander: MeanderGen, i: number, wavelength: number, freedom: number): number {
  const { line, distances, junctionDistances, amplitudeSeed, tracing } = meander,
    { windiness } = tracing.network,
    noiseLength = tracing.largeCellSize * AMPLITUDE_NOISE_CELLS,
    [x, y] = line.points[i],
    amplitudeNoise = fractalNoise(x / noiseLength, y / noiseLength, amplitudeSeed),
    straightEnd = STRAIGHT_END_SHARE * wavelength,
    distance = distances[i],
    totalLength = distances[distances.length - 1];
  let strength = Math.max(0, Math.min(1, distance / straightEnd, (totalLength - distance) / straightEnd));
  // la rivière reste droite près d'une confluence, pour que l'affluent arrive dans le sens du courant
  // (et non au creux d'un méandre, en T ou à contre-courant) et que le coude du tracé à cet endroit
  // ne devienne pas une petite boucle
  for (const junctionDistance of junctionDistances)
    strength = Math.min(strength, Math.abs(distance - junctionDistance) / (STRAIGHT_JUNCTION_SHARE * wavelength));
  const wantedAmplitude = wavelength * AMPLITUDE_SHARE * windiness * freedom * (MIN_AMPLITUDE_FACTOR + amplitudeNoise);
  return Math.min(MAX_AMPLITUDE_SHARE * wavelength, wantedAmplitude) * strength;
}

/** Pas plus ample que le rayon du virage du cours : sinon le tracé se retourne sur lui-même (petite boucle, nœud). */
function maxAmplitudeInBend(points: Point[], i: number): number {
  const before = points[Math.max(0, i - POINTS_PER_CELL_STEP)],
    point = points[i],
    after = points[Math.min(points.length - 1, i + POINTS_PER_CELL_STEP)],
    arrivalX = point[0] - before[0],
    arrivalY = point[1] - before[1],
    departureX = after[0] - point[0],
    departureY = after[1] - point[1],
    arrivalLength = Math.hypot(arrivalX, arrivalY),
    departureLength = Math.hypot(departureX, departureY),
    cosine = (arrivalX * departureX + arrivalY * departureY) / (arrivalLength * departureLength || 1),
    bendAngle = Math.acos(Math.max(-1, Math.min(1, cosine)));
  if (bendAngle <= STRAIGHT_BEND_ANGLE) return Infinity;
  return (MAX_BEND_RADIUS_SHARE * (arrivalLength + departureLength)) / 2 / bendAngle;
}

/** Point décalé sur le côté. */
const shiftPoint = (point: Point, sideways: Point, offset: number): Point => [
  point[0] + sideways[0] * offset,
  point[1] + sideways[1] * offset,
];

/**
 * Un méandre ne déborde pas sur la mer (seule l'embouchure y entre), ni de la plaine sur les collines ou les
 * montagnes : le point qui déborde revient sur le cours.
 */
function removeSpills(
  { seaAt, reliefAt }: RiverTracing,
  points: Point[],
  sideways: (Point | null)[],
  offsets: Float32Array,
) {
  points.forEach((point, i) => {
    if (!sideways[i]) return;
    const [x, y] = point,
      [shiftedX, shiftedY] = shiftPoint(point, sideways[i], offsets[i]);
    const entersSea = !seaAt(x, y) && seaAt(shiftedX, shiftedY),
      entersRelief = !reliefAt(x, y) && reliefAt(shiftedX, shiftedY);
    if (entersSea || entersRelief) offsets[i] = 0;
  });
}

/** Adoucit les décalages : chaque point tient compte de ses deux voisins. */
function smoothOffsets(offsets: Float32Array) {
  for (let pass = 0; pass < SMOOTHING_PASSES; pass++) {
    const previous = Float32Array.from(offsets);
    for (let i = 2; i < offsets.length - 2; i++) offsets[i] = (previous[i - 1] + 2 * previous[i] + previous[i + 1]) / 4;
  }
}
