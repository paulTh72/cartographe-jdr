/**
 * shoals.service
 * Hauts-fonds au hasard : une bande claire le long des côtes, et quelques bancs de sable un peu plus au large.
 */
import { appState } from '../core/state.js';
import { fractalNoise } from '../core/utils/math.util.js';
import { isWater } from '../models/terrain.model.js';
import { distanceField } from './editing/land-shape.service.js';

const OCEAN = 'o';
const SHOAL = 'e';

// Les distances sont en grandes cases (de 16) : le résultat est le même quelle que soit la taille des cases.
const LARGE_CELL_SIZE = 16;
/** Aucun haut-fond automatique plus loin que ça de la côte. */
const MAX_COAST_DISTANCE = 7;
/** Largeur de la bande côtière : la plus petite est tirée entre 0,8 et 1,6, et le bruit en ajoute jusqu'à 3. */
const MIN_BAND_WIDTH = 0.8;
const BAND_WIDTH_VARIATION = 0.8;
const BAND_NOISE_WIDTH = 3;
/** Le bruit au-dessus duquel il y a un banc de sable, tiré entre 0,66 et 0,74 : plus haut, moins de bancs. */
const MIN_SANDBANK_THRESHOLD = 0.66;
const SANDBANK_THRESHOLD_VARIATION = 0.08;
/** Taille des variations de la bande, et taille des bancs de sable. */
const BAND_NOISE_SIZE = 6;
const SANDBANK_NOISE_SIZE = 3;
/** Écart ajouté à la graine pour que les bancs ne suivent pas la bande. */
const SANDBANK_SEED_SHIFT = 41;

/** Remplace les hauts-fonds de la carte ouverte par un nouveau tirage ; renvoie false si aucun n'a été posé. */
export function autoShoals(): boolean {
  const { cells, w: mapWidth } = appState.currentMap,
    coastDistances = distanceField((terrain: string) => !isWater(terrain)),
    cellsPerLargeCell = LARGE_CELL_SIZE / appState.cellSize,
    maxDistance = MAX_COAST_DISTANCE * cellsPerLargeCell;
  // les hauts-fonds côtiers du tirage précédent disparaissent
  for (let i = 0; i < cells.length; i++)
    if (cells[i] === SHOAL && coastDistances[i] > 0 && coastDistances[i] <= maxDistance) cells[i] = OCEAN;
  const isShoal = drawShoalPattern(cellsPerLargeCell);
  let hasShoals = false;
  for (let i = 0; i < cells.length; i++) {
    if (cells[i] !== OCEAN || coastDistances[i] <= 0) continue;
    if (!isShoal(i % mapWidth, Math.floor(i / mapWidth), coastDistances[i])) continue;
    cells[i] = SHOAL;
    hasShoals = true;
  }
  return hasShoals;
}

/** Tire au sort la forme des hauts-fonds : la fonction rendue dit si une case de mer en est un. */
function drawShoalPattern(cellsPerLargeCell: number) {
  const seed = Math.floor(Math.random() * 1e5),
    minBandWidth = MIN_BAND_WIDTH + Math.random() * BAND_WIDTH_VARIATION,
    sandbankThreshold = MIN_SANDBANK_THRESHOLD + Math.random() * SANDBANK_THRESHOLD_VARIATION,
    bandNoiseSize = BAND_NOISE_SIZE * cellsPerLargeCell,
    sandbankNoiseSize = SANDBANK_NOISE_SIZE * cellsPerLargeCell;
  return (x: number, y: number, coastDistance: number): boolean => {
    const bandNoise = fractalNoise(x / bandNoiseSize, y / bandNoiseSize, seed);
    if (coastDistance <= (minBandWidth + bandNoise * BAND_NOISE_WIDTH) * cellsPerLargeCell) return true;
    if (coastDistance > MAX_COAST_DISTANCE * cellsPerLargeCell) return false;
    const sandbankNoise = fractalNoise(x / sandbankNoiseSize, y / sandbankNoiseSize, seed + SANDBANK_SEED_SHIFT);
    return sandbankNoise > sandbankThreshold;
  };
}
