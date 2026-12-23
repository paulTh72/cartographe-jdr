/**
 * grass-motifs
 * Les quatre herbes validées sur planche : touffe fournie, graminées à épis, herbe fleurie, joncs et massettes.
 * Chacune existe en quatre variantes figées : une variante redessine toujours les mêmes brins.
 * Un motif fait environ 8 unités de large, pied en (x, y).
 */
import { TAU } from '../../core/constants.js';
import {
  VariantRandom,
  createVariantRandom,
  drawGroundShadow,
  drawStem,
  drawTuftBlades,
  randomBetween,
} from './grass-brush.js';
import type { GrassTones } from './grass-tones.js';

/** Les herbes, par ordre de rareté décroissante dans une prairie. */
export type GrassMotif = 'lushTuft' | 'seedGrass' | 'floweringGrass' | 'reeds';

/** Nombre de variantes figées de chaque herbe. */
export const GRASS_VARIANT_COUNT = 4;
/** Graine de la première variante de chaque herbe (celles de la planche validée) ; les suivantes s'en écartent de `VARIANT_SEED_STEP`. */
const MOTIF_SEEDS: Record<GrassMotif, number> = { lushTuft: 101, seedGrass: 108, floweringGrass: 115, reeds: 122 };
const VARIANT_SEED_STEP = 13;

/** Grains d'un épi, par paire, du haut vers le bas. */
const EAR_GRAINS = 6;
/** Pétales d'une fleur. */
const PETALS = 5;

/** Touffe fournie : une quinzaine de brins effilés sur une ombre au sol. */
function drawLushTuft(c: CanvasRenderingContext2D, random: VariantRandom, x: number, y: number, tones: GrassTones) {
  drawGroundShadow(c, x, y, 3.6, tones);
  drawTuftBlades(c, random, x, y, tones, 13 + Math.floor(random() * 4), randomBetween(random, 4.5, 5.5), 5, 0);
}

/** Épi de graminée au bout de la tige : grains en chevrons, de plus en plus bas. */
function drawEar(c: CanvasRenderingContext2D, tipX: number, tipY: number, lean: number, tones: GrassTones) {
  for (let grain = 0; grain < EAR_GRAINS; grain++) {
    const along = grain / EAR_GRAINS,
      grainX = tipX - lean * along * 2.4,
      grainY = tipY + along * 2.6;
    for (const side of [-1, 1]) {
      c.fillStyle = grain % 2 ? tones.dark : tones.mid;
      c.beginPath();
      c.ellipse(grainX + side * 0.45, grainY + 0.2, 0.28, 0.6, side * 0.6, 0, TAU);
      c.fill();
    }
  }
  c.fillStyle = tones.dark;
  c.beginPath();
  c.ellipse(tipX, tipY - 0.4, 0.25, 0.55, 0, 0, TAU);
  c.fill();
}

/** Graminées : une touffe basse d'où sortent trois ou quatre tiges à épis. */
function drawSeedGrass(c: CanvasRenderingContext2D, random: VariantRandom, x: number, y: number, tones: GrassTones) {
  drawGroundShadow(c, x, y, 3, tones);
  drawTuftBlades(c, random, x, y, tones, 9, randomBetween(random, 2.8, 3.4), 4, 0);
  const stems = 3 + Math.floor(random() * 2);
  for (let i = 0; i < stems; i++) {
    const baseX = x + randomBetween(random, -2, 2),
      stemLength = randomBetween(random, 6, 8.5),
      lean = randomBetween(random, -0.25, 0.3),
      tipX = baseX + lean * stemLength,
      tipY = y - stemLength;
    drawStem(c, tones.ink, 0.3, [baseX, y, baseX + lean * stemLength * 0.3, y - stemLength * 0.6, tipX, tipY]);
    drawEar(c, tipX, tipY, lean, tones);
  }
}

/** Fleur à cinq pétales, cerclée d'un trait léger, au cœur foncé. */
function drawFlower(
  c: CanvasRenderingContext2D,
  random: VariantRandom,
  x: number,
  y: number,
  color: string,
  tones: GrassTones,
) {
  for (let petal = 0; petal < PETALS; petal++) {
    const angle = (petal * TAU) / PETALS + randomBetween(random, 0, 0.5);
    c.fillStyle = color;
    c.beginPath();
    c.ellipse(x + Math.cos(angle) * 0.6, y + Math.sin(angle) * 0.45, 0.45, 0.3, angle, 0, TAU);
    c.fill();
  }
  c.strokeStyle = tones.ink;
  c.lineWidth = 0.12;
  c.globalAlpha = 0.35;
  c.beginPath();
  c.arc(x, y, 0.95, 0, TAU);
  c.stroke();
  c.globalAlpha = 1;
  c.fillStyle = tones.flowerHeart;
  c.beginPath();
  c.arc(x, y, 0.28, 0, TAU);
  c.fill();
}

/** Herbe fleurie : une touffe et trois ou quatre fleurs sur tige. */
function drawFloweringGrass(
  c: CanvasRenderingContext2D,
  random: VariantRandom,
  x: number,
  y: number,
  tones: GrassTones,
) {
  drawGroundShadow(c, x, y, 3.6, tones);
  drawTuftBlades(c, random, x, y, tones, 12, randomBetween(random, 3.8, 4.6), 5, 0);
  const flowers = 3 + Math.floor(random() * 2);
  for (let i = 0; i < flowers; i++) {
    const flowerX = x + randomBetween(random, -2.6, 2.6),
      flowerY = y - randomBetween(random, 3.2, 5.2),
      color = tones.flowers[Math.floor(random() * tones.flowers.length)];
    drawStem(c, tones.ink, 0.25, [
      flowerX + randomBetween(random, -0.4, 0.4),
      y,
      flowerX,
      flowerY + 1.5,
      flowerX,
      flowerY,
    ]);
    drawFlower(c, random, flowerX, flowerY, color, tones);
  }
}

/** Massette : tige, épi brun allongé et petit reflet clair sur sa gauche. */
function drawCattail(c: CanvasRenderingContext2D, random: VariantRandom, x: number, y: number, tones: GrassTones) {
  const baseX = x + randomBetween(random, -1.5, 1.5),
    stemLength = randomBetween(random, 8, 10),
    lean = randomBetween(random, -0.12, 0.15),
    tipX = baseX + lean * stemLength,
    tipY = y - stemLength,
    headX = tipX - lean * 1.5;
  drawStem(c, tones.ink, 0.3, [baseX, y, baseX + lean * stemLength * 0.5, y - stemLength * 0.5, tipX, tipY]);
  c.fillStyle = tones.cattail;
  c.beginPath();
  c.ellipse(headX, tipY + 1.6, 0.55, 1.5, lean, 0, TAU);
  c.fill();
  c.fillStyle = tones.light;
  c.globalAlpha = 0.6;
  c.beginPath();
  c.ellipse(headX - 0.2, tipY + 1.3, 0.15, 0.9, lean, 0, TAU);
  c.fill();
  c.globalAlpha = 1;
}

/** Joncs et massettes, les pieds dans quelques traits d'eau. */
function drawReeds(c: CanvasRenderingContext2D, random: VariantRandom, x: number, y: number, tones: GrassTones) {
  for (let i = 0; i < 4; i++) {
    const waterX = x + randomBetween(random, -3.5, 2.5),
      waterY = y + randomBetween(random, 0.5, 1.6);
    drawStem(c, tones.water, 0.3, [waterX, waterY, waterX + 1, waterY - 0.15, waterX + 2.2, waterY]);
  }
  drawTuftBlades(c, random, x, y, tones, 10, randomBetween(random, 6, 7.5), 3.4, 0.05);
  for (let i = 0; i < 3; i++) drawCattail(c, random, x, y, tones);
}

const MOTIF_DRAWINGS: Record<GrassMotif, typeof drawLushTuft> = {
  lushTuft: drawLushTuft,
  seedGrass: drawSeedGrass,
  floweringGrass: drawFloweringGrass,
  reeds: drawReeds,
};

/** Dessine la variante `variant` (0 à 3) de l'herbe `motif`, pied en (x, y). */
export function drawGrassMotif(
  c: CanvasRenderingContext2D,
  motif: GrassMotif,
  variant: number,
  x: number,
  y: number,
  tones: GrassTones,
) {
  const random = createVariantRandom(MOTIF_SEEDS[motif] + variant * VARIANT_SEED_STEP);
  MOTIF_DRAWINGS[motif](c, random, x, y, tones);
}
