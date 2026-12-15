/**
 * relief
 * Relief lu par le lavis peint : éclairage de chaque case (lumière en haut à gauche) et pente,
 * lissés puis lus en un point quelconque de la carte sans cassure d'une case à l'autre.
 */
import { appState } from '../../core/state.js';
import { isWater } from '../../models/terrain.model.js';

/** Nombre de lissages de l'éclairage : moins, les paliers du lavis suivent les cases. */
const LIGHT_SMOOTHING_PASSES = 3;
/** Nombre de lissages de la pente, qui oriente les touches de pinceau. */
const SLOPE_SMOOTHING_PASSES = 2;
/** Force de l'éclairage, la même que celle de l'ancien ombrage flou. */
const LIGHT_STRENGTH = 1.6;

/** Relief de la carte, une valeur par case. */
export type Relief = {
  /** Plus de 0 : versant éclairé (tourné vers le haut gauche) ; moins de 0 : versant à l'ombre. */
  light: Float32Array;
  /** Pente vers la droite et vers le bas. */
  slopeX: Float32Array;
  slopeY: Float32Array;
  width: number;
  height: number;
};

/** Adoucit un champ par une moyenne pondérée avec ses quatre voisines, plusieurs fois. */
function smoothField(field: Float32Array, width: number, height: number, passes: number) {
  for (let pass = 0; pass < passes; pass++) {
    const copy = field.slice();
    for (let y = 1; y < height - 1; y++)
      for (let x = 1; x < width - 1; x++) {
        const i = y * width + x;
        field[i] = (copy[i] * 4 + copy[i - 1] + copy[i + 1] + copy[i - width] + copy[i + width]) / 8;
      }
  }
  return field;
}

/** Calcule l'éclairage et la pente de chaque case à partir des hauteurs du terrain. */
export function buildRelief(heights: Float32Array): Relief {
  const width = appState.currentMap.w,
    height = appState.currentMap.h,
    cellScale = 16 / appState.cellSize,
    light = new Float32Array(width * height),
    slopeX = new Float32Array(width * height),
    slopeY = new Float32Array(width * height);
  for (let y = 1; y < height - 1; y++)
    for (let x = 1; x < width - 1; x++) {
      const i = y * width + x;
      light[i] = (heights[i - width - 1] - heights[i + width + 1]) * (LIGHT_STRENGTH / cellScale);
      slopeX[i] = (heights[i + 1] - heights[i - 1]) / 2;
      slopeY[i] = (heights[i + width] - heights[i - width]) / 2;
    }
  return {
    light: smoothField(light, width, height, LIGHT_SMOOTHING_PASSES),
    slopeX: smoothField(slopeX, width, height, SLOPE_SMOOTHING_PASSES),
    slopeY: smoothField(slopeY, width, height, SLOPE_SMOOTHING_PASSES),
    width,
    height,
  };
}

/** Poids d'une B-spline cubique : la valeur lue n'a pas de cassure d'une case à l'autre. */
function splineWeights(t: number): [number, number, number, number] {
  const u = 1 - t;
  return [
    (u * u * u) / 6,
    (3 * t * t * t - 6 * t * t + 4) / 6,
    (-3 * t * t * t + 3 * t * t + 3 * t + 1) / 6,
    (t * t * t) / 6,
  ];
}

/** Valeur d'un champ du relief au point (x, y) de la carte, en unités de carte. */
export function readRelief(field: Float32Array, relief: Relief, x: number, y: number) {
  const cellX = x / appState.cellSize - 0.5,
    cellY = y / appState.cellSize - 0.5,
    firstX = Math.floor(cellX),
    firstY = Math.floor(cellY),
    weightsX = splineWeights(cellX - firstX),
    weightsY = splineWeights(cellY - firstY);
  let total = 0;
  for (let j = 0; j < 4; j++) {
    const row = Math.max(0, Math.min(relief.height - 1, firstY - 1 + j)) * relief.width;
    for (let i = 0; i < 4; i++) {
      const column = Math.max(0, Math.min(relief.width - 1, firstX - 1 + i));
      total += field[row + column] * weightsX[i] * weightsY[j];
    }
  }
  return total;
}

/** Le point (x, y) de la carte tombe-t-il sur une case de terre ? */
export function isLandAt(x: number, y: number) {
  const cellX = Math.floor(x / appState.cellSize),
    cellY = Math.floor(y / appState.cellSize);
  if (cellX < 0 || cellY < 0 || cellX >= appState.currentMap.w || cellY >= appState.currentMap.h) return false;
  return !isWater(appState.currentMap.cells[cellY * appState.currentMap.w + cellX]);
}
