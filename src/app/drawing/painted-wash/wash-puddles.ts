/**
 * wash-puddles
 * Première couche du lavis peint : des flaques de gris par paliers, au bord irrégulier,
 * avec un liseré plus foncé là où le lavis a séché. Les versants éclairés reçoivent un lavis blanc.
 */
import { fractalNoise } from '../../core/utils/math.util.js';
import { type Relief, readRelief } from './relief.js';
import { createMemoryCanvas } from '../../core/utils/canvas.util.js';

/** Taille d'un point du lavis, en unités de carte : plus petit, c'est plus fin mais plus lent. */
const PUDDLE_PIXEL = 2;
/** Paliers de relief où commence une nouvelle couche de lavis (de la plus pâle à la plus foncée). */
const PUDDLE_LEVELS = [0.35, 1.0, 1.9];
/** Opacité d'une couche de lavis, et du voile très léger posé partout. */
const LAYER_OPACITY = 0.13;
const BASE_OPACITY = 0.03;
/** Largeur (en relief) et opacité du bord mouillé, plus foncé, d'une flaque. */
const WET_EDGE_WIDTH = 0.12;
const WET_EDGE_OPACITY = 0.12;
/** Grandes et petites ondulations du bord des flaques : taille (unités de carte) et force. */
const LARGE_WOBBLE_SIZE = 90;
const LARGE_WOBBLE_STRENGTH = 1.1;
const SMALL_WOBBLE_SIZE = 18;
const SMALL_WOBBLE_STRENGTH = 0.3;
/** Le lavis blanc des versants éclairés est un peu plus léger que le gris de l'ombre. */
const LIGHT_SIDE_OPACITY = 220;
const SHADOW_SIDE_OPACITY = 255;
const SHADOW_GRAY: [number, number, number] = [36, 36, 34];
const LIGHT_GRAY: [number, number, number] = [255, 255, 250];

/** Relief au point, avec les ondulations qui rendent le bord des flaques irrégulier. */
function wobblyLight(relief: Relief, x: number, y: number) {
  const large = (fractalNoise(x / LARGE_WOBBLE_SIZE, y / LARGE_WOBBLE_SIZE, 811) - 0.5) * LARGE_WOBBLE_STRENGTH,
    small = (fractalNoise(x / SMALL_WOBBLE_SIZE, y / SMALL_WOBBLE_SIZE, 812) - 0.5) * SMALL_WOBBLE_STRENGTH;
  return readRelief(relief.light, relief, x, y) + large + small;
}

/** Opacité du lavis pour une force de relief : une couche par palier franchi, plus le bord mouillé. */
function puddleOpacity(strength: number) {
  let opacity = BASE_OPACITY;
  for (const level of PUDDLE_LEVELS) {
    if (strength < level) continue;
    opacity += LAYER_OPACITY;
    const beyond = strength - level;
    if (beyond < WET_EDGE_WIDTH) opacity += WET_EDGE_OPACITY * (1 - beyond / WET_EDGE_WIDTH);
  }
  return opacity;
}

/** Peint les flaques de lavis dans le rectangle [gauche, haut, droite, bas] de la carte. */
export function paintWashPuddles(c: CanvasRenderingContext2D, relief: Relief, box: number[]) {
  // les points sont calés sur une grille de toute la carte : une zone redessinée raccorde avec ses voisines
  const left = Math.floor(box[0] / PUDDLE_PIXEL),
    top = Math.floor(box[1] / PUDDLE_PIXEL),
    width = Math.ceil(box[2] / PUDDLE_PIXEL) - left,
    height = Math.ceil(box[3] / PUDDLE_PIXEL) - top;
  if (width <= 0 || height <= 0) return;
  const canvas = createMemoryCanvas();
  canvas.width = width;
  canvas.height = height;
  const context = canvas.getContext('2d'),
    image = context.createImageData(width, height);
  for (let py = 0; py < height; py++)
    for (let px = 0; px < width; px++) {
      const light = wobblyLight(relief, (left + px + 0.5) * PUDDLE_PIXEL, (top + py + 0.5) * PUDDLE_PIXEL),
        shadow = light < 0,
        [red, green, blue] = shadow ? SHADOW_GRAY : LIGHT_GRAY,
        k = (py * width + px) * 4;
      image.data[k] = red;
      image.data[k + 1] = green;
      image.data[k + 2] = blue;
      image.data[k + 3] = Math.min(
        255,
        puddleOpacity(Math.abs(light)) * (shadow ? SHADOW_SIDE_OPACITY : LIGHT_SIDE_OPACITY),
      );
    }
  context.putImageData(image, 0, 0);
  c.imageSmoothingEnabled = true;
  c.drawImage(canvas, left * PUDDLE_PIXEL, top * PUDDLE_PIXEL, width * PUDDLE_PIXEL, height * PUDDLE_PIXEL);
}
