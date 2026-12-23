/**
 * river-water
 * Eau des rivières peinte comme la mer : un grain tacheté et un dégradé des berges, de la
 * couleur de l'eau au bord de la mer et des lacs, vers le milieu du lit, à peine plus foncé.
 *
 * L'eau est posée en bandes de plus en plus étroites et de plus en plus foncées, chacune
 * peinte avec un motif opaque (couleur de la bande + le même grain). Opaques, les bandes
 * ne s'assombrissent pas là où les segments d'une rivière se chevauchent.
 */
import { activeMapStyle, toRGB } from '../../core/render-style.js';
import { randomAt } from '../../core/utils/math.util.js';
import { createMemoryCanvas } from '../../core/utils/canvas.util.js';

/** Couleur de l'eau des berges : celle de l'eau au bord de la mer dans le style courant. */
export const riverBankColor = () => activeMapStyle.current.riverWater;

/** Luminosité du milieu du lit par rapport aux berges. Plus bas, le lit paraît plus profond. */
const RIVER_MIDDLE_BRIGHTNESS = 0.88;

/** Nombre de bandes d'eau des berges au milieu : assez pour que les marches se lisent comme un dégradé. */
export const WATER_BAND_COUNT = 5;
/** Largeur de la bande du milieu, en part de la largeur de la rivière. */
const DEEPEST_BAND_WIDTH_SHARE = 0.3;

/** Bandes d'eau, des berges vers le milieu : part de la largeur de la rivière, et part de la couleur profonde. */
const WATER_BANDS = Array.from({ length: WATER_BAND_COUNT }, (_, k) => {
  const t = k / (WATER_BAND_COUNT - 1);
  return { widthShare: 1 - (1 - DEEPEST_BAND_WIDTH_SHARE) * t, depthShare: t };
});

/** Côté d'un carreau du motif de grain, en unités de carte : il se répète tous les 64 pixels de carte. */
const GRAIN_TILE_SIZE = 64;
/** Pixels du motif par unité de carte : le grain reste net quand on zoome. */
const GRAIN_PIXELS_PER_UNIT = 2;
/** Taille des taches de l'eau, en unités de carte : plus petites que la largeur d'un fleuve, pour s'y voir. */
const MOTTLE_SIZE = 4;
/** Taille du grain fin, en unités de carte. */
const FINE_GRAIN_SIZE = 1;
/** Écart de luminosité des grandes taches (sur 255). Plus haut, l'eau paraît plus marbrée. */
const MOTTLE_STRENGTH = 16;
/** Écart de luminosité du grain fin (sur 255). */
const FINE_GRAIN_STRENGTH = 7;
/** Graine du bruit du grain : fixe, pour que l'eau soit la même à chaque rendu. */
const GRAIN_SEED = 731;

/** Une bande de l'eau prête à peindre : sa part de largeur, sa couleur (RVB) et son motif. */
export interface RiverWaterBand {
  widthShare: number;
  color: number[];
  pattern: CanvasPattern | string;
}

const bandCache = new Map<string, RiverWaterBand[]>();

/**
 * Bandes de l'eau des rivières dans le style courant, des berges vers le milieu
 * (gardées en cache par couleur).
 */
export function riverWaterBands(context: CanvasRenderingContext2D): RiverWaterBand[] {
  const bank = riverBankColor(),
    deep = deepWaterColor(bank),
    key = bank + '|' + deep;
  let bands = bandCache.get(key);
  if (!bands) {
    const bankRgb = toRGB(bank),
      deepRgb = toRGB(deep),
      grain = grainTile();
    bands = WATER_BANDS.map((band) => {
      const color = bankRgb.map((v, k) => v + (deepRgb[k] - v) * band.depthShare);
      return { widthShare: band.widthShare, color, pattern: grainPattern(context, color, grain) || bank };
    });
    bandCache.set(key, bands);
  }
  return bands;
}

/** Couleur du milieu du lit : l'eau des berges, un peu plus sombre. */
function deepWaterColor(bank: string): string {
  const darker = toRGB(bank).map((v) => Math.round(v * RIVER_MIDDLE_BRIGHTNESS));
  return `rgb(${darker.join(',')})`;
}

/**
 * Plus de motifs de fondu gardés que cela : on les jette tous. Une carte à cinquante rivières en montre près de 600 :
 * si le plafond est plus bas, chaque image les refait tous. Un motif pèse 64 Ko, soit 100 Mo au plus.
 */
const MAX_CACHED_PATTERNS = 1500;
const patternCache = new Map<string, CanvasPattern | string>();

/** Motif de l'eau (même grain que les bandes, agrandi de `grainScale`) dans la couleur RVB donnée, gardé en cache. */
export function riverWaterPattern(
  context: CanvasRenderingContext2D,
  color: number[],
  grainScale: number,
): CanvasPattern | string {
  const rounded = color.map(Math.round),
    rgb = rounded.join(','),
    key = rgb + '|' + grainScale;
  let pattern = patternCache.get(key);
  if (!pattern) {
    if (patternCache.size >= MAX_CACHED_PATTERNS) patternCache.clear();
    pattern = grainPattern(context, rounded, grainTile(), grainScale) || `rgb(${rgb})`;
    patternCache.set(key, pattern);
  }
  return pattern;
}

let grainCache: Float32Array | null = null;

/** Écart de luminosité de chaque pixel du carreau de grain : grandes taches + grain fin, raccordés aux bords. */
function grainTile(): Float32Array {
  if (grainCache) return grainCache;
  const side = GRAIN_TILE_SIZE * GRAIN_PIXELS_PER_UNIT,
    grain = new Float32Array(side * side);
  for (let y = 0; y < side; y++)
    for (let x = 0; x < side; x++) {
      const u = x / GRAIN_PIXELS_PER_UNIT,
        v = y / GRAIN_PIXELS_PER_UNIT;
      grain[y * side + x] =
        (tileableNoise(u / MOTTLE_SIZE, v / MOTTLE_SIZE, GRAIN_TILE_SIZE / MOTTLE_SIZE, GRAIN_SEED) - 0.5) *
          2 *
          MOTTLE_STRENGTH +
        (tileableNoise(u / FINE_GRAIN_SIZE, v / FINE_GRAIN_SIZE, GRAIN_TILE_SIZE / FINE_GRAIN_SIZE, GRAIN_SEED + 1) -
          0.5) *
          2 *
          FINE_GRAIN_STRENGTH;
    }
  return (grainCache = grain);
}

/** Bruit lissé (0 à 1) qui se répète toutes les `period` unités, pour un carreau sans couture. */
function tileableNoise(x: number, y: number, period: number, seed: number): number {
  const left = Math.floor(x),
    top = Math.floor(y),
    fx = x - left,
    fy = y - top,
    sx = fx * fx * (3 - 2 * fx),
    sy = fy * fy * (3 - 2 * fy),
    at = (i: number, j: number) => randomAt(((i % period) + period) % period, ((j % period) + period) % period, seed),
    a = at(left, top),
    b = at(left + 1, top),
    c = at(left, top + 1),
    d = at(left + 1, top + 1);
  return a + (b - a) * sx + (c - a) * sy + (a - b - c + d) * sx * sy;
}

/** Motif opaque : la couleur de la bande, éclaircie ou foncée selon le grain. */
function grainPattern(context: CanvasRenderingContext2D, color: number[], grain: Float32Array, grainScale = 1) {
  const side = GRAIN_TILE_SIZE * GRAIN_PIXELS_PER_UNIT,
    tile = createMemoryCanvas();
  tile.width = tile.height = side;
  const tileContext = tile.getContext('2d')!,
    image = tileContext.createImageData(side, side);
  for (let i = 0; i < side * side; i++) {
    for (let k = 0; k < 3; k++) image.data[i * 4 + k] = color[k] + grain[i];
    image.data[i * 4 + 3] = 255;
  }
  tileContext.putImageData(image, 0, 0);
  const pattern = context.createPattern(tile, 'repeat');
  pattern?.setTransform(new DOMMatrix().scale(grainScale / GRAIN_PIXELS_PER_UNIT));
  return pattern;
}
