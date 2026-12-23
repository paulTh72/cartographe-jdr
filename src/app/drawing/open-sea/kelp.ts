/**
 * kelp
 * Les quatre varechs : laminaires en rubans, varech géant à flotteurs, radeau d'algues et rocher couvert de goémon.
 */
import { smoothCurve } from '../sea-waves/wave-brush.js';
import { drawSeaShade, drawSurf } from '../seamarks/surf.js';
import type { SettlementPen } from '../settlements/tools/settlement-pen.js';
import { type Point, pointBetween, type PointList, pointsAround, readPoints } from '../ships/ship-surfaces.js';
import { cssColor, rgbOf } from '../ships/ship-tones.js';
import { DARK_ROCK_COLOR, drawBoulder, drawCrag } from '../wild-places/rocks.js';

const OLIVE = '#8a8a3c';
const DARK_OLIVE = '#66703a';
const AMBER = '#b08a3e';
const FLOAT_COLOR = '#cbb35e';
const URCHIN_COLOR = '#6d4a6b';
const STARFISH_COLOR = '#d0724a';
/** Avance de l'ondulation d'un point du ruban au suivant, en radians. */
const RIPPLE_PACE = 0.8;
/** Points le long d'un ruban d'algue, et ondulation de ses bords en part de sa largeur. */
const RIBBON_STEPS = 10;
const RIBBON_RIPPLE = 0.2;

/** Fond d'algues deviné sous la surface. */
function drawWeedShadow(pen: SettlementPen, radiusX: number, radiusY: number, y = 0) {
  const { context } = pen,
    weed = context.createRadialGradient(0, 0, 0, 0, 0, radiusX),
    dark = rgbOf(pen.color(DARK_OLIVE));
  weed.addColorStop(0, cssColor(dark, 0.6));
  weed.addColorStop(0.6, cssColor(dark, 0.38));
  weed.addColorStop(1, cssColor(dark, 0));
  context.save();
  context.translate(0, y);
  context.scale(1, radiusY / radiusX);
  context.fillStyle = weed;
  context.fillRect(-radiusX, -radiusX, radiusX * 2, radiusX * 2);
  context.restore();
}

/** Ruban d'algue de son pied à sa pointe : bords ondulés, nervure, plis et reflet mouillé. */
function drawRibbon(pen: SettlementPen, points: PointList, width: number, color: string) {
  const spine = smoothCurve(readPoints(points), RIBBON_STEPS),
    last = spine.length - 1,
    phase = pen.random(0, 6),
    edge = (side: number) =>
      spine.map(([x, y], i): Point => {
        const [beforeX, beforeY] = spine[Math.max(0, i - 1)],
          [afterX, afterY] = spine[Math.min(last, i + 1)],
          length = Math.hypot(afterX - beforeX, afterY - beforeY) || 1,
          share = i / last,
          swell = Math.sin(Math.PI * Math.min(1, share * 0.86 + 0.1)) ** 0.7,
          half =
            (width / 2) *
            swell *
            (1 + Math.min(1, width / 6) * RIBBON_RIPPLE * Math.sin(i * RIPPLE_PACE + phase + side));
        return [x - ((afterY - beforeY) / length) * half * side, y + ((afterX - beforeX) / length) * half * side];
      }),
    left = edge(-1),
    right = edge(1),
    blade = [...left, ...[...right].reverse()];
  pen.fill(blade, pen.color(color));
  pen.fill([...spine, ...[...right].reverse()], pen.shadeColor(0.75));
  for (let i = 3; i < last - 1; i += 4)
    pen.segment(spine[i], pointBetween(spine[i + 1], (i % 2 ? left : right)[i + 1], 0.75), 0.4, 0.65);
  pen.taperedLine(
    left.slice(3, last - 3).map((point, i) => pointBetween(point, spine[i + 3], 0.4)),
    width * 0.13,
    pen.light(0.55),
    0.1,
    1,
  );
  pen.line(spine, 0.6, 0.85, 1);
  pen.line(left, 0.8, 1, 1);
  pen.line(right, 1, 1, 1);
}

/** Bouquet de laminaires, leurs longs rubans couchés par le courant. */
export function drawRibbonKelp(pen: SettlementPen) {
  drawWeedShadow(pen, 56, 27, -8);
  const ribbons: [string, number, string][] = [
    ['-26,2 -20,-12 -6,-23 12,-29 30,-27', 6, DARK_OLIVE],
    ['-26,3 -30,-10 -24,-22 -12,-31 2,-33', 5.4, DARK_OLIVE],
    ['-12,6 -4,-6 12,-14 28,-14 46,-21', 6.6, DARK_OLIVE],
    ['-26,3 -14,-7 0,-14 16,-20 38,-18', 6.4, OLIVE],
    ['-28,4 -38,-4 -40,-15 -33,-25', 5, OLIVE],
    ['-12,6 4,-1 18,-5 34,-3 48,-8', 6.6, AMBER],
    ['-27,5 -18,-2 -6,-5 8,-9 20,-8', 6, AMBER],
    ['-13,8 2,8 16,3 28,7 41,5', 6, OLIVE],
    ['-28,5 -36,4 -45,-3 -47,-10', 4.6, AMBER],
  ];
  for (const [points, width, color] of ribbons) drawRibbon(pen, points, width, color);
  drawHoldfast(pen, -27, 5);
  drawHoldfast(pen, -12, 8);
}

/** Crampons qui tiennent un bouquet au rocher. */
function drawHoldfast(pen: SettlementPen, x: number, y: number) {
  drawBoulder(pen, x, y + 1.5, 4.2, DARK_ROCK_COLOR);
  for (const root of ['0,-4 -2.4,-3 -3.4,-0.4', '0,-4 -0.8,-2.4 -0.4,0.6', '0.4,-4 1.8,-2.8 2.4,-0.2']) {
    pen.taperedLine(pointsAround([x, y + 1], root), 1.7, pen.style.ink, 0.5);
    pen.taperedLine(pointsAround([x, y + 1], root), 0.9, pen.color(AMBER), 0.5);
  }
}

/** Forêt de varech géant : tiges dressées vers la surface, lames et flotteurs de chaque côté. */
export function drawGiantKelp(pen: SettlementPen) {
  drawWeedShadow(pen, 54, 34, -16);
  const stems: [string, string][] = [
    ['-25,8 -29,-8 -23,-24 -27,-40 -18,-50 -6,-51', DARK_OLIVE],
    ['27,8 24,-6 30,-22 26,-37 34,-47 46,-47', DARK_OLIVE],
    ['-9,11 -4,-6 -10,-21 -3,-37 6,-45 19,-45', OLIVE],
    ['12,12 9,-3 15,-16 11,-30 20,-38 31,-36', AMBER],
    ['-37,9 -41,-4 -37,-16 -42,-27 -35,-35 -24,-34', AMBER],
  ];
  for (const [points, color] of stems) drawKelpStem(pen, points, color);
}

/** Une tige de varech géant : ses longues lames, en alternance, sont toutes couchées par le même courant. */
function drawKelpStem(pen: SettlementPen, points: string, color: string) {
  const stem = smoothCurve(readPoints(points), 5),
    last = stem.length - 1,
    joints = Array.from({ length: Math.floor(last / 3) }, (_, i) => stem[2 + i * 3]);
  joints.forEach((joint, i) => {
    const length = pen.random(12, 17) * (1 - (0.35 * i) / joints.length),
      blade = pointsAround(
        joint,
        i % 2 ? '0,0 0.3,-0.22 0.66,-0.26 1.05,-0.5' : '0,0 -0.3,-0.05 -0.6,-0.32 -0.78,-0.8',
        length,
      );
    drawRibbon(pen, blade, 3.6, i % 3 ? color : DARK_OLIVE);
  });
  pen.taperedLine(stem, 2.3, pen.style.ink, 0.6, 1);
  pen.taperedLine(stem, 1.2, pen.color(color), 0.6, 1);
  joints.forEach(([x, y], i) => drawFloat(pen, [x + (i % 2 ? 1.5 : -1.2), y - 0.6], 1.45));
  drawRibbon(pen, pointsAround(stem[last], '0,0 5,-0.6 9,1 14,0'), 3.8, color);
}

/** Flotteur rond, plein d'air, avec son reflet. */
function drawFloat(pen: SettlementPen, center: Point, radius: number) {
  pen.dot([center[0] + 0.12, center[1] + 0.16], radius + 0.42 * pen.inkWidth);
  pen.dot(center, radius, pen.color(FLOAT_COLOR));
  pen.dot([center[0] + radius * 0.25, center[1] + radius * 0.3], radius * 0.66, pen.shadeColor(0.5));
  pen.dot([center[0] - radius * 0.32, center[1] - radius * 0.34], radius * 0.32, pen.light(0.9));
}

/** Radeau d'algues à la dérive : brins emmêlés, couchés sur l'eau, un crabe dessus. */
export function drawWeedRaft(pen: SettlementPen) {
  drawSeaShade(pen, -46, 48);
  drawWeedShadow(pen, 54, 24, -3);
  const rows = [
    '-30,-14 -8,-17 12,-16',
    '-40,-7 -19,-9 3,-10 22,-9',
    '-46,1 -26,0 -5,-2 16,-2 34,-3',
    '-37,8 -16,7 5,6 25,5',
    '-22,14 -1,13',
  ];
  rows.forEach((row, rank) => {
    readPoints(row).forEach((foot, i) => {
      const isMirrored = (rank + i) % 2 > 0;
      drawFrond(
        pen,
        isMirrored ? [foot[0] + 21, foot[1]] : foot,
        isMirrored,
        [OLIVE, AMBER, DARK_OLIVE][(rank + i * 2) % 3],
      );
    });
  });
  drawCrab(pen, 3, -7, 6.4);
}

/** Brin de sargasse couché : tige courbe, feuilles étroites de chaque côté et flotteurs. */
function drawFrond(pen: SettlementPen, [x, y]: Point, isMirrored: boolean, color: string) {
  const side = isMirrored ? -1 : 1,
    bend = pen.random(-3, 3),
    stem = smoothCurve(
      [
        [x, y],
        [x + side * 8, y + bend],
        [x + side * 16, y - bend * 0.4],
        [x + side * 25, y + pen.random(-2.4, 2.4)],
      ],
      5,
    );
  for (let i = 1; i < stem.length; i++) {
    const up = i % 2 ? -1 : 1,
      reach = pen.random(5.4, 8) * (1 - (0.45 * i) / stem.length),
      leaf = smoothCurve(
        pointsAround(stem[i], [
          [0, 0],
          [side * reach * 0.35, up * reach * 0.42],
          [side * reach * 1.05, up * reach * 0.6],
          [side * reach * 0.62, up * reach * 0.2],
          [0, 0],
        ]),
        4,
      );
    pen.fill(leaf, pen.color(color));
    if (up > 0) pen.fill(leaf, pen.shadeColor(0.6));
    pen.line(leaf, 0.5, 1, 1);
  }
  pen.taperedLine(stem, 1.5, pen.style.ink, 0.4, 1);
  pen.taperedLine(stem, 0.7, pen.color(color), 0.4, 1);
  for (const place of [3, 7, 11])
    drawFloat(pen, [stem[place][0], stem[place][1] - pen.random(-1, 1.4)], pen.random(1, 1.5));
}

/** Petit crabe vu de face, en (x, y). */
function drawCrab(pen: SettlementPen, x: number, y: number, size: number) {
  const at = (points: string, side = 1) =>
    readPoints(points).map(([dx, dy]): Point => [x + dx * size * side, y + dy * size]);
  for (const side of [-1, 1]) {
    for (const leg of ['0.6,0 1.2,-0.3 1.6,0.3', '0.5,0.2 1.1,0.1 1.4,0.7', '0.4,0.3 0.8,0.5 0.95,1']) {
      pen.taperedLine(at(leg, side), 2, pen.style.ink, 0.6, 1);
      pen.taperedLine(at(leg, side), 1.1, pen.color(STARFISH_COLOR), 0.6, 1);
    }
    pen.line(at('0.6,-0.3 1.1,-0.7 0.9,-1.1', side), 1.4, 1, 1);
    pen.outlinedFace(at('0.6,-0.95 0.5,-1.6 0.88,-1.35 1.3,-1.75 1.34,-1.1 0.98,-0.8', side), STARFISH_COLOR, 0.7);
    pen.line(at('0.2,-0.4 0.24,-0.7', side), 0.7, 1, 1);
    pen.dot(at('0.24,-0.76', side)[0], size * 0.1);
  }
  const shell = smoothCurve(
    at('-0.85,-0.1 -0.6,-0.48 0,-0.6 0.6,-0.48 0.85,-0.1 0.5,0.38 0,0.48 -0.5,0.38 -0.85,-0.1'),
    4,
  );
  pen.face(shell, STARFISH_COLOR, { shade: 0.8 });
  pen.line(shell, 0.95, 1, 1);
  pen.line(at('-0.4,0 -0.1,0.1 0.1,0 0.4,0.08'), 0.5, 0.8, 3);
}

/** Rocher à fleur d'eau, chevelu de goémon, avec ses oursins et son étoile de mer. */
export function drawWeedyRock(pen: SettlementPen) {
  drawSeaShade(pen, -46, 46);
  drawWeedShadow(pen, 54, 17, 3);
  for (const [points, color] of [
    ['-30,4 -40,2 -46,7 -52,5', DARK_OLIVE],
    ['30,3 40,3 45,8 53,6', DARK_OLIVE],
  ])
    drawRibbon(pen, points, 4.4, color);
  drawCrag(
    pen,
    {
      outline: '-36,4 -33,-6 -25,-13 -19,-24 -8,-30 2,-27 9,-32 19,-26 24,-15 31,-9 36,4',
      ridges: ['-8,-30 -6,-20 -11,-10 -8,-1', '9,-32 11,-21 17,-11 15,-1'],
      color: DARK_ROCK_COLOR,
    },
    0,
  );
  const strands: [string, number, string][] = [
    ['-21,-19 -29,-12 -30,-4 -37,1', 4.6, DARK_OLIVE],
    ['22,-19 29,-12 30,-5 37,1', 4.6, DARK_OLIVE],
    ['-18,-23 -25,-13 -23,-5 -27,1', 4.8, OLIVE],
    ['19,-25 24,-14 23,-6 27,1', 4.8, OLIVE],
    ['-9,-29 -12,-19 -8,-11 -11,-4', 4.8, DARK_OLIVE],
    ['13,-30 15,-19 12,-11 16,-3', 4.8, DARK_OLIVE],
    ['-14,-26 -20,-17 -16,-9 -20,-1', 5, AMBER],
    ['17,-27 20,-17 18,-9 21,0', 4.8, AMBER],
    ['8,-31 9,-22 5,-15 8,-9', 4.6, OLIVE],
    ['-4,-29 -5,-21 -1,-15 -4,-10', 4.6, AMBER],
    ['2,-28 3,-20 0,-15 3,-11', 4.4, DARK_OLIVE],
  ];
  for (const [points, width, color] of strands) drawRibbon(pen, points, width, color);
  for (const [x, y, radius] of readSizedPoints(
    '-26,-10,1.6 -17,-14,1.8 -9,-12,1.5 -3,-18,1.6 7,-19,1.7 14,-13,1.6 20,-12,1.7 29,-10,1.5',
  ))
    drawFloat(pen, [x, y], radius);
  drawUrchin(pen, 10, -1.6, 3.4);
  drawStarfish(pen, -4, -3.4, 4.8);
  drawSurf(pen, -36, 37, 3);
}

/** Lit des triplets « x,y,taille ». */
function readSizedPoints(written: string): number[][] {
  return written.split(' ').map((triplet) => triplet.split(',').map(Number));
}

/** Oursin hérissé. */
function drawUrchin(pen: SettlementPen, x: number, y: number, radius: number) {
  for (let i = 0; i < 17; i++) {
    const angle = (i / 17) * Math.PI * 2 + pen.random(-0.1, 0.1),
      reach = radius * pen.random(1.25, 1.65);
    pen.segment([x, y], [x + Math.cos(angle) * reach, y + Math.sin(angle) * reach], 0.7);
  }
  pen.dot([x, y], radius * 0.86);
  pen.dot([x, y], radius * 0.7, pen.color(URCHIN_COLOR));
  pen.dot([x - radius * 0.22, y - radius * 0.24], radius * 0.28, pen.light(0.4));
}

/** Étoile de mer aux bras un peu tordus. */
function drawStarfish(pen: SettlementPen, x: number, y: number, size: number) {
  const star = Array.from({ length: 10 }, (_, i): Point => {
    const angle = -Math.PI / 2 + (i / 10) * Math.PI * 2 + 0.2,
      reach = size * (i % 2 ? 0.42 : 1 + 0.08 * Math.sin(i * 2));
    return [x + Math.cos(angle) * reach, y + Math.sin(angle) * reach * 0.9];
  });
  pen.outlinedFace(star, STARFISH_COLOR, 0.95, { shade: 0.6 });
  star.forEach((tip, i) => {
    if (i % 2 === 0)
      for (const share of [0.3, 0.6]) pen.dot(pointBetween([x, y], tip, share), size * 0.055, pen.light(0.9));
  });
}
