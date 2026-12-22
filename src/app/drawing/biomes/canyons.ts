/**
 * canyons
 * Le relief des canyons : mesa, aiguilles de roche, arche et gorge creusée par une rivière. Les falaises montrent
 * leurs couches de roche (bandes claires et foncées), cannelées de fissures, sur un talus d'éboulis.
 */
import { VariantRandom, createVariantRandom, randomBetween } from '../grass/grass-brush.js';
import { Point, smoothCurve, taperedStroke } from '../sea-waves/wave-brush.js';
import { MassTones, drawGrassTick, foldLine, inkLine, paintMass, softSpot } from './biome-brush.js';
import type { BiomePalette } from './biome-tones.js';

/** Couleurs des roches rouges : la masse, les bandes de roche et le dessus éclairé des plateaux. */
interface RockColors extends MassTones {
  bands: string[];
  plateau: string;
}

/** Une butte : bord gauche et droit de la falaise, pied, hauteur, part du talus et avancée du talus de chaque côté. */
interface Butte {
  left: number;
  right: number;
  foot: number;
  height: number;
  talusShare: number;
  talusReach: number;
}

/** Nombre de reliefs de canyon figés : mesa, aiguilles, arche, gorge. */
export const CANYON_VARIANT_COUNT = 4;
/** Encre des canyons en aquarelle. */
export const CANYON_INK = '#5c2c1a';
/** Graines des variantes. */
const VARIANT_SEEDS = [707, 741, 782, 823];

/* Un relief par ligne ou presque, du fond vers l'avant. */
// prettier-ignore
const MESA_BUTTES: Butte[] = [
  { left: 5.5, right: 12.5, foot: -2.2, height: 8.2, talusShare: 0.34, talusReach: 2.4 },
  { left: -11, right: 4.6, foot: 0, height: 10.6, talusShare: 0.32, talusReach: 3.4 },
];
// prettier-ignore
const SPIRE_BUTTES: Butte[] = [
  { left: -9.4, right: -5.4, foot: -1.6, height: 9.4, talusShare: 0.24, talusReach: 2 },
  { left: 5.6, right: 10.6, foot: -1.2, height: 8, talusShare: 0.3, talusReach: 2.4 },
  { left: -2.6, right: 1.8, foot: 0, height: 14.6, talusShare: 0.2, talusReach: 3 },
  { left: 3, right: 5.2, foot: 0.5, height: 6.4, talusShare: 0.26, talusReach: 1.4 },
];
/** Sommet et bord inférieur de l'arche, puis bord du trou (qui descend jusqu'au sol). */
// prettier-ignore
const ARCH_CREST: Point[] = [
  [-13, 0], [-11.8, -1.9], [-10.7, -2.9], [-10.3, -5.4], [-10.5, -7.6], [-9.6, -9.6], [-8.2, -10.4], [-7.4, -11.7], [-4.6, -12.1],
  [-2.8, -12.7], [0.6, -12.3], [3, -12.5], [5.4, -11.3], [6.6, -11], [8, -9], [8.1, -6.4], [8.7, -4.6], [8.9, -2.9], [11, -1.5], [12.6, 0],
];
// prettier-ignore
const ARCH_HOLE: Point[] = [
  [-5.6, 0.2], [-6, -3], [-5.2, -6], [-3, -8], [0.2, -8.6], [3, -7.6], [4.6, -5.2], [4.8, -2.4], [5.6, 0.2],
];
/* La gorge : une butte ferme le fond, deux falaises encadrent la rivière. */
// prettier-ignore
const GORGE_BUTTES: Butte[] = [
  { left: -5.6, right: 4.4, foot: -5, height: 6.4, talusShare: 0.2, talusReach: 1 },
  { left: -14, right: -4.2, foot: -0.6, height: 11.8, talusShare: 0.26, talusReach: 2.2 },
  { left: 4.4, right: 12.6, foot: 0, height: 9.8, talusShare: 0.28, talusReach: 2.6 },
];
/** Cours de la rivière : elle sort du fond de la gorge, tourne devant la falaise de gauche et se perd dans le sable. */
// prettier-ignore
const GORGE_RIVER: Point[] = [[1, -5], [-0.2, -3.6], [0.9, -2], [0.2, -0.2], [-3.4, 1.2], [-8, 1.7], [-12.4, 2.9]];
/** Écart moyen entre deux fissures verticales d'une falaise. */
const FLUTE_GAP = 1.1;

/** Bandes de roche horizontales, ondulées, de `top` à `bottom`, avec un trait interrompu entre deux bandes. */
function drawStrata(
  c: CanvasRenderingContext2D,
  random: VariantRandom,
  box: { left: number; right: number; top: number; bottom: number },
  rock: RockColors,
) {
  const width = box.right - box.left;
  let y = box.top;
  for (let band = 0; y < box.bottom; band++) {
    const thickness = randomBetween(random, 0.7, 1.7),
      sway = randomBetween(random, -0.35, 0.35);
    c.globalAlpha = 0.55;
    c.fillStyle = rock.bands[band % rock.bands.length];
    c.beginPath();
    c.moveTo(box.left, y);
    c.quadraticCurveTo(box.left + width * 0.5, y + sway * 2, box.right, y + 0.3);
    c.lineTo(box.right, y + thickness + 0.3);
    c.quadraticCurveTo(box.left + width * 0.5, y + thickness + sway, box.left, y + thickness);
    c.fill();
    c.globalAlpha = 1;
    const from = box.left + width * randomBetween(random, 0, 0.45),
      to = from + width * randomBetween(random, 0.25, 0.55);
    foldLine(c, [from, y + 0.1, (from + to) / 2, y + sway, to, y + 0.25], 0.17, rock.ink, 0.6);
    y += thickness;
  }
}

/** Fissures verticales de la falaise, inégales, plus serrées à droite ; une lumière longe certaines d'entre elles. */
function drawFlutes(
  c: CanvasRenderingContext2D,
  random: VariantRandom,
  box: { left: number; right: number; top: number; bottom: number },
  rock: RockColors,
) {
  const height = box.bottom - box.top;
  for (let x = box.left + 0.6; x < box.right - 0.2; x += FLUTE_GAP * randomBetween(random, 0.5, 1.5)) {
    const shaded = (x - box.left) / (box.right - box.left) > 0.55,
      start = box.top + height * (random() < 0.6 ? 0.04 : randomBetween(random, 0.2, 0.5)),
      end = Math.min(box.bottom, start + height * randomBetween(random, 0.35, 0.85)),
      bend = x + randomBetween(random, -0.35, 0.35);
    foldLine(
      c,
      [x, start, bend, (start + end) / 2, x + 0.1, end],
      randomBetween(random, 0.16, 0.34),
      rock.ink,
      shaded ? 0.75 : 0.5,
    );
    if (!shaded)
      foldLine(c, [x + 0.42, start + 0.4, bend + 0.42, (start + end) / 2, x + 0.5, end - 0.4], 0.24, rock.light, 0.8);
  }
}

/** Contour d'une butte : talus en pente, falaise presque verticale et bord supérieur ébréché. */
function butteCrest(random: VariantRandom, butte: Butte): Point[] {
  const { left, right, foot, height, talusShare, talusReach } = butte,
    talusTop = foot - height * talusShare,
    top = foot - height,
    steps = Math.max(3, Math.round((right - left) / 1.7));
  const rim = Array.from({ length: steps + 1 }, (_, i): Point => {
    const notch = i === 0 || i === steps ? 0.3 : randomBetween(random, -0.15, 0.4);
    return [left + 0.4 + ((right - left - 0.8) * i) / steps, top + notch];
  });
  return [
    [left - talusReach, foot],
    [left - talusReach * 0.45, foot - height * talusShare * 0.45],
    [left - 0.1, talusTop],
    [left + randomBetween(random, 0.05, 0.4), (talusTop + top) / 2],
    [left, top + 1.1],
    ...rim,
    [right, top + 1.2],
    [right - randomBetween(random, 0, 0.35), (talusTop + top) / 2],
    [right + 0.1, talusTop],
    [right + talusReach * 0.5, foot - height * talusShare * 0.42],
    [right + talusReach, foot],
  ];
}

/** Éboulis du talus : traits dans la pente et petites pierres. */
function drawTalus(c: CanvasRenderingContext2D, random: VariantRandom, butte: Butte, rock: RockColors) {
  const { left, right, foot, height, talusShare, talusReach } = butte,
    rise = height * talusShare,
    center = (left + right) / 2,
    halfWidth = (right - left) / 2;
  for (let along = -0.95; along < 1; along += randomBetween(random, 0.1, 0.26)) {
    const x = center + along * halfWidth,
      drop = rise * randomBetween(random, 0.35, 0.85);
    foldLine(
      c,
      [
        x,
        foot - rise + 0.1,
        x + along * talusReach * 0.3,
        foot - rise + drop * 0.5,
        x + along * talusReach * 0.7,
        foot - rise + drop,
      ],
      0.18,
      rock.ink,
      0.5,
    );
  }
  inkLine(
    c,
    [
      [left - 0.2, foot - rise],
      [center - halfWidth * 0.3, foot - rise + 0.45],
      [center + halfWidth * 0.4, foot - rise + 0.2],
      [right + 0.1, foot - rise],
    ],
    0.32,
    rock.ink,
    6,
  );
}

/** Une butte entière : masse, couches, fissures, ombre à droite, dessus éclairé, talus. */
function drawButte(c: CanvasRenderingContext2D, random: VariantRandom, butte: Butte, rock: RockColors, ground: string) {
  const { left, right, foot, height, talusShare, talusReach } = butte,
    width = right - left,
    top = foot - height,
    cliff = { left, right, top: top + 0.8, bottom: foot - height * talusShare };
  softSpot(c, [right + talusReach * 0.5, foot], width * 0.55 + talusReach, 1.5, rock.ink, 0.3);
  const shape = {
    crest: butteCrest(random, butte),
    smoothness: 1,
    footBulge: 0.6,
    contourWidth: 0.6,
    footFade: { ground, height: height * talusShare * 0.6 },
  };
  paintMass(c, shape, rock, () => {
    drawStrata(c, random, { ...cliff, left: left - 1, right: right + 1 }, rock);
    softSpot(c, [right, (cliff.top + cliff.bottom) / 2], width * 0.55, height * 0.55, rock.dark, 0.85);
    drawFlutes(c, random, cliff, rock);
    // le dessus du plateau, au soleil
    foldLine(
      c,
      [left, top + 0.9, left + width * 0.45, top + 0.35, right - width * 0.15, top + 0.8],
      0.6,
      rock.plateau,
      1,
    );
    drawTalus(c, random, butte, rock);
  });
}

/** Pierres tombées au pied d'un relief. */
function drawFallenStones(c: CanvasRenderingContext2D, spots: [number, number, number][], rock: RockColors) {
  for (const [x, y, size] of spots) {
    // prettier-ignore
    const crest: Point[] = [[x - size, y], [x - size * 0.6, y - size * 0.8], [x + size * 0.3, y - size * 0.95], [x + size, y]];
    paintMass(c, { crest, smoothness: 1, footBulge: 0.12, contourWidth: 0.32 }, rock);
  }
}

/** Arche naturelle : un mur de roche percé, dont on voit l'épaisseur côté lumière. */
function drawArch(c: CanvasRenderingContext2D, random: VariantRandom, rock: RockColors, ground: string) {
  softSpot(c, [2, 0.2], 14, 1.8, rock.ink, 0.28);
  const wall = { left: -13, right: 12.6, top: -12, bottom: 0 };
  const shape = { crest: ARCH_CREST, smoothness: 1, footBulge: 0.3, contourWidth: 0.55 };
  paintMass(c, shape, rock, () => {
    drawStrata(c, random, wall, rock);
    softSpot(c, [9.5, -5], 5, 7, rock.dark, 0.8);
    drawFlutes(c, random, { left: -10, right: -6, top: -9, bottom: 0 }, rock);
    drawFlutes(c, random, { left: 5, right: 9.4, top: -8.6, bottom: 0 }, rock);
    foldLine(c, [-8.4, -9.6, -3, -12.6, 5, -10.8], 0.55, rock.plateau);
  });
  const hole = smoothCurve(ARCH_HOLE, 6);
  c.save();
  c.beginPath();
  for (const [x, y] of hole) c.lineTo(x, y);
  c.closePath();
  c.fillStyle = rock.dark;
  c.fill();
  c.clip();
  // le jour passe à travers : le sol, décalé pour laisser voir l'épaisseur du mur à gauche et en haut
  c.fillStyle = ground;
  c.beginPath();
  for (const [x, y] of hole) c.lineTo(x + 1.1, y + (y < -1 ? 0.9 : 0.4));
  c.closePath();
  c.fill();
  softSpot(c, [2, 0.3], 5, 1.4, rock.ink, 0.25);
  c.restore();
  inkLine(c, ARCH_HOLE, 0.5, rock.ink, 6);
}

/** La rivière au fond de la gorge : berge à l'encre, eau, reflets. */
function drawGorgeRiver(c: CanvasRenderingContext2D, palette: BiomePalette) {
  const { tone, ink } = palette,
    widen = (t: number) => 0.5 + 1.9 * Math.sin(Math.PI * t ** 0.9);
  taperedStroke(c, GORGE_RIVER, (t) => widen(t) + 0.5 * Math.sin(Math.PI * t), ink, 8);
  taperedStroke(c, GORGE_RIVER, widen, tone('#5f9aa6'), 8);
  taperedStroke(c, GORGE_RIVER, (t) => widen(t) * 0.55, tone('#86bcc2'), 8);
  for (const [x, y, reach] of [
    [0.7, -1.9, 0.5],
    [-0.6, 0.2, 0.8],
    [-4, 1.3, 1.1],
    [-7.4, 1.6, 0.9],
  ])
    foldLine(c, [x - reach, y, x, y - 0.3, x + reach, y + 0.05], 0.18, tone('#e2f2ee'));
}

/** Gorge : la rivière sort entre deux falaises et coule vers l'avant ; elle passe devant les talus. */
function drawGorge(c: CanvasRenderingContext2D, random: VariantRandom, rock: RockColors, palette: BiomePalette) {
  const [farButte, ...cliffs] = GORGE_BUTTES;
  drawButte(c, random, farButte, rock, palette.ground);
  softSpot(c, [0, -3], 6, 4, rock.ink, 0.45);
  for (const cliff of cliffs) drawButte(c, random, cliff, rock, palette.ground);
  drawGorgeRiver(c, palette);
}

/** Dessine le relief de canyon `variant` (0 mesa, 1 aiguilles, 2 arche, 3 gorge), pied au milieu en (0, 0). */
export function drawCanyon(c: CanvasRenderingContext2D, variant: number, palette: BiomePalette) {
  const random = createVariantRandom(VARIANT_SEEDS[variant]),
    { tone, ink, ground } = palette;
  const rock: RockColors = {
    light: tone('#eab88a'),
    mid: tone('#cf8656'),
    dark: tone('#a45c3a'),
    ink,
    bands: [tone('#e2a878'), tone('#c47448'), tone('#edc096'), tone('#b56640')],
    plateau: tone('#f6dcb4'),
  };
  if (variant === 3) drawGorge(c, random, rock, palette);
  else if (variant === 2) drawArch(c, random, rock, ground);
  else for (const butte of variant === 0 ? MESA_BUTTES : SPIRE_BUTTES) drawButte(c, random, butte, rock, ground);
  if (variant === 3) return;
  // prettier-ignore
  drawFallenStones(c, [[-9.6, 1.2, 0.9], [-7.9, 1.6, 0.55], [6.6, 1.4, 0.75], [10.8, 0.9, 0.5]], rock);
  c.globalAlpha = 0.8;
  drawGrassTick(c, random, [-3.4, 1.9], 1.2, tone('#8c7a3c'));
  drawGrassTick(c, random, [8.4, 1.8], 1, tone('#8c7a3c'));
  c.globalAlpha = 1;
}
