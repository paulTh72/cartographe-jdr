/**
 * caves
 * Les cinq grottes de la carte du monde : falaise, crâne, porte de donjon, tanière et cascade.
 */
import { smoothCurve } from '../sea-waves/wave-brush.js';
import { drawGroundShadow, drawPool } from '../settlements/buildings/ground.js';
import { drawTuft } from '../settlements/buildings/greenery.js';
import { SETTLEMENT_COLORS } from '../settlements/tools/settlement-colors.js';
import type { SettlementPen } from '../settlements/tools/settlement-pen.js';
import { rectangle } from '../settlements/tools/shapes.js';
import { drawMasonry, surfaceBetween } from '../settlements/tools/textures.js';
import {
  type Point,
  pointBetween,
  pointsAround,
  readPoints,
  type ShipLine,
  smoothLine,
} from '../ships/ship-surfaces.js';
import { drawBone, drawSkull, drawTorch } from './camp-props.js';
import { DARK_ROCK_COLOR, drawApron, drawBoulder, drawCaveMouth, drawCrag, drawScree } from './rocks.js';
import type { WildPlaceLook } from './wild-place-looks.js';

const SOCKET_COLOR = '#241d1b';
const EYE_GLOW = '#f4c542';
const WATER_COLOR = '#a9d6e0';
const CARVED_STONE = '#c6bca8';
/** Bords gauche et droit des deux chutes de la cascade, du haut vers le bas. */
const UPPER_FALL: [string, string] = ['11,-46.5 10,-44 11,-34 9.5,-22', '20.5,-46.5 21.5,-44 20.5,-34 22.5,-22'];
const LOWER_FALL: [string, string] = ['8.5,-23.5 6,-19 5.5,-8 3.5,6', '22,-23.5 25,-19 25,-8 27.5,6'];
/** Marches de la porte du donjon. */
const GATE_STEPS = 4;

/** Falaise percée d'une haute bouche à stalactites. */
export function drawCliffCave(pen: SettlementPen, look: WildPlaceLook) {
  drawGroundShadow(pen, 2, 2, 50, 9);
  look.drawTree(pen, -36, -8, 19);
  drawCrag(pen, {
    outline: '-41,2 -38,-9 -31,-15 -29,-28 -20,-35 -16,-48 -5,-56 6,-52 11,-43 21,-40 26,-27 34,-20 37,-8 42,2',
    ridges: [
      '-16,-48 -17,-39 -23,-31 -22,-19 -27,-8',
      '-5,-56 -2,-47 -6,-39 -1,-32',
      '11,-43 9,-36 15,-27 14,-15 18,-4',
      '26,-27 25,-18 31,-10 30,-2',
      '-31,-15 -32,-8 -36,-2',
    ],
  });
  drawCaveMouth(pen, '-15,3 -16,-4 -13.5,-9 -14,-15 -9,-20 -7,-25 -1,-26.5 3,-23 7,-20 8,-14 11.5,-9 10,-3 11,3', 5);
  drawApron(pen, -2, 2.5, 11, 10);
  drawBoulder(pen, -21, 4, 6);
  drawBoulder(pen, 16, 5, 4.6);
  drawBoulder(pen, 23, 3, 7);
  drawScree(pen, -27, 5, 8, 3);
  drawScree(pen, 28, 6, 8, 3);
}

/** Rocher en forme de crâne : on entre par sa bouche. */
export function drawSkullCave(pen: SettlementPen) {
  drawGroundShadow(pen, 2, 2, 48, 9);
  drawCrag(pen, {
    outline: '-42,2 -40,-12 -33,-22 -30,-34 -18,-30 10,-32 27,-38 34,-24 40,-14 43,2',
    ridges: ['-33,-22 -34,-12 -38,-4', '34,-24 32,-14 37,-4'],
    color: DARK_ROCK_COLOR,
  });
  drawCrag(pen, {
    outline:
      '-21,3 -24,-5 -21.5,-13 -27,-17 -33,-25 -31,-31 -33.5,-39 -29,-50 -20,-57 -10,-60.5 3,-60 13,-62 23,-55 30,-45 31,-35 29,-29 32,-23 25,-16 21,-13 24,-5 21,3',
    ridges: ['-15,-58 -10,-51 -13,-46', '21,-55 19,-47 24,-40', '26,-24 20,-18 20,-6'],
  });
  drawSkullFace(pen);
  drawApron(pen, 0, 3.5, 13, 10);
  drawBoulder(pen, -26, 5, 6);
  drawBoulder(pen, 27, 5, 5);
  drawScree(pen, 2, 6, 30, 6);
}

/** Orbites, nez, bouche aux dents de pierre et arcades du rocher du crâne. */
function drawSkullFace(pen: SettlementPen) {
  for (const [x, side] of [
    [-13.5, 1],
    [13, -1],
  ])
    drawSocket(pen, x, -33, side);
  pen.fill(pointsAround([0, -20], '0,-7.5 -2.4,-3 -4.4,1.6 -1.4,0.6 0,2.6 1.6,0.4 4.2,1.8 2,-3.4'), socketInk(pen));
  drawCaveMouth(pen, '-16,4 -18,-6 -12,-12 0,-14 12,-12 17,-6 15,4');
  for (const [x, height] of [
    [-11, 5],
    [-6, 6.5],
    [-1, 5.5],
    [4, 6.6],
    [9, 5],
  ])
    drawTooth(pen, x, -12.6 + Math.abs(x) * 0.12, height);
  pen.line('-28,-37 -22,-44 -12,-43 -4,-36 -3,-31', 1.4, 1, 3);
  pen.line('3,-32 4.5,-37 12,-44 22,-44 27,-38', 1.4, 1, 3);
  pen.line('4,-60 2,-54 6,-51 3,-46', 0.9, 0.9, 2);
  for (const crease of [
    '-25,-22 -19,-19 -17,-14',
    '26,-22 20,-19 18,-13',
    '-6,-15 -7,-18 -5,-21',
    '6,-15 7,-18 5.5,-21',
  ])
    pen.line(crease, 0.95, 0.9, 3);
}

/** Fond des orbites et du nez, assez sombre dans tous les styles. */
function socketInk(pen: SettlementPen): string {
  return pen.style.mode === 'wash' || pen.style.mode === 'paint' ? pen.color(SOCKET_COLOR) : pen.ink(0.85);
}

/** Orbite creusée, aux coins anguleux ; `side` vaut 1 à gauche et -1 à droite. */
function drawSocket(pen: SettlementPen, x: number, y: number, side: number) {
  const outline = smoothCurve(
    readPoints('-9.5,-1 -7,-6.5 0,-5.5 7.5,-1.5 7.8,3 4,7.5 -2,8.8 -7.5,6 -9.5,-1').map(
      ([dx, dy]): Point => [x + dx * side, y + dy],
    ),
    2,
  );
  pen.fill(outline, pen.shadeColor(1.6));
  pen.fill(
    outline.map(([pointX, pointY]): Point => [x + (pointX - x) * 0.86 - 0.8, y + (pointY - y) * 0.86 - 0.3]),
    socketInk(pen),
  );
  pen.line(outline, 1.4, 1, 1);
}

/** Dent de pierre qui pend de la mâchoire. */
function drawTooth(pen: SettlementPen, x: number, y: number, height: number) {
  const tooth = pointsAround(
    [x, y],
    [
      [-2, 0],
      [-1.8, height * 0.8],
      [-0.6, height],
      [1.4, height * 0.86],
      [2.1, 0],
    ],
  );
  pen.outlinedFace(tooth, '#d9cfba', 0.8, { shade: 0.7 });
}

/** Porte de donjon taillée dans la roche, au sommet d'un escalier et entre deux torches. */
export function drawDungeonGate(pen: SettlementPen, look: WildPlaceLook) {
  drawGroundShadow(pen, 2, 3, 50, 9);
  look.drawTree(pen, 38, -4, 17);
  drawCrag(pen, {
    outline: '-42,3 -39,-13 -32,-20 -30,-36 -21,-46 -10,-51 -3,-60 9,-55 16,-47 26,-43 31,-28 38,-17 42,3',
    ridges: [
      '-30,-36 -29,-26 -34,-15 -33,-4',
      '-10,-51 -14,-46 -20,-40 -22,-30',
      '26,-43 24,-34 30,-22 28,-8',
      '9,-55 9,-49 15,-44',
    ],
  });
  const pediment = '-21,-34 -21,-38 0,-49 21,-38 21,-34';
  pen.outlinedFace(rectangle(-16, 0, 32, 34), CARVED_STONE, 1.2, {
    shade: 0.5,
    drawTexture: () => drawMasonry(pen, surfaceBetween([-16, -34], [16, -34], [16, 0], [-16, 0]), 7, 7, 0.6),
  });
  for (const x of [-20, 14]) drawPilaster(pen, x);
  pen.outlinedFace(pediment, CARVED_STONE, 1.3, { shade: 0.6 });
  pen.line('-15,-36.5 0,-45 15,-36.5 -15,-36.5', 0.7, 0.8, 1);
  drawSkull(pen, 0, -36.8, 3);
  drawCaveMouth(pen, '-9.5,0 -9.5,-17 -6,-25 0,-29 6,-25 9.5,-17 9.5,0');
  drawGateSteps(pen);
  for (const x of [-27, 28]) {
    drawBoulder(pen, x, 6, 4.6);
    drawTorch(pen, x, 3, 13);
  }
  drawScree(pen, -31, 5, 8, 3);
  drawScree(pen, 33, 5, 8, 3);
}

/** Escalier qui descend vers nous, une marche plus large que l'autre. */
function drawGateSteps(pen: SettlementPen) {
  for (let i = 0; i < GATE_STEPS; i++) {
    const half = 12 + i * 3;
    pen.outlinedFace(rectangle(-half, 3 + i * 3, half * 2, 3), CARVED_STONE, 0.9, { dark: 0.2, shade: 0.4 });
    pen.line(
      [
        [-half + 1, i * 3 + 0.6],
        [half - 2, i * 3 + 0.6],
      ],
      0.8,
      0.35,
      1,
    );
  }
}

/** Pilier plat, avec sa base, son chapiteau et ses cannelures. */
function drawPilaster(pen: SettlementPen, x: number) {
  pen.outlinedFace(rectangle(x, 0, 6, 34), CARVED_STONE, 1.1, { shade: 0.9 });
  for (const share of [2, 4])
    pen.line(
      [
        [x + share, -5],
        [x + share + 0.2, -17],
        [x + share, -29],
      ],
      0.55,
      0.65,
      2,
    );
  for (const level of [0, -30]) pen.outlinedFace(rectangle(x - 1.2, level, 8.4, 4), CARVED_STONE, 1, { shade: 0.7 });
}

/** Tanière basse sous une butte : des yeux brillent, des os traînent devant. */
export function drawBeastDen(pen: SettlementPen, look: WildPlaceLook) {
  drawGroundShadow(pen, 2, 2, 48, 9);
  look.drawTree(pen, 19, -27, 20);
  drawCrag(
    pen,
    {
      outline: '-43,2 -39,-10 -31,-17 -25,-27 -11,-34 4,-32 17,-29 27,-21 36,-13 43,2',
      ridges: [
        '-25,-27 -23,-20 -29,-12 -28,-3',
        '-11,-34 -8,-28 -11,-23',
        '17,-29 16,-22 23,-13 22,-3',
        '27,-21 31,-13 35,-5',
      ],
    },
    7,
  );
  drawMossyCrest(pen);
  drawCaveMouth(pen, '-20,3 -21,-4 -17,-8 -16,-13 -9,-15 -4,-19.5 3,-18 7,-18.5 10,-13 14,-10 14,-5 17,-2 16,3', 6);
  for (const x of [-5, 1.5]) {
    pen.fill(smoothCurve(pointsAround([x, -5.5], '-1.9,-0.7 0,-1.3 1.9,0 0,0.9 -1.9,-0.7'), 4), pen.color(EYE_GLOW));
    pen.segment([x + 0.2, -6.7], [x + 0.2, -4.7], 0.8);
  }
  for (const x of [22, 25, 28])
    pen.line(
      [
        [x, -12],
        [x - 0.6, -8],
        [x - 2.4, -4],
      ],
      1.1,
      1,
      4,
    );
  drawBoulder(pen, -26, 5, 6.4);
  drawBoulder(pen, 21, 5, 5);
  drawBone(pen, [-15, 8], [-6, 6], 1.3);
  drawBone(pen, [9, 6], [14, 10], 1.2);
  drawSkull(pen, 2, 10, 3.2);
  drawScree(pen, 0, 6, 32, 5);
}

/** Herbe qui coiffe la butte et retombe sur la roche. */
function drawMossyCrest(pen: SettlementPen) {
  const crest: Point[] = pointsAround(
    [0, 0],
    '-34,-14 -25,-28 -11,-35.5 4,-33.5 17,-30.5 28,-21.5 33,-15 27,-18 22,-15 17,-23 11,-21 5,-27 -2,-24 -8,-29 -15,-23 -21,-23 -26,-16 -34,-14',
  );
  pen.face(smoothCurve(crest, 4), SETTLEMENT_COLORS.grass, { shade: 0.8 });
  pen.line(smoothCurve(crest, 4), 0.95, 1, 1);
  for (const [x, y] of [
    [-24, -23],
    [-14, -28],
    [-3, -29],
    [8, -26],
    [19, -25],
  ])
    drawTuft(pen, x, y);
}

/** Grotte moussue à côté d'une cascade, au bord de son bassin. */
export function drawWaterfallCave(pen: SettlementPen, look: WildPlaceLook) {
  drawGroundShadow(pen, 2, 3, 50, 9);
  drawCrag(pen, {
    outline: '-42,3 -40,-10 -32,-16 -31,-31 -22,-39 -9,-42 -2,-50 7,-49 9,-46 22,-46 25,-51 34,-42 36,-24 41,-12 43,3',
    ridges: [
      '-31,-31 -29,-22 -34,-12 -33,-3',
      '-9,-42 -8,-35 -13,-31',
      '-2,-50 0,-40 5,-30 4,-16 8,-4',
      '34,-42 30,-30 33,-18 31,-5',
    ],
  });
  look.drawTree(pen, -23, -36, 17);
  drawCaveMouth(pen, '-27,3 -28,-5 -25,-10 -25,-16 -19,-20 -16,-24.5 -10,-22 -7,-17 -3,-13 -3.5,-6 -1,-2 -1.5,3', 4);
  drawApron(pen, -14, 2.5, 11, 10);
  drawCascade(pen);
  for (const [x, y] of [
    [-34, 5],
    [-9, 8],
    [38, 7],
  ])
    drawBoulder(pen, x, y, 4.6);
  for (const [x, y] of [
    [-30, 7],
    [-14, 8],
    [33, 9],
    [-38, 5],
  ])
    drawTuft(pen, x, y);
}

/** Cascade en deux chutes, brisée par une corniche, et son bassin d'écume. */
function drawCascade(pen: SettlementPen) {
  drawFall(pen, UPPER_FALL, 5);
  for (const [x, y, size] of [
    [6, -24, 4.4],
    [25, -21, 5],
    [17, -22, 2.6],
  ])
    drawBoulder(pen, x, y, size);
  drawFall(pen, LOWER_FALL, 9);
  pen.drawAt(14, 7, 1, () => drawPool(pen, 0, 21));
  for (let i = 0; i < 7; i++)
    pen.taperedLine(
      pointsAround([6 + i * 3.3, 5.5 + pen.random(-0.8, 0.8)], '-2.2,0.8 0,-1.2 2.2,0.8'),
      1.7,
      pen.style.foam,
      0.3,
      4,
    );
  for (const [x, y, size] of [
    [0, 5, 3.6],
    [31, 6, 5.2],
    [25, 11, 2.4],
  ])
    drawBoulder(pen, x, y, size);
}

/** Une chute entre ses deux bords, écrits du haut vers le bas, avec ses filets clairs et sombres. */
function drawFall(pen: SettlementPen, [leftEdge, rightEdge]: [string, string], streaks: number) {
  const left = smoothLine(leftEdge),
    right = smoothLine(rightEdge),
    edgeOf = (line: ShipLine) => [0, 0.2, 0.4, 0.6, 0.8, 1].map(line);
  pen.face([...edgeOf(left), ...edgeOf(right).reverse()], WATER_COLOR, { shade: 0.5 });
  for (let i = 0; i < streaks; i++) {
    const across = (i + pen.random(0.2, 0.8)) / streaks,
      start = pen.random(0, 0.35),
      end = pen.random(0.6, 1),
      streak = [start, (start + end) / 2, end].map((t) => pointBetween(left(t), right(t), across));
    if (i % 3) pen.taperedLine(streak, pen.random(0.8, 1.5), pen.style.foam, 0.2, 4);
    else pen.line(streak, 0.5, 0.55, 4);
  }
  pen.line(edgeOf(left), 0.9, 1, 3);
  pen.line(edgeOf(right), 1, 1, 3);
}
