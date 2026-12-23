/**
 * relief-generator.service
 * Bouton « Générer le relief » : une altitude pour chaque case de terre, puis le climat qui en découle.
 */
import { appState } from '../../core/state.js';
import { fractalNoise, randomAt } from '../../core/utils/math.util.js';
import { isWater } from '../../models/terrain.model.js';
import { toast } from '../../shared/toast.service.js';
import { applyClimate, riverMask } from '../generators/climate.js';
import { distanceField } from './land-shape.service.js';

/** Une case de terre à cette distance de l'eau (en grandes cases) devient une plage, avec cette probabilité. */
const BEACH_DISTANCE = 1;
const BEACH_CHANCE = 0.45;
/** Altitude d'une terre au bord de l'eau, sans relief. */
const BASE_ELEVATION = 0.52;
/** Au-delà de cette distance de la mer (en grandes cases), l'intérieur des terres ne monte plus. */
const INLAND_DISTANCE = 16;
/** Une crête n'atteint sa hauteur qu'à cette distance de la mer (en grandes cases). */
const RIDGE_COAST_DISTANCE = 3;
/** Part du bruit qui ne fait pas de crête : plus haut, des chaînes plus rares et plus fines. */
const RIDGE_THRESHOLD = 0.72;
/** Taille des chaînes de montagnes et des bosses, en grandes cases. */
const RIDGE_SIZE = 16;
const BUMP_SIZE = 9;
const RIDGE_SEED_SHIFT = 77;
/** Distance donnée aux terres d'une carte sans mer. */
const FAR_FROM_SEA = 99;

/** Le caractère d'un relief, tiré à chaque clic. */
interface ReliefCharacter {
  seed: number;
  /** Poids de l'intérieur des terres, des bosses et des crêtes dans l'altitude. */
  inlandWeight: number;
  bumpWeight: number;
  ridgeWeight: number;
  /** Direction des chaînes de montagnes, et leur étirement. */
  cosine: number;
  sine: number;
  stretch: number;
}

/** Tire le caractère du relief. L'ordre des tirages compte : le changer changerait tous les reliefs. */
function drawReliefCharacter(): ReliefCharacter {
  const seed = Math.floor(Math.random() * 1e5),
    inlandWeight = 0.08 + Math.random() * 0.1,
    bumpWeight = 0.3 + Math.random() * 0.15,
    ridgeWeight = 0.45 + Math.random() * 0.35,
    angle = Math.random() * Math.PI,
    stretch = 1.5 + Math.random() * 1.5;
  return { seed, inlandWeight, bumpWeight, ridgeWeight, cosine: Math.cos(angle), sine: Math.sin(angle), stretch };
}

/** Altitude d'une case de terre ; `cellsPerLargeCell` : nombre de cases dans une grande case de 16. */
function elevationAt(
  x: number,
  y: number,
  seaDistance: number,
  character: ReliefCharacter,
  cellsPerLargeCell: number,
): number {
  const { seed, inlandWeight, bumpWeight, ridgeWeight, cosine, sine, stretch } = character,
    ridgeSize = RIDGE_SIZE * cellsPerLargeCell,
    bumpSize = BUMP_SIZE * cellsPerLargeCell,
    // coordonnées tournées et étirées : les crêtes s'alignent dans une direction tirée au hasard
    alongRidge = (x * cosine + y * sine) / ridgeSize,
    acrossRidge = ((-x * sine + y * cosine) / ridgeSize) * stretch,
    ridge = 1 - Math.abs(2 * fractalNoise(alongRidge, acrossRidge, seed + RIDGE_SEED_SHIFT) - 1);
  return (
    BASE_ELEVATION +
    (Math.min(seaDistance, INLAND_DISTANCE) / INLAND_DISTANCE) * inlandWeight +
    (fractalNoise(x / bumpSize, y / bumpSize, seed) - 0.5) * bumpWeight +
    Math.max(0, ridge - RIDGE_THRESHOLD) * ridgeWeight * Math.min(1, seaDistance / RIDGE_COAST_DISTANCE)
  );
}

/** Remplit les terres d'un nouveau relief, avec son climat ; renvoie false s'il n'y a pas de terres. */
export function generateTerrain(): boolean {
  const { cells, h: mapHeight, paths, w: mapWidth } = appState.currentMap,
    cellsPerLargeCell = 16 / appState.cellSize,
    seaDistances = distanceField(isWater),
    character = drawReliefCharacter(),
    elevations = new Float32Array(mapWidth * mapHeight);
  let hasLand = false;
  for (let i = 0; i < cells.length; i++) {
    if (isWater(cells[i])) continue;
    hasLand = true;
    const x = i % mapWidth,
      y = Math.floor(i / mapWidth),
      seaDistance = seaDistances[i] < 0 ? FAR_FROM_SEA : seaDistances[i] / cellsPerLargeCell;
    elevations[i] = elevationAt(x, y, seaDistance, character, cellsPerLargeCell);
    cells[i] = seaDistance <= BEACH_DISTANCE && randomAt(x, y, character.seed) < BEACH_CHANCE ? 'b' : 'p';
  }
  if (!hasLand) {
    toast("Dessinez d'abord des terres (étape 1)");
    return false;
  }
  applyClimate({
    C: cells,
    E: elevations,
    W: mapWidth,
    H: mapHeight,
    f: cellsPerLargeCell,
    sd: character.seed,
    river: riverMask(paths, mapWidth, mapHeight, appState.cellSize),
    keepBeach: true,
  });
  return true;
}
