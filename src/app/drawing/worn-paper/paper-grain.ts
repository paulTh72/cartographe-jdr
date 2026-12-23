/**
 * paper-grain
 * Le grain d'un papier qui a vécu : des fibres fines, foncées et claires, répétées en motif,
 * et de grandes nappes plus sombres ou plus claires pour que le fond ne soit plus une couleur unie.
 */
import { fractalNoise, randomAt } from '../../core/utils/math.util.js';
import { paperRgba, type PaperColor } from './worn-paper-tones.js';
import { createMemoryCanvas } from '../../core/utils/canvas.util.js';

/** Côté du motif de fibres, en unités de carte : assez grand pour qu'on ne voie pas la répétition. */
const FIBER_TILE_SIZE = 320;
/** Fibres foncées dans un motif. */
const DARK_FIBER_COUNT = 1500;
/** Fibres claires dans un motif. */
const LIGHT_FIBER_COUNT = 650;
/** Petits grains pris dans la pâte du papier, dans un motif. */
const SPECK_COUNT = 260;
/** Longueur d'une fibre, la plus courte et l'écart jusqu'à la plus longue. */
const FIBER_MIN_LENGTH = 2.5;
const FIBER_LENGTH_RANGE = 6;
/** Opacité d'une fibre, la plus faible et l'écart jusqu'à la plus forte. */
const FIBER_MIN_ALPHA = 0.05;
const FIBER_ALPHA_RANGE = 0.16;
/** Une case des nappes couvre ce nombre d'unités de carte (les nappes sont floues, une basse définition suffit). */
const MOTTLE_CELL_SIZE = 12;
/** Taille des nappes : plus le nombre est petit, plus elles sont grandes. */
const MOTTLE_FREQUENCY = 0.006;
/** Opacité la plus forte d'une nappe sombre ou claire. */
const MOTTLE_MAX_ALPHA = 0.15;

const fiberTiles = new Map<string, HTMLCanvasElement>();
const mottleLayers = new Map<string, HTMLCanvasElement>();

/** Trace une fibre courbe, recopiée de l'autre côté du motif pour qu'il se raccorde sans couture. */
function drawFiber(context: CanvasRenderingContext2D, index: number, seed: number) {
  const x = randomAt(index, 1, seed) * FIBER_TILE_SIZE,
    y = randomAt(index, 2, seed) * FIBER_TILE_SIZE,
    angle = randomAt(index, 3, seed) * Math.PI,
    length = FIBER_MIN_LENGTH + randomAt(index, 4, seed) * FIBER_LENGTH_RANGE,
    bend = (randomAt(index, 5, seed) - 0.5) * length * 0.6,
    dx = Math.cos(angle) * length,
    dy = Math.sin(angle) * length;
  context.lineWidth = 0.3 + randomAt(index, 6, seed) * 0.6;
  for (const offsetX of [0, -FIBER_TILE_SIZE])
    for (const offsetY of [0, -FIBER_TILE_SIZE]) {
      const startX = x + offsetX,
        startY = y + offsetY;
      context.beginPath();
      context.moveTo(startX, startY);
      context.quadraticCurveTo(
        startX + dx / 2 - (dy * bend) / length,
        startY + dy / 2 + (dx * bend) / length,
        startX + dx,
        startY + dy,
      );
      context.stroke();
    }
}

/** Motif de fibres d'une couleur sur un fond neutre (blanc pour assombrir, noir pour éclaircir). */
function buildFiberTile(color: PaperColor, neutral: string, fiberCount: number, seed: number): HTMLCanvasElement {
  const key = color.join() + neutral + seed;
  const cached = fiberTiles.get(key);
  if (cached) return cached;
  const tile = createMemoryCanvas();
  tile.width = tile.height = FIBER_TILE_SIZE;
  const context = tile.getContext('2d')!;
  context.fillStyle = neutral;
  context.fillRect(0, 0, FIBER_TILE_SIZE, FIBER_TILE_SIZE);
  context.lineCap = 'round';
  for (let i = 0; i < fiberCount; i++) {
    context.strokeStyle = paperRgba(color, FIBER_MIN_ALPHA + randomAt(i, 7, seed) * FIBER_ALPHA_RANGE);
    drawFiber(context, i, seed);
  }
  for (let i = 0; i < SPECK_COUNT && neutral === '#ffffff'; i++) {
    context.fillStyle = paperRgba(color, 0.2 + randomAt(i, 8, seed) * 0.35);
    context.beginPath();
    context.arc(
      randomAt(i, 9, seed) * FIBER_TILE_SIZE,
      randomAt(i, 10, seed) * FIBER_TILE_SIZE,
      0.3 + randomAt(i, 11, seed) * 0.7,
      0,
      Math.PI * 2,
    );
    context.fill();
  }
  fiberTiles.set(key, tile);
  return tile;
}

/** Couvre la carte de fibres foncées puis claires, avec la force `strength` (0 à 1). */
export function drawPaperFibers(
  context: CanvasRenderingContext2D,
  width: number,
  height: number,
  shadow: PaperColor,
  light: PaperColor,
  strength: number,
) {
  context.save();
  context.globalAlpha = strength;
  context.globalCompositeOperation = 'multiply';
  context.fillStyle = context.createPattern(buildFiberTile(shadow, '#ffffff', DARK_FIBER_COUNT, 41), 'repeat')!;
  context.fillRect(0, 0, width, height);
  context.globalCompositeOperation = 'screen';
  context.fillStyle = context.createPattern(buildFiberTile(light, '#000000', LIGHT_FIBER_COUNT, 43), 'repeat')!;
  context.fillRect(0, 0, width, height);
  context.restore();
}

/** Calque basse définition des nappes : sombres là où le bruit monte (`darkSide`), claires là où il descend. */
function buildMottleLayer(
  width: number,
  height: number,
  color: PaperColor,
  darkSide: boolean,
  seed: number,
): HTMLCanvasElement {
  const key = [width, height, color.join(), darkSide, seed].join(':');
  const cached = mottleLayers.get(key);
  if (cached) return cached;
  const layer = createMemoryCanvas();
  layer.width = Math.ceil(width / MOTTLE_CELL_SIZE) + 1;
  layer.height = Math.ceil(height / MOTTLE_CELL_SIZE) + 1;
  const context = layer.getContext('2d')!,
    pixels = context.createImageData(layer.width, layer.height);
  for (let y = 0; y < layer.height; y++)
    for (let x = 0; x < layer.width; x++) {
      const noise = fractalNoise(
        x * MOTTLE_CELL_SIZE * MOTTLE_FREQUENCY,
        y * MOTTLE_CELL_SIZE * MOTTLE_FREQUENCY,
        seed,
      );
      const amount = Math.max(0, darkSide ? noise - 0.5 : 0.5 - noise) * 2,
        offset = (y * layer.width + x) * 4;
      pixels.data.set([...color, Math.round(255 * Math.min(1, amount * 1.6) * MOTTLE_MAX_ALPHA)], offset);
    }
  context.putImageData(pixels, 0, 0);
  mottleLayers.set(key, layer);
  return layer;
}

/** Pose les grandes nappes sombres et claires du papier, avec la force `strength` (0 à 1). */
export function drawPaperMottle(
  context: CanvasRenderingContext2D,
  width: number,
  height: number,
  shadow: PaperColor,
  light: PaperColor,
  strength: number,
  seed: number,
) {
  context.save();
  context.imageSmoothingEnabled = true;
  context.globalAlpha = strength;
  context.globalCompositeOperation = 'multiply';
  context.drawImage(
    buildMottleLayer(width, height, shadow, true, seed),
    0,
    0,
    width + MOTTLE_CELL_SIZE,
    height + MOTTLE_CELL_SIZE,
  );
  context.globalCompositeOperation = 'screen';
  context.drawImage(
    buildMottleLayer(width, height, light, false, seed + 1),
    0,
    0,
    width + MOTTLE_CELL_SIZE,
    height + MOTTLE_CELL_SIZE,
  );
  context.restore();
}
