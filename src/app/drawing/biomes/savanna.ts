/**
 * savanna
 * La vie de la savane : acacias en parasol, baobab, hautes herbes dorées et termitière.
 */
import { VariantRandom, createVariantRandom, drawTuftBlades, randomBetween } from '../grass/grass-brush.js';
import { Point, taperedStroke } from '../sea-waves/wave-brush.js';
import { LeafTones, MassTones, drawGrassTick, drawLeafClump, foldLine, paintMass, softSpot } from './biome-brush.js';
import type { BiomePalette } from './biome-tones.js';

/** Les couleurs de la savane : écorces, feuillages, herbes et terre rouge. */
interface SavannaColors {
  bark: MassTones;
  leaves: LeafTones;
  baobabLeaves: LeafTones;
  grass: MassTones;
  earth: MassTones;
}

/** Une branche ou un tronc : ses points du pied au bout, sa largeur au pied et au bout. */
interface Limb {
  points: Point[];
  footWidth: number;
  tipWidth: number;
}

/** Un acacia : ses branches (le tronc d'abord) et ses nappes de feuilles (x, y, demi-largeur, demi-hauteur). */
interface Acacia {
  limbs: Limb[];
  canopies: [number, number, number, number][];
}

/** Nombre de dessins de savane figés : deux acacias, baobab, hautes herbes, termitière. */
export const SAVANNA_VARIANT_COUNT = 5;
/** Encre de la savane en aquarelle. */
export const SAVANNA_INK = '#46321f';
const VARIANT_SEEDS = [911, 947, 983, 1021, 1063];

/* Une branche ou une nappe par ligne : plus lisible que les coordonnées une à une. */
// prettier-ignore
const PARASOL_ACACIA: Acacia = {
  limbs: [
    { points: [[0.4, 0.2], [0, -3.4], [0.7, -6], [-0.6, -9]], footWidth: 1.7, tipWidth: 0.8 },
    { points: [[0.5, -5.4], [3, -8], [6.4, -10.6]], footWidth: 1, tipWidth: 0.3 },
    { points: [[-0.2, -8], [-3, -9.8], [-7, -11]], footWidth: 0.9, tipWidth: 0.3 },
    { points: [[-0.5, -8.6], [0.6, -10.4], [2.2, -12]], footWidth: 0.7, tipWidth: 0.25 },
    { points: [[-2.4, -9.5], [-3.4, -10.8], [-3.6, -12]], footWidth: 0.5, tipWidth: 0.2 },
  ],
  canopies: [[5.2, -11.4, 4.8, 1.5], [-6, -11.8, 4.6, 1.5], [-0.4, -12.8, 7, 1.9]],
};
// prettier-ignore
const TIERED_ACACIA: Acacia = {
  limbs: [
    { points: [[-0.6, 0.2], [0.4, -3], [-0.2, -5.6], [1.4, -8.4], [1.2, -11.6]], footWidth: 1.8, tipWidth: 0.6 },
    { points: [[0, -4.6], [-2.4, -6.4], [-5.6, -7.6]], footWidth: 0.9, tipWidth: 0.3 },
    { points: [[0.8, -7], [3.6, -8.6], [6.6, -9.4]], footWidth: 0.8, tipWidth: 0.3 },
    { points: [[1.3, -10], [-0.6, -11.6], [-2.6, -12.6]], footWidth: 0.6, tipWidth: 0.2 },
  ],
  canopies: [[-5.8, -8.3, 4, 1.3], [6.8, -10.1, 4, 1.35], [0.4, -13.4, 5.6, 1.7]],
};
/** Tronc renflé du baobab, du pied gauche au pied droit en passant par le haut. */
// prettier-ignore
const BAOBAB_TRUNK: Point[] = [
  [-4.6, 0.3], [-3.7, -0.9], [-3.3, -3.4], [-3.4, -6], [-2.7, -8.4], [-1.9, -9.6], [0.2, -9.2], [2, -9.8], [2.7, -8.2], [3.3, -5.6],
  [3.2, -3], [3.8, -0.8], [5, 0.3],
];
// prettier-ignore
const BAOBAB_LIMBS: Limb[] = [
  { points: [[-2.2, -8.6], [-4.4, -10.4], [-7.4, -11], [-9, -12.2]], footWidth: 1.7, tipWidth: 0.3 },
  { points: [[-1.4, -9], [-2.8, -11.8], [-4.6, -14]], footWidth: 1.5, tipWidth: 0.3 },
  { points: [[0.1, -9], [0.4, -12], [-0.6, -15.2]], footWidth: 1.4, tipWidth: 0.3 },
  { points: [[1.4, -9.2], [3, -12], [4.4, -14.2]], footWidth: 1.5, tipWidth: 0.3 },
  { points: [[2.2, -8.6], [5, -10.2], [7.6, -10.6], [9.4, -11.8]], footWidth: 1.6, tipWidth: 0.3 },
  { points: [[-5.8, -10.8], [-6.8, -12.2], [-6.9, -13.4]], footWidth: 0.6, tipWidth: 0.2 },
  { points: [[5.8, -10.4], [6.8, -12], [7, -13]], footWidth: 0.6, tipWidth: 0.2 },
  { points: [[0.4, -12], [1.6, -13.6], [1.9, -15]], footWidth: 0.6, tipWidth: 0.2 },
];
// prettier-ignore
const BAOBAB_LEAVES: [number, number, number, number][] = [
  [-9.2, -12.6, 1.8, 1.1], [-6.8, -14, 1.7, 1], [-4.6, -14.7, 1.9, 1.2], [-0.8, -15.8, 2, 1.2], [2.1, -15.5, 1.6, 1],
  [4.7, -14.8, 1.9, 1.2], [7.1, -13.5, 1.6, 1], [9.6, -12.2, 1.8, 1.1],
];
/** Termitière : cheminées de terre accolées, du pied gauche au pied droit. */
// prettier-ignore
const TERMITE_CREST: Point[] = [
  [-5, 0.2], [-4, -1.6], [-3.6, -4.2], [-2.9, -5.6], [-2.2, -4.6], [-1.6, -6.8], [-0.8, -9.8], [-0.1, -10.8], [0.7, -9.4],
  [1.2, -6.8], [1.9, -6.2], [2.5, -7.4], [3.1, -6], [3.4, -3], [4.4, -1.2], [5.4, 0.2],
];

/** Une branche : contour d'encre, écorce, et lumière sur le côté gauche. */
function drawLimb(c: CanvasRenderingContext2D, limb: Limb, bark: MassTones) {
  const { points, footWidth, tipWidth } = limb,
    widthAt = (t: number) => tipWidth + (footWidth - tipWidth) * (1 - t) ** 1.3;
  taperedStroke(c, points, (t) => widthAt(t) + 0.4, bark.ink, 8);
  taperedStroke(c, points, widthAt, bark.dark, 8);
  const lit = points.map(([x, y]): Point => [x - footWidth * 0.14, y - 0.05]);
  taperedStroke(c, lit, (t) => widthAt(t) * 0.45, bark.light, 8);
}

/** Contour festonné d'une nappe de feuilles : dessus bombé en petits lobes, dessous presque plat. */
function canopyOutline(random: VariantRandom, canopy: [number, number, number, number]): Point[] {
  const [x, y, halfWidth, halfHeight] = canopy,
    lobes = Math.round(halfWidth * 2.2),
    outline: Point[] = [];
  for (let i = 0; i <= lobes * 2; i++) {
    const along = i / lobes - 1,
      dome = Math.sqrt(Math.max(0, 1 - along * along)),
      scallop = i % 2 ? randomBetween(random, 0.12, 0.34) : 0;
    outline.push([x + along * halfWidth, y + halfHeight * 0.45 - dome * halfHeight * 1.35 - scallop]);
  }
  return outline;
}

/** Frange sombre de feuilles qui pendent sous une nappe. */
function drawCanopyFringe(
  c: CanvasRenderingContext2D,
  random: VariantRandom,
  canopy: [number, number, number, number],
  leaves: LeafTones,
) {
  const [x, y, halfWidth, halfHeight] = canopy,
    fringeCount = Math.round(halfWidth * 4);
  for (let i = 0; i < fringeCount; i++) {
    const along = (i / (fringeCount - 1)) * 1.8 - 0.9,
      foot = y + halfHeight * 0.5 + (1 - along * along) * 0.35;
    foldLine(
      c,
      [
        x + along * halfWidth,
        foot - 0.4,
        x + along * halfWidth + 0.1,
        foot,
        x + along * halfWidth + 0.2,
        foot + randomBetween(random, 0.25, 0.75),
      ],
      0.22,
      leaves.ink,
      0.8,
    );
  }
}

/** Nappe de feuilles d'un acacia : masse aplatie, touches de feuilles en couches. */
function drawCanopy(
  c: CanvasRenderingContext2D,
  random: VariantRandom,
  canopy: [number, number, number, number],
  leaves: LeafTones,
) {
  const [x, y, halfWidth, halfHeight] = canopy,
    crest = canopyOutline(random, canopy);
  drawCanopyFringe(c, random, canopy, leaves);
  paintMass(c, { crest, smoothness: 3, footBulge: 0.35, contourWidth: 0.42 }, leaves, () => {
    for (let i = 0; i < halfWidth * 11; i++) {
      const along = randomBetween(random, -0.95, 0.95),
        level = randomBetween(random, -1, 0.6),
        reach = randomBetween(random, 0.25, 0.6),
        leafX = x + along * halfWidth,
        leafY = y + level * halfHeight,
        shade = level + along * 0.5;
      const color = shade < -0.45 ? leaves.light : shade < 0.25 ? leaves.mid : leaves.dark;
      foldLine(c, [leafX - reach, leafY + 0.12, leafX, leafY - 0.3, leafX + reach, leafY + 0.12], 0.32, color, 0.95);
      if (i % 6 === 0)
        foldLine(c, [leafX - reach, leafY + 0.3, leafX, leafY, leafX + reach, leafY + 0.35], 0.13, leaves.ink, 0.55);
    }
  });
}

/** Un acacia entier, avec son ombre et l'herbe à son pied. */
function drawAcacia(c: CanvasRenderingContext2D, random: VariantRandom, acacia: Acacia, colors: SavannaColors) {
  softSpot(c, [2, 0.5], 9, 1.5, colors.bark.ink, 0.32);
  for (const limb of [...acacia.limbs].reverse()) drawLimb(c, limb, colors.bark);
  for (const canopy of acacia.canopies) drawCanopy(c, random, canopy, colors.leaves);
  drawTuft(c, random, [-1.8, 0.7], 6, 1.9, colors.grass);
  drawTuft(c, random, [2.1, 0.9], 5, 1.5, colors.grass);
}

/** Touffe d'herbe sèche aux tons de la savane. */
function drawTuft(
  c: CanvasRenderingContext2D,
  random: VariantRandom,
  foot: Point,
  blades: number,
  height: number,
  grass: MassTones,
) {
  drawTuftBlades(c, random, foot[0], foot[1], { ...grass, ground: grass.dark }, blades, height, height * 0.8, 0.12);
}

/** Baobab : tronc renflé et plissé, branches courtes en racines, petits bouquets de feuilles. */
function drawBaobab(c: CanvasRenderingContext2D, random: VariantRandom, colors: SavannaColors) {
  const { bark, baobabLeaves, grass } = colors;
  softSpot(c, [2.5, 0.6], 9.5, 1.7, bark.ink, 0.34);
  for (const limb of BAOBAB_LIMBS) drawLimb(c, limb, bark);
  paintMass(c, { crest: BAOBAB_TRUNK, smoothness: 5, footBulge: 0.4, contourWidth: 0.5 }, bark, () => {
    softSpot(c, [3, -4], 2.6, 6, bark.dark, 0.7);
    for (let along = -0.85; along < 0.95; along += randomBetween(random, 0.14, 0.3)) {
      const top = -randomBetween(random, 5.5, 9),
        foot = -randomBetween(random, 0.2, 3.2);
      foldLine(
        c,
        [along * 2.4, top, along * 2.9, (top + foot) / 2, along * 3.7, foot],
        0.2,
        bark.ink,
        along < 0 ? 0.4 : 0.6,
      );
      if (along < 0.1)
        foldLine(
          c,
          [along * 2.4 + 0.4, top + 0.5, along * 2.9 + 0.4, (top + foot) / 2, along * 3.7 + 0.4, foot],
          0.26,
          bark.light,
          0.7,
        );
    }
    // plis en travers et creux dans l'écorce
    for (const [x, y] of [
      [-1.8, -2.6],
      [0.9, -5.2],
      [-0.6, -7],
      [1.8, -2],
    ])
      foldLine(c, [x - 0.7, y, x, y + 0.45, x + 0.8, y - 0.05], 0.2, bark.ink, 0.55);
  });
  for (const [x, y, halfWidth, halfHeight] of BAOBAB_LEAVES)
    drawLeafClump(c, random, [x, y], halfWidth, halfHeight, baobabLeaves);
  drawTuft(c, random, [-5.4, 0.9], 7, 2, grass);
  drawTuft(c, random, [5.6, 1.1], 6, 1.6, grass);
}

/** Hautes herbes dorées : trois touffes du fond vers l'avant, avec des épis penchés par le vent. */
function drawTallGrass(c: CanvasRenderingContext2D, random: VariantRandom, grass: MassTones) {
  softSpot(c, [1, 0.6], 9, 1.5, grass.ink, 0.3);
  for (const [x, y, blades, height] of [
    [2.8, -1.2, 15, 6.6],
    [-4.4, -0.4, 14, 5.4],
    [6.6, 0.3, 11, 4.4],
    [0.4, 0.9, 17, 5.2],
  ]) {
    drawTuftBlades(c, random, x, y, { ...grass, ground: grass.dark }, blades, height, height * 0.85, 0.22);
    for (let i = 0; i < 4; i++) {
      const lean = randomBetween(random, 0.05, 0.55),
        stem = height * randomBetween(random, 1.05, 1.35),
        footX = x + (i - 1.5) * 0.7,
        tip: Point = [footX + lean * stem, y - stem];
      foldLine(c, [footX, y - 0.5, footX + lean * stem * 0.3, y - stem * 0.65, ...tip], 0.16, grass.ink, 0.85);
      // l'épi : grains alternés de chaque côté de la tige
      for (let grain = 0; grain < 5; grain++) {
        const side = grain % 2 ? 1 : -1,
          grainX = tip[0] + 0.5 - grain * (0.12 + lean * 0.3),
          grainY = tip[1] - 0.1 + grain * 0.36;
        foldLine(
          c,
          [grainX, grainY, grainX + side * 0.3, grainY - 0.25, grainX + side * 0.25 + 0.3, grainY - 0.75],
          0.24,
          grain < 3 ? grass.light : grass.mid,
        );
      }
    }
  }
}

/** Termitière : cheminées de terre rouge, creusées de sillons, percées de petits trous. */
function drawTermiteMound(c: CanvasRenderingContext2D, random: VariantRandom, colors: SavannaColors) {
  const { earth, grass } = colors;
  softSpot(c, [2.4, 0.5], 6.5, 1.3, earth.ink, 0.34);
  paintMass(c, { crest: TERMITE_CREST, smoothness: 4, footBulge: 0.45, contourWidth: 0.5 }, earth, () => {
    softSpot(c, [3.4, -3], 2.4, 4.5, earth.dark, 0.7);
    for (const [x, top, foot] of [
      [-3.2, -4.4, -1],
      [-2.4, -3.8, -0.4],
      [-1, -8, -3.6],
      [-0.3, -9.6, -1.6],
      [0.4, -8.4, -4],
      [1.1, -5.6, -0.6],
      [2.4, -6.2, -2.6],
      [3, -4.8, -1],
    ]) {
      const bend = randomBetween(random, -0.3, 0.3);
      foldLine(c, [x, top, x + bend, (top + foot) / 2, x * 1.2, foot], 0.24, earth.ink, 0.55);
      foldLine(
        c,
        [x + 0.4, top + 0.5, x + bend + 0.4, (top + foot) / 2, x * 1.2 + 0.35, foot],
        0.26,
        earth.light,
        x < 1 ? 0.8 : 0.35,
      );
    }
    for (const [x, y] of [
      [-1.7, -2.6],
      [0.6, -3],
      [-0.7, -5.4],
      [2.4, -1.6],
    ])
      foldLine(c, [x - 0.3, y, x, y + 0.5, x + 0.3, y - 0.05], 0.4, earth.ink, 0.8);
  });
  drawTuft(c, random, [-5, 0.8], 8, 2.6, grass);
  drawTuft(c, random, [5.2, 1], 7, 2.1, grass);
  drawGrassTick(c, random, [0.6, 1.5], 0.9, grass.dark);
}

/** Dessine l'élément de savane `variant` (0 et 1 acacias, 2 baobab, 3 hautes herbes, 4 termitière), pied en (0, 0). */
export function drawSavanna(c: CanvasRenderingContext2D, variant: number, palette: BiomePalette) {
  const random = createVariantRandom(VARIANT_SEEDS[variant]),
    { tone, ink, inkTone } = palette;
  const colors: SavannaColors = {
    bark: { light: tone('#c2a27c'), mid: tone('#a07f5c'), dark: tone('#7a5c40'), ink },
    leaves: { light: tone('#b4bd66'), mid: tone('#8b9c48'), dark: tone('#667a38'), ink: inkTone('#36431f') },
    baobabLeaves: { light: tone('#a9ba62'), mid: tone('#80964a'), dark: tone('#5d7438'), ink: inkTone('#36431f') },
    grass: { light: tone('#f1dc92'), mid: tone('#cfa94e'), dark: tone('#a37c34'), ink: inkTone('#6b4d20') },
    earth: { light: tone('#dea27a'), mid: tone('#bd7a54'), dark: tone('#935639'), ink },
  };
  if (variant < 2) drawAcacia(c, random, variant === 0 ? PARASOL_ACACIA : TIERED_ACACIA, colors);
  else if (variant === 2) drawBaobab(c, random, colors);
  else if (variant === 3) drawTallGrass(c, random, colors.grass);
  else drawTermiteMound(c, random, colors);
}
