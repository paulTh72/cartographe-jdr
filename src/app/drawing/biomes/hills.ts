/**
 * hills
 * Les collines : des groupes de croupes herbeuses qui se chevauchent, du fond vers l'avant. Chaque croupe a un
 * modelé doux, des plis dans le sens de la pente, quelques hachures au creux et un pied fondu dans le sol.
 */
import { VariantRandom, createVariantRandom, randomBetween } from '../grass/grass-brush.js';
import type { Point } from '../sea-waves/wave-brush.js';
import { LeafTones, MassTones, drawGrassTick, drawLeafClump, foldLine, paintMass, softSpot } from './biome-brush.js';
import { BiomePalette, mixColors } from './biome-tones.js';

/** Une croupe : milieu, pied, demi-largeur, hauteur et décalage du sommet (de -1 à 1, 0 au milieu). */
interface Mound {
  x: number;
  foot: number;
  halfWidth: number;
  height: number;
  skew: number;
}

/** Une colline figée : ses croupes du fond vers l'avant, ses buissons (x, y, taille) et ses rochers (x, y, taille). */
interface HillVariant {
  seed: number;
  mounds: Mound[];
  bushes: [number, number, number][];
  rocks: [number, number, number][];
}

/* Une croupe par ligne : plus lisible que champ par champ. */
// prettier-ignore
const HILL_VARIANTS: HillVariant[] = [
  { // longue croupe et son contrefort
    seed: 311,
    mounds: [
      { x: 6, foot: -2, halfWidth: 12, height: 6.2, skew: 0.15 },
      { x: -4, foot: 0, halfWidth: 14, height: 6.2, skew: -0.22 },
    ],
    bushes: [[8.6, 0.4, 1.3], [10.6, 0.7, 0.95]],
    rocks: [],
  },
  { // quatre croupes en escalier
    seed: 347,
    mounds: [
      { x: -1, foot: -4.2, halfWidth: 12, height: 6.8, skew: -0.12 },
      { x: 8, foot: -2.2, halfWidth: 9.5, height: 5.4, skew: 0.18 },
      { x: -8, foot: -1.2, halfWidth: 9, height: 4.8, skew: -0.2 },
      { x: 1.5, foot: 0.6, halfWidth: 11, height: 4.6, skew: 0.1 },
    ],
    bushes: [[-9.5, 0.4, 1.1]],
    rocks: [],
  },
  { // colline boisée au creux
    seed: 389,
    mounds: [
      { x: -7, foot: -2, halfWidth: 10.5, height: 5.6, skew: -0.2 },
      { x: 3.5, foot: 0, halfWidth: 14, height: 7.6, skew: 0.1 },
    ],
    bushes: [[-10.2, 0, 1.3], [-8, 0.7, 1.7], [-5.8, 0.5, 1.2], [-4.4, 1, 0.9], [5.6, -7, 1.1], [7.4, -6.3, 0.85], [9, -5.5, 0.7]],
    rocks: [],
  },
  { // colline aux rochers affleurants
    seed: 421,
    mounds: [
      { x: 7, foot: -2.4, halfWidth: 10, height: 5, skew: 0.2 },
      { x: -2.5, foot: 0, halfWidth: 14.5, height: 7.4, skew: -0.3 },
    ],
    bushes: [[11, -0.2, 1.1]],
    rocks: [[-5.6, -6.6, 1.4], [-3.6, -6.7, 0.9], [1.4, -2.6, 1.3], [3.2, -2, 0.8], [-9, -1.4, 0.8]],
  },
];

/** Nombre de collines figées. */
export const HILL_VARIANT_COUNT = HILL_VARIANTS.length;
/** Encre des collines en aquarelle. */
export const HILL_INK = '#5b5230';
/** Points de la crête d'une croupe. */
const CREST_POINTS = 10;
/** Sous 1, la croupe est plus ronde au sommet ; au-dessus, plus pointue. */
const CREST_ROUNDNESS = 0.62;

/** Groupes de plis : leur place sur la crête (-1 à 1) et leur nombre de traits. Plus nombreux à droite, à l'ombre. */
// prettier-ignore
const FOLD_GROUPS: [number, number][] = [[-0.5, 2], [-0.16, 1], [0.16, 2], [0.36, 3], [0.62, 3]];
/** Touches d'herbe rase sur chaque croupe. */
const GRASS_TOUCHES = 26;

/** Point de la crête d'une croupe, `along` de -1 (pied gauche) à 1 (pied droit). */
function crestPoint(mound: Mound, along: number): Point {
  const fromSummit =
      along < mound.skew ? (along - mound.skew) / (1 + mound.skew) : (along - mound.skew) / (1 - mound.skew),
    level = Math.pow(0.5 + 0.5 * Math.cos(Math.PI * fromSummit), CREST_ROUNDNESS);
  return [mound.x + along * mound.halfWidth, mound.foot - level * mound.height];
}

/** Plis de la pente : des courbes groupées par deux ou trois, qui partent sous la crête et s'écartent vers le pied. */
function drawSlopeFolds(c: CanvasRenderingContext2D, random: VariantRandom, mound: Mound, tones: MassTones) {
  for (const [along, count] of FOLD_GROUPS) {
    for (let i = 0; i < count; i++) {
      const start = crestPoint(mound, along + i * 0.055 + randomBetween(random, -0.012, 0.012)),
        depth = (mound.foot - start[1]) * (0.72 - i * 0.16) * randomBetween(random, 0.8, 1.1),
        drift = along * mound.halfWidth * 0.3,
        top = start[1] + 0.5 + i * 0.35;
      foldLine(
        c,
        [start[0], top, start[0] + drift * 0.75, top + depth * 0.35, start[0] + drift, top + depth],
        0.24 - i * 0.04,
        tones.ink,
        along < 0 ? 0.4 : 0.6,
      );
    }
  }
}

/** Herbe rase : de petites touches couchées dans la pente, claires du côté de la lumière, et deux ou trois touffes. */
function drawSlopeGrass(c: CanvasRenderingContext2D, random: VariantRandom, mound: Mound, tones: MassTones) {
  for (let i = 0; i < GRASS_TOUCHES; i++) {
    const along = randomBetween(random, -0.75, 0.75),
      crest = crestPoint(mound, along),
      y = crest[1] + (mound.foot - crest[1]) * randomBetween(random, 0.12, 0.8),
      reach = randomBetween(random, 0.5, 1.1),
      slope = along * 0.8,
      lit = along < mound.skew;
    foldLine(
      c,
      [crest[0] - reach, y - slope * reach, crest[0], y - 0.25, crest[0] + reach, y + slope * reach],
      0.17,
      lit && i % 3 ? tones.light : tones.dark,
      0.85,
    );
  }
  for (let i = 0; i < 2; i++) {
    const crest = crestPoint(mound, randomBetween(random, -0.5, 0.5));
    drawGrassTick(c, random, [crest[0], crest[1] + randomBetween(random, 1.5, mound.height * 0.6)], 0.75, tones.ink);
  }
}

/** Une croupe entière. */
function drawMound(c: CanvasRenderingContext2D, random: VariantRandom, mound: Mound, tones: MassTones, ground: string) {
  const crest = Array.from({ length: CREST_POINTS + 1 }, (_, i) => crestPoint(mound, (i * 2) / CREST_POINTS - 1));
  const shape = {
    crest,
    smoothness: 6,
    footBulge: 0.9,
    contourWidth: 0.55,
    footFade: { ground, height: mound.height * 0.42 },
  };
  paintMass(c, shape, tones, () => {
    const shade: Point = [mound.x + mound.halfWidth * 0.5, mound.foot - mound.height * 0.3];
    softSpot(c, shade, mound.halfWidth * 0.5, mound.height * 0.55, tones.dark, 0.7);
    softSpot(c, crestPoint(mound, mound.skew - 0.3), mound.halfWidth * 0.45, mound.height * 0.4, tones.light, 0.8);
    drawSlopeFolds(c, random, mound, tones);
    drawSlopeGrass(c, random, mound, tones);
  });
}

/** Rocher affleurant : trois facettes, un contour et une fissure. */
function drawOutcrop(c: CanvasRenderingContext2D, x: number, y: number, size: number, tones: MassTones) {
  const crest: Point[] = [
    [x - size, y],
    [x - size * 0.8, y - size * 0.7],
    [x - size * 0.1, y - size * 1.15],
    [x + size * 0.6, y - size * 0.8],
    [x + size, y],
  ];
  paintMass(c, { crest, smoothness: 1, footBulge: size * 0.12, contourWidth: 0.4 }, tones, () => {
    foldLine(c, [x - size * 0.1, y - size, x + size * 0.1, y - size * 0.5, x - size * 0.1, y], 0.16, tones.ink, 0.6);
    foldLine(
      c,
      [x + size * 0.5, y - size * 0.7, x + size * 0.3, y - size * 0.4, x + size * 0.5, y],
      0.14,
      tones.ink,
      0.6,
    );
  });
}

/** Dessine la colline `variant` (0 à 3), pied au milieu en (0, 0). */
export function drawHill(c: CanvasRenderingContext2D, variant: number, palette: BiomePalette) {
  const { seed, mounds, bushes, rocks } = HILL_VARIANTS[variant],
    random = createVariantRandom(seed),
    { tone, ink, ground } = palette;
  // l'herbe prend la couleur du terrain, à peine éclaircie ou foncée : la colline sort du sol
  const mixed = (color: string, share: number) => mixColors(ground, color, share);
  const grass: MassTones = { light: mixed('#ffffe6', 0.42), mid: mixed('#ffffe6', 0.12), dark: mixed(ink, 0.27), ink };
  const leaves: LeafTones = { light: tone('#a9b96b'), mid: tone('#84994f'), dark: tone('#61783d'), ink };
  const stone: MassTones = { light: tone('#e6dfca'), mid: tone('#c3b99f'), dark: tone('#978c74'), ink };
  mounds.forEach((mound) => drawMound(c, random, mound, grass, ground));
  for (const [x, y, size] of rocks) drawOutcrop(c, x, y, size, stone);
  for (const [x, y, size] of bushes) {
    softSpot(c, [x + size * 0.4, y], size * 1.6, size * 0.5, ink, 0.35);
    drawLeafClump(c, random, [x, y - size * 0.8], size * 1.15, size, leaves);
  }
}
