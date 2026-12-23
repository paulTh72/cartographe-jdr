/**
 * fog-sight
 * Ce que le brouillard laisse voir, au point près : on lit l'image même qui le dessine, avec son bord irrégulier,
 * pour que le fichier des joueurs s'arrête exactement là où leur vue s'arrête.
 */
import type { MapData } from '../../models/map.model.js';
import { fogMaskOf } from '../fog/fog-mask.js';

/** Opacité du brouillard (sur 255) à partir de laquelle on ne devine plus rien dessous. */
const HIDING_OPACITY = 243;
/** Opacité du brouillard (sur 255) à partir de laquelle un lieu ou une lettre compte comme caché. */
const COVERING_OPACITY = 128;
/** Écart entre deux points regardés dans une case, en unités de carte. */
const CELL_SAMPLE_STEP = 2;

/** Ce que voient les joueurs d'une carte. */
export interface FogSight {
  /** On voit quelque chose à ce point, même à travers le bord du brouillard. */
  isSeen: (x: number, y: number) => boolean;
  /** Le point est assez dégagé pour qu'on y reconnaisse un lieu ou une lettre. */
  isClear: (x: number, y: number) => boolean;
}

/** Lit ce que montre le brouillard de `map`, dessiné dans le style `styleId`. Sans brouillard, tout se voit. */
export function readFogSight(map: MapData, styleId: string): FogSight {
  if (!map.fog) return { isSeen: () => true, isClear: () => true };
  const { cover } = fogMaskOf(map, map.fog, styleId),
    { width, height } = cover,
    pixels = cover.getContext('2d')!.getImageData(0, 0, width, height).data,
    pixelsPerUnitX = width / (map.w * map.cs),
    pixelsPerUnitY = height / (map.h * map.cs),
    // un tracé ou un nom peut dépasser de la carte : il suit alors le bord le plus proche
    opacityAt = (x: number, y: number) => {
      const column = Math.max(0, Math.min(width - 1, Math.floor(x * pixelsPerUnitX))),
        row = Math.max(0, Math.min(height - 1, Math.floor(y * pixelsPerUnitY)));
      return pixels[(row * width + column) * 4 + 3];
    };
  return {
    isSeen: (x, y) => opacityAt(x, y) < HIDING_OPACITY,
    isClear: (x, y) => opacityAt(x, y) < COVERING_OPACITY,
  };
}

/** Voit-on au moins un bout de cette case ? */
export function isCellSeen({ cs: cellSize }: MapData, sight: FogSight, column: number, row: number): boolean {
  for (let dy = CELL_SAMPLE_STEP / 2; dy < cellSize; dy += CELL_SAMPLE_STEP)
    for (let dx = CELL_SAMPLE_STEP / 2; dx < cellSize; dx += CELL_SAMPLE_STEP)
      if (sight.isSeen(column * cellSize + dx, row * cellSize + dy)) return true;
  return false;
}
