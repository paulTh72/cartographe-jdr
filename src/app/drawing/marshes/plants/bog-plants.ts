/**
 * bog-plants
 * Plantes basses de la tourbière (linaigrettes, buttes de mousse, bruyère) et de la vase de la mangrove (jeunes
 * palétuviers et racines qui respirent). Trois variantes figées de chacune.
 */
import { foldLine, inkLine, softSpot } from '../../biomes/biome-brush.js';
import { createVariantRandom, drawTuftBlades, randomBetween, type VariantRandom } from '../../grass/grass-brush.js';
import { type Point, smoothCurve } from '../../sea-waves/wave-brush.js';
import type { MarshPlantTones, PlantTones } from '../marsh-tones.js';
import { drawDab } from './plant-brush.js';

/** Graine de la première variante de chaque plante ; les suivantes s'en écartent de `VARIANT_SEED_STEP`. */
const COTTON_GRASS_SEED = 611;
const MOSS_SEED = 711;
const HEATH_SEED = 811;
const SEEDLING_SEED = 1011;
const VARIANT_SEED_STEP = 17;
const COTTON_DABS = 7;
const MOSS_SPRIGS = 17;
const HEATH_TWIGS = 9;
const HEATH_LEAVES = 5;
const AIR_ROOTS = 11;

/** Linaigrettes : touffe basse et houppes de coton. */
export function drawCottonGrass(c: CanvasRenderingContext2D, variant: number, tones: MarshPlantTones) {
  const random = createVariantRandom(COTTON_GRASS_SEED + variant * VARIANT_SEED_STEP),
    { sedge, heath } = tones;
  softSpot(c, [0.4, 0.3], 4, 1.2, sedge.dark, 0.55);
  drawTuftBlades(c, random, 0, 0, { ...sedge, light: heath.light }, 12, 3.4, 4, 0);
  for (let i = 0; i < 5 + (variant % 2); i++) {
    const x = (i - 2.3) * 1.15 + randomBetween(random, -0.3, 0.3),
      height = randomBetween(random, 4, 7),
      tipX = x + randomBetween(random, -0.1, 0.25) * height;
    inkLine(
      c,
      [
        [x * 0.7, 0],
        [x, -height * 0.6],
        [tipX, -height],
      ],
      0.24,
      sedge.ink,
      5,
    );
    drawCottonTuft(c, tipX, -height, tones);
  }
}

/** Houppe de coton : touches à l'ombre puis claires, et quelques fils qui pendent. */
function drawCottonTuft(c: CanvasRenderingContext2D, x: number, y: number, { cotton, cottonShade }: MarshPlantTones) {
  for (let i = 0; i < COTTON_DABS; i++) {
    const angle = i * 0.9;
    drawDab(
      c,
      [x + Math.cos(angle) * 0.5 + 0.15, y + Math.sin(angle) * 0.42 + 0.2, 0.55, 0.46],
      angle,
      i < 3 ? cottonShade : cotton,
    );
  }
  drawDab(c, [x + 0.1, y, 0.5, 0.42], 0, cotton);
  for (const side of [-1, 0, 1])
    foldLine(c, [x + side * 0.3, y + 0.1, x + side * 0.4, y + 0.5, x + side * 0.5 + 0.2, y + 1.1], 0.08, cottonShade);
}

/** Un coussin de mousse : milieu du pied, demi-largeur, hauteur, et s'il est roux. */
type MossCushion = [number, number, number, number, boolean];

// prettier-ignore
const MOSS_HUMMOCKS: MossCushion[][] = [
  [[-2.2, -0.3, 3.6, 1.5, false], [2.2, 0.3, 3.7, 1.7, true]],
  [[-0.8, -0.2, 4.5, 1.9, true], [3, 0.7, 2.7, 1, false]],
  [[-3, 0.1, 2.9, 1.2, true], [0.4, -0.4, 3.9, 1.9, false], [3, 0.6, 2.8, 1.1, true]],
];

/** Butte de mousse : coussins bas, roux et verts, d'où sortent trois tiges. */
export function drawMossHummock(c: CanvasRenderingContext2D, variant: number, tones: MarshPlantTones) {
  const random = createVariantRandom(MOSS_SEED + variant * VARIANT_SEED_STEP);
  softSpot(c, [0.6, 0.6], 6.2, 1.7, tones.ink, 0.32);
  for (const cushion of MOSS_HUMMOCKS[variant])
    drawMossCushion(c, random, cushion, cushion[4] ? tones.redMoss : tones.greenMoss);
  for (const x of [-1.5, 1.2, 2.6]) {
    const height = 2.6 + random() * 1.5;
    inkLine(
      c,
      [
        [x, -1],
        [x + 0.2, -1 - height * 0.6],
        [x + 0.5, -1 - height],
      ],
      0.17,
      tones.heath.ink,
      4,
    );
    drawDab(c, [x + 0.55, -1.1 - height, 0.28, 0.42], 0.3, tones.redMoss.mid);
  }
}

/** Un coussin : aplat dégradé, brins de mousse et contour effilé. */
function drawMossCushion(
  c: CanvasRenderingContext2D,
  random: VariantRandom,
  [x, y, halfWidth, height]: MossCushion,
  moss: PlantTones,
) {
  const crest = [
      [-1, 0],
      [-0.84, 0.34],
      [-0.5, 0.82],
      [-0.12, 0.86],
      [0.2, 1.04],
      [0.55, 0.72],
      [0.88, 0.3],
      [1, 0],
    ].map(([across, up], i): Point => [x + halfWidth * across, y - height * up + (i % 7 ? 0 : 0.3)]),
    body = c.createLinearGradient(x - halfWidth * 0.6, y - height, x + halfWidth * 0.6, y + 0.5);
  body.addColorStop(0, moss.light);
  body.addColorStop(0.5, moss.mid);
  body.addColorStop(1, moss.dark);
  c.beginPath();
  for (const point of smoothCurve(crest, 6)) c.lineTo(...point);
  c.quadraticCurveTo(x, y + 1.1, x - halfWidth, y + 0.3);
  c.fillStyle = body;
  c.fill();
  for (let i = 0; i < MOSS_SPRIGS; i++) {
    const across = randomBetween(random, -0.85, 0.85),
      sprigX = x + across * halfWidth,
      sprigY = y + 0.2 - random() * 0.85 * height * Math.sqrt(1 - across * across),
      tipX = sprigX + randomBetween(random, -0.3, 0.3);
    foldLine(
      c,
      [sprigX, sprigY + 0.35, sprigX + 0.05, sprigY, tipX, sprigY - 0.42],
      0.16,
      i % 3 ? moss.dark : moss.light,
      0.9,
    );
  }
  inkLine(c, crest, 0.36, moss.ink, 6);
}

/** Bruyère : petit buisson roux, touches de feuilles au bout des rameaux. */
export function drawHeath(c: CanvasRenderingContext2D, variant: number, { heath }: MarshPlantTones) {
  const random = createVariantRandom(HEATH_SEED + variant * VARIANT_SEED_STEP),
    leafColors = [heath.dark, heath.mid, heath.light];
  softSpot(c, [0.4, 0.3], 3.6, 1.1, heath.dark, 0.5);
  for (let i = 0; i < HEATH_TWIGS; i++) {
    const side = (i / (HEATH_TWIGS - 1) - 0.5) * 2,
      height = randomBetween(random, 2.4, 3.8) * (1 - Math.abs(side) * 0.4),
      footX = side * 0.4,
      tipX = side * 2.7;
    inkLine(
      c,
      [
        [footX, 0],
        [side * 1.3, -height * 0.7],
        [tipX, -height],
      ],
      0.24,
      heath.ink,
      4,
    );
    for (let leaf = 0; leaf < HEATH_LEAVES; leaf++) {
      const along = 0.45 + leaf * 0.14,
        x = footX + (tipX - footX) * along + randomBetween(random, -0.35, 0.35);
      drawDab(c, [x, -height * along, 0.42, 0.3], random() * 3, leafColors[leaf % 3]);
    }
  }
}

/** Les deux jeunes palétuviers de chaque variante : pied et hauteur. */
// prettier-ignore
const SEEDLINGS: [number, number, number][][] = [
  [[-2.4, 0.2, 4.6], [1.7, 0.7, 5.6]],
  [[0, 0.4, 5.6], [3.3, 0, 3.8]],
  [[-1, 0.5, 4.2], [2.4, 0.2, 5]],
];
/** Feuilles d'un jeune palétuvier : hauteur sur la tige, longueur et direction. */
const SEEDLING_LEAVES: [number, number, number][] = [
  [0.58, 2, -0.35],
  [0.58, 2, Math.PI + 0.35],
  [0.8, 1.9, -0.7],
  [0.8, 1.9, Math.PI + 0.7],
  [0.97, 1.7, -1.3],
];

/** Jeunes palétuviers, et racines dressées qui sortent de la vase. */
export function drawSeedlings(c: CanvasRenderingContext2D, variant: number, tones: MarshPlantTones) {
  const random = createVariantRandom(SEEDLING_SEED + variant * VARIANT_SEED_STEP);
  for (let i = 0; i < AIR_ROOTS; i++) drawAirRoot(c, random, tones);
  for (const [x, y, height] of SEEDLINGS[variant]) drawSeedling(c, x, y, height, tones);
}

function drawAirRoot(c: CanvasRenderingContext2D, random: VariantRandom, { bark, ink }: MarshPlantTones) {
  const x = randomBetween(random, -5, 5),
    y = randomBetween(random, -0.9, 1.5),
    height = randomBetween(random, 1.1, 2.1),
    rootTo = (share: number): Point[] => [
      [x, y],
      [x + 0.1, y - height * 0.5],
      [x + 0.05, y - height * share],
    ];
  foldLine(c, [x - 0.5, y + 0.15, x + 0.3, y + 0.3, x + 1.1, y + 0.1], 0.2, ink, 0.4);
  inkLine(c, rootTo(1), 0.62, bark.ink, 4);
  inkLine(c, rootTo(0.9), 0.32, bark.light, 4);
}

function drawSeedling(c: CanvasRenderingContext2D, x: number, y: number, height: number, tones: MarshPlantTones) {
  for (const side of [-1.1, -0.4, 0.5, 1.2])
    inkLine(
      c,
      [
        [x, y - height * 0.3],
        [x + side * 0.8, y - height * 0.2],
        [x + side, y + 0.1],
      ],
      0.36,
      tones.bark.ink,
      5,
    );
  inkLine(
    c,
    [
      [x, y - height * 0.25],
      [x + 0.15, y - height * 0.6],
      [x, y - height],
    ],
    0.44,
    tones.bark.ink,
    5,
  );
  drawSeedlingLeaves(c, x, y, height, tones);
}

function drawSeedlingLeaves(
  c: CanvasRenderingContext2D,
  x: number,
  y: number,
  height: number,
  { sprout }: MarshPlantTones,
) {
  for (const [up, leafLength, angle] of SEEDLING_LEAVES) {
    const leafY = y - height * up,
      endX = x + Math.cos(angle) * leafLength,
      endY = leafY + Math.sin(angle) * leafLength,
      line: [number, number, number, number, number, number] = [
        x,
        leafY,
        (x + endX) / 2,
        (leafY + endY) / 2 - 0.2,
        endX,
        endY,
      ];
    foldLine(c, line, 0.66, sprout.ink);
    foldLine(c, line, 0.44, Math.cos(angle) < 0 ? sprout.light : sprout.mid);
    foldLine(c, line, 0.07, sprout.dark);
  }
}
