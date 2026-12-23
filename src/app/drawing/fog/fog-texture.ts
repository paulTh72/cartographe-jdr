/**
 * fog-texture
 * L'image du brouillard de chaque aspect, dans les couleurs de chaque style, peinte une seule fois puis répétée.
 */
import type { FogLook } from '../../models/fog.model.js';
import { FOG_TILE_HEIGHT, FOG_TILE_WIDTH } from './fog-tile.js';
import { type FogTones, fogTonesFor } from './fog-tones.js';
import { paintMistSea } from './mist-sea.js';
import { paintSmokeScrolls } from './smoke-scrolls.js';
import { paintStarryNight } from './starry-night.js';
import { createMemoryCanvas } from '../../core/utils/canvas.util.js';

/** Pixels par unité de dessin : assez pour rester net quand on zoome sur la carte. */
const TEXTURE_SCALE = 2;

const PAINTERS: Record<FogLook, (c: CanvasRenderingContext2D, tones: FogTones, styleId: string) => void> = {
  brume: paintMistSea,
  volutes: paintSmokeScrolls,
  nuit: paintStarryNight,
};

const textures = new Map<string, HTMLCanvasElement>();

/** Le carré de brouillard d'aspect `look` pour le style de carte `styleId`. */
export function fogTexture(look: FogLook, styleId: string): HTMLCanvasElement {
  const key = `${look} ${styleId}`,
    known = textures.get(key);
  if (known) return known;
  const texture = createMemoryCanvas();
  texture.width = FOG_TILE_WIDTH * TEXTURE_SCALE;
  texture.height = FOG_TILE_HEIGHT * TEXTURE_SCALE;
  const c = texture.getContext('2d')!;
  c.scale(TEXTURE_SCALE, TEXTURE_SCALE);
  PAINTERS[look](c, fogTonesFor(look, styleId), styleId);
  textures.set(key, texture);
  return texture;
}
