/**
 * parchment-tile
 * La peau vierge du parchemin des terres inconnues, dans un carré qui se répète sans couture : la teinte du papier
 * du style, des nappes plus sombres ou plus claires, des fibres, des pores, des plis fins et deux auréoles d'eau.
 */
import { TAU } from '../../core/constants.js';
import { VariantRandom, createVariantRandom, randomBetween } from '../grass/grass-brush.js';
import { type Point, taperedStroke } from '../sea-waves/wave-brush.js';
import { type WornPaperTones, paperRgba } from '../worn-paper/worn-paper-tones.js';
import { createMemoryCanvas } from '../../core/utils/canvas.util.js';

/** Côté du carré, en unités de carte : assez grand pour qu'on ne voie pas la répétition. */
export const PARCHMENT_TILE_SIZE = 640;
/** Ce que contient un carré. */
const BLOTCH_COUNT = 190;
const FIBER_COUNT = 14000;
const PORE_COUNT = 1700;
const CREASE_COUNT = 40;
/** Auréoles d'eau : leur centre et leur rayon. */
const WATER_RINGS: [number, number, number][] = [
  [150, 420, 23],
  [470, 130, 16],
];
/** Rien de ce qui est dessiné ne dépasse son point de départ de plus que cela : au-delà, pas besoin de recopier. */
const LARGEST_REACH = 60;
const SEED = 62;

const tiles = new Map<string, HTMLCanvasElement>();

/** Appelle `draw` au point (x, y), et de l'autre côté du carré quand le dessin en dépasse. */
function drawWrapped(c: CanvasRenderingContext2D, x: number, y: number, draw: () => void) {
  const copies = (position: number) => [
    position,
    ...(position < LARGEST_REACH ? [position + PARCHMENT_TILE_SIZE] : []),
    ...(position > PARCHMENT_TILE_SIZE - LARGEST_REACH ? [position - PARCHMENT_TILE_SIZE] : []),
  ];
  for (const copyX of copies(x))
    for (const copyY of copies(y)) {
      c.save();
      c.translate(copyX, copyY);
      draw();
      c.restore();
    }
}

/** Nappes : la peau n'a pas la même teinte partout. */
function drawBlotches(c: CanvasRenderingContext2D, tones: WornPaperTones, random: VariantRandom) {
  for (let i = 0; i < BLOTCH_COUNT; i++) {
    const radius = randomBetween(random, 14, 52),
      isLight = i % 3 === 0,
      color = isLight ? tones.light : tones.stain,
      spot = c.createRadialGradient(0, 0, 0, 0, 0, radius),
      angle = random() * 3,
      flatness = randomBetween(random, 0.35, 0.85);
    spot.addColorStop(0, paperRgba(color, isLight ? 0.22 : 0.075));
    spot.addColorStop(1, paperRgba(color, 0));
    drawWrapped(c, random() * PARCHMENT_TILE_SIZE, random() * PARCHMENT_TILE_SIZE, () => {
      c.rotate(angle);
      c.scale(1, flatness);
      c.fillStyle = spot;
      c.fillRect(-radius, -radius, 2 * radius, 2 * radius);
    });
  }
}

/** Fibres courtes et courbes, claires ou foncées, puis les pores de la peau. */
function drawFibersAndPores(c: CanvasRenderingContext2D, tones: WornPaperTones, random: VariantRandom) {
  c.lineCap = 'round';
  for (let i = 0; i < FIBER_COUNT; i++) {
    const angle = randomBetween(random, -0.75, 0.75) + (random() < 0.3 ? 1.4 : 0),
      length = randomBetween(random, 1.4, 6),
      bend = randomBetween(random, -0.35, 0.35) * length,
      endX = Math.cos(angle) * length,
      endY = Math.sin(angle) * length,
      isLight = i % 3 === 0;
    c.strokeStyle = isLight
      ? paperRgba(tones.light, randomBetween(random, 0.2, 0.6))
      : paperRgba(tones.stain, randomBetween(random, 0.07, 0.24));
    c.lineWidth = randomBetween(random, 0.12, 0.42);
    const x = random() * PARCHMENT_TILE_SIZE,
      y = random() * PARCHMENT_TILE_SIZE;
    c.beginPath();
    c.moveTo(x, y);
    c.quadraticCurveTo(
      x + endX / 2 - Math.sin(angle) * bend,
      y + endY / 2 + Math.cos(angle) * bend,
      x + endX,
      y + endY,
    );
    c.stroke();
  }
  for (let i = 0; i < PORE_COUNT; i++) {
    c.fillStyle = paperRgba(tones.foxing, randomBetween(random, 0.1, 0.38));
    c.beginPath();
    c.arc(
      random() * PARCHMENT_TILE_SIZE,
      random() * PARCHMENT_TILE_SIZE,
      randomBetween(random, 0.14, 0.9) * random(),
      0,
      TAU,
    );
    c.fill();
  }
}

/** Plis de la peau : un trait foncé très fin, et son arête claire juste dessous. */
function drawCreases(c: CanvasRenderingContext2D, tones: WornPaperTones, random: VariantRandom) {
  for (let i = 0; i < CREASE_COUNT; i++) {
    const angle = randomBetween(random, -0.35, 0.15),
      length = randomBetween(random, 16, 56),
      crease = [0, 0.33, 0.66, 1].map((share): Point => {
        const along = share * length;
        return [Math.cos(angle) * along, Math.sin(angle) * along + randomBetween(random, -3.5, 3.5)];
      }),
      ridge = crease.map(([x, y]): Point => [x + 0.2, y + 0.5]);
    drawWrapped(c, random() * PARCHMENT_TILE_SIZE, random() * PARCHMENT_TILE_SIZE, () => {
      taperedStroke(c, ridge, (t) => 0.9 * Math.sin(Math.PI * t), paperRgba(tones.light, 0.5));
      taperedStroke(c, crease, (t) => 0.55 * Math.sin(Math.PI * t), paperRgba(tones.stain, 0.24));
    });
  }
}

/** Auréoles laissées par de l'eau, très pâles. */
function drawWaterRings(c: CanvasRenderingContext2D, tones: WornPaperTones) {
  for (const [centerX, centerY, radius] of WATER_RINGS) {
    const ring: Point[] = [];
    for (let i = 0; i <= 40; i++) {
      const angle = (i / 40) * TAU,
        reach = radius * (1 + 0.1 * Math.sin(angle * 2 + radius) + 0.05 * Math.sin(angle * 5));
      ring.push([centerX + Math.cos(angle) * reach, centerY + Math.sin(angle) * reach * 0.8]);
    }
    c.fillStyle = paperRgba(tones.stain, 0.05);
    c.beginPath();
    for (const [x, y] of ring) c.lineTo(x, y);
    c.fill();
    taperedStroke(c, ring, (t) => 0.35 + 0.8 * Math.abs(Math.sin(t * 7)), paperRgba(tones.stain, 0.17), 3);
  }
}

/** Le carré de parchemin aux tons `tones`, avec `scale` pixels par unité de carte. */
export function parchmentTile(tones: WornPaperTones, scale: number): HTMLCanvasElement {
  const key = [tones.back.join(), tones.stain.join(), scale].join('|'),
    known = tiles.get(key);
  if (known) return known;
  const tile = createMemoryCanvas();
  tile.width = tile.height = Math.round(PARCHMENT_TILE_SIZE * scale);
  const c = tile.getContext('2d')!,
    random = createVariantRandom(SEED);
  c.scale(tile.width / PARCHMENT_TILE_SIZE, tile.width / PARCHMENT_TILE_SIZE);
  c.fillStyle = paperRgba(tones.back, 1);
  c.fillRect(0, 0, PARCHMENT_TILE_SIZE, PARCHMENT_TILE_SIZE);
  drawBlotches(c, tones, random);
  drawFibersAndPores(c, tones, random);
  drawCreases(c, tones, random);
  drawWaterRings(c, tones);
  tiles.set(key, tile);
  return tile;
}
