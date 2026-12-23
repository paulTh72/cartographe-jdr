/**
 * cloud-bank
 * Le rouleau de nuages au bord des terres inconnues. Chaque nuage tient à une place fixe de la carte : repeindre un
 * morceau du bord redonne les mêmes nuages.
 */
import { randomAt } from '../../core/utils/math.util.js';
import type { WornPaperTones } from '../worn-paper/worn-paper-tones.js';
import { CLOUD_COUNT, CLOUD_REACH, cloudImage } from './cloud-models.js';
import type { DepthAt } from './parchment-edges.js';

/** Écart entre deux places de nuage, en unités de carte : plus petit, le rouleau est plus serré. */
const CLOUD_SPACING = 14;
/** Profondeurs entre lesquelles une place porte un nuage : plus l'écart est grand, plus le rouleau est large. */
const OUTER_DEPTH = -5;
const INNER_DEPTH = 17;
/** Taille d'un nuage : la plus petite, et l'écart jusqu'à la plus grande. */
const MIN_CLOUD_SIZE = 0.55;
const CLOUD_SIZE_RANGE = 0.38;
const SEED_CLOUDS = 74;

/** Rectangle en unités de carte. */
export interface MapBox {
  left: number;
  top: number;
  right: number;
  bottom: number;
}

interface PlacedCloud {
  x: number;
  y: number;
  size: number;
  variant: number;
  mirrored: boolean;
}

/** Le nuage de la place (column, row), ou null si elle est trop loin du bord. */
function cloudAt(column: number, row: number, depthAt: DepthAt): PlacedCloud | null {
  const chance = (kind: number) => randomAt(column, row, SEED_CLOUDS + kind),
    x = (column + chance(0)) * CLOUD_SPACING,
    y = (row + chance(1)) * CLOUD_SPACING,
    depth = depthAt(x, y);
  if (depth < OUTER_DEPTH || depth > INNER_DEPTH) return null;
  return {
    x,
    y,
    size: MIN_CLOUD_SIZE + chance(2) * CLOUD_SIZE_RANGE,
    variant: Math.floor(chance(3) * CLOUD_COUNT),
    mirrored: chance(4) < 0.5,
  };
}

/** Dessine les nuages qui touchent `box`, du fond vers l'avant ; `scale` : pixels par unité de carte. */
export function drawCloudBank(
  c: CanvasRenderingContext2D,
  box: MapBox,
  depthAt: DepthAt,
  tones: WornPaperTones,
  scale: number,
) {
  const clouds: PlacedCloud[] = [],
    place = (position: number) => Math.floor(position / CLOUD_SPACING);
  for (let row = place(box.top - CLOUD_REACH); row <= place(box.bottom + CLOUD_REACH); row++)
    for (let column = place(box.left - CLOUD_REACH); column <= place(box.right + CLOUD_REACH); column++) {
      const cloud = cloudAt(column, row, depthAt);
      if (cloud) clouds.push(cloud);
    }
  clouds.sort((a, b) => a.y - b.y);
  for (const { x, y, size, variant, mirrored } of clouds) {
    const reach = CLOUD_REACH * size;
    c.drawImage(cloudImage(variant, mirrored, tones, scale), x - reach, y - reach, 2 * reach, 2 * reach);
  }
}
