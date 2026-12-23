/**
 * arches
 * Les six arches rocheuses de la carte du monde : grande arche, falaise et aiguille, double arche, arche brisée,
 * arche runique et rocher de l'éléphant. La ligne d'eau est à y = 0.
 */
import { smoothCurve } from '../sea-waves/wave-brush.js';
import type { SettlementPen } from '../settlements/tools/settlement-pen.js';
import { type Point, pointsAround, readPoints } from '../ships/ship-surfaces.js';
import { DARK_ROCK_COLOR, drawBoulder, drawCrag } from '../wild-places/rocks.js';
import { drawArchRock, drawGrassCap } from './arch-rock.js';
import { drawFlyingGull, drawPerchedGull, drawSeaShade, drawSurf } from './surf.js';

const CHALK_COLOR = '#d6ccb6';
const CARVED_STONE = '#c6bca8';
const RUNE_GLOW = '#5cc8d8';
const IVORY_COLOR = '#f0e6cd';
/** Pierres taillées de l'arche runique, et rayons de leur anneau. */
const RUNE_STONES = 11;
const RING = { centerY: -16, inner: 17, outer: 25.5 };
/** Traits de chaque rune, autour de son centre. */
const RUNES = [
  ['0,-1 0,1', '0,-0.6 0.7,0 0,0.4'],
  ['-0.5,-1 -0.5,1', '-0.5,-0.8 0.6,-0.2', '-0.5,0 0.6,0.6'],
  ['0,-1 0,1', '-0.7,-0.3 0,-1 0.7,-0.3'],
  ['-0.6,1 0,-1 0.6,1', '-0.35,0.2 0.35,0.2'],
];

/** Grande arche massive, des mouettes autour. */
export function drawGreatArch(pen: SettlementPen) {
  drawSeaShade(pen, -46, 46);
  drawArchRock(pen, {
    outline: '-41,2 -40,-9 -34,-19 -36,-31 -29,-43 -18,-50 -6,-56 7,-52 20,-51 31,-40 36,-27 34,-16 40,-7 42,2',
    openings: ['-18,2 -20,-8 -17,-20 -12,-29 -3,-34 7,-32 15,-24 18,-13 17,-5 20,2'],
    ridges: [
      '-29,-43 -26,-34 -31,-24 -27,-12 -30,-2',
      '-6,-56 -4,-50 -9,-44 -6,-38',
      '20,-51 19,-43 27,-32 25,-18 30,-5',
    ],
  });
  drawSurf(pen, -41, -18, 1);
  drawSurf(pen, 20, 42, 1);
  drawBoulder(pen, -45, 4, 3.6);
  drawBoulder(pen, 11, 4, 3.2);
  drawFlyingGull(pen, -39, -55, 5);
  drawFlyingGull(pen, 39, -52, 4);
  drawFlyingGull(pen, 46, -44, 3);
}

/** Falaise de craie coiffée d'herbe, son arc-boutant dans l'eau et une aiguille au large. */
export function drawCliffAndNeedle(pen: SettlementPen) {
  drawSeaShade(pen, -48, 46);
  drawArchRock(pen, {
    outline: '-46,2 -44,-14 -46,-28 -45,-46 -34,-50 -18,-50 -6,-46 4,-38 11,-26 14,-12 18,2',
    openings: ['-8,2 -10,-8 -7,-19 -2,-26 3,-22 6,-11 8,2'],
    ridges: ['-34,-50 -31,-36 -35,-20 -32,-4', '-18,-50 -16,-38 -21,-26 -18,-8'],
    strata: [
      '-45,-37 -40,-36 -35,-36.4',
      '-30,-34 -23,-35.4 -18,-34',
      '-12,-35 -5,-33.6 2,-34.4',
      '-45,-24 -39,-22.8 -36,-23.4',
      '-28,-24 -21,-22.6 -15,-24',
      '-44,-13 -38,-11.6 -34,-12.4',
      '-27,-10 -20,-11.4 -12,-10',
      '-42,-7 -38,-6 -35,-6.6',
    ],
    color: CHALK_COLOR,
  });
  drawGrassCap(
    pen,
    '-46,-45 -44,-50 -34,-53 -18,-53 -6,-48 2,-41 -5,-42 -10,-45 -15,-42 -21,-46 -27,-43 -33,-46 -39,-42 -46,-45',
    '-38,-48 -27,-49 -16,-48 -8,-46',
  );
  drawCrag(
    pen,
    {
      outline: '26,2 28,-11 27,-20 31,-33 34,-41 37,-31 37,-20 41,-10 43,2',
      ridges: ['34,-41 32,-28 35,-16 33,-3'],
      color: CHALK_COLOR,
    },
    0,
  );
  drawSurf(pen, -46, -8, 1);
  drawSurf(pen, 8, 18, 1);
  drawSurf(pen, 26, 43, 1);
  drawFlyingGull(pen, 17, -49, 4.4);
  drawFlyingGull(pen, 25, -56, 3.4);
}

/** Long rocher percé d'une grande et d'une petite ouverture. */
export function drawDoubleArch(pen: SettlementPen) {
  drawSeaShade(pen, -50, 50);
  drawArchRock(pen, {
    outline: '-47,2 -45,-10 -42,-22 -32,-30 -17,-32 -8,-40 5,-51 19,-54 32,-45 38,-31 40,-15 47,2',
    openings: ['-35,2 -35,-7 -30,-16 -23,-18 -17,-11 -16,2', '1,2 0,-10 3,-23 11,-34 21,-31 27,-17 28,2'],
    ridges: ['-17,-32 -13,-25 -9,-14 -11,-2', '5,-51 0,-42 -4,-32 -5,-20', '32,-45 29,-36 34,-22 33,-6'],
  });
  drawGrassCap(
    pen,
    '-1,-46 5,-54 19,-57 32,-48 34,-41 29,-44 24,-49 18,-46 12,-50 6,-45 -1,-46',
    '8,-50 17,-52 26,-48',
  );
  drawSurf(pen, -47, -35, 1);
  drawSurf(pen, -16, 1, 1);
  drawSurf(pen, 28, 47, 1);
  drawPerchedGull(pen, -30, -30, 4);
  drawBoulder(pen, 14, 4, 2.8);
}

/** Arche effondrée : deux moignons qui se penchent l'un vers l'autre, leurs blocs dans l'eau. */
export function drawBrokenArch(pen: SettlementPen) {
  drawSeaShade(pen, -47, 47);
  for (const [x, y, size] of [
    [-8, 0, 5.4],
    [5, -1, 4.2],
  ])
    drawBoulder(pen, x, y, size);
  drawCrag(
    pen,
    {
      outline:
        '-43,2 -41,-13 -36,-24 -37,-37 -28,-50 -15,-58 -4,-57 -8,-52 -3,-48 -9,-45 -8,-40 -15,-34 -19,-22 -17,-10 -15,2',
      ridges: ['-28,-50 -25,-40 -31,-27 -28,-13 -32,-2', '-15,-58 -16,-50 -21,-42 -22,-32'],
    },
    0,
  );
  drawCrag(
    pen,
    {
      outline: '16,2 18,-11 16,-22 12,-30 7,-33 12,-38 9,-43 19,-46 29,-39 35,-27 36,-13 43,2',
      ridges: ['19,-46 20,-37 26,-26 24,-14 29,-3'],
    },
    0,
  );
  drawSurf(pen, -43, -15, 1);
  drawSurf(pen, 16, 43, 1);
  drawBoulder(pen, -2, 4, 6.6);
  drawBoulder(pen, 8, 5, 3.4);
  drawBoulder(pen, -11, 5, 2.8);
  drawSurf(pen, -12, 11, 5);
  drawPerchedGull(pen, 22, -45, 4);
  drawFlyingGull(pen, 6, -61, 4);
}

/** Arche doublée d'un anneau de pierres taillées, dont les runes luisent. */
export function drawRuneArch(pen: SettlementPen) {
  drawSeaShade(pen, -46, 46);
  drawArchRock(pen, {
    outline:
      '-41,2 -40,-11 -35,-20 -37,-33 -29,-41 -24,-52 -11,-55 -3,-62 8,-56 21,-54 27,-43 35,-34 34,-20 39,-10 42,2',
    openings: [archOutline(RING.outer)],
    ridges: ['-29,-41 -30,-30 -34,-20 -32,-5', '-3,-62 -2,-54 -6,-47', '27,-43 26,-34 30,-22 29,-6'],
    color: DARK_ROCK_COLOR,
  });
  for (let i = 0; i < RUNE_STONES; i++) drawRuneStone(pen, i);
  for (const side of [-1, 1]) drawRunePillar(pen, side);
  drawGrassCap(pen, '-30,-41 -25,-54 -12,-57 -7,-53 -13,-51 -17,-46 -23,-48 -30,-41', '-22,-49 -15,-53');
  drawSurf(pen, -41, -17, 1);
  drawSurf(pen, 17, 42, 1);
  drawFlyingGull(pen, 38, -53, 4.4);
}

/** Demi-cercle posé sur deux jambes droites, du pied gauche au pied droit. */
function archOutline(radius: number): Point[] {
  const arc = Array.from({ length: 15 }, (_, i) => ringPoint(i / 14, radius));
  return [[-radius, 2], ...arc, [radius, 2]];
}

/** Point de l'anneau, de la gauche (0) à la droite (1). */
function ringPoint(share: number, radius: number): Point {
  const angle = Math.PI * (1 + share);
  return [Math.cos(angle) * radius, RING.centerY + Math.sin(angle) * radius];
}

/** Une pierre de l'anneau, taillée en coin, et sa rune. */
function drawRuneStone(pen: SettlementPen, rank: number) {
  const from = rank / RUNE_STONES,
    to = (rank + 1) / RUNE_STONES,
    middle = (from + to) / 2;
  pen.outlinedFace(
    [
      ringPoint(from, RING.inner),
      ringPoint(from, RING.outer),
      ringPoint(middle, RING.outer + 0.5),
      ringPoint(to, RING.outer),
      ringPoint(to, RING.inner),
      ringPoint(middle, RING.inner),
    ],
    CARVED_STONE,
    1,
    { dark: middle > 0.6 ? 0.25 : 0, shade: 0.5 },
  );
  drawRune(pen, ringPoint(middle, (RING.inner + RING.outer) / 2), rank);
}

/** Jambe de l'anneau, faite de deux pierres dressées. */
function drawRunePillar(pen: SettlementPen, side: number) {
  const inner = RING.inner * side,
    outer = RING.outer * side;
  for (const [i, [bottom, top]] of [
    [2, -7],
    [-7, RING.centerY],
  ].entries()) {
    pen.outlinedFace(
      [
        [Math.min(inner, outer), bottom],
        [Math.min(inner, outer), top],
        [Math.max(inner, outer), top],
        [Math.max(inner, outer), bottom],
      ],
      CARVED_STONE,
      1,
      { dark: side > 0 ? 0.25 : 0, shade: 0.5 },
    );
    if (i) drawRune(pen, [(inner + outer) / 2, (bottom + top) / 2], side + 2);
  }
}

/** Une rune gravée : halo, creux sombre et fond qui luit. */
function drawRune(pen: SettlementPen, center: Point, rank: number) {
  const glow = pen.color(RUNE_GLOW);
  pen.context.save();
  pen.context.globalAlpha = 0.28;
  pen.dot(center, 3.6, glow);
  pen.context.restore();
  for (const stroke of RUNES[rank % RUNES.length]) {
    const points = pointsAround(center, stroke, 2.3);
    pen.taperedLine(points, 1.7, pen.ink(0.9), 0.8, 1);
    pen.taperedLine(points, 0.85, glow, 0.8, 1);
  }
}

/** Rocher usé en forme d'éléphant qui boit dans la mer. */
export function drawElephantRock(pen: SettlementPen) {
  drawSeaShade(pen, -46, 50);
  drawArchRock(pen, {
    outline: '-39,2 -41,-10 -42,-22 -39,-34 -32,-44 -20,-50 -8,-48 0,-44 13,-49 28,-46 39,-36 43,-20 46,2',
    openings: ['-29,2 -31,-9 -31,-18 -27,-23 -21,-20 -17,-12 -16,2', '7,2 7,-7 12,-14 19,-13 23,-6 24,2'],
    ridges: ['28,-46 27,-35 34,-22 32,-7', '0,-44 2,-34 -1,-22 1,-6'],
  });
  drawElephantHead(pen);
  drawGrassCap(pen, '1,-46 13,-52 28,-49 38,-39 32,-41 27,-43 22,-40 16,-45 10,-42 1,-46', '12,-46 21,-46 29,-43');
  drawSurf(pen, -39, -29, 1);
  drawSurf(pen, -16, 7, 1);
  drawSurf(pen, 24, 46, 1);
  drawFlyingGull(pen, -8, -60, 4.4);
}

/** Oreille, œil, défense et plis de la trompe de l'éléphant de pierre. */
function drawElephantHead(pen: SettlementPen) {
  const ear = smoothCurve(readPoints('-17,-46 -8,-45 -2,-38 -3,-27 -8,-19 -13,-22 -17,-29 -20,-37 -17,-46'), 3);
  pen.face(ear, DARK_ROCK_COLOR, { shade: 0.9 });
  pen.line(ear, 1.3, 1, 1);
  for (const fold of ['-14,-42 -10,-36 -9,-27', '-8,-42 -5,-36 -6,-29']) pen.line(fold, 0.7, 0.75, 4);
  const tusk = smoothCurve(readPoints('-25,-26 -27,-18 -34,-13 -38,-14 -33,-17 -30,-21 -29,-27 -25,-26'), 4);
  pen.face(tusk, IVORY_COLOR, { shade: 0.6 });
  pen.line(tusk, 0.95, 1, 1);
  pen.fill(smoothCurve(readPoints('-30,-36 -27.5,-38 -25,-36 -27.5,-34.6 -30,-36'), 4), pen.ink(0.92));
  pen.line('-32,-38 -28,-40.5 -23,-38', 1.1, 1, 4);
  for (const level of [-31, -26, -20, -14, -8]) pen.line(pointsAround([-41, level], '0,0 3,1.4 6.5,0.6'), 0.75, 0.8, 4);
}
