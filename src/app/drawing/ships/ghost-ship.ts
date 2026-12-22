/**
 * ghost-ship
 * Le vaisseau fantôme : un galion en ruine, penché, au grand mât brisé, aux voiles en lambeaux et à la coque
 * éventrée d'où sort une lueur, dans la brume.
 * Ordre du dessin : eau, gréement en ruine, lueur et membrures, corps du navire, algues, écume, brume.
 */
import { drawGalleonBody, GALLEON_HULL, type GalleonColors } from './galleon-body.js';
import { drawGunPorts } from './hull-parts.js';
import { paintSurface } from './paint-surface.js';
import { drawCrowsNest, drawMast, drawShrouds } from './rigging.js';
import { drawLateenSail, drawSailStack, lateenCorners } from './sails.js';
import type { ShipPen } from './ship-pen.js';
import { hullSurface, type Point, pointsAround, readPoints, type Surface } from './ship-surfaces.js';
import { drawFoam, drawMist, drawWaterUnderShip } from './ship-water.js';

const RAGGED_CLOTH = '#b4c4b6';
const DEAD_WOOD = '#66736a';
const COLORS: GalleonColors = {
  castle: '#6c7d74',
  wood: '#54655e',
  dark: '#33403c',
  trim: '#8b9a86',
  stripe: '#46534e',
  light: '#a6f0c0',
};
/** Brèches de la coque, en (u, v) : la grande au milieu, une petite vers l'avant. */
const LARGE_BREACH =
  '0.32,0.34 0.355,0.2 0.36,0.1 0.42,0.14 0.455,0.07 0.5,0.15 0.55,0.1 0.565,0.24 0.61,0.34 0.585,0.52 ' +
  '0.61,0.68 0.55,0.74 0.53,0.86 0.47,0.76 0.42,0.88 0.385,0.72 0.34,0.66 0.36,0.5';
const SMALL_BREACH = '0.7,0.4 0.73,0.33 0.77,0.4 0.76,0.54 0.72,0.58';
/** Membrures visibles dans la grande brèche. */
const RIBS = [0.37, 0.41, 0.45, 0.49, 0.53, 0.57];
/** Pas d'algues entre ces deux places de la coque : elles cacheraient la grande brèche. */
const BREACH_SPAN = { from: 0.3, to: 0.63 };
/** Bas de la voile d'artimon, presque tout arrachée. */
const MIZZEN_TATTERS = '1,0.9 0.93,0.6 0.86,0.86 0.78,0.42 0.7,0.74 0.62,0.5 0.52,0.9 0.42,0.45 0.3,0.8 0.18,0.5 0,0.9';
/** Le navire penche vers l'arrière ; ce qui passe sous la flottaison ne se voit pas. */
const WRECK_POSE = { x: 1.5, y: 1, scale: 0.94, angle: -0.055 };
const VISIBLE_ABOVE_WATER = { left: -90, top: -120, width: 180, height: 120.8 };
/** Nappes de brume sur l'eau : x, y, rayon, opacité. */
const WATER_MIST = [
  [-34, 1, 20, 0.7],
  [-8, 3, 26, 0.75],
  [22, 1, 22, 0.7],
  [44, 3, 14, 0.55],
  [-52, 3, 13, 0.5],
  [6, -4, 22, 0.4],
];
const MIST_FLATNESS = 0.22;

/** Dessine le vaisseau fantôme. */
export function drawGhostShip(pen: ShipPen) {
  const { context } = pen,
    { left, top, width, height } = VISIBLE_ABOVE_WATER;
  pen.sparColor = DEAD_WOOD;
  drawWaterUnderShip(pen, -42, 40);
  context.save();
  context.beginPath();
  context.rect(left, top, width, height);
  context.clip();
  context.translate(WRECK_POSE.x, WRECK_POSE.y);
  context.scale(WRECK_POSE.scale, WRECK_POSE.scale);
  context.rotate(WRECK_POSE.angle);
  drawWreck(pen);
  context.restore();
  drawFoam(pen, -38, 36, 0.4);
  for (const [x, y, radius, alpha] of WATER_MIST) drawMist(pen, [x, y], radius, alpha, MIST_FLATNESS);
}

function drawWreck(pen: ShipPen) {
  const isColored = isPaintedInColor(pen),
    lanternGlow = isColored ? 0.6 : 0.25;
  pen.pole([36, -20], [62, -37], 1.8, 0.8);
  pen.rope([21, -80], [61, -36.4]);
  pen.rope([21, -52], [40, -24], 1.5);
  drawMizzenAndForemast(pen);
  drawBrokenMainmast(pen);
  drawHoldThroughBreaches(pen, isColored);
  const hull = drawGalleonBody(pen, COLORS, {
    hull: [LARGE_BREACH, SMALL_BREACH],
    castle: [tornHole(0.9, 0.5, 0.09, 1)],
  });
  drawGunPorts(pen, hull, [0.24, 0.64, 0.82], 0.125, COLORS.dark, false);
  const loosePlank: Surface = (u, v) => {
    const [x, y] = hull(0.33 + 0.19 * u, 0.4 + 0.2 * u);
    return [x, y + 1.5 * v];
  };
  paintSurface(pen, loosePlank, COLORS.wood, { outline: 0.7 });
  drawSeaweed(pen, hull, isColored ? pen.color('#3f6652') : pen.style.ink);
  drawMist(pen, [-53, -46], 9, lanternGlow);
  drawMist(pen, [-46, -48], 9, lanternGlow);
}

function isPaintedInColor({ style }: ShipPen): boolean {
  return style.mode === 'wash' || style.mode === 'paint';
}

/** Bas d'une voile déchirée en longues bandes inégales ; `depth` est la part de la voile arrachée. */
function tatteredEdge(stripCount: number, depth: number, variant: number): Point[] {
  const edge: Point[] = [[1, 0.98]];
  for (let i = 1; i < stripCount; i++) {
    const u = 1 - i / stripCount,
      unevenness = Math.abs(Math.sin(i * 12.9 + variant * 7.7));
    edge.push(i % 2 ? [u + 0.012, 1 - depth * (0.45 + 0.55 * unevenness)] : [u, 1 - 0.34 * depth * unevenness]);
  }
  return [...edge, [0, 0.94]];
}

/** Déchirure en étoile irrégulière autour de (u, v). */
function tornHole(u: number, v: number, radius: number, turn: number): Point[] {
  return Array.from({ length: 10 }, (_, i): Point => {
    const angle = i * 0.628 + turn,
      reach = radius * (i % 2 ? 0.62 : 1);
    return [u + Math.cos(angle) * reach * 0.55, v + Math.sin(angle) * reach * 1.5];
  });
}

/** Artimon à la voile en loques, et misaine aux vergues de travers. */
function drawMizzenAndForemast(pen: ShipPen) {
  drawMast(pen, -30, -26, -70, 2);
  drawShrouds(pen, [-30, -56], [-37, -26], -25, 5);
  drawLateenSail(pen, lateenCorners('-15,-34 -46,-73 -46,-46'), RAGGED_CLOTH, {
    belly: 2.6,
    lowerEdge: MIZZEN_TATTERS,
  });
  drawMast(pen, 21, -10, -88, 2.3);
  drawShrouds(pen, [21, -54], [13, 16, 26], -10, 7);
  drawSailStack(
    pen,
    21.4,
    [
      [-74, 8],
      [-53, 11.6],
      [-25, 14],
    ],
    RAGGED_CLOTH,
    (level) => ({
      tilt: level ? 2.6 : -1.4,
      lowerEdge: tatteredEdge(level ? 17 : 13, 0.6, level + 1),
      holes: [tornHole(0.34, 0.24, 0.11, level), tornHole(0.74, 0.2, 0.08, 2)],
    }),
  );
  drawCrowsNest(pen, [21, -53.6], 2.8);
}

/** Grand mât brisé : sa tête pend dans les cordages avec un lambeau de hunier, la basse voile tient encore. */
function drawBrokenMainmast(pen: ShipPen) {
  pen.pole([-6, -12], [-6, -70], 2.9, 2.2);
  pen.shape('-7.2,-69 -7,-73.6 -6.2,-70.8 -5.6,-76 -5.2,-71.4 -4.6,-73.4 -4.8,-69', DEAD_WOOD, { steps: 1 });
  drawShrouds(pen, [-6, -60], [-18, -15, 5, 8], -10, 9);
  pen.pole([-5, -67], [-34, -91], 1.9, 0.9);
  pen.rope([-33, -90], [-24, -40], 3);
  pen.rope([-26, -84], [-12, -58], 5);
  const rag = '-32,-89 -24,-83 -14,-75 -15,-68 -17.4,-73 -19,-64 -21.4,-74 -23.6,-68 -25.4,-78 -28,-72 -29,-82';
  pen.shape(rag, RAGGED_CLOTH, { steps: 1 });
  pen.inkLine('-24,-82 -24.4,-76 -23.6,-71', 0.35, 0.6, 4);
  pen.inkLine('-18,-77 -18.6,-71 -19,-66', 0.35, 0.6, 4);
  drawSailStack(
    pen,
    -5.4,
    [
      [-59, 14],
      [-25.5, 17],
    ],
    RAGGED_CLOTH,
    () => ({
      tilt: -1.6,
      lowerEdge: tatteredEdge(21, 0.62, 3),
      holes: [tornHole(0.26, 0.22, 0.11, 1), tornHole(0.62, 0.28, 0.15, 2), tornHole(0.84, 0.16, 0.07, 0)],
    }),
  );
  drawCrowsNest(pen, [-6, -60], 3.4);
}

/** Ce qu'on voit par les brèches : la cale noire, sa lueur et les membrures à nu. */
function drawHoldThroughBreaches(pen: ShipPen, isColored: boolean) {
  const hull = hullSurface(GALLEON_HULL);
  for (const breach of [LARGE_BREACH, SMALL_BREACH]) {
    const opening = readPoints(breach).map(([u, v]) => hull(u, v));
    pen.shape(opening, '#18211f', { steps: 1, outline: 0 });
  }
  drawMist(pen, hull(0.465, 0.5), 11, isColored ? 0.8 : 0.4, 0.7);
  for (const u of RIBS) {
    const rib = [hull(u, 0.02), hull(u - 0.008, 0.5), hull(u + 0.004, 0.92)];
    pen.taperedLine(rib, 1.8, pen.style.ink, 0.8);
    pen.taperedLine(rib, 0.9, pen.color(COLORS.trim), 0.8);
  }
}

/** Algues qui pendent des préceintes, puis de la poulaine. */
function drawSeaweed(pen: ShipPen, hull: Surface, color: string) {
  for (let i = 0; i < 17; i++) {
    const u = 0.04 + 0.057 * i + 0.03 * pen.nextFixed(),
      root = hull(u, i % 3 ? 0.27 : 0.52);
    if (u > BREACH_SPAN.from && u < BREACH_SPAN.to) continue;
    const length = 3.5 + 6 * pen.nextFixed(),
      strandCount = i % 2 ? 2 : 1;
    for (let strand = 0; strand < strandCount; strand++) {
      const reach = length * (1 - 0.45 * strand),
        wave = `0,0 0.45,${reach * 0.35} -0.35,${reach * 0.7} 0.1,${reach}`;
      pen.taperedLine(pointsAround([root[0] + strand, root[1]], wave), 0.8, color, 0.3, 4);
    }
  }
  for (let i = 0; i < 5; i++) {
    const length = 3 + 3 * pen.nextFixed(),
      root: Point = [44 + 3 * i, -13.6 - 1.7 * i - i * i * 0.18];
    pen.taperedLine(pointsAround(root, `0,0 0.5,${length / 2} 0,${length}`), 0.7, color, 0.1, 4);
  }
}
