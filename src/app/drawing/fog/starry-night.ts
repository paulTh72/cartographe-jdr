/**
 * starry-night
 * « Nuit étoilée » : un ciel sombre aux nappes fondues, une voie lactée, des étoiles de toutes tailles, les cercles
 * de la sphère céleste et des constellations dessinées une fois pour toutes.
 */
import { TAU } from '../../core/constants.js';
import { createVariantRandom, randomBetween } from '../grass/grass-brush.js';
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
} from './fog-tile.js';
import { blendTones, type FogTones } from './fog-tones.js';

/** Poussière d'étoiles, et étoiles à branches semées au hasard. */
const DUST_COUNT = 4800;
const STAR_COUNT = 130;
/** Demi-largeur de la voie lactée, et de combien elle ondule. */
const MILKY_WAY_WIDTH = 95;
const MILKY_WAY_SWAY = 90;
/** Cercles de la sphère céleste : rayon et opacité ; ils ont le même centre. */
const CELESTIAL_CIRCLES = [
  [118, 0.3],
  [122, 0.16],
  [208, 0.22],
];
const CELESTIAL_CENTER = { x: 440, y: 150 };
const SEED = 86;

/** Une constellation : ses étoiles, et les paires d'étoiles reliées. */
interface Constellation {
  stars: Point[];
  links: [number, number][];
}

/** Les constellations, dans un carré d'environ 60 unités. */
const CONSTELLATIONS: Record<string, Constellation> = {
  dragon: {
    stars: [
      [0, 20],
      [8, 12],
      [16, 14],
      [22, 22],
      [32, 24],
      [42, 17],
      [50, 8],
      [60, 10],
      [66, 4],
      [58, 2],
      [34, 36],
      [20, 33],
    ],
    links: [
      [0, 1],
      [1, 2],
      [2, 3],
      [3, 4],
      [4, 5],
      [5, 6],
      [6, 7],
      [7, 8],
      [6, 9],
      [4, 10],
      [3, 11],
    ],
  },
  sword: {
    stars: [
      [0, 44],
      [8, 36],
      [14, 30],
      [6, 26],
      [20, 38],
      [28, 16],
      [40, 2],
    ],
    links: [
      [0, 1],
      [1, 2],
      [2, 3],
      [2, 4],
      [2, 5],
      [5, 6],
    ],
  },
  crown: {
    stars: [
      [0, 22],
      [2, 4],
      [12, 13],
      [21, 0],
      [30, 12],
      [41, 3],
      [42, 21],
      [21, 25],
    ],
    links: [
      [0, 1],
      [1, 2],
      [2, 3],
      [3, 4],
      [4, 5],
      [5, 6],
      [6, 7],
      [7, 0],
    ],
  },
  ship: {
    stars: [
      [0, 30],
      [10, 42],
      [34, 42],
      [46, 28],
      [22, 30],
      [22, 0],
      [40, 20],
      [8, 20],
    ],
    links: [
      [0, 1],
      [1, 2],
      [2, 3],
      [3, 0],
      [4, 5],
      [5, 6],
      [6, 4],
      [5, 7],
      [7, 4],
    ],
  },
};

/** Où sont les constellations dans le carré, et leur taille. */
const SKY: [keyof typeof CONSTELLATIONS, number, number, number][] = [
  ['dragon', 24, 30, 1.15],
  ['crown', 206, 34, 1.1],
  ['sword', 352, 22, 1.15],
  ['ship', 70, 176, 1.15],
  ['dragon', 262, 224, 1.2],
  ['crown', 414, 138, 1.05],
  ['sword', 196, 136, 1.1],
  ['ship', 408, 252, 1.05],
  ['dragon', 536, 74, 1.1],
  ['ship', 556, 300, 1.05],
  ['crown', 84, 344, 1.1],
  ['sword', 238, 372, 1.1],
  ['dragon', 420, 400, 1.15],
];

/** Une étoile à huit branches inégales dans son halo. */
function drawStar(
  c: CanvasRenderingContext2D,
  x: number,
  y: number,
  size: number,
  color: PaperColor,
  halo: PaperColor,
) {
  const glow = c.createRadialGradient(x, y, 0, x, y, size * 3.4);
  glow.addColorStop(0, paperRgba(halo, 0.5));
  glow.addColorStop(1, paperRgba(halo, 0));
  c.fillStyle = glow;
  c.fillRect(x - size * 4, y - size * 4, size * 8, size * 8);
  c.fillStyle = paperRgba(color, 1);
  c.beginPath();
  for (let i = 0; i < 16; i++) {
    const angle = (i * Math.PI) / 8 - Math.PI / 2,
      reach = size * (i % 4 === 0 ? 1.55 : i % 2 === 0 ? 0.78 : 0.3);
    c.lineTo(x + Math.cos(angle) * reach, y + Math.sin(angle) * reach);
  }
  c.fill();
}

/** De 0 (loin) à 1 (au milieu) dans la voie lactée, qui traverse le carré en ondulant. */
function milkyWayAt(x: number, y: number): number {
  const middle =
      FOG_TILE_HEIGHT * 0.45 +
      Math.sin((x / FOG_TILE_WIDTH) * TAU) * MILKY_WAY_SWAY +
      (tileNoise(x, y, 10, 8, 81) - 0.5) * 90,
    direct = Math.abs(y - middle);
  return 1 - smoothStep(0, MILKY_WAY_WIDTH, Math.min(direct, FOG_TILE_HEIGHT - direct));
}

/** Le ciel : des nappes sombres et moins sombres, plus claires dans la voie lactée. */
function paintSky(c: CanvasRenderingContext2D, tones: FogTones) {
  paintFogGround(c, (x, y) => {
    const cloud = twistedNoise(x, y, 12, 11, 83, 100),
      light = 0.18 + (cloud - 0.45) * 1.1 + milkyWayAt(x, y) * (0.3 + (cloud - 0.4) * 1.2);
    return light < 0.5
      ? blendTones(tones.dark, tones.shade, smoothStep(0, 0.5, light))
      : blendTones(tones.shade, tones.middle, smoothStep(0.5, 1, light));
  });
}

/** Poussière d'étoiles, plus dense dans la voie lactée, puis étoiles à branches. */
function drawScatteredStars(c: CanvasRenderingContext2D, tones: FogTones) {
  const random = createVariantRandom(SEED);
  for (let i = 0; i < DUST_COUNT; i++) {
    const x = random() * FOG_TILE_WIDTH,
      y = random() * FOG_TILE_HEIGHT;
    if (random() > 0.28 + milkyWayAt(x, y) * 0.72) continue;
    c.fillStyle = paperRgba(tones.light, randomBetween(random, 0.25, 0.85));
    c.beginPath();
    c.arc(x, y, 0.16 + random() ** 5 * 0.62, 0, TAU);
    c.fill();
  }
  const stars = Array.from({ length: STAR_COUNT }, (_, i) => ({
    x: random() * FOG_TILE_WIDTH,
    y: random() * FOG_TILE_HEIGHT,
    size: 0.8 + random() ** 3 * 1.5,
    seed: i,
  }));
  for (const { x, y, size, seed } of withWrappedCopies(stars, 4))
    drawStar(c, x, y, size, blendTones(tones.light, tones.middle, (seed % 5) * 0.05), tones.middle);
}

/** Les cercles de la sphère céleste, en longs tirets à peine posés. */
function drawCelestialCircles(c: CanvasRenderingContext2D, tones: FogTones) {
  for (const [radius, alpha] of CELESTIAL_CIRCLES)
    for (const { x, y } of withWrappedCopies([{ ...CELESTIAL_CENTER, size: radius, seed: 0 }], 1))
      for (let dash = 0; dash < 20; dash++) {
        const arc = Array.from({ length: 7 }, (_, i): Point => {
          const angle = ((dash + (i / 6) * 0.86) * TAU) / 20;
          return [x + Math.cos(angle) * radius, y + Math.sin(angle) * radius];
        });
        taperedStroke(c, arc, (t) => 0.5 * Math.sin(Math.PI * t), paperRgba(tones.light, alpha), 4);
      }
}

/** Une constellation : un trait fin entre ses étoiles, qui s'arrête avant de les toucher, puis ses étoiles. */
function drawConstellation(
  c: CanvasRenderingContext2D,
  constellation: Constellation,
  place: FogMotif,
  tones: FogTones,
) {
  const stars = constellation.stars.map(([x, y]): Point => [place.x + x * place.size, place.y + y * place.size]);
  for (const [from, to] of constellation.links) {
    const [startX, startY] = stars[from],
      [endX, endY] = stars[to],
      gap = 3.2 / Math.hypot(endX - startX, endY - startY);
    if (gap > 0.45) continue;
    const at = (share: number, bend = 0): Point => [
      startX + (endX - startX) * share + bend,
      startY + (endY - startY) * share,
    ];
    taperedStroke(
      c,
      [at(gap), at(0.5, 0.35), at(1 - gap)],
      (t) => 0.3 + 0.45 * Math.sin(Math.PI * t),
      paperRgba(tones.light, 0.62),
      4,
    );
  }
  stars.forEach(([x, y], i) => drawStar(c, x, y, i % 3 ? 1.35 : 2.1, tones.light, tones.middle));
}

/** Peint la nuit étoilée sur tout le carré. */
export function paintStarryNight(c: CanvasRenderingContext2D, tones: FogTones) {
  paintSky(c, tones);
  drawScatteredStars(c, tones);
  drawCelestialCircles(c, tones);
  for (const [name, x, y, size] of SKY)
    for (const place of withWrappedCopies([{ x, y, size, seed: 0 }], 70))
      drawConstellation(c, CONSTELLATIONS[name], place, tones);
}
