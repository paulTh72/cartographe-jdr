/**
 * mist-sea
 * « Mer de brume » : des bancs de brouillard fondus, vus d'en haut et éclairés du haut à gauche, avec par-dessus
 * des filets à la plume qui s'enroulent au bout.
 * Ordre : le fond, les bancs du haut vers le bas, puis les filets.
 */
import { TAU } from '../../core/constants.js';
import { type VariantRandom, createVariantRandom, randomBetween } from '../grass/grass-brush.js';
import { type Point, taperedStroke } from '../sea-waves/wave-brush.js';
import { type PaperColor, paperRgba } from '../worn-paper/worn-paper-tones.js';
import {
  FOG_TILE_HEIGHT,
  FOG_TILE_WIDTH,
  type FogMotif,
  paintFogGround,
  smoothStep,
  tileNoise,
  twistedNoise,
  withWrappedCopies,
  wrappedDistance,
} from './fog-tile.js';
import { blendTones, type FogTones } from './fog-tones.js';

/** Rangées et colonnes de bancs : plus il y en a, plus la brume est serrée. */
const BANK_ROWS = 18;
const BANK_COLUMNS = 9;
/** Nombre de filets à la plume, et écart entre deux. */
const WISP_COUNT = 70;
const WISP_GAP = 25;
/** Une bosse de brume est plus large que haute. */
const PUFF_STRETCH = 1.35;
/** Force du trait des filets : les styles à l'encre l'appuient plus. */
const WISP_STRENGTH: Record<string, number> = { brigandine: 0.42, dnd_encre: 0.6, pirate: 0.6 };
const DEFAULT_WISP_STRENGTH = 0.28;
const SEED = 95;

/** Une bosse fondue : `stops` donne sa couleur du milieu vers le bord [place, couleur, opacité]. */
function drawPuff(
  c: CanvasRenderingContext2D,
  x: number,
  y: number,
  radius: number,
  stops: [number, PaperColor, number][],
) {
  const puff = c.createRadialGradient(-radius * 0.22, -radius * 0.3, 0, 0, 0, radius);
  for (const [place, color, alpha] of stops) puff.addColorStop(place, paperRgba(color, alpha));
  c.save();
  c.translate(x, y);
  c.scale(PUFF_STRETCH, 1);
  c.fillStyle = puff;
  c.fillRect(-radius, -radius, 2 * radius, 2 * radius);
  c.restore();
}

/** Les bancs, en rangées décalées, du haut vers le bas : ceux du bas passent devant. */
function placeBanks(): FogMotif[] {
  const random = createVariantRandom(SEED),
    banks: FogMotif[] = [];
  for (let row = 0; row < BANK_ROWS; row++)
    for (let column = 0; column < BANK_COLUMNS; column++)
      banks.push({
        x: ((column + (row % 2) * 0.5 + random() * 0.6) * FOG_TILE_WIDTH) / BANK_COLUMNS - 1,
        y: ((row + random() * 0.8) * FOG_TILE_HEIGHT) / BANK_ROWS,
        size: randomBetween(random, 15, 32),
        seed: Math.floor(random() * 1e6) + 1,
      });
  return withWrappedCopies(banks, 4).sort((a, b) => a.y - b.y);
}

/** Les grosses bosses d'un banc, en dôme : du ton `bright` au milieu au ton `soft` au bord. */
function drawBumps(
  c: CanvasRenderingContext2D,
  { x, y, size }: FogMotif,
  random: VariantRandom,
  bright: PaperColor,
  soft: PaperColor,
) {
  const bumpCount = 7 + Math.floor(random() * 5),
    bumps = Array.from({ length: bumpCount }, (_, i) => {
      const side = (i / (bumpCount - 1)) * 2 - 1;
      return {
        x: x + side * size * 2.1,
        y: y - (1 - side * side) * size * randomBetween(random, 0.5, 0.95) + random() * size * 0.3,
        radius: size * (1 - 0.5 * Math.abs(side)) * randomBetween(random, 0.94, 1.5),
      };
    });
  for (const bump of bumps.sort((a, b) => a.y - b.y))
    drawPuff(c, bump.x, bump.y, bump.radius, [
      [0, bright, 0.92],
      [0.42, blendTones(bright, soft, 0.45), 0.86],
      [0.72, soft, 0.6],
      [1, soft, 0],
    ]);
}

/** De petites bosses éclairées, pour que le banc ne soit pas une boule lisse. */
function drawSmallPuffs(
  c: CanvasRenderingContext2D,
  { x, y, size }: FogMotif,
  random: VariantRandom,
  bright: PaperColor,
  light: PaperColor,
) {
  for (let i = 0; i < 9; i++) {
    const angle = random() * TAU,
      distance = random() * size * 1.3;
    drawPuff(
      c,
      x + Math.cos(angle) * distance * 1.4,
      y - size * 0.35 + Math.sin(angle) * distance * 0.6,
      size * randomBetween(random, 0.16, 0.4),
      [
        [0, blendTones(bright, light, 0.5), 0.55],
        [0.5, bright, 0.3],
        [1, bright, 0],
      ],
    );
  }
}

/** Un banc : son ombre fondue dessous, ses grosses bosses en dôme, puis de petites pour qu'il ne soit pas lisse. */
function drawBank(c: CanvasRenderingContext2D, bank: FogMotif, tones: FogTones) {
  const { x, y, size, seed } = bank,
    random = createVariantRandom(seed),
    relief = (tileNoise(x, y, 7, 8, 79) - 0.47) * 1.3,
    bright = blendTones(tones.middle, tones.light, Math.min(1, 0.72 + relief)),
    soft = blendTones(tones.shade, tones.middle, Math.max(0.35, Math.min(1, 0.8 + relief))),
    low = blendTones(tones.shade, tones.dark, 0.12);
  drawPuff(c, x + size * 0.2, y + size * 0.75, size * 1.9, [
    [0, low, 0.5],
    [0.55, low, 0.26],
    [1, low, 0],
  ]);
  drawBumps(c, bank, random, bright, soft);
  drawPuff(c, x, y + size * 0.35, size * 1.5, [
    [0, soft, 0.55],
    [0.6, soft, 0.3],
    [1, soft, 0],
  ]);
  drawSmallPuffs(c, bank, random, bright, tones.light);
}

/** Les filets, semés à l'écart les uns des autres. */
function placeWisps(): FogMotif[] {
  const random = createVariantRandom(SEED + 1),
    wisps: FogMotif[] = [];
  for (let attempt = 0; attempt < 6000 && wisps.length < WISP_COUNT; attempt++) {
    const wisp = {
      x: random() * FOG_TILE_WIDTH,
      y: random() * FOG_TILE_HEIGHT,
      size: randomBetween(random, 5, 9.5),
      seed: attempt,
    };
    if (wisps.every((other) => wrappedDistance(wisp, other, 0.62) > WISP_GAP)) wisps.push(wisp);
  }
  return withWrappedCopies(wisps, 7);
}

/** Un filet couché qui s'enroule au bout : son rehaut, son trait, sa doublure et quelques hachures dehors. */
function drawWisp(c: CanvasRenderingContext2D, { x, y, size, seed }: FogMotif, tones: FogTones, strength: number) {
  const side = seed % 2 ? 1 : -1,
    at = (along: number, down: number): Point => [x + side * along * size, y + down * size],
    around = (angle: number, radius: number): Point => at(Math.cos(angle) * radius * 1.3, Math.sin(angle) * radius),
    curl = Array.from({ length: 17 }, (_, i) => around(1.5 - (i / 16) * TAU * 1.02, 1.05 - (0.68 * i) / 16)),
    line = [at(-6, 0.45), at(-3.9, 0.98), at(-1.8, 1.1), ...curl],
    stroke = (points: Point[], width: number, color: PaperColor, alpha: number) =>
      taperedStroke(c, points, (t) => width * (0.08 + 0.92 * Math.sin(Math.PI * t)), paperRgba(color, alpha), 4);
  stroke(
    line.map(([pointX, pointY]): Point => [pointX + 0.4, pointY + 0.9]),
    1.5,
    tones.light,
    0.55,
  );
  stroke(line, 1, tones.dark, strength + 0.1);
  stroke([at(-4.8, 1.75), at(-2.2, 2.05), at(0.9, 1.6)], 0.65, tones.dark, strength * 0.8);
  for (let i = 0; i < 4; i++) {
    const angle = 0.25 + i * 0.3;
    stroke(
      [around(angle, 1.31), around(angle + 0.25, 1.25), around(angle + 0.5, 1.15)],
      0.42,
      tones.dark,
      strength * 0.7,
    );
  }
}

/** Peint la mer de brume sur tout le carré. */
export function paintMistSea(c: CanvasRenderingContext2D, tones: FogTones, styleId: string) {
  const strength = WISP_STRENGTH[styleId] ?? DEFAULT_WISP_STRENGTH;
  paintFogGround(c, (x, y) =>
    blendTones(tones.shade, tones.middle, 0.35 + 0.6 * smoothStep(0.3, 0.68, twistedNoise(x, y, 9, 12, 71, 120))),
  );
  for (const bank of placeBanks()) drawBank(c, bank, tones);
  for (const wisp of placeWisps()) drawWisp(c, wisp, tones, strength);
}
