/**
 * survey-lines
 * Les tracés du cartographe sur les terres inconnues : des lignes de visée et un cercle au compas, dans un carré qui
 * se répète sans couture, et la limite des terres connues, en tirets à la plume.
 */
import { TAU } from '../../core/constants.js';
import { valueNoise } from '../../core/utils/math.util.js';
import { type Point, taperedStroke } from '../sea-waves/wave-brush.js';
import { type PaperColor, type WornPaperTones, paperRgba } from '../worn-paper/worn-paper-tones.js';
import type { DepthAt } from './parchment-edges.js';
import { createMemoryCanvas } from '../../core/utils/canvas.util.js';

/** Côté du carré, en unités de carte. */
export const SURVEY_TILE_SIZE = 420;
/** Points de visée d'où partent les lignes, et celui qu'entoure le cercle. */
const SIGHT_POINTS: Point[] = [
  [130, 140],
  [310, 300],
];
const CIRCLE_CENTER = SIGHT_POINTS[0];
/** Lignes qui partent d'un point de visée, leur longueur, et de combien elles penchent pour ne pas être droites. */
const LINES_PER_POINT = 16;
const LINE_LENGTH = 330;
const LINE_TILT = 0.06;
/** Rayon du cercle au compas, de son double, et nombre de graduations. */
const CIRCLE_RADIUS = 46;
const OUTER_CIRCLE_RADIUS = 49;
const GRADUATION_COUNT = 72;
/** La plume saute là où ce bruit est bas : une ligne n'est jamais continue. */
const PEN_LIFT = 0.16;
const SEED_LINES = 83;

const tiles = new Map<string, HTMLCanvasElement>();

/** Brun de l'encre passée. */
const fadedInk = ({ ink, stain }: WornPaperTones) =>
  ink.map((channel, i) => Math.round(channel + (stain[i] - channel) * 0.45)) as PaperColor;

/** Une ligne de visée depuis (0, 0), interrompue quand la plume se lève. */
function drawSightLine(c: CanvasRenderingContext2D, angle: number, seedX: number, width: number, color: string) {
  let stretch: Point[] = [];
  const flush = () => {
    if (stretch.length > 2) taperedStroke(c, stretch, (t) => width * (0.35 + 0.65 * Math.sin(Math.PI * t)), color, 3);
    stretch = [];
  };
  for (let along = 6.5; along < LINE_LENGTH; along += 12) {
    const place = seedX + angle * 40;
    if (valueNoise(along / 24, place, SEED_LINES) < PEN_LIFT) {
      flush();
      continue;
    }
    const drift = (valueNoise(along / 30, place, SEED_LINES + 1) - 0.5) * 0.9;
    stretch.push([
      Math.cos(angle) * along - Math.sin(angle) * drift,
      Math.sin(angle) * along + Math.cos(angle) * drift,
    ]);
  }
  flush();
}

/** L'étoile à quatre branches d'un point de visée, dans son petit cercle. */
function drawSightPoint(c: CanvasRenderingContext2D, ink: PaperColor) {
  for (let i = 0; i < 4; i++) {
    const angle = (i * TAU) / 4 + LINE_TILT,
      corner = (turn: number) => [Math.cos(angle + turn) * 1.3, Math.sin(angle + turn) * 1.3] as const;
    c.fillStyle = paperRgba(ink, i % 2 ? 0.8 : 0.55);
    c.beginPath();
    c.moveTo(Math.cos(angle) * 5, Math.sin(angle) * 5);
    c.lineTo(...corner(0.7));
    c.lineTo(...corner(-0.7));
    c.fill();
  }
  drawCompassArc(c, 6, 0.45, ink);
}

/** Un cercle au compas, en six arcs dont l'encre s'amincit aux bouts. */
function drawCompassArc(c: CanvasRenderingContext2D, radius: number, width: number, ink: PaperColor) {
  for (let part = 0; part < 6; part++) {
    const arc = Array.from({ length: 9 }, (_, i): Point => {
      const angle = (part * TAU) / 6 + 0.05 + (i / 8) * 0.98;
      return [Math.cos(angle) * radius, Math.sin(angle) * radius];
    });
    taperedStroke(c, arc, (t) => width * (0.4 + 0.6 * Math.sin(Math.PI * t)), paperRgba(ink, 0.6), 4);
  }
}

/** Le double cercle gradué autour d'un point de visée. */
function drawGraduatedCircle(c: CanvasRenderingContext2D, ink: PaperColor) {
  drawCompassArc(c, CIRCLE_RADIUS, 0.42, ink);
  drawCompassArc(c, OUTER_CIRCLE_RADIUS, 0.24, ink);
  for (let i = 0; i < GRADUATION_COUNT; i++) {
    const angle = (i * TAU) / GRADUATION_COUNT,
      isLong = i % 6 === 0,
      end = OUTER_CIRCLE_RADIUS + (isLong ? 3.4 : 1.6),
      mark: Point[] = [
        [Math.cos(angle) * OUTER_CIRCLE_RADIUS, Math.sin(angle) * OUTER_CIRCLE_RADIUS],
        [Math.cos(angle) * end, Math.sin(angle) * end],
      ];
    taperedStroke(c, mark, (t) => (isLong ? 0.4 : 0.24) * (1 - t * 0.6), paperRgba(ink, 0.6), 2);
  }
}

/** Le carré de lignes de visée, sur fond transparent, avec `scale` pixels par unité de carte. */
export function surveyLinesTile(tones: WornPaperTones, scale: number): HTMLCanvasElement {
  const ink = fadedInk(tones),
    key = ink.join() + '|' + scale,
    known = tiles.get(key);
  if (known) return known;
  const tile = createMemoryCanvas();
  tile.width = tile.height = Math.round(SURVEY_TILE_SIZE * scale);
  const c = tile.getContext('2d')!;
  c.scale(tile.width / SURVEY_TILE_SIZE, tile.width / SURVEY_TILE_SIZE);
  // chaque point est recopié dans les carrés voisins : ses lignes continuent d'un carré à l'autre
  for (const [x, y] of SIGHT_POINTS)
    for (const shiftX of [-SURVEY_TILE_SIZE, 0, SURVEY_TILE_SIZE])
      for (const shiftY of [-SURVEY_TILE_SIZE, 0, SURVEY_TILE_SIZE]) {
        c.save();
        c.translate(x + shiftX, y + shiftY);
        for (let i = 0; i < LINES_PER_POINT; i++) {
          const isMain = i % 4 === 0;
          drawSightLine(
            c,
            (i * TAU) / LINES_PER_POINT + LINE_TILT,
            x,
            isMain ? 0.42 : 0.28,
            paperRgba(ink, isMain ? 0.46 : 0.3),
          );
        }
        drawSightPoint(c, ink);
        if (x === CIRCLE_CENTER[0]) drawGraduatedCircle(c, ink);
        c.restore();
      }
  tiles.set(key, tile);
  return tile;
}

/** Longueur d'un tiret de la limite et du blanc qui le suit, en unités de carte, et largeur du tiret en son milieu. */
const DASH_LENGTH = 7;
const DASH_GAP = 5;
const DASH_WIDTH = 1.25;
/** Un tiret sur ce nombre porte une petite barbe, tournée vers l'inconnu. */
const DASHES_PER_BARB = 4;
const BARB_LENGTH = 5;

/** Ajoute à `outline` un trait en forme de fuseau, large de `width` en son milieu. */
function addSpindle(outline: Path2D, start: Point, end: Point, width: number) {
  const length = Math.hypot(end[0] - start[0], end[1] - start[1]) || 1,
    normalX = (-(end[1] - start[1]) / length) * width,
    normalY = ((end[0] - start[0]) / length) * width,
    middleX = (start[0] + end[0]) / 2,
    middleY = (start[1] + end[1]) / 2;
  outline.moveTo(...start);
  outline.quadraticCurveTo(middleX + normalX, middleY + normalY, ...end);
  outline.quadraticCurveTo(middleX - normalX, middleY - normalY, ...start);
}

/** Points de `line` tous les `spacing`, en suivant la ligne. */
function pointsEvery(line: Point[], spacing: number): Point[] {
  const points: Point[] = [];
  let untilNext = 0;
  for (let i = 1; i < line.length; i++) {
    const [startX, startY] = line[i - 1],
      [endX, endY] = line[i],
      length = Math.hypot(endX - startX, endY - startY);
    let along = untilNext;
    for (; along < length; along += spacing)
      points.push([startX + ((endX - startX) * along) / length, startY + ((endY - startY) * along) / length]);
    untilNext = along - length;
  }
  return points;
}

/** La limite des terres connues le long de `contours`, prête à remplir d'encre. */
export function knownLandsLimit(contours: Point[][], depthAt: DepthAt): Path2D {
  const outline = new Path2D();
  for (const contour of contours) {
    const points = pointsEvery([...contour, contour[0]], 1);
    for (let start = 0, dash = 0; start + DASH_LENGTH < points.length; start += DASH_LENGTH + DASH_GAP, dash++) {
      const middle = points[start + Math.floor(DASH_LENGTH / 2)],
        end = points[start + DASH_LENGTH];
      addSpindle(outline, points[start], end, DASH_WIDTH);
      if (dash % DASHES_PER_BARB) continue;
      const slopeX = depthAt(middle[0] + 3, middle[1]) - depthAt(middle[0] - 3, middle[1]),
        slopeY = depthAt(middle[0], middle[1] + 3) - depthAt(middle[0], middle[1] - 3),
        slope = Math.hypot(slopeX, slopeY) || 1,
        tip: Point = [middle[0] + (slopeX / slope) * BARB_LENGTH, middle[1] + (slopeY / slope) * BARB_LENGTH];
      addSpindle(outline, middle, tip, 0.5);
    }
  }
  return outline;
}

/** Couleur d'encre de la limite. */
export const limitInk = ({ ink }: WornPaperTones) => paperRgba(ink, 0.8);
