/**
 * terrain-swatch
 * Échantillon d'un terrain pour la légende : un petit morceau de la carte elle-même,
 * pris là où ce terrain s'étend le plus largement. Il a donc exactement les couleurs,
 * les arbres et les reliefs du style de la carte.
 */
import { appState } from '../../core/state.js';

/** Largeur de l'extrait de carte, en cases. */
export const SWATCH_CELLS_WIDE = 6;
/** Hauteur de l'extrait de carte, en cases. */
export const SWATCH_CELLS_HIGH = 3;
/** Part du terrain dans l'extrait en dessous de laquelle on cherche un meilleur endroit. */
const MIN_SHARE_TO_KEEP_SPOT = 0.8;
/** Part du terrain dans le meilleur extrait en dessous de laquelle le terrain n'a pas d'échantillon (trop morcelé). */
const MIN_SHARE_TO_SHOW = 0.5;

/** Coin haut gauche (en cases) d'un extrait de carte. */
export interface SwatchSpot {
  x: number;
  y: number;
}

/** Résultat d'une recherche : l'endroit trouvé (null si aucun n'est assez rempli) et le nombre de cases du terrain à ce moment. */
interface SwatchSearch {
  spot: SwatchSpot | null;
  letterCount: number;
}

/** Recherches déjà faites, par carte puis par lettre de terrain : on ne les refait pas à chaque image. */
const searchesByMap = new Map<string, Map<string, SwatchSearch>>();

/** Nombre de cases du terrain `letter` dans l'extrait qui commence en `spot`. */
function countLetterInSpot(letter: string, spot: SwatchSpot): number {
  const map = appState.currentMap;
  let count = 0;
  for (let y = spot.y; y < spot.y + SWATCH_CELLS_HIGH; y++)
    for (let x = spot.x; x < spot.x + SWATCH_CELLS_WIDE; x++) if (map.cells[y * map.w + x] === letter) count++;
  return count;
}

/** Cherche l'extrait le plus rempli du terrain `letter`, grâce à une table des sommes cumulées. */
function findBestSpot(letter: string): SwatchSpot | null {
  const map = appState.currentMap,
    rowLength = map.w + 1,
    sums = new Int32Array(rowLength * (map.h + 1));
  for (let y = 0; y < map.h; y++)
    for (let x = 0; x < map.w; x++) {
      const isLetter = map.cells[y * map.w + x] === letter ? 1 : 0;
      sums[(y + 1) * rowLength + x + 1] =
        isLetter + sums[y * rowLength + x + 1] + sums[(y + 1) * rowLength + x] - sums[y * rowLength + x];
    }
  let best: SwatchSpot | null = null,
    bestCount = SWATCH_CELLS_WIDE * SWATCH_CELLS_HIGH * MIN_SHARE_TO_SHOW - 1;
  for (let y = 0; y + SWATCH_CELLS_HIGH <= map.h; y++)
    for (let x = 0; x + SWATCH_CELLS_WIDE <= map.w; x++) {
      const x1 = x + SWATCH_CELLS_WIDE,
        y1 = y + SWATCH_CELLS_HIGH,
        count =
          sums[y1 * rowLength + x1] - sums[y * rowLength + x1] - sums[y1 * rowLength + x] + sums[y * rowLength + x];
      if (count > bestCount) {
        bestCount = count;
        best = { x, y };
      }
    }
  return best;
}

/** Le dernier endroit trouvé tient-il encore (dans la carte et assez rempli) ? */
function spotStillFits(letter: string, spot: SwatchSpot): boolean {
  const map = appState.currentMap;
  if (spot.x + SWATCH_CELLS_WIDE > map.w || spot.y + SWATCH_CELLS_HIGH > map.h) return false;
  return countLetterInSpot(letter, spot) >= SWATCH_CELLS_WIDE * SWATCH_CELLS_HIGH * MIN_SHARE_TO_KEEP_SPOT;
}

/**
 * Endroit de la carte où prendre l'échantillon du terrain `letter`, présent sur `letterCount` cases ;
 * null si le terrain est trop morcelé pour remplir un extrait.
 */
export function swatchSpotFor(letter: string, letterCount: number): SwatchSpot | null {
  const map = appState.currentMap;
  if (map.w < SWATCH_CELLS_WIDE || map.h < SWATCH_CELLS_HIGH) return null;
  if (!searchesByMap.has(map.id)) searchesByMap.set(map.id, new Map());
  const searches = searchesByMap.get(map.id),
    known = searches.get(letter);
  if (known && known.spot && spotStillFits(letter, known.spot)) return known.spot;
  if (known && !known.spot && known.letterCount === letterCount) return null;
  const spot = findBestSpot(letter);
  searches.set(letter, { spot, letterCount });
  return spot;
}

/** Peint dans le rectangle donné l'extrait de carte qui commence en `spot`, pris sur la carte déjà peinte. */
export function drawTerrainSwatch(
  c: CanvasRenderingContext2D,
  spot: SwatchSpot,
  x: number,
  y: number,
  width: number,
  height: number,
) {
  const pixelsPerCell = appState.cellSize * appState.terrainScale;
  c.drawImage(
    appState.terrainCanvas,
    spot.x * pixelsPerCell,
    spot.y * pixelsPerCell,
    SWATCH_CELLS_WIDE * pixelsPerCell,
    SWATCH_CELLS_HIGH * pixelsPerCell,
    x,
    y,
    width,
    height,
  );
}
