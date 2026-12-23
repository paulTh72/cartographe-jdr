/**
 * river-mouth-fade
 * Fondu de l'eau d'une rivière dans l'eau où elle se jette (mer, lac) ou d'où elle sort (lac) :
 * sur ses derniers pas avant le rivage, la rivière prend peu à peu la couleur de l'eau peinte
 * juste devant elle, si bien qu'on ne voit plus où finit la rivière et où commence le lac.
 *
 * La couleur de cette eau est lue sur le terrain déjà peint (lavis, liseré de la côte compris),
 * une fois par rivière, et oubliée quand le terrain est repeint.
 */
import { appState } from '../../core/state.js';
import { isWater } from '../../models/terrain.model.js';
import { RiverShape } from './river-shape.js';
import { riverWaterPattern } from './river-water.js';

/** Longueur du fondu avant le rivage, en unités de carte : environ quatre fois la largeur d'un fleuve. */
const FADE_LENGTH = 28;
/** Début de l'anneau où l'on lit la couleur de l'eau, au-delà du bord de la rivière (unités de carte). */
const SAMPLE_RING_INNER = 1.5;
/** Fin de cet anneau, au-delà du bord de la rivière (unités de carte). */
const SAMPLE_RING_OUTER = 6;
/** Moins de pixels d'eau que cela dans l'anneau : la couleur n'est pas sûre, la rivière ne se fond pas. */
const MIN_SAMPLED_PIXELS = 4;
/** Part des pixels les plus foncés écartés : le trait de côte et les lignes d'eau ne comptent pas. */
const DARKEST_SHARE_IGNORED = 0.35;
/** Nombre de paliers du fondu : assez pour qu'il paraisse continu, peu pour garder peu de motifs. */
const FADE_STEPS = 10;

/** Couleur (RVB) de l'eau devant l'embouchure et devant la sortie du lac, ou null s'il n'y en a pas. */
interface ShoreWater {
  mouth: number[] | null;
  source: number[] | null;
}

/** Ce que le fondu sait d'une forme : la couleur de l'eau d'arrivée, et la part du fondu en chaque point. */
interface RiverFade {
  shore: ShoreWater;
  mouthShares: number[];
  sourceShares: number[];
  /** Peinture du terrain sur laquelle la couleur a été lue. */
  terrainPainting: number;
}

const fadeCache = new WeakMap<RiverShape, RiverFade>();
/** Compte des peintures du terrain : une couleur lue sur une peinture plus ancienne est relue. */
let terrainPainting = 0;

/** Oublie les couleurs lues : à appeler quand le terrain est repeint. */
export function forgetRiverShoreWater() {
  terrainPainting++;
}

/** Numéro de la peinture actuelle du terrain : tant qu'il ne change pas, inutile de relire ses couleurs. */
export const currentTerrainPainting = () => terrainPainting;

/** Pixels (RVB) du terrain peint, dans l'anneau autour de `point`, qui tombent sur une case d'eau. */
function waterPixelsAround(point: number[], halfWidth: number): number[][] {
  const canvas = appState.terrainCanvas,
    scale = appState.terrainScale,
    map = appState.currentMap,
    cellSize = appState.cellSize,
    inner = halfWidth + SAMPLE_RING_INNER,
    outer = halfWidth + SAMPLE_RING_OUTER,
    left = Math.floor((point[0] - outer) * scale),
    top = Math.floor((point[1] - outer) * scale),
    side = Math.ceil(2 * outer * scale) + 1;
  if (!canvas.width || !canvas.height) return [];
  const image = canvas.getContext('2d')!.getImageData(left, top, side, side).data,
    pixels: number[][] = [];
  for (let j = 0; j < side; j++)
    for (let i = 0; i < side; i++) {
      const x = (left + i) / scale,
        y = (top + j) / scale,
        distance = Math.hypot(x - point[0], y - point[1]),
        cellX = Math.floor(x / cellSize),
        cellY = Math.floor(y / cellSize);
      if (distance < inner || distance > outer || cellX < 0 || cellY < 0 || cellX >= map.w || cellY >= map.h) continue;
      if (!isWater(map.cells[cellY * map.w + cellX])) continue;
      const k = (j * side + i) * 4;
      pixels.push([image[k], image[k + 1], image[k + 2]]);
    }
  return pixels;
}

/** Couleur moyenne de l'eau peinte autour de `point`, sans ses pixels les plus foncés. */
function shoreWaterColor(point: number[], halfWidth: number): number[] | null {
  const pixels = waterPixelsAround(point, halfWidth);
  if (pixels.length < MIN_SAMPLED_PIXELS) return null;
  pixels.sort((a, b) => a[0] + a[1] + a[2] - (b[0] + b[1] + b[2]));
  const light = pixels.slice(Math.floor(pixels.length * DARKEST_SHARE_IGNORED));
  return [0, 1, 2].map((channel) => light.reduce((sum, pixel) => sum + pixel[channel], 0) / light.length);
}

/** Part du fondu (0 à 1, adoucie) en chaque point, selon la distance le long du tracé jusqu'au rivage `shore`. */
function fadeShares(shape: RiverShape, shore: number, downstream: boolean): number[] {
  const along = [0];
  for (let i = 1; i < shape.points.length; i++)
    along[i] =
      along[i - 1] +
      Math.hypot(shape.points[i][0] - shape.points[i - 1][0], shape.points[i][1] - shape.points[i - 1][1]);
  return shape.points.map((_, i) => {
    if (shore <= 0) return 0;
    const distance = downstream ? along[shore] - along[i] : along[i] - along[shore],
      share = Math.max(0, Math.min(1, 1 - distance / FADE_LENGTH));
    return share * share * (3 - 2 * share);
  });
}

/** Ce que le fondu sait de cette forme, lu une fois par peinture du terrain. */
function shapeFade(shape: RiverShape): RiverFade {
  let fade = fadeCache.get(shape);
  if (fade && fade.terrainPainting === terrainPainting) return fade;
  const at = (index: number) => (index > 0 ? shoreWaterColor(shape.points[index], shape.widths[index] / 2) : null);
  fade = {
    shore: { mouth: at(shape.mouth), source: at(shape.source) },
    mouthShares: fadeShares(shape, shape.mouth, true),
    sourceShares: fadeShares(shape, shape.source, false),
    terrainPainting,
  };
  fadeCache.set(shape, fade);
  return fade;
}

/**
 * Couleurs de l'eau où la rivière arrive et d'où elle sort, en texte : il change quand le terrain y change de couleur.
 * Arrondies : repeindre le terrain les fait varier d'un rien, qui ne se voit pas.
 */
export function shoreColorsText(shape: RiverShape): string {
  const { mouth, source } = shapeFade(shape).shore;
  return JSON.stringify([mouth, source].map((color) => color && color.map(Math.round)));
}

/** Mélange `color` vers `target` de la part `share`, arrondie à un palier du fondu. */
function mixToward(color: number[], target: number[] | null, share: number): number[] {
  if (!target || share <= 0) return color;
  const step = Math.round(share * FADE_STEPS) / FADE_STEPS;
  return color.map((value, k) => value + (target[k] - value) * step);
}

/**
 * Peinture de l'eau de la bande `bandColor` (RVB) pour chaque segment de la rivière : la bande
 * elle-même loin du rivage, puis de plus en plus la couleur de l'eau où la rivière entre.
 */
export function fadedWaterStyle(context: CanvasRenderingContext2D, shape: RiverShape, bandColor: number[]) {
  const fade = shapeFade(shape);
  return (segment: number) => {
    const towardMouth = mixToward(bandColor, fade.shore.mouth, fade.mouthShares[segment]),
      color = mixToward(towardMouth, fade.shore.source, fade.sourceShares[segment]);
    return riverWaterPattern(context, color, shape.grainScale);
  };
}
