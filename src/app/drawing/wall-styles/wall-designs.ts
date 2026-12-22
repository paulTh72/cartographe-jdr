/**
 * wall-designs
 * Le dessin de chacun des neuf styles de muraille.
 */
import type { WallStyle } from '../../models/wall-style.model.js';
import { ASHLAR_WALL, BASALT_WALL, BRICK_WALL, LIMESTONE_WALL, MOSSY_WALL, RUBBLE_WALL } from './stone-designs.js';
import type { WallDesign } from './wall-design.js';
import { EARTHWORK_WALL, IRONWOOD_WALL, LOG_WALL } from './wood-designs.js';

export const WALL_DESIGNS: Record<WallStyle, WallDesign> = {
  ashlar: ASHLAR_WALL,
  rubble: RUBBLE_WALL,
  limestone: LIMESTONE_WALL,
  basalt: BASALT_WALL,
  brick: BRICK_WALL,
  mossy: MOSSY_WALL,
  logs: LOG_WALL,
  ironwood: IRONWOOD_WALL,
  earthwork: EARTHWORK_WALL,
};
