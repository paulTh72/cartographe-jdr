/**
 * tundra-ground
 * Couleur du sol de la toundra : de grandes plaques plus blanches (neige restée au sol) et d'autres plus vertes
 * (mousses et lichens). Un bruit à grande échelle fait les plaques ; près de la neige et des glaces, le sol blanchit.
 * La même couverture de neige sert au décor : les plantes ne poussent que sur les parties vertes.
 */
import { appState } from '../core/state.js';
import { fractalNoise } from '../core/utils/math.util.js';
import { isPackIce } from '../models/terrain.model.js';

/** Lettres de la toundra et de la neige, qui la fait blanchir (comme les banquises), dans les cartes enregistrées. */
const TUNDRA = 'u';
const SNOW = 'n';
/** Taille des plaques blanches et vertes, en blocs de décor : plus grand, plus larges sont les plaques. */
const PATCH_NOISE_SCALE = 4;
const PATCH_NOISE_SEED = 818;
/** Contraste du bruit : plus grand, plus nette est la limite entre une plaque blanche et une plaque verte. */
const PATCH_CONTRAST = 4;
/** Part de la toundra couverte de neige quand aucune neige n'est proche (0 : toute verte, 1 : toute blanche). */
const SNOW_SHARE = 0.36;
/** Distance à la neige, en blocs de décor, sur laquelle le sol blanchit, et force de ce blanchiment. */
const SNOW_REACH = 4;
const SNOW_PROXIMITY_STRENGTH = 0.35;
/** Les parties vertes sont un peu plus vertes que la toundra de base : part de la couleur des prairies. */
const GREEN_MEADOW_SHARE = 0.3;
/** Au-delà de cette couverture, une case de toundra est « enneigée » : aucune plante n'y pousse. */
export const SNOWY_GROUND = 0.5;

/** Couverture de neige de chaque case (0 verte … 1 blanche), calculée au dernier rendu du terrain. */
let snowCover: Float32Array | null = null;
let coverWidth = 0;

/** Distance (en cases) de chaque case à la neige ou à la banquise la plus proche, -1 si aucune. */
function distanceToSnow(width: number, height: number, cells: ArrayLike<string>) {
  const distance = new Int16Array(width * height).fill(-1),
    queue: number[] = [];
  for (let i = 0; i < width * height; i++)
    if (cells[i] === SNOW || isPackIce(cells[i])) {
      distance[i] = 0;
      queue.push(i);
    }
  for (let head = 0; head < queue.length; head++) {
    const i = queue[head],
      x = i % width,
      y = (i / width) | 0;
    for (const [dx, dy] of [
      [1, 0],
      [-1, 0],
      [0, 1],
      [0, -1],
    ]) {
      const nextX = x + dx,
        nextY = y + dy,
        next = nextY * width + nextX;
      if (nextX < 0 || nextY < 0 || nextX >= width || nextY >= height || distance[next] >= 0) continue;
      distance[next] = distance[i] + 1;
      queue.push(next);
    }
  }
  return distance;
}

/** Couverture de neige d'une case de toundra : le bruit des plaques, poussé vers le blanc près de la neige. */
function coverAt(x: number, y: number, cellsPerBlock: number, distance: number) {
  const noise = fractalNoise(
      x / (PATCH_NOISE_SCALE * cellsPerBlock),
      y / (PATCH_NOISE_SCALE * cellsPerBlock),
      PATCH_NOISE_SEED,
    ),
    nearSnow = distance < 0 ? 0 : Math.max(0, 1 - distance / (SNOW_REACH * cellsPerBlock)),
    raw = 0.5 + (noise - 0.5) * PATCH_CONTRAST + (SNOW_SHARE - 0.5) + nearSnow * SNOW_PROXIMITY_STRENGTH;
  const clamped = Math.max(0, Math.min(1, raw));
  // adoucie aux deux bouts : de vraies plaques blanches et vertes, avec un passage fondu entre elles
  return clamped * clamped * (3 - 2 * clamped);
}

/** Calcule la couverture de neige de toute la toundra de la carte courante (à appeler avant de peindre le sol). */
export function updateTundraSnowCover() {
  const { w: width, h: height, cells } = appState.currentMap;
  snowCover = new Float32Array(width * height);
  coverWidth = width;
  if (!cells.includes(TUNDRA)) return;
  const cellsPerBlock = Math.max(1, Math.round(16 / appState.cellSize)),
    distance = distanceToSnow(width, height, cells);
  for (let i = 0; i < width * height; i++)
    if (cells[i] === TUNDRA) snowCover[i] = coverAt(i % width, (i / width) | 0, cellsPerBlock, distance[i]);
}

/** Couverture de neige de la case (x, y), 0 si elle n'est pas connue (hors de la carte, aperçu d'un style). */
export function tundraSnowCoverAt(x: number, y: number) {
  if (!snowCover || x < 0 || y < 0 || x >= coverWidth) return 0;
  return snowCover[y * coverWidth + x] || 0;
}

/** Couleur du sol d'une case de toundra : entre le vert (mêlé de prairie) et le blanc de la neige du style. */
export function tundraGroundColor(cellIndex: number, tundra: number[], meadow: number[], snow: number[]) {
  const cover = snowCover ? snowCover[cellIndex] : 0;
  return tundra.map((value, channel) => {
    const green = value + (meadow[channel] - value) * GREEN_MEADOW_SHARE;
    return green + (snow[channel] - green) * cover;
  });
}
