/**
 * water-plants
 * Plantes de l'eau et des rives : roseaux et massettes, touradon de laîche, nénuphars et lentilles d'eau.
 * Trois variantes figées de chacune.
 */
import { TAU } from '../../../core/constants.js';
import { foldLine, inkLine, softSpot } from '../../biomes/biome-brush.js';
import { createVariantRandom, drawTuftBlades, randomBetween, type VariantRandom } from '../../grass/grass-brush.js';
import type { MarshPlantTones } from '../marsh-tones.js';
import { drawDab, drawWaterRings } from './plant-brush.js';

/** Graine de la première variante de chaque plante ; les suivantes s'en écartent de `VARIANT_SEED_STEP`. */
const REEDS_SEED = 411;
const TUSSOCK_SEED = 511;
const DUCKWEED_SEED = 911;
const VARIANT_SEED_STEP = 17;
/** Largeur et nombre de tiges des trois touffes de roseaux. */
const REED_CLUMPS = [
  { width: 5.6, stems: 4 },
  { width: 4.2, stems: 3 },
  { width: 7, stems: 5 },
];
const PLUME_STRANDS = 16;
const DUCKWEED_LEAVES = 34;
const PETALS = 7;

/** Une tige de roseau : son bout, sa hauteur et son inclinaison. */
interface Stem {
  tipX: number;
  height: number;
  lean: number;
}

/** Roseaux : grandes feuilles arquées, plumeaux et massettes, les pieds dans l'eau. */
export function drawReeds(c: CanvasRenderingContext2D, variant: number, tones: MarshPlantTones) {
  const random = createVariantRandom(REEDS_SEED + variant * VARIANT_SEED_STEP),
    { width, stems } = REED_CLUMPS[variant],
    { reed } = tones;
  softSpot(c, [0.6, 0.3], width * 0.95, 1.5, reed.dark, 0.6);
  drawWaterRings(c, width * 0.8, tones.shine);
  drawTuftBlades(c, random, 0, -0.4, { ...reed, light: reed.mid, mid: reed.dark }, 9, 8.4, width * 0.8, 0.06);
  for (let i = 0; i < stems; i++) {
    const x = (i / (stems - 1) - 0.5) * width * 0.9 + randomBetween(random, -0.4, 0.4),
      height = randomBetween(random, 8.6, 12.2),
      lean = randomBetween(random, -0.06, 0.16),
      stem: Stem = { tipX: x + lean * height, height, lean };
    inkLine(
      c,
      [
        [x, 0],
        [x + lean * height * 0.35, -height * 0.55],
        [stem.tipX, -height],
      ],
      0.34,
      reed.ink,
      6,
    );
    if ((i + variant) % 3 === 2) drawPlume(c, stem, tones);
    else drawCattail(c, stem, tones);
  }
  drawTuftBlades(c, random, 0, 0.3, reed, 13, 6.8, width, 0.05);
  drawTuftBlades(c, random, -width * 0.42, 0.7, reed, 6, 3.6, 2.4, -0.1);
  drawTuftBlades(c, random, width * 0.44, 0.6, reed, 6, 3.3, 2.2, 0.12);
}

/** Plumeau : des brins qui retombent, d'un côté puis de l'autre. */
function drawPlume(c: CanvasRenderingContext2D, { tipX, height, lean }: Stem, tones: MarshPlantTones) {
  const colors = [tones.cattail, tones.cattailLight, tones.reed.light];
  for (let i = 0; i < PLUME_STRANDS; i++) {
    const along = i / (PLUME_STRANDS - 1),
      side = i % 2 ? 1 : -1,
      x = tipX - lean * along * 3,
      y = -height + along * 3.4 - 1.6,
      reach = 0.5 + 1.1 * Math.sin(Math.PI * (0.15 + along * 0.75));
    foldLine(
      c,
      [x, y, x + side * reach * 0.45 + 0.35, y + 0.05, x + side * reach * 0.6 + 0.75, y + reach * 0.95],
      0.3,
      colors[i % 3],
    );
  }
  inkLine(
    c,
    [
      [tipX - lean * 3, -height + 1.8],
      [tipX - lean * 0.6, -height],
      [tipX + 0.35, -height - 1.6],
    ],
    0.2,
    tones.reed.ink,
    5,
  );
}

/** Massette : épi brun cerné d'encre, reflet à gauche et pointe fine. */
function drawCattail(c: CanvasRenderingContext2D, { tipX, height, lean }: Stem, tones: MarshPlantTones) {
  const x = tipX - lean * 1.4;
  drawDab(c, [x, -height + 1.5, 0.72, 1.75], lean, tones.reed.ink);
  drawDab(c, [x, -height + 1.5, 0.55, 1.58], lean, tones.cattail);
  drawDab(c, [x - 0.2, -height + 1.2, 0.16, 1], lean, tones.cattailLight);
  inkLine(
    c,
    [
      [tipX, -height],
      [tipX + lean * 0.6, -height - 0.8],
      [tipX + lean, -height - 1.6],
    ],
    0.2,
    tones.reed.ink,
    4,
  );
}

/** Brins d'un touradon : combien, jusqu'où, et de quelle couleur selon leur côté. */
interface TussockLayer {
  blades: number;
  spread: number;
  reach: [number, number];
  height: [number, number];
  width: number;
  footY: number;
  colorOf: (side: number, blade: number) => string;
}

/** Une couche de brins qui retombent autour de la motte. */
function drawTussockLayer(c: CanvasRenderingContext2D, random: VariantRandom, layer: TussockLayer) {
  for (let i = 0; i < layer.blades; i++) {
    const side = (i / (layer.blades - 1) - 0.5) * layer.spread,
      height = randomBetween(random, ...layer.height),
      reach = side * randomBetween(random, ...layer.reach);
    foldLine(
      c,
      [side, layer.footY, side * 2.1, -height * 1.32, reach, -height * (1 - Math.abs(side) * 0.85) + 0.3],
      layer.width,
      layer.colorOf(side, i),
    );
  }
}

/** Touradon : grosse touffe de laîche qui retombe autour d'une motte. */
export function drawTussock(c: CanvasRenderingContext2D, variant: number, { sedge }: MarshPlantTones) {
  const random = createVariantRandom(TUSSOCK_SEED + variant * VARIANT_SEED_STEP);
  softSpot(c, [0.5, 0.4], 5, 1.5, sedge.dark, 0.6);
  drawTussockLayer(c, random, {
    blades: 22,
    spread: 2,
    reach: [4, 5.4],
    height: [3.6, 5.2],
    width: 0.3,
    footY: -0.3,
    colorOf: (_, blade) => (blade % 3 ? sedge.dark : sedge.ink),
  });
  drawTussockLayer(c, random, {
    blades: 17,
    spread: 1.8,
    reach: [3, 4.6],
    height: [3, 4.4],
    width: 0.24,
    footY: 0,
    colorOf: (side) => (side < 0.05 ? sedge.light : sedge.mid),
  });
  for (const x of [-1.2, 0.8, 2]) foldLine(c, [x * 0.4, -2, x * 0.7, -5, x * 1.5, -6.6], 0.2, sedge.ink);
}

/** Feuilles des trois groupes de nénuphars : place, rayon et direction de la fente. */
// prettier-ignore
const LILY_PADS: [number, number, number, number][][] = [
  [[-2.6, 0.2, 1.9, 0.4], [0.6, -0.5, 1.6, 2.4], [1.8, 0.9, 2, 3.6], [-0.6, 1.4, 1.4, 5], [4.4, -0.1, 1.2, 1.2]],
  [[-1.2, -0.3, 1.7, 1], [1.9, 0, 1.9, 2.9], [0.2, 1.3, 1.5, 0.1], [-3.6, 0.9, 1.2, 4]],
  [[0, 0, 2.1, 0.7], [-2.7, 0.8, 1.3, 3], [2.7, 0.9, 1.4, 5.2]],
];

/** Nénuphars : feuilles fendues qui se chevauchent, nervures, une ou deux fleurs. */
export function drawLilies(c: CanvasRenderingContext2D, variant: number, tones: MarshPlantTones) {
  const pads = LILY_PADS[variant];
  pads.forEach(([x, y, radius, slit], i) => {
    c.save();
    c.translate(x, y);
    c.scale(1, 0.48);
    drawLilyPad(c, radius, slit, i % 2 ? tones.leaf.mid : tones.leaf.light, tones);
    c.restore();
  });
  pads.slice(0, variant === 2 ? 1 : 2).forEach(([x, y], i) => drawLilyFlower(c, x + (i ? 0.3 : 0.5), y - 0.35, tones));
}

/** Une feuille de nénuphar : ombre sur l'eau, bord d'encre, aplat et nervures. */
function drawLilyPad(
  c: CanvasRenderingContext2D,
  radius: number,
  slit: number,
  color: string,
  { leaf, ink }: MarshPlantTones,
) {
  const fillPad = (offset: number, padColor: string) => {
    c.beginPath();
    c.moveTo(offset * 0.3, offset);
    c.arc(offset * 0.3, offset, radius, slit + 0.28, slit + TAU - 0.22);
    c.closePath();
    c.fillStyle = padColor;
    c.fill();
  };
  c.globalAlpha = 0.35;
  fillPad(0.55, ink);
  c.globalAlpha = 1;
  fillPad(0, leaf.ink);
  c.scale(0.9, 0.88);
  fillPad(0, color);
  for (let i = 1; i < 7; i++) {
    const angle = slit + 0.3 + i * 0.82,
      endX = Math.cos(angle) * radius,
      endY = Math.sin(angle) * radius;
    foldLine(c, [0, 0, endX * 0.5 + 0.1, endY * 0.5, endX * 0.86, endY * 0.86], 0.12, leaf.dark, 0.85);
  }
}

/** Fleur de nénuphar : deux rangs de pétales en éventail et un cœur jaune. */
function drawLilyFlower(c: CanvasRenderingContext2D, x: number, y: number, tones: MarshPlantTones) {
  for (const [reach, color] of [
    [1.15, tones.petalShade],
    [0.92, tones.petal],
  ] as [number, string][])
    for (let i = 0; i < PETALS; i++) {
      const angle = (-Math.PI * i) / (PETALS - 1),
        tipX = Math.cos(angle) * reach,
        tipY = Math.sin(angle) * reach;
      foldLine(c, [x, y, x + tipX * 0.7, y + tipY * 0.9 - 0.1, x + tipX, y + tipY * 0.95], 0.34, color);
    }
  drawDab(c, [x, y - 0.12, 0.3, 0.22], 0, tones.flowerHeart);
}

/** Lentilles d'eau : un voile de petites feuilles rondes. */
export function drawDuckweed(c: CanvasRenderingContext2D, variant: number, { leaf }: MarshPlantTones) {
  const random = createVariantRandom(DUCKWEED_SEED + variant * VARIANT_SEED_STEP);
  for (let i = 0; i < DUCKWEED_LEAVES; i++) {
    const angle = random() * TAU,
      distance = Math.sqrt(random()),
      x = Math.cos(angle) * distance * 4.4 + Math.sin(i) * 0.6,
      y = Math.sin(angle) * distance * 1.5;
    drawDab(c, [x + 0.1, y + 0.12, 0.42, 0.24], 0, leaf.dark);
    drawDab(c, [x, y, 0.38, 0.2], 0, i % 4 ? leaf.mid : leaf.light);
  }
}
