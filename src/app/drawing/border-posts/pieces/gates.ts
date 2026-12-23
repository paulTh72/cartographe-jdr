/**
 * gates
 * Les portes de la frontière, une par style, chacune à cheval sur la route : le milieu du seuil est en (0, 0).
 */
import { SETTLEMENT_COLORS } from '../../settlements/tools/settlement-colors.js';
import { drawCone, drawRoundTower } from '../../settlements/buildings/round-towers.js';
import { drawSquareTower } from '../../settlements/buildings/square-towers.js';
import { drawPalisade, drawWall } from '../../settlements/buildings/walls.js';
import { drawPortal, drawWindow } from '../../settlements/tools/openings.js';
import type { SettlementPen } from '../../settlements/tools/settlement-pen.js';
import { drawRoofing, surfaceBetween } from '../../settlements/tools/textures.js';
import { smoothCurve } from '../../sea-waves/wave-brush.js';
import { type Point, pointsAround } from '../../ships/ship-surfaces.js';
import { drawPostFoot } from './barrier.js';
import { drawHangingBanner, drawPostOrnament, drawSkull } from './post-ornaments.js';

const { darkStone, white, red, darkRed, blue, teal, gold, wood, brown, parchment, blackFlag } = SETTLEMENT_COLORS;
/** Pied des deux bouts de mur, de part et d'autre de la porte. */
const LEFT_WALL = '-42,3 -30,-1 -17,-2';
const RIGHT_WALL = '17,-2 30,-1 42,3';

/** Bouts de mur de chaque côté d'une porte, qui se perdent dans le paysage. */
function drawSideWalls(pen: SettlementPen, height: number, color: string = SETTLEMENT_COLORS.stone) {
  const drawBothWalls = () => {
    drawWall(pen, LEFT_WALL, height, { color });
    drawWall(pen, RIGHT_WALL, height, { color, dark: 0.2 });
  };
  pen.drawFaded(drawBothWalls, {
    from: [-44, 0],
    to: [44, 0],
    stops: [
      [0, 0],
      [0.17, 1],
      [0.83, 1],
      [1, 0],
    ],
  });
}

/** Porte entre deux tours rondes aux toits pointus (aquarelle). */
export function drawTwinTowerGate(pen: SettlementPen) {
  drawSideWalls(pen, 13);
  drawSquareTower(pen, -10, 0, 20, 23, { depth: 6, windows: 0 });
  drawPortal(pen, 0, 0, 11, 14);
  for (const [x, flag] of [
    [-15, blue],
    [15, red],
  ] as const)
    drawRoundTower(pen, x, 1, 6, 28, { roof: red, roofHeight: 17, flag });
  drawHangingBanner(pen, [0, -20], [6, 7], blue);
}

/** Châtelet massif hérissé de piques, sa herse à demi levée (Brigandine). */
export function drawSpikedGatehouse(pen: SettlementPen) {
  drawSideWalls(pen, 15, darkStone);
  drawSquareTower(pen, -17, 1, 11, 38, { depth: 9, windows: 2, flag: red });
  drawSquareTower(pen, 6, 1, 11, 38, { depth: 9, windows: 2 });
  drawSquareTower(pen, -8, 1.4, 16, 25, { depth: 4, windows: 0 });
  drawPortal(pen, 0, 1.4, 11.5, 16);
  for (const x of [-38, -32, -26, 25, 31, 37]) drawPostOrnament(pen, 'spike', x, -15);
  drawHangingBanner(pen, [-11.5, -16], [6, 11], darkRed);
  drawHangingBanner(pen, [11.5, -16], [6, 11], darkRed);
}

/** Portique de rondins aux têtes de dragon, dans une palissade (DnD encre). */
export function drawDragonGate(pen: SettlementPen) {
  drawPalisade(pen, '-42,4 -30,0 -15,-1', 14);
  drawPalisade(pen, '16,-1 30,0 42,4', 14);
  for (const side of [-1, 1]) {
    pen.post([side * 12, 1.5], [side * 11, -31], 6.4, 4.4, wood, 0.92);
    for (const y of [-5, -12, -19, -26])
      pen.line(pointsAround([side * 11.6, y], '-2.4,-0.8 0,0.9 2.4,-0.8'), 0.7, 0.9, 3);
    pen.post([side * 11, -18], [side * 4, -27], 2.8, 1.5, wood);
  }
  pen.post([-17, -27.5], [17, -27.5], 5, 3.3, wood);
  for (const x of [-12, 12]) drawPostFoot(pen, x, 1.5);
  drawGateRoof(pen);
  drawHangingBanner(pen, [0, -26], [7, 11], darkRed);
  for (const [x, facing] of [
    [-18, -1],
    [18, 1],
  ] as const)
    drawPostOrnament(pen, 'dragon', x, -29, facing);
}

/** Petit toit de bardeaux qui abrite le portique, ses planches de rive croisées. */
function drawGateRoof(pen: SettlementPen) {
  const slope: Point[] = [
    [-12, -43],
    [0, -44],
    [14, -43],
    [19, -32],
    [0, -31],
    [-18, -32],
  ];
  pen.outlinedFace(slope, brown, 1.25, {
    shade: 0.5,
    drawTexture: () => drawRoofing(pen, 'tile', surfaceBetween([-12, -44], [14, -44], [19, -31], [-18, -31]), 32, 12),
  });
  for (const [x, lean] of [
    [-12, -1],
    [14, 1],
  ]) {
    pen.post([x + 4 * lean, -39], [x - 3 * lean, -50], 2.3, 1.3, wood);
    pen.post([x - 4 * lean, -40], [x + 4 * lean, -49], 2.3, 1.3, wood);
  }
}

/** Arche blanche aux coupoles d'or, bannières et lanternes (DnD peint). */
export function drawWhiteArch(pen: SettlementPen) {
  drawSideWalls(pen, 11, white);
  for (const x of [-15, 15]) {
    drawRoundTower(pen, x, 1, 5, 31, { wall: white, roof: gold, roofHeight: 1, slits: 2 });
    drawGoldenDome(pen, x, -33, 7);
  }
  const arch = pointsAround([0, 0], '-10,1 -10,-27 -6,-31 0,-33 6,-31 10,-27 10,1');
  pen.outlinedFace(arch, white, 1.2, { shade: 0.45 });
  drawPortal(pen, 0, 1, 12, 20);
  pen.taperedLine(
    smoothCurve(pointsAround([0, 1], '-7.4,0 -7.4,-12 -4.8,-18.6 0,-21.8 4.8,-18.6 7.4,-12 7.4,0'), 5),
    1.6,
    pen.color(gold),
    0.9,
    1,
  );
  pen.dot([0, -26.5], 2.7, pen.style.ink);
  pen.dot([0, -26.5], 2, pen.color(teal));
  drawHangingBanner(pen, [-15, -18], [6, 12], blue);
  drawHangingBanner(pen, [15, -18], [6, 12], blue);
}

/** Coupole dorée en bulbe, ses côtes et sa pointe ; (x, y) est le milieu de sa base. */
export function drawGoldenDome(pen: SettlementPen, x: number, y: number, radius: number) {
  const dome = smoothCurve(
    pointsAround(
      [x, y],
      '-0.9,0.15 -1.08,-0.4 -0.75,-1 -0.2,-1.35 0,-1.8 0.2,-1.35 0.75,-1 1.08,-0.4 0.9,0.15 0,0.32 -0.9,0.15',
      radius,
    ),
    4,
  );
  pen.face(dome, gold, { shadeStart: 0.45, shade: 1 });
  for (const share of [-0.5, 0, 0.5])
    pen.line(
      pointsAround(
        [x, y],
        [
          [share * 0.95, 0.25],
          [share * 1.15, -0.45],
          [share * 0.4, -1.2],
          [0, -1.7],
        ],
        radius,
      ),
      0.5,
      0.65,
    );
  pen.line(dome, 1.15, 1, 1);
  pen.segment([x, y - radius * 1.7], [x, y - radius * 2.4], 0.9);
  pen.dot([x, y - radius * 2.1], 1, pen.style.ink);
}

/** Portique en côtes de baleine, un crâne au milieu, entre deux palissades de bois flotté (pirate). */
export function drawWhaleboneGate(pen: SettlementPen) {
  drawPalisade(pen, '-42,4 -30,0 -16,0', 11);
  drawPalisade(pen, '17,0 30,0 42,4', 11);
  for (const side of [-1, 1]) {
    const rib = smoothCurve(
      [
        [side * 13, 2],
        [side * 16, -14],
        [side * 12.5, -30],
        [side * 1.5, -41],
      ],
      7,
    );
    pen.taperedLine(rib, 7 * pen.inkWidth, pen.style.ink, 0.55, 1);
    pen.taperedLine(rib, 5, pen.color(parchment), 0.5, 1);
    pen.taperedLine(
      rib.map(([x, y]): Point => [x + 1.2, y]),
      1.6,
      pen.shadeColor(0.7),
      0.4,
      1,
    );
    for (const i of [4, 9, 14]) pen.line(pointsAround(rib[i], '-2,-0.6 0,0.5 2,-0.4'), 0.6, 0.8, 3);
  }
  for (const x of [-13, 13]) drawPostFoot(pen, x, 2);
  pen.post([-17, -22], [17, -23], 3, 1.7, wood);
  for (const x of [-13.8, 13.8]) for (const dx of [-1, 0.4]) pen.segment([x + dx - 1, -24.6], [x + dx + 1, -20], 0.8);
  drawHangingBanner(pen, [-6.5, -21.4], [7, 13], blackFlag, true);
  drawHangingBanner(pen, [6.5, -21.8], [6.4, 9.5], red);
  drawSkull(pen, 0, -41, 1.75);
  for (const side of [-1, 1]) drawPalisadeLantern(pen, side * 25);
}

/** Lanterne plantée derrière la palissade. */
function drawPalisadeLantern(pen: SettlementPen, x: number) {
  pen.post([x, -8], [x, -20], 2, 1, wood);
  drawPostOrnament(pen, 'lantern', x, -20);
}

/** Tour blanche et fine, coiffée d'une coupole dorée ; son pied est en (0, 0). */
export function drawWhiteWatchtower(pen: SettlementPen) {
  drawRoundTower(pen, 0, 0, 8, 25, { wall: white, top: 'crenel', slits: 1, merlons: 6 });
  drawRoundTower(pen, 0, -25, 5, 21, { wall: white, roofHeight: 1, slits: 0 });
  drawWindow(pen, -1, -34, 2.4, 6, { arched: true, lit: true });
  drawCone(pen, 0, -46, 7, 1, teal);
  drawGoldenDome(pen, 0, -47, 6);
  drawHangingBanner(pen, [0, -13], [6, 9], blue);
}
