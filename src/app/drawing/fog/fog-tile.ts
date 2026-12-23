/**
 * fog-tile
 * Le carré de brouillard qui se répète sans couture sur la carte, et ses outils : bruit qui se répète, fond peint
 * pixel par pixel, et motifs recopiés de l'autre côté quand ils dépassent du bord.
 */
import { randomAt } from '../../core/utils/math.util.js';
import type { PaperColor } from '../worn-paper/worn-paper-tones.js';
import { createMemoryCanvas } from '../../core/utils/canvas.util.js';

/** Taille du carré, en unités de dessin : assez grande pour qu'on ne voie pas la répétition. */
export const FOG_TILE_WIDTH = 640;
export const FOG_TILE_HEIGHT = 480;
/** Le fond n'a pas de détail fin : le calculer à cette échelle puis l'agrandir va bien plus vite. */
const GROUND_SCALE = 0.75;

/** Fondu de 0 à 1 quand `value` va de `low` à `high`. */
export function smoothStep(low: number, high: number, value: number): number {
  const share = Math.max(0, Math.min(1, (value - low) / (high - low)));
  return share * share * (3 - 2 * share);
}

const wrapIndex = (index: number, count: number) => ((index % count) + count) % count;

/** Bruit doux entre 0 et 1, qui se répète tous les `columns` et `rows` points. */
function repeatingNoise(x: number, y: number, columns: number, rows: number, seed: number): number {
  const column = Math.floor(x),
    row = Math.floor(y),
    shareX = smoothStep(0, 1, x - column),
    left = wrapIndex(column, columns),
    right = wrapIndex(column + 1, columns),
    top = wrapIndex(row, rows),
    bottom = wrapIndex(row + 1, rows),
    above = randomAt(left, top, seed) * (1 - shareX) + randomAt(right, top, seed) * shareX,
    below = randomAt(left, bottom, seed) * (1 - shareX) + randomAt(right, bottom, seed) * shareX;
  return above + (below - above) * smoothStep(0, 1, y - row);
}

/** Bruit à quatre niveaux de détail, en unités du carré : `columns` et `rows` taches sur sa largeur et sa hauteur. */
export function tileNoise(x: number, y: number, columns: number, rows: number, seed: number): number {
  let sum = 0;
  for (let octave = 0, weight = 0.533; octave < 4; octave++, weight /= 2) {
    const detail = 2 ** octave;
    sum +=
      weight *
      repeatingNoise(
        (x / FOG_TILE_WIDTH) * columns * detail,
        (y / FOG_TILE_HEIGHT) * rows * detail,
        columns * detail,
        rows * detail,
        seed + octave,
      );
  }
  return sum;
}

/** Bruit tordu par lui-même : ses taches s'étirent en langues qui s'enroulent. `twist` : force, en unités du carré. */
export function twistedNoise(x: number, y: number, columns: number, rows: number, seed: number, twist: number): number {
  const shiftX = tileNoise(x, y, columns, rows, seed + 20) - 0.5,
    shiftY = tileNoise(x, y, columns, rows, seed + 40) - 0.5;
  return tileNoise(x + shiftX * twist, y + shiftY * twist, columns, rows, seed);
}

/** Peint le fond du carré, `colorAt` donnant la couleur de chaque point. */
export function paintFogGround(c: CanvasRenderingContext2D, colorAt: (x: number, y: number) => PaperColor) {
  const ground = createMemoryCanvas();
  ground.width = FOG_TILE_WIDTH * GROUND_SCALE;
  ground.height = FOG_TILE_HEIGHT * GROUND_SCALE;
  const context = ground.getContext('2d')!,
    pixels = context.createImageData(ground.width, ground.height);
  for (let i = 0; i < ground.width * ground.height; i++) {
    const x = (i % ground.width) / GROUND_SCALE,
      y = Math.floor(i / ground.width) / GROUND_SCALE;
    pixels.data.set([...colorAt(x, y), 255], i * 4);
  }
  context.putImageData(pixels, 0, 0);
  // recopié autour, pour que l'agrandissement ne laisse pas de couture au bord
  for (const left of [-FOG_TILE_WIDTH, 0, FOG_TILE_WIDTH])
    for (const top of [-FOG_TILE_HEIGHT, 0, FOG_TILE_HEIGHT])
      c.drawImage(ground, left, top, FOG_TILE_WIDTH, FOG_TILE_HEIGHT);
}

/** Un motif du carré : sa place, sa taille et une graine, pour que ses copies soient identiques. */
export interface FogMotif {
  x: number;
  y: number;
  size: number;
  seed: number;
}

/** Ajoute aux motifs leurs copies de l'autre côté du carré, quand ils dépassent du bord de `reach` fois leur taille. */
export function withWrappedCopies<Motif extends FogMotif>(motifs: Motif[], reach: number): Motif[] {
  const shifts = (position: number, margin: number, length: number) => [
    0,
    ...(position < margin ? [length] : []),
    ...(position > length - margin ? [-length] : []),
  ];
  return motifs.flatMap((motif) =>
    shifts(motif.x, motif.size * reach, FOG_TILE_WIDTH).flatMap((shiftX) =>
      shifts(motif.y, motif.size * reach, FOG_TILE_HEIGHT).map((shiftY) => ({
        ...motif,
        x: motif.x + shiftX,
        y: motif.y + shiftY,
      })),
    ),
  );
}

/** Écart entre deux motifs, en passant au plus court par les bords du carré ; `flatten` resserre les rangées. */
export function wrappedDistance(first: FogMotif, second: FogMotif, flatten = 1): number {
  const gap = (a: number, b: number, length: number) => {
    const direct = Math.abs(a - b);
    return Math.min(direct, length - direct);
  };
  return Math.hypot(gap(first.x, second.x, FOG_TILE_WIDTH) * flatten, gap(first.y, second.y, FOG_TILE_HEIGHT));
}
