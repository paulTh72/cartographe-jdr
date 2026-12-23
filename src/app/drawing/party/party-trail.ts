/**
 * party-trail
 * Le chemin parcouru par le groupe : cinq tracés, chacun avec sa marque répétée et son signe d'étape (une nuit passée).
 */
import { TAU } from '../../core/constants.js';
import { QuayCourse } from '../quays/quay-course.js';
import { drawPenDash, penStroke } from '../sea-crossings/crossing-marks.js';
import type { CrossingTones } from '../sea-crossings/crossing-tones.js';
import { fillClosedCurve, type Point, smoothCurve } from '../sea-waves/wave-brush.js';
import type { SettlementPen } from '../settlements/tools/settlement-pen.js';
import { pointsAround } from '../ships/ship-surfaces.js';
import { drawFlame } from '../wild-places/camp-props.js';
import { drawBoulder } from '../wild-places/rocks.js';
import { drawRidgeTent } from '../border-posts/pieces/camp-pieces.js';
import { SETTLEMENT_COLORS } from '../settlements/tools/settlement-colors.js';

/** Ce que partagent les étapes du dessin. */
interface TrailDrawing {
  c: CanvasRenderingContext2D;
  course: QuayCourse;
  tones: CrossingTones;
  pen: SettlementPen;
  /** Points des étapes : les marques s'arrêtent autour. */
  halts: Point[];
}

/** Un tracé : ses marques, puis le signe d'une étape posé au point donné. */
export interface TrailModel {
  name: string;
  drawMarks: (drawing: TrailDrawing) => void;
  drawHalt: (drawing: TrailDrawing, place: Point) => void;
}

/** Distance entre deux marques de chaque tracé, en unités de carte. */
const FOOTPRINT_STEP = 4.3;
const DASH = { length: 5, width: 1.5, step: 8 };
const HOOF_STEP = 6;
const STITCH = { length: 4.2, step: 6.2 };
const PEBBLE_STEP = 4.4;
/** Écart des pas de part et d'autre du tracé. */
const FOOTPRINT_SIDE = 1.5;
const HOOF_SIDE = 1.2;
/** Place laissée libre autour du signe d'une étape. */
const HALT_CLEARANCE = 5.4;
const TENT_CLEARANCE = 8;

const WOOD_AND_VEIL = {
  aquarelle: { wood: '#a98a62', darkWood: '#5a4630', veil: 'rgba(250,246,226,.6)' },
};
const TONES: Record<string, CrossingTones> = {
  aquarelle: { ...WOOD_AND_VEIL.aquarelle, ink: '#8c3427', shade: '#65221a', light: '#c0705c' },
  brigandine: {
    ink: '#262626',
    shade: '#0e0e0e',
    light: '#777',
    veil: 'rgba(255,255,255,.62)',
    wood: '#a9a9a6',
    darkWood: '#2a2a2a',
  },
  dnd_encre: {
    ink: '#2a1f16',
    shade: '#120c07',
    light: '#7a6d58',
    veil: 'rgba(252,247,230,.62)',
    wood: '#c9b88f',
    darkWood: '#241a12',
  },
  dnd_atlas: {
    ink: '#8a2338',
    shade: '#5f1425',
    light: '#c4586a',
    veil: 'rgba(255,248,214,.6)',
    wood: '#b07f4c',
    darkWood: '#4d3018',
  },
  pirate: {
    ink: '#a8322a',
    shade: '#741d17',
    light: '#cc6a58',
    veil: 'rgba(250,240,208,.6)',
    wood: '#b08d57',
    darkWood: '#4a2f18',
  },
};

/** Couleurs du chemin dans le style `styleId`. */
export const trailTones = (styleId: string): CrossingTones => TONES[styleId] ?? TONES.aquarelle;

/** Dessine dans le repère d'une marque : le tracé va vers la droite. */
function atMark({ c, course }: TrailDrawing, along: number, across: number, draw: () => void) {
  const [x, y] = course.pointAt(along, across),
    [aheadX, aheadY] = course.pointAt(along + 0.6, across);
  c.save();
  c.translate(x, y);
  c.rotate(Math.atan2(aheadY - y, aheadX - x));
  draw();
  c.restore();
}

/** Positions régulières le long du tracé. */
const placesAlong = (length: number, step: number, margin = step * 0.6): number[] => {
  const count = Math.max(1, Math.round((length - margin * 2) / step));
  return Array.from({ length: count + 1 }, (_, rank) => margin + ((length - margin * 2) * rank) / count);
};

/** Une marque posée à `along` gênerait-elle le signe d'une étape ? */
const isNearHalt = ({ course, halts }: TrailDrawing, along: number, clearance = HALT_CLEARANCE) => {
  const [x, y] = course.pointAt(along, 0);
  return halts.some(([haltX, haltY]) => Math.hypot(haltX - x, haltY - y) < clearance);
};

const SOLE: Point[] = pointsAround(
  [0, 0],
  '-0.35,-0.52 0.3,-0.72 1.1,-0.78 1.75,-0.4 1.85,0.12 1.4,0.6 0.6,0.62 -0.3,0.42 -0.35,-0.52',
);
const HEEL: Point[] = pointsAround(
  [0, 0],
  '-0.72,-0.46 -0.75,0.4 -1.3,0.46 -1.72,0.1 -1.66,-0.34 -1.2,-0.52 -0.72,-0.46',
);

function drawFootprints(drawing: TrailDrawing) {
  const { c, course, tones } = drawing;
  placesAlong(course.length, FOOTPRINT_STEP).forEach((along, rank) => {
    const side = rank % 2 ? 1 : -1,
      size = [1.15, 1.08, 1.2, 1.12][rank % 4];
    if (isNearHalt(drawing, along)) return;
    atMark(drawing, along, side * FOOTPRINT_SIDE, () => {
      c.rotate(side * [0.16, 0.1, 0.2][rank % 3]);
      c.scale(size, size * side);
      c.fillStyle = tones.veil;
      c.beginPath();
      c.ellipse(0.05, 0, 2.4, 1.25, 0, 0, TAU);
      c.fill();
      for (const part of [SOLE, HEEL]) fillClosedCurve(c, part, tones.ink);
      penStroke(
        c,
        [
          [0, 0.36],
          [0.8, 0.46],
          [1.5, 0.24],
        ],
        0.3,
        tones.shade,
      );
      penStroke(
        c,
        [
          [-1.5, 0.12],
          [-1.15, 0.3],
          [-0.85, 0.24],
        ],
        0.26,
        tones.shade,
      );
      // crans de la semelle
      for (const x of [0.25, 0.75, 1.25])
        penStroke(
          c,
          [
            [x, -0.5],
            [x + 0.1, -0.05],
            [x, 0.3],
          ],
          0.2,
          tones.light,
        );
    });
  });
}

function drawPenDashes(drawing: TrailDrawing) {
  const { c, course, tones } = drawing;
  for (const [rank, along] of placesAlong(course.length - DASH.length, DASH.step, 1).entries())
    if (!isNearHalt(drawing, along + DASH.length / 2))
      drawPenDash(c, course, tones, { along, length: DASH.length, width: DASH.width, rank });
}

function drawHoofprints(drawing: TrailDrawing) {
  const { c, course, tones } = drawing;
  placesAlong(course.length, HOOF_STEP).forEach((along, rank) => {
    if (isNearHalt(drawing, along, TENT_CLEARANCE)) return;
    const side = rank % 2 ? 1 : -1;
    atMark(drawing, along, side * HOOF_SIDE, () => {
      c.rotate(side * [0.12, -0.06, 0.18][rank % 3]);
      const shoe: Point[] = pointsAround([0, 0], '-1.35,-0.72 -0.4,-1.3 0.8,-1.15 1.4,0 0.8,1.15 -0.4,1.3 -1.35,0.72');
      c.fillStyle = tones.veil;
      c.beginPath();
      c.arc(0, 0, 2.05, 0, TAU);
      c.fill();
      penStroke(c, shoe, 0.8, tones.ink, 0.55);
      penStroke(c, shoe.slice(3), 0.35, tones.shade);
      for (const [x, y] of [
        [-0.45, -1.22],
        [0.75, -1.02],
        [1.3, 0],
        [0.75, 1.02],
      ]) {
        c.fillStyle = tones.light;
        c.beginPath();
        c.arc(x, y, 0.17, 0, TAU);
        c.fill();
      }
      penStroke(
        c,
        [
          [-0.7, 0],
          [-0.1, -0.1],
          [0.4, 0],
        ],
        0.35,
        tones.ink,
      );
    });
  });
}

/** Fil cousu dans le parchemin : un point de fil tordu, un trou à chaque bout. */
function drawStitches({ c, course, tones }: TrailDrawing) {
  placesAlong(course.length - STITCH.length, STITCH.step, 0.8).forEach((along, rank) => {
    const bend = [0.3, -0.25, 0.15][rank % 3],
      at = (share: number, across: number) =>
        course.pointAt(along + STITCH.length * share, across + bend * 4 * share * (1 - share)),
      stretch = (across: number, from = 0, to = 1): Point[] =>
        [from, (from + to) / 2, to].map((share) => at(share, across));
    for (const end of [-0.04, 1.04]) {
      const [x, y] = at(end, 0);
      c.fillStyle = tones.darkWood;
      c.beginPath();
      c.arc(x, y, 0.75, 0, TAU);
      c.fill();
    }
    penStroke(c, stretch(0.35, -0.06, 1.1), 2.1, tones.veil, 0.3);
    penStroke(c, stretch(0), 1.75, tones.shade, 0.6);
    penStroke(c, stretch(-0.1), 1.25, tones.ink, 0.6);
    for (const share of [0.15, 0.32, 0.49, 0.66, 0.83])
      penStroke(
        c,
        [at(share - 0.07, 0.6), at(share, 0), at(share + 0.07, -0.6)],
        0.3,
        share < 0.5 ? tones.light : tones.shade,
      );
  });
}

const PEBBLES = [
  '-1.3,0.2 -0.9,-0.8 0.2,-1 1.2,-0.4 1.2,0.5 0.2,0.95 -0.9,0.8',
  '-1,0.3 -0.8,-0.6 0,-0.85 0.95,-0.5 1,0.35 0.1,0.75',
  '-1.4,0.1 -0.6,-0.9 0.7,-0.8 1.3,0 0.8,0.8 -0.6,0.85',
];

function drawPebbles(drawing: TrailDrawing) {
  const { course, pen, tones, c } = drawing;
  placesAlong(course.length, PEBBLE_STEP).forEach((along, rank) => {
    if (isNearHalt(drawing, along)) return;
    const [x, y] = course.pointAt(along, [0.5, -0.5, 0.1, -0.2][rank % 4]),
      size = [1.15, 0.92, 1.05, 1.2, 0.85][rank % 5];
    c.fillStyle = 'rgba(40,28,18,.28)';
    c.beginPath();
    c.ellipse(x + 0.5, y + 0.7, 1.6 * size, 1 * size, 0, 0, TAU);
    c.fill();
    const corners = pointsAround([x, y], PEBBLES[rank % 3], size),
      stone = smoothCurve([...corners, corners[0]], 4);
    pen.fill(stone, pen.color(rank % 5 === 3 ? tones.ink : SETTLEMENT_COLORS.white));
    penStroke(c, pointsAround([x, y], '0.9,-0.2 0.7,0.45 -0.2,0.6', size), 0.6, pen.shadeColor(1));
    pen.taperedLine([...stone], 0.42, tones.shade, 0.6, 1);
    penStroke(c, pointsAround([x, y], '-0.6,-0.1 -0.3,-0.5 0.2,-0.6', size), 0.28, pen.light(0.9));
  });
}

/** Dessine un signe avec la plume des lieux, à la taille du tracé. */
function drawWithPen({ pen }: TrailDrawing, [x, y]: Point, scale: number, draw: () => void) {
  pen.drawAt(x, y, scale, draw);
}

function drawCampfireHalt(drawing: TrailDrawing, place: Point) {
  const { pen } = drawing;
  drawWithPen(drawing, place, 0.42, () => {
    for (const side of [-1, 1]) pen.post([-side * 6.4, 4.4], [side * 5.4, -0.6], 3.6, 2, SETTLEMENT_COLORS.wood);
    drawFlame(pen, 0, 2, 12.5);
    for (const [x, y] of [
      [-6.8, 4],
      [-3.4, 6.2],
      [0.8, 6.8],
      [4.6, 5.8],
      [7.4, 3.6],
    ])
      drawBoulder(pen, x, y, 2.4);
  });
}

function drawCrossHalt({ c, tones }: TrailDrawing, [x, y]: Point) {
  const strokes = ['-3.2,-3 -0.4,0.2 3.4,3', '3,-3.3 0.2,-0.2 -3.4,3.2'].map((points) => pointsAround([x, y], points));
  for (const stroke of strokes) penStroke(c, stroke, 3.6, tones.veil, 0.4);
  for (const stroke of strokes) penStroke(c, stroke, 2, tones.ink, 0.35);
  penStroke(c, pointsAround([x, y], '0.4,0.9 1.8,2.2 3,2.9'), 0.6, tones.shade);
  penStroke(c, pointsAround([x, y], '-2.6,-2.7 -1.4,-1.5 -0.6,-0.7'), 0.45, tones.light);
  penStroke(c, pointsAround([x, y], '2.4,-3 1.4,-1.9 0.6,-1'), 0.45, tones.light);
  penStroke(c, pointsAround([x, y], '-3.8,2.4 -3.2,1.9 -2.6,1.2'), 0.35, tones.ink);
}

function drawTentHalt(drawing: TrailDrawing, place: Point) {
  const { pen, tones } = drawing;
  drawWithPen(drawing, place, 0.4, () =>
    drawRidgeTent(pen, { x: -13, y: 7, width: 14, height: 16 }, tones.light, false),
  );
}

/** Épingle à tête ronde plantée dans la carte. */
function drawPinHalt({ c, tones }: TrailDrawing, [x, y]: Point) {
  penStroke(c, pointsAround([x, y], '0,0 3,-0.6 6,-1.8'), 1.4, 'rgba(40,28,18,.3)');
  penStroke(c, pointsAround([x, y], '0,0.4 0.7,-3 1.5,-6'), 1.1, tones.darkWood, 0.4);
  penStroke(c, pointsAround([x, y], '0.1,-0.4 0.65,-3 1.35,-5.6'), 0.4, '#e9e6dc', 0.4);
  const disc = (dx: number, dy: number, radius: number, color: string) => {
    c.fillStyle = color;
    c.beginPath();
    c.arc(x + 1.8 + dx, y - 7.6 + dy, radius, 0, TAU);
    c.fill();
  };
  disc(0, 0, 3.05, tones.shade);
  disc(-0.15, -0.15, 2.6, tones.ink);
  c.save();
  c.globalAlpha = 0.55;
  disc(-0.7, -0.7, 1.4, tones.light);
  c.restore();
  penStroke(c, pointsAround([x + 1.8, y - 7.6], '-1.9,0 -1.4,-1.3 -0.2,-1.95'), 0.45, tones.veil);
}

/** Cairn : pierres plates empilées de la plus large à la plus petite. */
function drawCairnHalt(drawing: TrailDrawing, place: Point) {
  const { pen } = drawing;
  drawWithPen(drawing, place, 0.42, () => {
    const pile: [number, number, number, number][] = [
      [-0.5, 6, 9.4, 5],
      [0.8, 1.6, 7.2, 4.4],
      [-0.4, -2.4, 5.4, 3.8],
      [0.5, -5.8, 3.4, 3.2],
    ];
    for (const [x, y, half, height] of pile) {
      const corners: Point[] = [
          [x - half, y - height * 0.3],
          [x - half * 0.7, y - height],
          [x + half * 0.55, y - height * 1.05],
          [x + half, y - height * 0.45],
          [x + half * 0.75, y + 0.2],
          [x - half * 0.7, y + 0.3],
        ],
        stone = smoothCurve([...corners, corners[0]], 4);
      pen.face(stone, SETTLEMENT_COLORS.stone, { shade: 0.8 });
      pen.line(stone, 1.1, 1, 1);
      pen.line(
        [
          [x - half * 0.3, y - height * 0.8],
          [x - half * 0.1, y - height * 0.45],
          [x - half * 0.25, y - height * 0.15],
        ],
        0.5,
        0.7,
      );
    }
  });
}

/** Les tracés, dans l'ordre de la planche. */
export const TRAIL_MODELS: TrailModel[] = [
  { name: 'Pas et feux de camp', drawMarks: drawFootprints, drawHalt: drawCampfireHalt },
  { name: 'Tirets et croix', drawMarks: drawPenDashes, drawHalt: drawCrossHalt },
  { name: 'Sabots et tentes', drawMarks: drawHoofprints, drawHalt: drawTentHalt },
  { name: 'Fil cousu et épingles', drawMarks: drawStitches, drawHalt: drawPinHalt },
  { name: 'Cailloux et cairns', drawMarks: drawPebbles, drawHalt: drawCairnHalt },
];

/** Dessine un chemin, puis une étape à chacun des points `halts`. */
export function drawPartyTrail(pen: SettlementPen, path: Point[], halts: Point[], model: number, styleId: string) {
  const drawing = { c: pen.context, course: new QuayCourse(path), tones: trailTones(styleId), pen, halts },
    { drawMarks, drawHalt } = TRAIL_MODELS[model];
  if (!drawing.course.length) return;
  drawMarks(drawing);
  for (const halt of halts) drawHalt(drawing, halt);
}
