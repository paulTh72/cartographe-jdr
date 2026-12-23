/**
 * icebergs
 * Les quatre icebergs : grand pic, table de glace, arche et épave prise dans la glace. Chacun laisse deviner sous l'eau
 * sa partie immergée. La ligne d'eau est à y = 0.
 */
import { smoothCurve } from '../sea-waves/wave-brush.js';
import { drawFlyingGull, drawSeaShade, drawSurf } from '../seamarks/surf.js';
import type { SettlementPen } from '../settlements/tools/settlement-pen.js';
import { boundsOf } from '../ships/ship-pen.js';
import { type Point, pointsAround, readPoints } from '../ships/ship-surfaces.js';
import { drawCracks, drawCrag, drawRidgeLine, drawRidgePlanes, footOf, roughen } from '../wild-places/rocks.js';
import {
  DEEP_ICE_COLOR,
  drawFloe,
  drawIceBlock,
  drawIceCrack,
  drawSnowCap,
  drawSunkenMass,
  floeOutline,
  ICE_COLOR,
} from './ice-shapes.js';

const WRECK_WOOD = '#8a6545';
const WRECK_DARK_WOOD = '#64452f';
const WRECK_SAIL = '#e6dabd';

/** Grand iceberg en pics, deux crevasses bleues dans ses flancs. */
export function drawPeakIceberg(pen: SettlementPen) {
  drawSeaShade(pen, -46, 48);
  drawSunkenMass(
    pen,
    '-40,0 -45,5 -36,12 -29,14 -20,22 -8,21 2,26 14,20 24,18 33,11 44,7 42,0',
    ['-24,0 -28,8 -22,18', '-4,0 -7,10 -2,22', '20,0 16,9 20,17'],
    26,
  );
  drawCrag(
    pen,
    {
      outline:
        '-40,2 -37,-9 -30,-15 -27,-29 -20,-33 -14,-50 -8,-62 -3,-53 3,-47 8,-37 14,-34 19,-43 25,-33 28,-19 35,-14 42,2',
      ridges: ['-8,-62 -6,-48 -12,-35 -7,-20 -10,-4', '19,-43 17,-33 22,-20 19,-5', '-27,-29 -25,-19 -29,-8'],
      color: ICE_COLOR,
    },
    0,
  );
  drawSnowCap(pen, '-20,-33 -14,-50 -8,-62 -6,-51 -8.5,-44 -10,-47 -12,-39 -14.5,-41 -17,-32');
  drawSnowCap(pen, '14,-34 19,-43 18,-35 17,-30 15.6,-32');
  drawSnowCap(pen, '-37,-9 -30,-15 -27,-29 -26.4,-20 -28.6,-13 -31,-14.6 -34,-7');
  for (const crevasse of ['2,-40 -1,-29 3,-19 1,-9', '28,-15 31,-9 29,-3']) drawCrevasse(pen, crevasse);
  drawSurf(pen, -40, 42, 1);
  drawFloe(pen, floeOutline(pen, [48, 7], 6, 2.4), { thickness: 1.8 });
  drawFlyingGull(pen, -30, -50, 4.4);
  drawFlyingGull(pen, 34, -52, 3.6);
}

/** Crevasse où la glace est d'un bleu profond. */
function drawCrevasse(pen: SettlementPen, points: string) {
  const spine = readPoints(points),
    edge = spine.map(([x, y], i): Point => [x + 3.4 * Math.sin((Math.PI * (i + 0.4)) / spine.length), y + 0.6]),
    opening = [...spine, ...edge.reverse()];
  pen.fill(opening, pen.color(DEEP_ICE_COLOR));
  pen.fill(opening, pen.shadeColor(1));
  pen.line(spine, 1.05, 1, 2);
  pen.line(edge, 0.6, 0.8, 2);
}

/** Immense table de glace aux falaises cannelées, une grotte bleue à sa base. */
export function drawTableIceberg(pen: SettlementPen) {
  drawSeaShade(pen, -52, 54);
  drawSunkenMass(
    pen,
    '-46,0 -48,6 -40,13 -24,16 -10,21 8,20 24,17 40,13 50,6 48,0',
    ['-28,0 -30,8 -25,15', '2,0 -1,9 3,19', '30,0 27,8 30,14'],
    21,
  );
  const rim = roughen(pen, readPoints('-47,-24 -38,-22 -31,-25 -20,-21 -9,-23.5 3,-20 15,-23 27,-21 38,-25 49,-27')),
    foot = footOf(pen, readPoints('-46,2 49,0'));
  drawTableCliff(pen, rim, foot);
  drawTableTop(pen, rim);
  drawBlueCave(pen);
  drawSurf(pen, -46, 49, 1);
  drawIceBlock(pen, -51, 5, 4);
  drawIceBlock(pen, -42, 8, 2.6);
}

/** Falaise de la table : cannelures, strates bleues et pans d'arête. */
function drawTableCliff(pen: SettlementPen, rim: Point[], foot: Point[]) {
  const sides = ['-47,-24 -45.4,-17 -47.6,-10 -46,2', '49,-27 47,-18 49.6,-9 49,0'].map((side) =>
      roughen(pen, readPoints(side)),
    ),
    cliff = [...rim, ...sides[1].slice(1, -1), ...foot, ...[...sides[0]].reverse().slice(1, -1)],
    { left, right } = boundsOf(cliff),
    ridges = ['-31,-25 -29,-16 -32,-5', '-9,-23.5 -7,-14 -10,-3', '27,-21 29,-13 26,-3'].map(readPoints);
  pen.face(cliff, ICE_COLOR, {
    shadeStart: 0.4,
    shade: 0.75,
    drawTexture: () => {
      for (const ridge of ridges) drawRidgePlanes(pen, ridge);
      for (const level of [-15, -9]) drawStratum(pen, level, left, right);
      for (let x = left + 2; x < right; x += pen.random(1.6, 4.2)) {
        const top = pen.random(-20, -14);
        pen.line(
          pointsAround(
            [x, top],
            [
              [0, 0],
              [0.5, 4],
              [0, pen.random(6, 13)],
            ],
          ),
          pen.random(0.4, 0.8),
          0.6,
          3,
        );
      }
      drawCracks(pen, cliff);
    },
  });
  for (const ridge of ridges) drawRidgeLine(pen, ridge);
  pen.line(sides[0], 1.4, 1, 1);
  pen.line(sides[1], 1.5, 1, 1);
}

/** Lit de glace plus bleu, qui ondule et s'interrompt. */
function drawStratum(pen: SettlementPen, level: number, left: number, right: number) {
  for (let x = left; x < right - 8; ) {
    const length = pen.random(9, 22);
    pen.taperedLine(
      [
        [x, level + pen.random(-0.8, 0.8)],
        [x + length / 2, level + pen.random(-0.8, 0.8)],
        [x + length, level + pen.random(-0.8, 0.8)],
      ],
      1.8,
      pen.color(DEEP_ICE_COLOR),
      0.1,
    );
    x += length + pen.random(0, 5);
  }
}

/** Dessus plat et enneigé de la table, fendu d'une longue crevasse. */
function drawTableTop(pen: SettlementPen, rim: Point[]) {
  const back = roughen(pen, readPoints('49,-27 43,-34 30,-37 16,-36 2,-39 -14,-37 -28,-38 -40,-33 -47,-24')),
    plateau = [...rim, ...back.slice(1, -1)];
  pen.face(plateau, '#f7fbfc', {
    shadeStart: 0.5,
    shade: 0.35,
    drawTexture: () => {
      for (let i = 0; i < 26; i++) {
        const spot: Point = [pen.random(-44, 46), pen.random(-36, -24)];
        pen.line(pointsAround(spot, '-1,0.1 0,-0.16 1,0.06', pen.random(1.6, 4)), 0.45, 0.42, 4);
      }
    },
  });
  drawIceCrack(pen, '8,-36.5 5,-31 10,-27 7,-22', 1.1);
  drawIceCrack(pen, '-30,-37 -27,-32 -31,-29', 0.8);
  pen.line(back, 1.1, 1, 1);
  pen.line(rim, 1.45, 1, 1);
}

/** Grotte creusée par les vagues au pied de la falaise. */
function drawBlueCave(pen: SettlementPen) {
  const mouth = smoothCurve(readPoints('9,3 9,-4 12,-11 17,-13 22,-9 24,-2 24,3'), 3);
  pen.fill(mouth, pen.color(DEEP_ICE_COLOR));
  pen.fill(mouth, pen.shadeColor(1.2));
  pen.fill(
    pointsAround([-1.6, 1.8], mouth).filter(([x]) => x < 22),
    pen.shadeColor(1.5),
  );
  for (const rib of ['21,-9 19.6,-5 20.4,1', '18,-12 16.6,-7 17.4,0']) pen.line(rib, 0.6, 0.7, 4);
  pen.line(mouth, 1.3, 1, 1);
}

/** Iceberg percé d'une arche, une aiguille à côté. */
export function drawArchIceberg(pen: SettlementPen) {
  drawSeaShade(pen, -48, 48);
  drawSunkenMass(
    pen,
    '-42,0 -45,6 -34,14 -20,17 -4,21 12,18 27,17 40,9 44,0 22,-2.6 0,-3.4 -22,-2.6',
    ['-30,0 -33,8 -28,14', '0,0 -4,10 0,20', '27,0 24,8 28,15'],
    21,
  );
  drawIceArch(pen);
  drawCrag(
    pen,
    {
      outline: '32,3 33,-9 36,-19 38,-29 41,-20 42,-10 46,3',
      ridges: ['38,-29 37,-19 40,-10 38,-1'],
      color: ICE_COLOR,
    },
    0,
  );
  drawSurf(pen, -42, -17, 1);
  drawSurf(pen, 11, 28, 1);
  drawSurf(pen, 32, 46, 2);
  drawFlyingGull(pen, 30, -47, 4.4);
  drawFlyingGull(pen, 39, -41, 3.2);
}

/** L'arche : dos enneigé, voûte bleutée, petits glaçons pendus à son plafond. */
function drawIceArch(pen: SettlementPen) {
  const back = roughen(
      pen,
      readPoints('-42,2 -40,-12 -35,-22 -33,-37 -25,-46 -17,-44 -8,-50 4,-47 14,-39 20,-26 24,-14 28,2'),
    ),
    vault = smoothCurve(readPoints('11,2 10,-10 5,-22 -3,-28 -11,-24 -16,-13 -17,2'), 2),
    ridges = ['-25,-46 -27,-34 -24,-22 -29,-6', '14,-39 12,-28 17,-15 17,-2'].map(readPoints);
  const lining = [...vault, ...vault.map(([x, y]): Point => [x * 0.8 - 2.4, y * 0.88 + 1]).reverse()];
  pen.fill(lining, pen.color(DEEP_ICE_COLOR));
  pen.fill(lining, pen.shadeColor(1.1));
  pen.face([...back, ...vault], ICE_COLOR, {
    shadeStart: 0.4,
    shade: 0.8,
    drawTexture: () => {
      for (const ridge of ridges) drawRidgePlanes(pen, ridge);
      drawCracks(pen, back);
    },
  });
  for (const ridge of ridges) drawRidgeLine(pen, ridge);
  drawSnowCap(
    pen,
    '-34,-34 -33,-37 -25,-46 -17,-44 -8,-50 4,-47 12,-41 8,-41 5,-38 0,-42 -5,-39 -10,-44 -16,-38 -21,-41 -26,-34 -30,-38',
  );
  pen.line(back, 1.5, 1, 1);
  pen.line(vault, 1.35, 1, 1);
  for (const [x, y, length] of [
    [-10, -24, 6],
    [-6.5, -26.4, 4],
    [-2, -27.6, 8],
    [2, -24.6, 4.6],
    [5, -21.6, 5.4],
  ])
    drawIcicle(pen, [x, y], length);
}

/** Glaçon pendu. */
function drawIcicle(pen: SettlementPen, root: Point, length: number) {
  const icicle = pointsAround(root, [
    [-1.2, -0.6],
    [1.2, -0.6],
    [0.3, length * 0.6],
    [0, length],
    [-0.5, length * 0.5],
  ]);
  pen.fill(icicle, pen.color(ICE_COLOR));
  pen.line([...icicle, icicle[0]], 0.65, 1, 1);
}

/** Navire broyé, pris dans un iceberg : la poupe a disparu, la proue et un mât dépassent. */
export function drawWreckIceberg(pen: SettlementPen) {
  drawSeaShade(pen, -48, 48);
  drawSunkenMass(
    pen,
    '-24,0 -28,7 -18,14 -4,17 10,20 26,16 38,10 44,0',
    ['-10,0 -13,8 -8,15', '12,0 9,9 14,18', '30,0 28,7 31,13'],
    20,
  );
  pen.pole([-13, -10], [-25, -50], 3, 1.8, WRECK_WOOD);
  drawFrozenSail(pen);
  drawWreckBow(pen);
  drawCrag(
    pen,
    {
      outline: '-20,3 -16,-9 -10,-13 -7,-25 0,-30 4,-43 11,-53 16,-44 22,-36 26,-39 32,-27 34,-13 43,3',
      ridges: ['11,-53 9,-41 14,-28 10,-14 12,-3', '26,-39 25,-28 29,-15 27,-4', '-7,-25 -5,-15 -9,-5'],
      color: ICE_COLOR,
    },
    0,
  );
  drawSnowCap(pen, '-10,-13 -7,-25 0,-30 4,-43 11,-53 10.6,-43 8,-38 6.4,-41 4,-32 1.6,-33 0,-25 -3,-26 -5.6,-17');
  drawSnowCap(pen, '22,-36 26,-39 26,-31 24.6,-28 23.6,-32');
  drawIceCrack(pen, '16,-26 20,-19 17,-10', 1);
  drawSurf(pen, -45, 43, 2);
  drawIceBlock(pen, -30, 5, 3.4);
  drawIceBlock(pen, -40, 7, 2.4);
}

/** La proue, brisée contre la glace, givrée sur son plat-bord. */
function drawWreckBow(pen: SettlementPen) {
  const hull = smoothCurve(readPoints('-46,-22 -40,-17 -28,-13 -12,-12 -4,-12 -4,4 -34,4 -40,-5 -46,-22'), 4);
  pen.pole([-43, -19], [-57, -29], 2.4, 1.2, WRECK_WOOD);
  pen.rope([-55, -27.6], [-24.4, -47], 1.6, 0.7, 1);
  pen.face(hull, WRECK_WOOD, {
    shade: 0.9,
    drawTexture: () => {
      for (const plank of ['-43,-14 -30,-9 -4,-8', '-41,-9 -28,-5 -4,-4', '-38,-4 -26,-1 -4,0'])
        pen.line(plank, 0.8, 0.85, 6);
      for (const [x, y] of readPoints('-31,-9.4 -22,-7.6 -27,-4.8 -34,-6.6 -18,-4 -24,-0.6')) pen.dot([x, y], 0.45);
    },
  });
  const breach = readPoints('-24,-9 -20,-10 -18,-7.6 -14.6,-8 -15.6,-4 -19,-2 -22,-4 -25,-4.6');
  pen.fill(breach, pen.color(WRECK_DARK_WOOD));
  pen.fill(breach, pen.shadeColor(2));
  pen.line([...breach, breach[0]], 0.8, 1, 1);
  pen.line(hull, 1.35, 1, 1);
  drawSnowCap(
    pen,
    '-46,-22 -40,-17.4 -28,-13.6 -12,-12.6 -12,-10.6 -18,-11 -21,-9.6 -26,-11.4 -31,-10.6 -36,-13.4 -41,-15',
  );
  for (const [x, y, length] of [
    [-35, -13, 4],
    [-30, -11.4, 5],
    [-13, -11, 4.4],
  ])
    drawIcicle(pen, [x, y], length);
}

/** Lambeau de voile raidi par le gel, pendu à sa vergue. */
function drawFrozenSail(pen: SettlementPen) {
  pen.outlinedFace('-38,-39 -26,-41 -13,-45 -14,-36 -17,-29 -20,-33 -23,-25 -27,-31 -31,-27 -35,-31', WRECK_SAIL, 1, {
    shade: 0.9,
  });
  for (const fold of ['-33,-39 -32,-34 -34,-31', '-25,-40 -24,-34 -25,-29', '-18,-42 -18,-36 -19,-32'])
    pen.line(fold, 0.65, 0.75, 4);
  pen.pole([-40, -37.6], [-11, -46], 2, 1.4, WRECK_WOOD);
}
