/**
 * edge-noise
 * Les irrégularités du bord des terres inconnues, calculées une fois dans un carré qui se répète sans couture :
 * les relire pour chaque pixel est bien plus rapide que de les recalculer à chaque coup de pinceau.
 */
import { randomAt } from '../../core/utils/math.util.js';

/** Côté du carré qui se répète, en unités de carte, et valeurs par unité. */
const TILE_SIZE = 256;
const VALUES_PER_UNIT = 2;
const TILE_VALUES = TILE_SIZE * VALUES_PER_UNIT;

/** Un bruit entre 0 et 1, lu en tout point de la carte. */
export type EdgeNoise = (x: number, y: number) => number;

const smoothShare = (share: number) => share * share * (3 - 2 * share);

/** Bruit doux qui se répète tous les `periodX` et `periodY` points. */
function periodicNoise(x: number, y: number, periodX: number, periodY: number, seed: number): number {
  const column = Math.floor(x),
    row = Math.floor(y),
    shareX = smoothShare(x - column),
    wrap = (index: number, period: number) => ((index % period) + period) % period,
    corner = (dx: number, dy: number) => randomAt(wrap(column + dx, periodX), wrap(row + dy, periodY), seed),
    above = corner(0, 0) + (corner(1, 0) - corner(0, 0)) * shareX,
    below = corner(0, 1) + (corner(1, 1) - corner(0, 1)) * shareX;
  return above + (below - above) * smoothShare(y - row);
}

/** Calcule un carré de bruit avec `noiseAt` (en unités de carte) à la première lecture. */
function tiledNoise(noiseAt: EdgeNoise): EdgeNoise {
  let tile: Float32Array | null = null;
  const fill = () =>
    Float32Array.from({ length: TILE_VALUES * TILE_VALUES }, (_, i) =>
      noiseAt((i % TILE_VALUES) / VALUES_PER_UNIT, Math.floor(i / TILE_VALUES) / VALUES_PER_UNIT),
    );
  const wrap = (position: number) => Math.floor(position * VALUES_PER_UNIT) & (TILE_VALUES - 1);
  return (x, y) => (tile ??= fill())[wrap(y) * TILE_VALUES + wrap(x)];
}

/** Bruit de grain `size`, avec `octaves` niveaux de détail de plus en plus fins. */
function grainNoise(size: number, octaves: number, seed: number): EdgeNoise {
  const period = Math.round(TILE_SIZE / size);
  return tiledNoise((x, y) => {
    let sum = 0,
      total = 0;
    for (let octave = 0; octave < octaves; octave++) {
      const count = period * 2 ** octave,
        weight = 0.5 ** octave;
      sum += weight * periodicNoise((x / TILE_SIZE) * count, (y / TILE_SIZE) * count, count, count, seed + octave);
      total += weight;
    }
    return sum / total;
  });
}

/** Bruit étiré : `length` dans le sens du pinceau, `thickness` en travers. Les coups ondulent un peu. */
function strokeNoise(length: number, thickness: number, seed: number): EdgeNoise {
  const countX = Math.max(1, Math.round(TILE_SIZE / length)),
    countY = Math.round(TILE_SIZE / thickness);
  return tiledNoise((x, y) => {
    const waving = y + STROKE_WAVE * Math.sin((x / TILE_SIZE) * Math.PI * 4);
    return periodicNoise((x / TILE_SIZE) * countX, (waving / TILE_SIZE) * countY, countX, countY, seed);
  });
}
/** De combien un coup de pinceau monte et descend le long de sa course, en unités de carte. */
const STROKE_WAVE = 4;

/** Nappes et grain fin du fondu. */
export const blotchNoise = grainNoise(13, 4, 31);
export const fineNoise = grainNoise(2.6, 3, 41);
/** Découpe de la déchirure, et largeur de sa tranche. */
export const tearNoise = grainNoise(9, 4, 51);
export const lipNoise = grainNoise(7, 3, 61);
/** Longueur des coups de pinceau, poils épais et poils fins. */
export const strokeReachNoise = strokeNoise(256, 9, 71);
export const thickHairNoise = strokeNoise(26, 1.9, 81);
export const thinHairNoise = strokeNoise(48, 0.9, 91);
