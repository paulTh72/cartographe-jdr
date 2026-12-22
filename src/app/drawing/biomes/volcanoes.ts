/**
 * volcanoes
 * Les volcans : un cône aux flancs creusés de ravines, un cratère vu légèrement du dessus, puis selon la variante
 * des coulées de lave, un lac de lave, un panache, ou un cratère éteint rempli d'eau.
 */
import { TAU } from '../../core/constants.js';
import { VariantRandom, createVariantRandom, randomBetween } from '../grass/grass-brush.js';
import { Point, taperedStroke } from '../sea-waves/wave-brush.js';
import { MassTones, foldLine, inkLine, paintMass, softSpot } from './biome-brush.js';
import type { BiomePalette } from './biome-tones.js';

/** Un volcan figé, sommet au milieu et pied en y = 0. */
interface VolcanoVariant {
  seed: number;
  halfWidth: number;
  height: number;
  /** Demi-largeur du cratère, et décalage du sommet. */
  craterRadius: number;
  summitX: number;
  crater: 'lava' | 'lake' | 'ash';
  /** Coulées : points du cratère vers le pied, en part de la demi-largeur et de la hauteur. */
  lavaFlows: Point[][];
  /** Panache : bouffées (x, y au-dessus du cratère, rayon), de la plus haute à la plus basse. */
  plume: [number, number, number][];
}

/* Une coulée ou un panache par ligne : plus lisible que les coordonnées une à une. */
// prettier-ignore
const VOLCANO_VARIANTS: VolcanoVariant[] = [
  { // en éruption : panache penché et deux coulées
    seed: 512, halfWidth: 15, height: 15, craterRadius: 3.4, summitX: -0.6, crater: 'lava',
    lavaFlows: [
      [[-0.05, 0.98], [-0.08, 0.74], [0.02, 0.52], [-0.07, 0.3], [0.04, 0.06]],
      [[0.12, 0.95], [0.2, 0.7], [0.3, 0.46], [0.32, 0.28]],
      [[-0.06, 0.34], [-0.2, 0.2], [-0.24, 0.08]],
    ],
    plume: [[7.4, -10.4, 3], [3.2, -10.8, 3.3], [5.8, -7.2, 2.9], [1.6, -6.8, 2.7], [2.6, -3.9, 2.2], [0.2, -3.2, 1.8], [0.6, -1.2, 1.5]],
  },
  { // large cratère, lac de lave qui déborde
    seed: 547, halfWidth: 16.5, height: 11, craterRadius: 6, summitX: 0.4, crater: 'lava',
    lavaFlows: [
      [[0.2, 0.9], [0.3, 0.66], [0.27, 0.44], [0.4, 0.22], [0.38, 0.05]],
      [[-0.22, 0.9], [-0.34, 0.62], [-0.36, 0.42]],
    ],
    plume: [[-0.6, -4.4, 1.5], [0.9, -2.8, 1.3], [-0.2, -1.4, 1]],
  },
  { // éteint : un lac dort dans le cratère
    seed: 588, halfWidth: 16, height: 10.5, craterRadius: 5.4, summitX: -0.8, crater: 'lake', lavaFlows: [], plume: [],
  },
  { // cône de cendres pointu, un filet de fumée
    seed: 623, halfWidth: 12, height: 14.5, craterRadius: 2.5, summitX: 0.5, crater: 'ash',
    lavaFlows: [],
    plume: [[4.4, -8.4, 1.9], [2, -7.2, 2], [2.9, -4.6, 1.7], [0.6, -3.4, 1.5], [0.9, -1.5, 1.1]],
  },
];

/** Nombre de volcans figés. */
export const VOLCANO_VARIANT_COUNT = VOLCANO_VARIANTS.length;
/** Encre des volcans en aquarelle. */
export const VOLCANO_INK = '#33231e';
/** Creux des flancs : 1 donne un cône droit, plus haut un pied qui s'étale. */
const SLOPE_CONCAVITY = 1.5;
/** Aplatissement du cratère, vu légèrement du dessus. */
const CRATER_FLATNESS = 0.3;
/** Points de chaque flanc du cône. */
const FLANK_POINTS = 7;

/** Blocs au pied du cône : place (en part de la demi-largeur), descente sous le pied, taille. */
// prettier-ignore
const SCORIA_SPOTS: [number, number, number][] = [
  [-0.78, 0.7, 1.2], [-0.68, 1.3, 0.7], [-0.9, 1.2, 0.5], [0.3, 1.8, 0.6], [0.62, 1, 1.1], [0.76, 1.5, 0.65],
];

/** Hauteur du flanc à `outward` (0 au bord du cratère, 1 au pied). */
function flankLevel(volcano: VolcanoVariant, outward: number) {
  return volcano.height * Math.pow(1 - outward, SLOPE_CONCAVITY);
}

/** Abscisse d'un point du flanc, `side` à -1 (gauche) ou 1 (droite). */
function flankX(volcano: VolcanoVariant, outward: number, side: number) {
  const rimX = volcano.summitX + side * volcano.craterRadius;
  return rimX + (side * volcano.halfWidth - rimX) * outward;
}

/** Contour du cône, du pied gauche au pied droit, avec de petits accidents sur les flancs. */
function buildCone(volcano: VolcanoVariant, random: VariantRandom): Point[] {
  const flank = (side: number): Point[] =>
    Array.from({ length: FLANK_POINTS }, (_, i) => {
      const outward = 1 - i / (FLANK_POINTS - 1),
        bump = i === 0 || i === FLANK_POINTS - 1 ? 0 : randomBetween(random, -0.28, 0.28);
      return [flankX(volcano, outward, side), -flankLevel(volcano, outward) + bump];
    });
  return [...flank(-1), ...flank(1).reverse()];
}

/** Ravines : des plis qui partent du cratère et s'écartent en éventail, entrecoupés de courtes hachures. */
function drawRavines(c: CanvasRenderingContext2D, random: VariantRandom, volcano: VolcanoVariant, tones: MassTones) {
  for (let i = 0; i < 17; i++) {
    const spread = (i / 16) * 2 - 1,
      from = randomBetween(random, 0.02, 0.3),
      to = Math.min(0.95, from + randomBetween(random, 0.3, 0.6)),
      side = Math.sign(spread) || 1,
      place = (outward: number): Point => [
        volcano.summitX + (flankX(volcano, outward, side) - volcano.summitX) * Math.abs(spread) * 0.95,
        -flankLevel(volcano, outward) + (1 - Math.abs(spread)) * volcano.craterRadius * CRATER_FLATNESS,
      ];
    const [start, middle, end] = [place(from), place((from + to) / 2), place(to)],
      sway = randomBetween(random, -0.5, 0.5);
    const points: [number, number, number, number, number, number] = [...start, middle[0] + sway, middle[1], ...end];
    foldLine(c, points, randomBetween(random, 0.2, 0.42), tones.ink, spread < -0.1 ? 0.45 : 0.7);
    if (i % 3 === 0 && spread < 0.3)
      foldLine(
        c,
        [start[0] - 0.7, start[1], middle[0] - 0.8 + sway, middle[1], end[0] - 0.8, end[1]],
        0.32,
        tones.light,
        0.75,
      );
  }
}

/** Remplit l'ellipse du cratère, réduite de `scale` et descendue de `drop`. */
function fillCrater(c: CanvasRenderingContext2D, volcano: VolcanoVariant, scale: number, drop: number, color: string) {
  const { craterRadius, summitX, height } = volcano;
  c.fillStyle = color;
  c.beginPath();
  c.ellipse(summitX, -height + drop, craterRadius * scale, craterRadius * CRATER_FLATNESS * scale, 0, 0, TAU);
  c.fill();
}

/** Le cratère : paroi du fond, contenu (lave, lac ou cendres) et lèvres à la plume. */
function drawCrater(c: CanvasRenderingContext2D, volcano: VolcanoVariant, tones: MassTones, palette: BiomePalette) {
  const { craterRadius, summitX, height, crater } = volcano,
    { tone } = palette,
    flatRadius = craterRadius * CRATER_FLATNESS;
  fillCrater(c, volcano, 1, 0, tones.dark);
  fillCrater(c, volcano, 0.94, flatRadius * 0.14, tones.ink);
  if (crater === 'lava') {
    fillCrater(c, volcano, 0.82, flatRadius * 0.24, tone('#d9532a'));
    fillCrater(c, volcano, 0.62, flatRadius * 0.28, tone('#f39a3d'));
    fillCrater(c, volcano, 0.34, flatRadius * 0.26, tone('#ffe08a'));
  } else if (crater === 'ash') {
    fillCrater(c, volcano, 0.7, flatRadius * 0.42, tones.dark);
  } else {
    fillCrater(c, volcano, 0.84, flatRadius * 0.22, tone('#5f97a8'));
    fillCrater(c, volcano, 0.6, flatRadius * 0.18, tone('#8fc0c8'));
    foldLine(
      c,
      [summitX - 2.6, -height + 0.2, summitX - 1, -height, summitX + 0.8, -height + 0.3],
      0.2,
      tone('#e4f3f2'),
    );
  }
  const lip = (start: number, end: number): Point[] =>
    Array.from({ length: 9 }, (_, i) => {
      const angle = start + ((end - start) * i) / 8;
      return [summitX + Math.cos(angle) * craterRadius, -height + Math.sin(angle) * flatRadius];
    });
  inkLine(c, lip(Math.PI, TAU), 0.4, tones.ink, 3);
  inkLine(c, lip(Math.PI, 0), 0.5, tones.ink, 3);
  inkLine(
    c,
    lip(Math.PI * 0.95, Math.PI * 0.4).map(([x, y]): Point => [x, y + 0.6]),
    0.45,
    tones.light,
    3,
  );
}

/** Une coulée en trois couches : croûte sombre, lave orange, cœur jaune qui s'éteint vers le bas. */
function drawLavaFlow(c: CanvasRenderingContext2D, volcano: VolcanoVariant, flow: Point[], palette: BiomePalette) {
  const points = flow.map(([x, y]): Point => [volcano.summitX + x * volcano.halfWidth, -y * volcano.height]),
    { tone, ink } = palette;
  softSpot(c, points[Math.floor(points.length / 2)], 3.4, 4.6, tone('#e8743a'), 0.3);
  // la coulée s'élargit en descendant, avec des renflements, et finit en langue arrondie
  const widen = (t: number) => (0.6 + t * 0.85 + 0.16 * Math.sin(t * 17)) * Math.sqrt(Math.max(0, 1 - t ** 9));
  taperedStroke(c, points, (t) => widen(t) + 0.42, ink, 8);
  taperedStroke(c, points, widen, tone('#d4502a'), 8);
  taperedStroke(c, points, (t) => widen(t) * 0.58, tone('#f39a3d'), 8);
  taperedStroke(c, points, (t) => widen(t) * 0.28 * (1 - t), tone('#ffe7a0'), 8);
}

/** Une bouffée du panache : fond, ombre en bas à droite, lueur en haut à gauche, volutes à la plume. */
function drawPuff(c: CanvasRenderingContext2D, random: VariantRandom, center: Point, radius: number, tones: MassTones) {
  const lobes = Array.from({ length: 7 }, (_, i) => {
    const angle = (i / 7) * TAU + randomBetween(random, -0.2, 0.2);
    return { x: center[0] + Math.cos(angle) * radius * 0.55, y: center[1] + Math.sin(angle) * radius * 0.5, angle };
  });
  const fillLobes = (lobeRadius: number, shift: number, color: string) => {
    c.fillStyle = color;
    c.beginPath();
    for (const lobe of lobes) {
      c.moveTo(lobe.x + shift + lobeRadius, lobe.y + shift);
      c.arc(lobe.x + shift, lobe.y + shift, lobeRadius, 0, TAU);
    }
    c.fill();
  };
  fillLobes(radius * 0.52 + 0.22, 0, tones.ink);
  fillLobes(radius * 0.52, 0, tones.dark);
  fillLobes(radius * 0.44, -radius * 0.1, tones.mid);
  softSpot(c, [center[0] - radius * 0.3, center[1] - radius * 0.35], radius * 0.75, radius * 0.6, tones.light, 1);
  for (const lobe of lobes.filter((_, i) => i % 2 === 0)) {
    const curl = Array.from({ length: 5 }, (_, i): Point => {
      const angle = lobe.angle - 0.9 + i * 0.5;
      return [lobe.x + Math.cos(angle) * radius * 0.32, lobe.y + Math.sin(angle) * radius * 0.32];
    });
    c.globalAlpha = 0.6;
    inkLine(c, curl, 0.28, tones.ink, 4);
    c.globalAlpha = 1;
  }
}

/** Blocs de lave refroidie au pied du cône. */
function drawScoria(c: CanvasRenderingContext2D, random: VariantRandom, volcano: VolcanoVariant, tones: MassTones) {
  for (const [along, y, largest] of SCORIA_SPOTS) {
    const x = along * volcano.halfWidth + randomBetween(random, -0.6, 0.6),
      size = largest * randomBetween(random, 0.75, 1);
    // prettier-ignore
    const crest: Point[] = [[x - size, y], [x - size * 0.7, y - size * 0.8], [x + size * 0.2, y - size], [x + size, y]];
    paintMass(c, { crest, smoothness: 1, footBulge: 0.15, contourWidth: 0.35 }, tones);
  }
}

/** Dessine le volcan `variant` (0 à 3), pied au milieu en (0, 0). */
export function drawVolcano(c: CanvasRenderingContext2D, variant: number, palette: BiomePalette) {
  const volcano = VOLCANO_VARIANTS[variant],
    random = createVariantRandom(volcano.seed),
    { tone, ink, ground } = palette;
  const rock: MassTones = { light: tone('#b59c8c'), mid: tone('#8c7265'), dark: tone('#634c43'), ink };
  const smoke: MassTones = {
    light: tone('#efe9e2'),
    mid: tone('#cfc6bf'),
    dark: tone('#a89d97'),
    ink: tone('#5d524d'),
  };
  const crest = buildCone(volcano, random),
    shape = { crest, smoothness: 4, footBulge: 1.2, contourWidth: 0.7, footFade: { ground, height: 3 } };
  paintMass(c, shape, rock, () => {
    softSpot(
      c,
      [volcano.halfWidth * 0.42, -volcano.height * 0.3],
      volcano.halfWidth * 0.45,
      volcano.height * 0.5,
      rock.dark,
      0.6,
    );
    drawRavines(c, random, volcano, rock);
  });
  drawCrater(c, volcano, rock, palette);
  for (const flow of volcano.lavaFlows) drawLavaFlow(c, volcano, flow, palette);
  drawScoria(c, random, volcano, rock);
  for (const [x, y, radius] of volcano.plume)
    drawPuff(c, random, [volcano.summitX + x, -volcano.height + y], radius, smoke);
}
