/**
 * dirt-footpath
 * La sente d'un plan de ville : un petit chemin de terre battue, plus étroit que la ruelle, qui relie les maisons
 * à l'écart des rues. Deux passes, pour que deux sentes se rejoignent sans couture :
 * 1. les dessous : l'herbe usée autour, puis le contour effilé, interrompu par endroits ;
 * 2. les dessus : la terre, l'ombre d'un côté, le milieu tassé, les cailloux et les touffes d'herbe du bord.
 */
import { activeMapStyle, pathColor } from '../../core/render-style.js';
import type { MapPath } from '../../models/map.model.js';
import { type Point, taperedStroke } from '../sea-waves/wave-brush.js';
import { isOnCanvas } from '../streets/street-tiles.js';
import { drawEdgeTufts, scatterPebbles } from './footpath-details.js';
import { createFootpathRandom, type FootpathPen, pointBeside, sampleFootpath } from './footpath-line.js';

/** Demi-largeur de la terre, et de l'herbe usée autour, pour une épaisseur 1. */
const DIRT_HALF_WIDTH = 2.25;
const WORN_GRASS_HALF_WIDTH = 3.7;
/** Débord d'une sente autour de ses points, herbes du bord comprises, pour une épaisseur 1. */
const LARGEST_REACH = 16;
/** De combien les bords s'écartent d'une ligne régulière. */
const DIRT_UNEVENNESS = 0.75;
const WORN_GRASS_UNEVENNESS = 1.3;
/** Une sente s'amincit à ses deux bouts, jusqu'à cette part de sa largeur. */
const END_WIDTH_SHARE = 0.55;
/** Épaisseur du contour, dont la terre recouvre la moitié ; plus appuyé du côté à l'ombre. */
const OUTLINE_WIDTH = 1;
const SHADED_OUTLINE_FACTOR = 1.35;
const LIT_OUTLINE_FACTOR = 0.75;
/** Chance que le contour s'interrompe après un trait. */
const OUTLINE_GAP_CHANCE = 0.45;

const DIRT = '#cdb185';
/** Terre des styles à l'encre, un peu plus foncée pour se détacher du parchemin. */
const DIRT_UNDER_INK = '#c9b284';
const DIRT_SHADE = '#a5874f';
const DIRT_LIGHT = '#e2cca1';
const WORN_GRASS = '#a88d5f';
const OUTLINE = '#7d6643';
/** Contour des styles à l'encre : brun, moins dur que l'encre des rues. */
const INK_OUTLINE = '#4a3826';

/** Les deux bords d'une bande irrégulière. */
interface RibbonEdges {
  left: Point[];
  right: Point[];
}

/** Dessine une sente ; `pass` 0 pour ses dessous, 1 pour ses dessus, rien pour les deux. */
export function drawDirtFootpath(c: CanvasRenderingContext2D, path: MapPath, pass?: number) {
  if (pass !== undefined && pass > 1) return;
  if (!isFootpathVisible(c, path)) return;
  // un tracé à peine commencé, dont les points sont confondus, n'a encore rien à dessiner
  if (startPen(c, path).samples.length < 2) return;
  c.save();
  c.setLineDash([]);
  if (pass !== 1) drawUnderside(startPen(c, path));
  if (pass !== 0) drawSurface(startPen(c, path));
  c.restore();
}

/** Une partie de la sente peut-elle tomber dans le canevas ? */
function isFootpathVisible(c: CanvasRenderingContext2D, { pts: points, w: width }: MapPath): boolean {
  const reach = LARGEST_REACH * Math.max(1, width || 1),
    columns = points.map(([x]) => x),
    rows = points.map(([, y]) => y),
    bounds = {
      left: Math.min(...columns) - reach,
      top: Math.min(...rows) - reach,
      right: Math.max(...columns) + reach,
      bottom: Math.max(...rows) + reach,
    };
  return isOnCanvas(bounds, c.getTransform(), c.canvas);
}

/** Le même tirage au début de chaque passe : les deux dessinent les mêmes bords. */
function startPen(c: CanvasRenderingContext2D, path: MapPath): FootpathPen {
  const [x, y] = path.pts[0];
  return { c, width: path.w || 1, samples: sampleFootpath(path.pts), random: createFootpathRandom(x, y) };
}

/** Les bords d'une bande irrégulière le long de la sente. */
function traceEdges(pen: FootpathPen, halfWidth: number, unevenness: number): RibbonEdges {
  const { samples, random, width } = pen,
    leftDrift = driftAlong(samples.length, random),
    rightDrift = driftAlong(samples.length, random),
    endShare = (i: number) => Math.min(1, END_WIDTH_SHARE + Math.min(i, samples.length - 1 - i) * 0.25),
    distanceAt = (drift: number[], i: number) => (halfWidth + drift[i] * unevenness) * endShare(i) * width;
  return {
    left: samples.map((sample, i) => pointBeside(sample, -distanceAt(leftDrift, i))),
    right: samples.map((sample, i) => pointBeside(sample, distanceAt(rightDrift, i))),
  };
}

/** Une suite d'écarts qui varient en douceur, autour de zéro. */
function driftAlong(count: number, random: () => number): number[] {
  let drift = 0;
  return Array.from({ length: count }, () => (drift = drift * 0.75 + (random() - 0.5) * 0.65));
}

/** Remplit la bande entre ses deux bords, aux coins arrondis. */
function fillRibbon(c: CanvasRenderingContext2D, { left, right }: RibbonEdges, color: string) {
  const outline = [...left, ...right.slice().reverse()],
    middleAfter = (i: number): Point => {
      const [x, y] = outline[i],
        [nextX, nextY] = outline[(i + 1) % outline.length];
      return [(x + nextX) / 2, (y + nextY) / 2];
    };
  c.fillStyle = color;
  c.beginPath();
  c.moveTo(...middleAfter(0));
  for (let i = 1; i <= outline.length; i++) {
    const corner = i % outline.length;
    c.quadraticCurveTo(...outline[corner], ...middleAfter(corner));
  }
  c.fill();
}

/** L'herbe usée autour de la sente, puis son contour. */
function drawUnderside(pen: FootpathPen) {
  const { c } = pen,
    edges = traceEdges(pen, DIRT_HALF_WIDTH, DIRT_UNEVENNESS);
  c.globalAlpha = 0.22;
  fillRibbon(c, traceEdges(pen, WORN_GRASS_HALF_WIDTH, WORN_GRASS_UNEVENNESS), pathColor(WORN_GRASS));
  c.globalAlpha = 0.85;
  drawBrokenOutline(pen, edges.left, -1);
  drawBrokenOutline(pen, edges.right, 1);
}

/** Le contour d'un bord (`side` −1 à gauche, 1 à droite) : des traits effilés, avec des trous. */
function drawBrokenOutline(pen: FootpathPen, edge: Point[], side: number) {
  const { c, random, samples, width } = pen,
    color = activeMapStyle.current.icon === 'ink' ? INK_OUTLINE : pathColor(OUTLINE);
  let start = 0;
  while (start < edge.length - 4) {
    const length = 5 + Math.floor(random() * 9),
      stroke = edge.slice(start, start + length);
    if (stroke.length < 4) return;
    const { normalX, normalY } = samples[Math.min(start + 2, samples.length - 1)],
      isShaded = side * (normalX + normalY) > 0,
      thickness =
        OUTLINE_WIDTH * width * (isShaded ? SHADED_OUTLINE_FACTOR : LIT_OUTLINE_FACTOR) * (0.75 + random() * 0.5);
    taperedStroke(c, stroke, (t) => thickness * Math.sin(Math.PI * Math.min(0.97, Math.max(0.06, t))), color, 3);
    start += length - 1 + (random() < OUTLINE_GAP_CHANCE ? 2 + Math.floor(random() * 2) : 0);
  }
}

/** La terre battue et ses détails. */
function drawSurface(pen: FootpathPen) {
  const { c } = pen,
    edges = traceEdges(pen, DIRT_HALF_WIDTH, DIRT_UNEVENNESS);
  fillRibbon(c, edges, pathColor(activeMapStyle.current.icon === 'ink' ? DIRT_UNDER_INK : DIRT));
  shadeOneSide(pen);
  lightenTroddenMiddle(pen);
  scatterPebbles(pen);
  drawEdgeTufts(pen);
}

/** Une ombre douce du côté droit ou du dessous, qui se perd par endroits. */
function shadeOneSide({ c, random, samples, width }: FootpathPen) {
  c.globalAlpha = 0.45;
  for (let i = 0; i < samples.length - 8; i += 7) {
    const { normalX, normalY } = samples[i + 3],
      distance = (normalX + normalY > 0 ? 1 : -1) * (1.45 + random() * 0.3) * width,
      stroke = samples.slice(i, i + 8 + Math.floor(random() * 3)).map((sample) => pointBeside(sample, distance));
    taperedStroke(c, stroke, (t) => 1.2 * width * Math.sin(Math.PI * t), pathColor(DIRT_SHADE), 3);
  }
  c.globalAlpha = 1;
}

/** Des touches claires au milieu, là où l'on marche. */
function lightenTroddenMiddle({ c, random, samples, width }: FootpathPen) {
  c.globalAlpha = 0.6;
  for (let i = 1; i < samples.length - 8; i += 6 + Math.floor(random() * 4)) {
    const distance = (random() - 0.6) * 1.1 * width,
      stroke = samples.slice(i, i + 6 + Math.floor(random() * 3)).map((sample) => pointBeside(sample, distance));
    taperedStroke(c, stroke, (t) => 0.95 * width * Math.sin(Math.PI * t), pathColor(DIRT_LIGHT), 3);
  }
  c.globalAlpha = 1;
}
