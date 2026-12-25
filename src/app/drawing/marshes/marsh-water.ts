/**
 * marsh-water
 * Forme de l'eau de chaque marais : un « niveau d'eau » en tout point, positif dans l'eau et négatif sur la terre.
 * Il vient d'un bruit, sans grille ni ovale : chenaux qui serpentent, mares étirées, bras morts ou chenaux de marée.
 * Toutes les longueurs sont en unités de décor (un bloc de décor fait 16 unités).
 */
import { valueNoise } from '../../core/utils/math.util.js';
import { CYPRESS_SWAMP, MANGROVE, type MarshLetter, PEAT_BOG, REED_MARSH } from '../../models/terrain.model.js';

/** Décalage qui éloigne le bruit de l'origine, où sa grille se verrait. */
const NOISE_OFFSET = 50;
const NOISE_OCTAVES = 3;
/** Chaque octave est tournée de cet angle (en radians), pour cacher la grille du bruit. */
const FIRST_OCTAVE_ANGLE = 0.6;
const OCTAVE_TURN = 0.9;
/** Force de la première octave, et ce qu'il en reste à chaque octave suivante. */
const FIRST_OCTAVE_WEIGHT = 0.6;
const OCTAVE_FADING = 0.38;
/** Pente minimale du bruit : plus petite, les chenaux s'étranglent là où le bruit est plat. */
const MIN_SLOPE = 0.009;
/** Écart entre les points où l'on mesure la pente du bruit. */
const SLOPE_STEP = 0.5;

/** Bruit doux entre 0 et 1, sans direction visible. */
export function smoothNoise(x: number, y: number, seed: number): number {
  let total = 0;
  for (let octave = 0; octave < NOISE_OCTAVES; octave++) {
    const { cosine, sine, frequency, weight } = OCTAVES[octave],
      turnedX = (x * cosine - y * sine) * frequency + NOISE_OFFSET,
      turnedY = (x * sine + y * cosine) * frequency + NOISE_OFFSET;
    total += weight * valueNoise(turnedX, turnedY, seed + octave * 17);
  }
  return total / OCTAVE_WEIGHTS;
}

/** Ce qui ne change pas d'un point à l'autre, calculé une fois : ce bruit est lu des millions de fois par carte. */
const OCTAVES = Array.from({ length: NOISE_OCTAVES }, (_, octave) => {
  const angle = FIRST_OCTAVE_ANGLE + octave * OCTAVE_TURN;
  let weight = FIRST_OCTAVE_WEIGHT;
  for (let faded = 0; faded < octave; faded++) weight *= OCTAVE_FADING;
  return { cosine: Math.cos(angle), sine: Math.sin(angle), frequency: 2 ** octave, weight };
});
const OCTAVE_WEIGHTS = OCTAVES.reduce((sum, { weight }) => sum + weight, 0);

/** Passage doux de 0 (sous `low`) à 1 (au-dessus de `high`). */
export function smoothStep(low: number, high: number, amount: number): number {
  const share = Math.max(0, Math.min(1, (amount - low) / (high - low)));
  return share * share * (3 - 2 * share);
}

/** Un bruit étiré : sa largeur, sa hauteur et sa graine. */
interface StretchedNoise {
  width: number;
  height: number;
  seed: number;
}

/** Distance approchée à la ligne où le bruit vaut un demi : cette ligne est le milieu d'un chenal. */
function distanceToChannel(x: number, y: number, { width, height, seed }: StretchedNoise): number {
  const noiseAt = (pointX: number, pointY: number) => smoothNoise(pointX / width, pointY / height, seed),
    slopeX = (noiseAt(x + SLOPE_STEP, y) - noiseAt(x - SLOPE_STEP, y)) / (2 * SLOPE_STEP),
    slopeY = (noiseAt(x, y + SLOPE_STEP) - noiseAt(x, y - SLOPE_STEP)) / (2 * SLOPE_STEP);
  return Math.abs(noiseAt(x, y) - 0.5) / Math.max(MIN_SLOPE, Math.hypot(slopeX, slopeY));
}

/** Déplace un point selon deux ondes croisées de phase irrégulière, pour que les rives fassent des méandres. */
function meander(x: number, y: number, seed: number, reach: number): [number, number] {
  const phaseX = smoothNoise(x / 30, y / 30, seed + 5) * 9,
    phaseY = smoothNoise(x / 30, y / 30, seed + 9) * 9;
  return [
    x + reach * (0.55 * Math.sin(y / 6.5 + phaseX) + 0.25 * Math.sin(x / 9 + phaseY)),
    y + reach * (0.5 * Math.sin(x / 7.5 + phaseY) + 0.25 * Math.sin(y / 10 + phaseX)),
  ];
}

/** Demi-largeur d'un chenal, qui change lentement de `narrow` à `wide` (négative : le chenal se perd dans la terre). */
function channelWidth(x: number, y: number, seed: number, narrow: number, wide: number): number {
  return narrow + (wide - narrow) * smoothStep(0.3, 0.75, smoothNoise(x / 20, y / 20, seed + 31));
}

/** Un chenal qui serpente, s'élargit en petit étang puis se perd dans les roseaux. */
function reedMarshWater(x: number, y: number): number {
  const seed = 20,
    [bentX, bentY] = meander(x, y, seed, 6);
  return channelWidth(x, y, seed, -0.6, 3.6) - distanceToChannel(bentX, bentY, { width: 38, height: 30, seed });
}

/** Mares noires étirées en arcs parallèles, comme dans les vraies tourbières. */
function peatBogWater(x: number, y: number): number {
  const seed = 29,
    [bentX, bentY] = meander(x, y, seed, 2.6),
    arcY = bentY + 9 * Math.sin(bentX / 38 + seed);
  return (smoothNoise(bentX / 15, arcY / 4.6, seed) - 0.655) * 13;
}

/** Bras morts plus larges, avec de rares îlots. */
function cypressSwampWater(x: number, y: number): number {
  const seed = 65,
    [bentX, bentY] = meander(x, y, seed, 7),
    channel = channelWidth(x, y, seed, 0.2, 6) - distanceToChannel(bentX, bentY, { width: 38, height: 29, seed }),
    islet = (smoothNoise(x / 6, y / 5, seed + 70) - 0.7) * 22;
  return Math.min(channel, 3 - islet);
}

/** Chenaux de marée : un tronc, et des filets de plus en plus fins qui s'en écartent. */
function mangroveWater(x: number, y: number): number {
  const seed = 65,
    [bentX, bentY] = meander(x, y, seed, 6),
    trunkDistance = distanceToChannel(bentX, bentY, { width: 44, height: 33, seed }),
    trunk = 2.2 - trunkDistance + 1.2 * (smoothNoise(x / 12, y / 12, seed + 3) - 0.5),
    branch = 1.3 - trunkDistance * 0.08 - distanceToChannel(bentX, bentY, { width: 22, height: 19, seed: seed + 40 });
  return Math.max(trunk, branch);
}

/** Niveau d'eau de chaque marais, loin de ses bords. */
export const WATER_LEVELS: Record<MarshLetter, (x: number, y: number) => number> = {
  [REED_MARSH]: reedMarshWater,
  [PEAT_BOG]: peatBogWater,
  [CYPRESS_SWAMP]: cypressSwampWater,
  [MANGROVE]: mangroveWater,
};
