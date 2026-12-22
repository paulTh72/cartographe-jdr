/**
 * deserts
 * Le désert : dunes à l'arête sinueuse (versant éclairé ridé par le vent, versant à l'ombre), oasis, roches de grès
 * sculptées par le vent et cactus.
 */
import { VariantRandom, createVariantRandom, randomBetween } from '../grass/grass-brush.js';
import { Point, smoothCurve, taperedStroke } from '../sea-waves/wave-brush.js';
import { MassTones, foldLine, inkLine, paintMass, softSpot } from './biome-brush.js';
import { BiomePalette, mixColors } from './biome-tones.js';
import { drawOasis } from './oasis.js';

/** Une dune : place et taille, sommet (de -1 à 1) et arête qui descend du sommet vers l'avant. */
interface Dune {
  x: number;
  foot: number;
  halfWidth: number;
  height: number;
  summit: number;
}

/** Nombre de dessins de désert figés : grande dune, chaîne de dunes, oasis, roches de grès, cactus. */
export const DESERT_VARIANT_COUNT = 5;
/** Encre du désert en aquarelle. */
export const DESERT_INK = '#6e4a26';
const VARIANT_SEEDS = [1103, 1151, 1193, 1237, 1289];

/* Une dune par ligne, du fond vers l'avant. */
// prettier-ignore
const GREAT_DUNE: Dune[] = [
  { x: 6.5, foot: -2, halfWidth: 9.5, height: 3.8, summit: 0.1 },
  { x: -1, foot: 0, halfWidth: 14, height: 6.8, summit: 0.08 },
];
// prettier-ignore
const DUNE_CHAIN: Dune[] = [
  { x: 5, foot: -4.4, halfWidth: 10, height: 3.9, summit: 0.05 },
  { x: -6, foot: -2.8, halfWidth: 9.5, height: 4, summit: 0.12 },
  { x: 7, foot: -0.8, halfWidth: 9, height: 3.6, summit: 0 },
  { x: -2.4, foot: 0.8, halfWidth: 11.5, height: 3.9, summit: 0.1 },
];
/** Rides du vent sur le versant éclairé d'une dune. */
const RIPPLE_COUNT = 8;
/** Arête d'une dune : écart à droite du sommet (en part de la demi-largeur) et descente (en part de la hauteur). */
// prettier-ignore
const RIDGE_BENDS: Point[] = [[0, 0], [0.08, 0.2], [0.05, 0.46], [0.15, 0.72], [0.34, 1.04]];
/** Champignon de grès : pied étroit sous un chapeau large. */
// prettier-ignore
const MUSHROOM_ROCK: Point[] = [
  [-3.6, 0.2], [-2.8, -1], [-2.1, -2.4], [-2, -4.2], [-4.2, -5.2], [-5, -6.6], [-4.2, -8.4], [-1.6, -9.4], [1.6, -9], [4, -8.2],
  [4.6, -6.6], [3.6, -5.4], [1.8, -4.4], [1.6, -2.4], [2.4, -0.9], [3.4, 0.2],
];
// prettier-ignore
const LOW_ROCK: Point[] = [[-4, 0.3], [-3.8, -1.8], [-2.6, -3.4], [-0.6, -3.9], [1.6, -3.2], [3.2, -2.6], [3.8, -1], [4.2, 0.3]];
/** Bras des cactus : points du départ jusqu'au bout, et largeur. Le premier est le tronc. */
// prettier-ignore
const CACTUS_STEMS: { points: Point[]; width: number }[] = [
  { points: [[-1.4, 0.2], [-1.5, -4], [-1.4, -10.6]], width: 2.3 },
  { points: [[-1.6, -4], [-4.4, -4.1], [-4.9, -5.6], [-4.8, -8.2]], width: 1.6 },
  { points: [[-1.2, -5.4], [1.3, -5.6], [1.8, -7], [1.7, -8.8]], width: 1.5 },
];
// prettier-ignore
const SMALL_CACTUS_STEMS: { points: Point[]; width: number }[] = [
  { points: [[5.6, 0.6], [5.5, -2.2], [5.6, -4.8]], width: 1.6 },
  { points: [[5.6, -1.6], [7.2, -1.8], [7.5, -3.2]], width: 1.1 },
];

/** Silhouette d'une dune : montée longue et douce au vent, sommet arrondi, descente plus courte. */
function duneCrest({ x, foot, halfWidth, height, summit }: Dune): Point[] {
  const profile: Point[] = [
    [-1, 0],
    [-0.72, 0.13],
    [-0.45, 0.4],
    [-0.2, 0.76],
    [summit, 1],
    [0.32, 0.72],
    [0.56, 0.36],
    [0.78, 0.11],
    [1, 0],
  ];
  return profile.map(([along, level]): Point => [x + along * halfWidth, foot - level * height]);
}

/** Rides du vent : des courbes presque parallèles au pied, interrompues par endroits. */
function drawRipples(c: CanvasRenderingContext2D, random: VariantRandom, dune: Dune, sand: MassTones) {
  const { x, foot, halfWidth, height, summit } = dune;
  for (let i = 0; i < RIPPLE_COUNT; i++) {
    const level = 0.1 + (i / RIPPLE_COUNT) * 0.72,
      y = foot - height * level,
      left = x - halfWidth * (0.86 - level * 0.68),
      right = x + halfWidth * (summit + 0.02),
      from = left + (right - left) * randomBetween(random, 0.02, 0.35),
      to = from + (right - from) * randomBetween(random, 0.5, 0.95);
    foldLine(
      c,
      [from, y + height * 0.07, (from + to) / 2, y + height * 0.07, to, y - height * 0.07],
      0.17,
      sand.ink,
      0.42,
    );
    foldLine(
      c,
      [from, y + height * 0.07 + 0.34, (from + to) / 2, y + height * 0.07 + 0.34, to, y - height * 0.07 + 0.34],
      0.26,
      sand.light,
      0.8,
    );
  }
}

/** Versant à l'ombre, à droite de l'arête, avec quelques coulées de sable. */
function drawSlipFace(c: CanvasRenderingContext2D, random: VariantRandom, dune: Dune, ridge: Point[], sand: MassTones) {
  const { x, foot, halfWidth, height } = dune,
    top = ridge[0];
  const shade = c.createLinearGradient(top[0], 0, x + halfWidth, 0);
  shade.addColorStop(0, sand.dark);
  shade.addColorStop(1, sand.mid);
  c.fillStyle = shade;
  c.beginPath();
  for (const [ridgeX, ridgeY] of smoothCurve(ridge, 6)) c.lineTo(ridgeX, ridgeY);
  c.lineTo(x + halfWidth, foot + 2);
  c.lineTo(x + halfWidth, top[1] - 1);
  c.lineTo(top[0], top[1] - 1);
  c.fill();
  for (let i = 0; i < 6; i++) {
    const start = ridge[Math.min(3, i)],
      reach = halfWidth * randomBetween(random, 0.12, 0.3);
    foldLine(
      c,
      [
        start[0] + 0.7,
        start[1] + 0.6,
        start[0] + reach * 0.6,
        start[1] + height * 0.12,
        start[0] + reach,
        start[1] + height * 0.3,
      ],
      0.2,
      sand.ink,
      0.35,
    );
  }
}

/** Une dune entière : sable éclairé et ridé, versant à l'ombre derrière l'arête, pied fondu dans le sol. */
function drawDune(c: CanvasRenderingContext2D, random: VariantRandom, dune: Dune, sand: MassTones, ground: string) {
  const { x, foot, halfWidth, height, summit } = dune,
    top: Point = [x + summit * halfWidth, foot - height],
    ridge = RIDGE_BENDS.map(([dx, dy]): Point => [top[0] + dx * halfWidth, top[1] + dy * height]),
    shape = {
      crest: duneCrest(dune),
      smoothness: 8,
      footBulge: 0.7,
      contourWidth: 0.42,
      footFade: { ground, height: height * 0.34 },
    };
  paintMass(c, shape, { ...sand, mid: sand.light, dark: sand.mid }, () => {
    drawRipples(c, random, dune, sand);
    drawSlipFace(c, random, dune, ridge, sand);
  });
  inkLine(c, ridge, 0.36, sand.ink, 8);
}

/** Grains de sable et petites pierres semés au pied des dunes. */
function drawSandGrains(c: CanvasRenderingContext2D, random: VariantRandom, sand: MassTones) {
  for (let i = 0; i < 16; i++) {
    const x = randomBetween(random, -13, 13),
      y = randomBetween(random, 0.8, 2.6),
      reach = randomBetween(random, 0.12, 0.4);
    foldLine(c, [x - reach, y, x, y - 0.16, x + reach, y], 0.18, i % 3 ? sand.dark : sand.ink, 0.7);
  }
}

/** Couches de grès et creux du vent dans une roche. */
function drawSandstoneDetails(
  c: CanvasRenderingContext2D,
  random: VariantRandom,
  box: { left: number; right: number; top: number; foot: number },
  rock: MassTones,
) {
  const width = box.right - box.left;
  softSpot(
    c,
    [box.right - width * 0.12, (box.top + box.foot) / 2],
    width * 0.32,
    (box.foot - box.top) * 0.6,
    rock.dark,
    0.75,
  );
  for (let y = box.top + 1; y < box.foot; y += randomBetween(random, 0.65, 1.2)) {
    const from = box.left + width * randomBetween(random, 0, 0.35),
      to = from + width * randomBetween(random, 0.35, 0.65),
      sag = randomBetween(random, 0.1, 0.5);
    foldLine(c, [from, y, (from + to) / 2, y + sag, to, y - 0.1], 0.22, rock.ink, 0.5);
    foldLine(c, [from + 0.2, y + 0.38, (from + to) / 2, y + sag + 0.38, to, y + 0.28], 0.26, rock.light, 0.75);
  }
  for (let i = 0; i < 5; i++) {
    const x = box.left + width * randomBetween(random, 0.25, 0.85),
      y = box.top + (box.foot - box.top) * randomBetween(random, 0.25, 0.8);
    foldLine(c, [x - 0.4, y, x, y + 0.4, x + 0.45, y - 0.05], 0.34, rock.ink, 0.6);
  }
}

/** Roches de grès : un champignon taillé par le vent et une roche basse. */
function drawSandstone(c: CanvasRenderingContext2D, random: VariantRandom, palette: BiomePalette, sand: MassTones) {
  const { tone, ink } = palette,
    rock: MassTones = { light: tone('#f0cf9c'), mid: tone('#d2a16c'), dark: tone('#a87448'), ink };
  const place = (points: Point[], x: number, y: number) =>
    points.map(([pointX, pointY]): Point => [pointX + x, pointY + y]);
  softSpot(c, [2.4, 0.4], 10, 1.7, ink, 0.32);
  const mushroom = { crest: place(MUSHROOM_ROCK, -2.4, 0), smoothness: 4, footBulge: 0.3, contourWidth: 0.5 };
  paintMass(c, mushroom, rock, () => {
    drawSandstoneDetails(c, random, { left: -7.4, right: 2.4, top: -9.6, foot: 0 }, rock);
    // ombre du chapeau sur le pied
    softSpot(c, [-2.2, -4.1], 2.8, 1.3, ink, 0.6);
  });
  const low = { crest: place(LOW_ROCK, 6, 1), smoothness: 3, footBulge: 0.3, contourWidth: 0.48 };
  paintMass(c, low, rock, () => drawSandstoneDetails(c, random, { left: 2, right: 10.2, top: -3, foot: 1 }, rock));
  drawSandGrains(c, random, sand);
}

/** Une branche de cactus : contour, chair, côtes longues, lumière à gauche et épines. */
function drawCactusStem(c: CanvasRenderingContext2D, stem: { points: Point[]; width: number }, flesh: MassTones) {
  const { points, width } = stem,
    rounded = (t: number) => Math.sqrt(Math.max(0, 1 - t ** 16)),
    shifted = (offset: number) => points.map(([x, y], i): Point => [x + offset * width * (i ? 1 : 0.8), y]);
  taperedStroke(c, points, (t) => (width + 0.5) * rounded(t * 0.985), flesh.ink, 10);
  taperedStroke(c, points, (t) => width * rounded(t), flesh.mid, 10);
  taperedStroke(c, shifted(0.3), (t) => width * 0.36 * rounded(t * 1.01), flesh.dark, 10);
  taperedStroke(c, shifted(-0.27), (t) => width * 0.24 * rounded(t * 1.02), flesh.light, 10);
  for (const offset of [-0.12, 0.14, 0.34])
    taperedStroke(c, shifted(offset), (t) => 0.2 * Math.sin(Math.PI * t), flesh.ink, 10);
  for (const [x, y] of smoothCurve(points, 6).slice(3, -1))
    for (const side of [-1, 1])
      foldLine(
        c,
        [x + side * width * 0.45, y, x + side * width * 0.6, y - 0.2, x + side * (width * 0.5 + 0.5), y - 0.4],
        0.12,
        flesh.ink,
        0.8,
      );
}

/** Cactus candélabre, un plus petit à côté, quelques pierres. */
function drawCactus(c: CanvasRenderingContext2D, random: VariantRandom, palette: BiomePalette, sand: MassTones) {
  const { tone, ink, inkTone } = palette,
    flesh: MassTones = { light: tone('#b3c27a'), mid: tone('#84a05a'), dark: tone('#62803f'), ink: inkTone('#33441f') },
    stone: MassTones = { light: tone('#ecd3a6'), mid: tone('#c9a274'), dark: tone('#a07a50'), ink };
  softSpot(c, [0.6, 0.4], 5, 1.1, ink, 0.36);
  softSpot(c, [7, 0.8], 3.2, 0.8, ink, 0.34);
  for (const stem of [...CACTUS_STEMS].reverse()) drawCactusStem(c, stem, flesh);
  for (const stem of [...SMALL_CACTUS_STEMS].reverse()) drawCactusStem(c, stem, flesh);
  for (const [x, y, size] of [
    [-4.6, 1, 1.1],
    [-3.2, 1.4, 0.7],
    [3, 1.5, 0.8],
  ]) {
    // prettier-ignore
    const crest: Point[] = [[x - size, y], [x - size * 0.6, y - size * 0.8], [x + size * 0.3, y - size * 0.95], [x + size, y]];
    paintMass(c, { crest, smoothness: 2, footBulge: 0.12, contourWidth: 0.32 }, stone);
  }
  drawSandGrains(c, random, sand);
}

/** Dessine l'élément de désert `variant` (0 grande dune, 1 chaîne, 2 oasis, 3 grès, 4 cactus), pied en (0, 0). */
export function drawDesert(c: CanvasRenderingContext2D, variant: number, palette: BiomePalette) {
  const random = createVariantRandom(VARIANT_SEEDS[variant]),
    { ground, ink } = palette;
  // le sable prend la couleur du terrain, à peine éclaircie ou foncée
  const sand: MassTones = {
    light: mixColors(ground, '#fffbe6', 0.45),
    mid: mixColors(ground, ink, 0.1),
    dark: mixColors(ground, ink, 0.3),
    ink,
  };
  if (variant < 2) {
    for (const dune of variant === 0 ? GREAT_DUNE : DUNE_CHAIN) drawDune(c, random, dune, sand, ground);
    drawSandGrains(c, random, sand);
  } else if (variant === 2) drawOasis(c, random, sand, palette);
  else if (variant === 3) drawSandstone(c, random, palette, sand);
  else drawCactus(c, random, palette, sand);
}
