/**
 * world-terrain
 * Génération du monde, le sol : une île tirée d'un bruit, les petites eaux enclavées,
 * puis (à la fin) les vallées creusées par les rivières et les biomes définitifs.
 */
import { fractalNoise } from '../../../core/utils/math.util.js';
import { NEIGHBORS_8, isWater } from '../../../models/terrain.model.js';
import { applyClimate } from '../climate.js';
import { beachTopAt, shapeCoastElevation } from './world-coast.js';
import type { WorldGen } from './world-context.js';

/** Altitudes qui séparent l'océan, les eaux côtières, la plage et la terre. */
const OCEAN_BELOW = 0.44;
const COASTAL_WATER_BELOW = 0.5;
/** Plus ce nombre est grand, plus les terres se resserrent au centre de la carte. */
const EDGE_SINKING = 0.46;
/** Monte ou descend toute la carte : plus grand, plus de terres. */
const LAND_RAISE = 0.13;
/** Taille des reliefs du bruit, en cases de référence. */
const NOISE_SCALE = 15;
/** Une eau enclavée de moins de cases que ça (× échelle²) est comblée ; de moins que LAKE_MAX_CELLS, devient un lac. */
const PUDDLE_MAX_CELLS = 3;
const LAKE_MAX_CELLS = 12;
/** Altitude donnée à une flaque comblée : juste au-dessus de la plage. */
const FILLED_PUDDLE_ELEVATION = 0.52;
/** Rayon (en cases) autour d'une flaque comblée où la plage redevient de la prairie. */
const BEACH_RADIUS = 2;
/** Vallées : le lit d'une rivière s'enfonce de RIVERBED_DEPTH, ses rives de VALLEY_SIDE_DEPTH, jamais sous VALLEY_FLOOR. */
const RIVERBED_DEPTH = 0.05;
const VALLEY_SIDE_DEPTH = 0.025;
const VALLEY_FLOOR = 0.52;

/**
 * 1. Le relief : une grande île au centre, d'après un bruit, et une première couche de terrain.
 * La côte est remodelée à plusieurs échelles (baies, criques, plages), voir world-coast.
 */
export function raiseLand(c: WorldGen) {
  const { width, height, scale, seed, elevation, cells } = c;
  for (let y = 0; y < height; y++)
    for (let x = 0; x < width; x++) {
      const i = y * width + x,
        dx = (x / width - 0.5) * 2,
        dy = (y / height - 0.5) * 2,
        distanceFromCenter = Math.hypot(dx * 0.9, dy);
      const relief =
        fractalNoise(x / scale / NOISE_SCALE, y / scale / NOISE_SCALE, seed) +
        LAND_RAISE -
        EDGE_SINKING * distanceFromCenter * distanceFromCenter;
      const cellElevation = shapeCoastElevation(c, x, y, relief);
      elevation[i] = cellElevation;
      // la terre reçoit son biome plus bas, une fois les rivières creusées
      cells[i] =
        cellElevation < OCEAN_BELOW
          ? 'o'
          : cellElevation < COASTAL_WATER_BELOW
            ? 'e'
            : cellElevation < beachTopAt(c, x, y)
              ? 'b'
              : 'p';
    }
}

/**
 * 2. Petites eaux enclavées : une flaque de quelques cases devient de la terre, une mare plus
 * grande devient un lac. Sinon les rivières les prennent pour la mer et semblent finir au
 * milieu des terres, dans une eau à peine visible.
 */
export function fillInlandWaters(c: WorldGen) {
  const { width, height, scale, cells, elevation } = c;
  const seen = new Uint8Array(width * height);
  for (let start = 0; start < width * height; start++) {
    if (seen[start] || !isWater(cells[start])) continue;
    const { body, touchesEdge } = floodWaterBody(c, start, seen);
    if (touchesEdge || body.length >= LAKE_MAX_CELLS * scale * scale) continue;
    const isPuddle = body.length < PUDDLE_MAX_CELLS * scale * scale;
    for (const i of body) {
      cells[i] = isPuddle ? 'p' : 'l';
      if (isPuddle) elevation[i] = FILLED_PUDDLE_ELEVATION;
    }
    if (isPuddle) for (const i of body) turnDryBeachIntoMeadow(c, i % width, (i / width) | 0);
  }
}

/** Toutes les cases d'eau reliées à `start`, et si elles touchent le bord de la carte. */
function floodWaterBody(c: WorldGen, start: number, seen: Uint8Array) {
  const { width, height, cells } = c;
  const body = [start];
  seen[start] = 1;
  let touchesEdge = false;
  for (let k = 0; k < body.length; k++) {
    const i = body[k],
      x = i % width,
      y = (i / width) | 0;
    if (x === 0 || y === 0 || x === width - 1 || y === height - 1) touchesEdge = true;
    for (const [dx, dy] of NEIGHBORS_8) {
      const nx = x + dx,
        ny = y + dy;
      if (nx < 0 || ny < 0 || nx >= width || ny >= height) continue;
      const j = ny * width + nx;
      if (!seen[j] && isWater(cells[j])) {
        seen[j] = 1;
        body.push(j);
      }
    }
  }
  return { body, touchesEdge };
}

/** Autour d'une flaque comblée, la plage qui ne borde plus aucune eau redevient de la prairie. */
function turnDryBeachIntoMeadow(c: WorldGen, x: number, y: number) {
  const { width, height, cells } = c;
  for (let dy = -BEACH_RADIUS; dy <= BEACH_RADIUS; dy++)
    for (let dx = -BEACH_RADIUS; dx <= BEACH_RADIUS; dx++) {
      const nx = x + dx,
        ny = y + dy;
      if (nx < 0 || ny < 0 || nx >= width || ny >= height || cells[ny * width + nx] !== 'b') continue;
      if (!isNearWater(c, nx, ny)) cells[ny * width + nx] = 'p';
    }
}

/** Vrai si une case d'eau se trouve à BEACH_RADIUS cases ou moins. */
function isNearWater(c: WorldGen, x: number, y: number): boolean {
  const { width, height, cells } = c;
  for (let dy = -BEACH_RADIUS; dy <= BEACH_RADIUS; dy++)
    for (let dx = -BEACH_RADIUS; dx <= BEACH_RADIUS; dx++) {
      const bx = x + dx,
        by = y + dy;
      if (bx >= 0 && by >= 0 && bx < width && by < height && isWater(cells[by * width + bx])) return true;
    }
  return false;
}

/** 4. Premiers biomes selon le climat (une seconde passe, à la fin, tient compte des rivières définitives). */
export function applyFirstClimate(c: WorldGen) {
  const { cells, elevation, width, height, scale, seed } = c;
  applyClimate({ C: cells, E: elevation, W: width, H: height, f: scale, sd: seed, keepBeach: true });
}

/** Le lit des rivières creuse le relief : une vallée de part et d'autre, plus profonde au fond du lit. */
export function carveRiverValleys(c: WorldGen, riverCells: ArrayLike<number>) {
  const { width, height, scale, cells, elevation } = c;
  for (let i = 0; i < width * height; i++) {
    if (!riverCells[i]) continue;
    const x = i % width,
      y = (i / width) | 0;
    for (let dy = -scale; dy <= scale; dy++)
      for (let dx = -scale; dx <= scale; dx++) {
        const nx = x + dx,
          ny = y + dy;
        if (nx < 0 || ny < 0 || nx >= width || ny >= height) continue;
        const j = ny * width + nx;
        if (!isWater(cells[j]))
          elevation[j] = Math.max(VALLEY_FLOOR, elevation[j] - (dx || dy ? VALLEY_SIDE_DEPTH : RIVERBED_DEPTH));
      }
  }
}
