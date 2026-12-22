/**
 * turned-draft
 * Le brouillon d'une ville vu tourné autour de son centre. Le générateur met toujours l'eau à l'est : pour la mettre
 * ailleurs, il travaille sur la ville tournée, puis ses points sont remis dans le sens de la carte.
 */
import { round1 } from '../../core/utils/math.util.js';
import type { CityGen } from '../generators/city/city-context.js';

export interface TurnedDraft {
  /** Le brouillon tourné : une carte carrée, assez grande pour couvrir la vraie, avec la ville au milieu. */
  c: CityGen;
  /** D'un point de la vraie carte à un point du brouillon tourné, et l'inverse. */
  toTurned: (point: number[]) => number[];
  toMap: (point: number[]) => number[];
}

/** Tourne le brouillon : ce qui est dans la direction `angle` sur la carte y est à l'est. */
export function turnDraft(c: CityGen, angle: number): TurnedDraft {
  const { centerX, centerY, plaza } = c,
    cos = Math.cos(angle),
    sin = Math.sin(angle),
    middle = Math.hypot(Math.max(centerX, c.widthPx - centerX), Math.max(centerY, c.heightPx - centerY)),
    toTurned = ([x, y]: number[]) => [
      middle + (x - centerX) * cos + (y - centerY) * sin,
      middle - (x - centerX) * sin + (y - centerY) * cos,
    ],
    toMap = ([x, y]: number[]) => [
      round1(centerX + (x - middle) * cos - (y - middle) * sin),
      round1(centerY + (x - middle) * sin + (y - middle) * cos),
    ],
    [plazaX, plazaY] = toTurned([(plaza.x0 + plaza.x1) / 2, (plaza.y0 + plaza.y1) / 2]),
    plazaHalfSize = Math.max(plaza.x1 - plaza.x0, plaza.y1 - plaza.y0) / 2;
  const turned: CityGen = {
    ...c,
    centerX: middle,
    centerY: middle,
    widthPx: 2 * middle,
    heightPx: 2 * middle,
    plaza: {
      x0: plazaX - plazaHalfSize,
      y0: plazaY - plazaHalfSize,
      x1: plazaX + plazaHalfSize,
      y1: plazaY + plazaHalfSize,
    },
    wallRadius: (direction) => c.wallRadius(direction + angle),
    shoreDistance: (x, y) => {
      const [mapX, mapY] = toMap([x, y]);
      return c.shoreDistance(mapX, mapY);
    },
  };
  return { c: turned, toTurned, toMap };
}
