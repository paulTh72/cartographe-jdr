/**
 * fog-mask
 * Les images du bord du brouillard, à la taille de la carte : où il cache (`cover`), le liseré de son bord (`rim`)
 * et son ombre sur la carte (`cast`). Elles sont gardées, et seule la partie changée est repeinte.
 */
import { fractalNoise, valueNoise } from '../../core/utils/math.util.js';
import { fogTonesFor } from '../../drawing/fog/fog-tones.js';
import { smoothStep } from '../../drawing/fog/fog-tile.js';
import { FOG_GRID_STEP, type FogLook, type MapFog, fogGridSize } from '../../models/fog.model.js';
import type { MapData } from '../../models/map.model.js';
import type { PaperColor } from '../../drawing/worn-paper/worn-paper-tones.js';
import { type GridArea, softenFog } from './fog-field.js';
import { createMemoryCanvas } from '../../core/utils/canvas.util.js';

/** Taille la plus grande d'une image de masque, en pixels : au-delà, elle est moins fine que la carte. */
const LARGEST_MASK_PIXELS = 2_000_000;
/** Pixels d'une image de masque par unité de carte, au plus. */
const FINEST_MASK_SCALE = 2;

/** La façon dont un brouillard finit, propre à chaque aspect. */
interface FogEdge {
  /** Largeur du fondu : presque rien pour une découpe nette, grande pour un bord vaporeux. */
  softness: number;
  /** Largeur et force du liseré. */
  rimWidth: number;
  rimStrength: number;
  /** Irrégularités du bord, autour de 0. */
  noiseAt: (x: number, y: number) => number;
}

/** Bruit tordu par lui-même, de grain `size` : le bord avance en langues. */
const curledNoise = (x: number, y: number, size: number, seed: number) =>
  fractalNoise(
    x / size + (fractalNoise(x / size, y / size, seed) - 0.5) * 3,
    y / size + (fractalNoise(x / size + 7, y / size + 2, seed) - 0.5) * 3,
    seed + 90,
  ) - 0.5;

const EDGES: Record<FogLook, FogEdge> = {
  brume: { softness: 0.3, rimWidth: 0.2, rimStrength: 0.4, noiseAt: (x, y) => curledNoise(x, y, 26, 3) * 1.15 },
  volutes: { softness: 0.045, rimWidth: 0.13, rimStrength: 0.6, noiseAt: (x, y) => curledNoise(x, y, 24, 23) },
  nuit: {
    softness: 0.2,
    rimWidth: 0.22,
    rimStrength: 0.42,
    noiseAt: (x, y) => (fractalNoise(x / 20, y / 20, 43) - 0.5) * 0.5 + (valueNoise(x / 1.3, y / 1.3, 47) - 0.5) * 0.16,
  },
};
/** Force du bruit du bord, et jusqu'où l'ombre du brouillard déborde sur la carte. */
const NOISE_STRENGTH = 3;
const CAST_WIDTH = 0.34;

/** Les images du bord d'un brouillard. */
export interface FogMask {
  cover: HTMLCanvasElement;
  rim: HTMLCanvasElement;
  cast: HTMLCanvasElement;
}

/** Le masque gardé d'un brouillard, avec ce qui a servi à le peindre. */
interface KeptMask extends FogMask {
  look: FogLook;
  styleId: string;
  field: Float32Array;
  /** Parties de la grille changées depuis la dernière peinture. */
  dirty: GridArea[];
}

const masks = new WeakMap<MapFog, KeptMask>();

/** Signale que la grille de `fog` a changé dans `area`. */
export function markFogDirty(fog: MapFog, area: GridArea) {
  masks.get(fog)?.dirty.push(area);
}

/** Un masque neuf pour cette carte, entièrement à peindre. */
function createMask(map: MapData, fog: MapFog, styleId: string): KeptMask {
  const { columns, rows } = fogGridSize(map),
    width = map.w * map.cs,
    height = map.h * map.cs,
    scale = Math.min(FINEST_MASK_SCALE, Math.sqrt(LARGEST_MASK_PIXELS / (width * height))),
    image = () => {
      const canvas = createMemoryCanvas();
      canvas.width = Math.round(width * scale);
      canvas.height = Math.round(height * scale);
      return canvas;
    };
  return {
    cover: image(),
    rim: image(),
    cast: image(),
    look: fog.look,
    styleId,
    field: new Float32Array(columns * rows),
    dirty: [{ left: 0, top: 0, right: columns - 1, bottom: rows - 1 }],
  };
}

/** Lit le fondu entre quatre points de la grille, au point (x, y) compté en points. */
function fieldAt(field: Float32Array, columns: number, rows: number, x: number, y: number): number {
  const left = Math.max(0, Math.min(columns - 2, Math.floor(x))),
    top = Math.max(0, Math.min(rows - 2, Math.floor(y))),
    shareX = Math.max(0, Math.min(1, x - left)),
    shareY = Math.max(0, Math.min(1, y - top)),
    i = top * columns + left,
    above = field[i] + (field[i + 1] - field[i]) * shareX,
    below = field[i + columns] + (field[i + columns + 1] - field[i + columns]) * shareX;
  return above + (below - above) * shareY;
}

/** Opacité du brouillard, de son liseré et de son ombre là où le fondu vaut `lifted`, de 0 à 1. */
function edgeAt(edge: FogEdge, lifted: number, castStrength: number, x: number, y: number) {
  if (lifted < 0.004) return { cover: 1, rim: 0, cast: 0 };
  if (lifted > 0.996) return { cover: 0, rim: 0, cast: 0 };
  // le bruit ne joue qu'au bord : loin de lui, tout est caché ou tout est levé
  const depth = 0.5 - lifted + edge.noiseAt(x, y) * NOISE_STRENGTH * lifted * (1 - lifted),
    cover = smoothStep(-edge.softness / 2, edge.softness / 2, depth);
  return {
    cover,
    rim: (1 - smoothStep(0, edge.rimWidth, depth)) * edge.rimStrength,
    cast: smoothStep(-CAST_WIDTH, 0, depth) * castStrength,
  };
}

/** Le masque ne sert que par son opacité. */
const NO_COLOR: PaperColor = [0, 0, 0];

/** Écrit le point numéro `i` d'une image. */
function setPixel(pixels: Uint8ClampedArray, i: number, color: PaperColor, alpha: number) {
  pixels[i * 4] = color[0];
  pixels[i * 4 + 1] = color[1];
  pixels[i * 4 + 2] = color[2];
  pixels[i * 4 + 3] = alpha * 255;
}

/** Repeint le masque autour de la partie `area` de la grille. */
function paintMask(mask: KeptMask, area: GridArea, columns: number, rows: number) {
  const edge = EDGES[mask.look],
    tones = fogTonesFor(mask.look, mask.styleId),
    toX = mask.cover.width / columns,
    toY = mask.cover.height / rows,
    left = Math.max(0, Math.floor((area.left - 1) * toX)),
    top = Math.max(0, Math.floor((area.top - 1) * toY)),
    width = Math.min(mask.cover.width, Math.ceil((area.right + 2) * toX)) - left,
    height = Math.min(mask.cover.height, Math.ceil((area.bottom + 2) * toY)) - top,
    images = [mask.cover, mask.rim, mask.cast].map((canvas) => canvas.getContext('2d')!.createImageData(width, height));
  for (let i = 0; i < width * height; i++) {
    const column = (left + (i % width) + 0.5) / toX,
      row = (top + Math.floor(i / width) + 0.5) / toY,
      lifted = fieldAt(mask.field, columns, rows, column - 0.5, row - 0.5),
      { cover, rim, cast } = edgeAt(edge, lifted, tones.castStrength, column * FOG_GRID_STEP, row * FOG_GRID_STEP);
    if (cover) setPixel(images[0].data, i, NO_COLOR, cover);
    if (rim) setPixel(images[1].data, i, tones.rim, rim);
    if (cast) setPixel(images[2].data, i, tones.cast, cast);
  }
  [mask.cover, mask.rim, mask.cast].forEach((canvas, layer) =>
    canvas.getContext('2d')!.putImageData(images[layer], left, top),
  );
}

/** Les images du bord du brouillard de cette carte, à jour. */
export function fogMaskOf(map: MapData, fog: MapFog, styleId: string): FogMask {
  let mask = masks.get(fog);
  if (!mask || mask.look !== fog.look || mask.styleId !== styleId) {
    mask = createMask(map, fog, styleId);
    masks.set(fog, mask);
  }
  if (!mask.dirty.length) return mask;
  const { columns, rows } = fogGridSize(map),
    area = {
      left: Math.min(...mask.dirty.map((part) => part.left)),
      top: Math.min(...mask.dirty.map((part) => part.top)),
      right: Math.max(...mask.dirty.map((part) => part.right)),
      bottom: Math.max(...mask.dirty.map((part) => part.bottom)),
    };
  mask.dirty = [];
  paintMask(mask, softenFog(fog.lifted, mask.field, columns, rows, area), columns, rows);
  return mask;
}
