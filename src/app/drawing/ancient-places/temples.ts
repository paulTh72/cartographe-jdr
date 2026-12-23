/**
 * temples
 * Les cinq temples de la carte du monde : temple à colonnes, rotonde, pyramide à degrés, pagode et grande idole.
 * Le pied de chaque dessin est en (0, 0).
 */
import { drawBrazier } from '../border-posts/pieces/camp-pieces.js';
import { drawHangingBanner, drawPostOrnament } from '../border-posts/pieces/post-ornaments.js';
import { smoothCurve } from '../sea-waves/wave-brush.js';
import { drawTuft } from '../settlements/buildings/greenery.js';
import { drawGroundShadow, drawPath } from '../settlements/buildings/ground.js';
import { drawDrum, drawFinial } from '../settlements/buildings/round-towers.js';
import { drawWindow } from '../settlements/tools/openings.js';
import { SETTLEMENT_COLORS } from '../settlements/tools/settlement-colors.js';
import type { SettlementPen } from '../settlements/tools/settlement-pen.js';
import { DEPTH_SLOPE, rectangle } from '../settlements/tools/shapes.js';
import { interpolate, type Point, pointsAround } from '../ships/ship-surfaces.js';
import { drawFlame } from '../wild-places/camp-props.js';
import type { AncientPlaceLook } from './ancient-place-looks.js';
import { archOpening, DISC_TILT, drawColumn, drawDisc, drawSteppedBase, drawStoneBox, drawStones } from './masonry.js';
import { drawPediment, drawUpturnedRoof } from './temple-roofs.js';

const DOORWAY = SETTLEMENT_COLORS.opening;
const LAMP_LIGHT = '#ffd773';

/** Colonnes de la façade et du côté du grand temple. */
const FRONT_COLUMNS = 6;
const SIDE_COLUMNS = 4;
const COLUMN_HEIGHT = 23;

/** Porte sombre, éclairée au ras du sol par une lampe. */
function drawDoorway(pen: SettlementPen, x: number, y: number, width: number, height: number) {
  const door = archOpening(x, y, width, height);
  pen.fill(door, pen.color(DOORWAY));
  pen.fill(door, pen.ink(0.35));
  pen.clipTo(door, () => {
    const glow = pen.context.createRadialGradient(x, y - 1, 0, x, y - 1, height * 0.6);
    glow.addColorStop(0, pen.color(LAMP_LIGHT));
    glow.addColorStop(1, 'rgba(255,215,115,0)');
    pen.context.globalAlpha = 0.6;
    pen.context.fillStyle = glow;
    pen.context.fillRect(x - width, y - height, width * 2, height * 1.2);
    pen.context.globalAlpha = 1;
  });
  pen.line([...door, door[0]], 0.95, 1, 1);
}

/** Escalier vu de face, qui s'élargit vers nous, entre deux rampes. */
function drawFrontStairs(
  pen: SettlementPen,
  { foot, top, footHalf, topHalf }: { foot: Point; top: Point; footHalf: number; topHalf: number },
  color: string,
) {
  const [footX, footY] = foot,
    [topX, topY] = top,
    count = Math.max(3, Math.round((footY - topY) / 2.3)),
    levelAt = (share: number) => ({
      x: interpolate(footX, topX, share),
      y: interpolate(footY, topY, share),
      half: interpolate(footHalf, topHalf, share),
    });
  const ramp: Point[] = [
    [footX - footHalf, footY],
    [topX - topHalf, topY],
    [topX + topHalf, topY],
    [footX + footHalf, footY],
  ];
  pen.outlinedFace(ramp, color, 1, { shade: 0.4 });
  for (let i = 1; i < count; i++) {
    const { x, y, half } = levelAt(i / count);
    pen.fill(rectangle(x - half, y + 1.1, half * 2, 1.1), pen.shadeColor(0.75));
    pen.segment([x - half, y], [x + half, y + 0.1], 0.6, 0.85);
  }
  for (const side of [-1, 1]) {
    const rail: Point[] = [
      [footX + side * footHalf, footY + 0.6],
      [topX + side * topHalf, topY],
      [topX + side * (topHalf + 1.5), topY],
      [footX + side * (footHalf + 2.4), footY + 0.6],
    ];
    pen.outlinedFace(rail, color, 0.9, { dark: side > 0 ? 0.3 : 0, shade: 0.3 });
  }
}

/** Temple entouré de colonnes, sur ses marches, un fronton sculpté devant. */
export function drawColumnTemple(pen: SettlementPen, look: AncientPlaceLook) {
  drawGroundShadow(pen, 2, 1, 50, 10);
  look.drawTree(pen, -37, -5, 24);
  look.drawTree(pen, 46, -11, 20);
  drawPath(pen, '-7,2 -7,9 -9,17', 14);
  const floor = drawSteppedBase(pen, { x: -35, y: 4, width: 52, depth: 25 }, 3, look.stone),
    { x, y, width, depth } = floor,
    stoneOfWalls = look.stone,
    cella = { x: x + 9, y: y - 3, width: width - 12, depth: depth - 9 };
  drawStoneBox(pen, cella, COLUMN_HEIGHT, stoneOfWalls);
  pen.fill(rectangle(cella.x, cella.y, cella.width, COLUMN_HEIGHT), pen.shadeColor(0.95));
  drawDoorway(pen, x + width / 2 + 1, cella.y, 8, 16);
  const columnLook = { kind: look.column, color: look.stone },
    inset = look.columnWidth / 2 + 1.2;
  for (let i = SIDE_COLUMNS - 1; i > 0; i--) {
    const reach = ((depth - 3) * i) / (SIDE_COLUMNS - 1);
    drawColumn(
      pen,
      x + width - inset + reach,
      y - reach * DEPTH_SLOPE - 0.4,
      look.columnWidth * 0.92,
      COLUMN_HEIGHT,
      columnLook,
    );
  }
  for (let i = 0; i < FRONT_COLUMNS; i++)
    drawColumn(
      pen,
      interpolate(x + inset, x + width - inset, i / (FRONT_COLUMNS - 1)),
      y - 0.4,
      look.columnWidth,
      COLUMN_HEIGHT,
      columnLook,
    );
  const beam = { x: x - 0.8, y: y - COLUMN_HEIGHT, width: width + 1.6, depth: depth + 0.6 };
  drawStoneBox(pen, beam, 4.6, look.stone, false);
  pen.segment([beam.x, beam.y - 1.7], [beam.x + beam.width, beam.y - 1.7], 0.5, 0.7);
  for (let i = 0; i < 12; i++) {
    const notchX = beam.x + 2 + (i * (beam.width - 4)) / 11;
    for (const dx of [-0.5, 0.5]) pen.segment([notchX + dx, beam.y - 2.2], [notchX + dx, beam.y - 4.1], 0.42, 0.7);
  }
  drawPediment(pen, { ...beam, y: beam.y - 4.6 }, 13, look);
  drawBrazier(pen, -36, 10);
  drawBrazier(pen, 19, 10);
}

/** Temple rond : anneau de colonnes et grande coupole. */
export function drawRotunda(pen: SettlementPen, look: AncientPlaceLook) {
  const ringRadius = 23,
    height = 22,
    columns = 9;
  drawGroundShadow(pen, 2, 1, 46, 11);
  look.drawTree(pen, -38, -3, 22);
  look.drawTree(pen, 39, -3, 18);
  drawPath(pen, '0,6 0,12 -2,20', 13);
  [33, 30, 27].forEach((radius, i) => drawDisc(pen, 0, 1 - i * 2.6, radius, 2.6, look.stone));
  const floorY = -7;
  drawDrum(pen, 0, floorY, 16, height, look.stone);
  drawDoorway(pen, 0, floorY + 16 * DISC_TILT, 8.4, 16);
  for (const x of [-10.4, 10.4]) drawWindow(pen, x, floorY - 8, 2.4, 6, { arched: true, lit: true });
  const angles = Array.from({ length: columns }, (_, i) => ((i / (columns - 1)) * 2 - 1) * Math.PI * 0.52);
  angles
    .sort((first, second) => Math.abs(second) - Math.abs(first))
    // l'entrée reste dégagée entre deux colonnes
    .filter((angle) => Math.abs(angle) > 0.1)
    .forEach((angle) =>
      drawColumn(
        pen,
        ringRadius * Math.sin(angle),
        floorY + ringRadius * DISC_TILT * Math.cos(angle),
        look.columnWidth * interpolate(1, 0.8, Math.abs(angle) / 1.6),
        height,
        { kind: look.column, color: look.stone },
      ),
    );
  const beamY = floorY - height + 0.6;
  drawDisc(pen, 0, beamY, 26.4, 4.4, look.stone);
  drawDisc(pen, 0, beamY - 4.4, 23, 3, look.stone);
  look.drawRotundaRoof(pen, 0, beamY - 7.6, 21);
  drawBrazier(pen, -20, 13);
  drawBrazier(pen, 20, 13);
}

/** Pyramide de quatre terrasses, son grand escalier, et le feu sacré au sommet. */
export function drawStepPyramid(pen: SettlementPen, look: AncientPlaceLook) {
  drawGroundShadow(pen, 2, 1, 54, 9);
  look.drawTree(pen, -44, -5, 20);
  look.drawTree(pen, 45, -5, 22);
  drawPath(pen, '0,3 0,10 -2,18', 18);
  const tierHeight = 10,
    ledge = 2.4;
  let y = 3;
  [41, 32.5, 24, 15.5].forEach((half) => {
    drawTerrace(pen, y, half, tierHeight, ledge, look);
    y -= tierHeight + ledge * 0.55;
  });
  const topY = y + ledge * 0.3;
  for (const side of [-1, 1]) drawHangingBanner(pen, [side * 20, -26.5], [6, 9.5], look.banner, look.hasSkullBanner);
  drawFrontStairs(pen, { foot: [0, 5], top: [0, topY], footHalf: 8.5, topHalf: 4.6 }, look.stone);
  for (const side of [-1, 1] as const) {
    drawStoneBox(pen, { x: side * 13.4 - 2.6, y: 7, width: 4.4, depth: 2.4 }, 4.6, look.stone, false);
    drawPostOrnament(pen, look.ornament, side * 13.4, 1.6, side);
    drawBrazier(pen, side * 29, -10);
  }
  drawFireShrine(pen, topY, look);
}

/** Une terrasse : parement en léger fruit, dessus éclairé, corniche et niches. */
function drawTerrace(
  pen: SettlementPen,
  y: number,
  half: number,
  height: number,
  ledge: number,
  look: AncientPlaceLook,
) {
  const topHalf = half - 2,
    top = y - height,
    front: Point[] = [
      [-half, y],
      [-topHalf, top],
      [topHalf, top],
      [half, y],
    ],
    deck: Point[] = [
      [-topHalf - 0.8, top],
      [-topHalf + 2.4, top - ledge],
      [topHalf - 2.4, top - ledge],
      [topHalf + 0.8, top],
    ];
  pen.outlinedFace(deck, look.stone, 0.9, { shade: 0.3 });
  pen.fill(deck, pen.light(0.3));
  pen.outlinedFace(front, look.stone, 1.25, {
    shadeStart: 0.4,
    shade: 0.9,
    drawTexture: () => drawStones(pen, front, 0.55),
  });
  pen.outlinedFace(rectangle(-topHalf - 0.9, top + 1.8, topHalf * 2 + 1.8, 1.8), look.stone, 0.85, { shade: 0.6 });
  for (let x = 13; x < half - 4; x += 6.4)
    for (const side of [-1, 1]) {
      const niche = rectangle(side * x - 1.2, y - 2.4, 2.4, 3.6);
      pen.fill(niche, pen.shadeColor(1.5));
      pen.outline(niche, 0.55);
    }
}

/** Le sanctuaire du sommet : quatre piliers, une porte et un grand brasier sur le toit plat. */
function drawFireShrine(pen: SettlementPen, y: number, look: AncientPlaceLook) {
  drawStoneBox(pen, { x: -8.4, y, width: 15, depth: 5 }, 11, look.stone);
  drawDoorway(pen, -0.6, y, 5, 8.4);
  for (const x of [-7, 5.4])
    drawColumn(pen, x, y + 0.4, 2.8, 11, { kind: look.column, color: look.stone, isPlain: true });
  drawStoneBox(pen, { x: -10.4, y: y - 11, width: 18.6, depth: 6.4 }, 2.6, look.accent, false);
  const bowl: Point[] = pointsAround([1.6, y - 14.6], '-6,-2.6 6,-2.6 3.8,1.4 -3.8,1.4');
  drawFlame(pen, 1.6, y - 16.6, 12.5);
  drawFlame(pen, -1.8, y - 16.8, 6.4);
  drawFlame(pen, 4.8, y - 16.8, 7);
  pen.outlinedFace(bowl, look.accent, 1.05, { shade: 0.9 });
}

/** Pagode de trois étages aux toits relevés, son escalier et ses lanternes. */
export function drawPagoda(pen: SettlementPen, look: AncientPlaceLook) {
  drawGroundShadow(pen, 2, 1, 44, 9);
  look.drawTree(pen, -41, -3, 20);
  look.drawTree(pen, 40, -4, 22);
  drawPath(pen, '0,4 0,10 -2,18', 13);
  const base = rectangle(-27, 3, 54, 7);
  pen.outlinedFace(base, look.stone, 1.25, { shade: 0.7, drawTexture: () => drawStones(pen, base, 0.55) });
  pen.outlinedFace(rectangle(-28.4, -4, 56.8, 1.9), look.stone, 0.95, { shade: 0.5 });
  const storeys = [
    { y: -5.9, half: 18, height: 13, roofHalf: 29, roofHeight: 10 },
    { y: -26, half: 13, height: 10, roofHalf: 22, roofHeight: 8.6 },
    { y: -42, half: 8.6, height: 8.4, roofHalf: 16.5, roofHeight: 11 },
  ];
  storeys.forEach(({ y, half, height, roofHalf, roofHeight }, i) => {
    drawPagodaStorey(pen, { y, half, height, isGround: i === 0 }, look);
    const nextHalf = storeys[i + 1]?.half ?? 0.6,
      eaveY = y - height + 1.6;
    drawUpturnedRoof(pen, [0, eaveY], { halfWidth: roofHalf, topHalfWidth: nextHalf + 0.9, height: roofHeight }, look);
    for (const side of [-1, 1] as const) {
      const tip: Point = [side * roofHalf, eaveY - roofHeight * 0.36];
      if (look.ornament === 'dragon' || look.ornament === 'skull')
        pen.drawAt(...tip, 0.55, () => drawPostOrnament(pen, look.ornament, 0, 0, side));
      else drawHangingLamp(pen, tip);
    }
  });
  const spireY = -59.5;
  for (const [dy, half] of [
    [0, 2.6],
    [-2.6, 2],
    [-5, 1.5],
  ])
    pen.outlinedFace(
      pointsAround(
        [0, spireY + dy],
        [
          [-half, 0],
          [-half * 0.7, -1.7],
          [half * 0.7, -1.7],
          [half, 0],
        ],
      ),
      look.accent,
      0.75,
    );
  drawFinial(pen, 0, spireY - 6.6);
  drawFrontStairs(pen, { foot: [0, 6], top: [0, -5], footHalf: 8, topHalf: 6 }, look.stone);
  for (const x of [-20, 20]) drawStoneLantern(pen, x, 8, look);
}

/** Un étage : poteaux, panneaux, fenêtres éclairées et balustrade. */
function drawPagodaStorey(
  pen: SettlementPen,
  { y, half, height, isGround }: { y: number; half: number; height: number; isGround: boolean },
  look: AncientPlaceLook,
) {
  pen.outlinedFace(rectangle(-half, y, half * 2, height), look.stone, 1.1, { shade: 0.95 });
  // ombre que jette le toit du dessus
  pen.fill(rectangle(-half, y - height + 4.2, half * 2, 4.2), pen.shadeColor(0.9));
  const bays = isGround ? 4 : 3;
  for (let i = 0; i <= bays; i++) {
    const x = interpolate(-half, half, i / bays);
    if (!isGround || i !== 2) pen.post([x, y], [x, y - height + 1], 2.6, 1.5, SETTLEMENT_COLORS.wood, 1);
  }
  if (isGround) {
    drawDoorway(pen, 0, y, 8.6, 9.8);
    for (const x of [-13.4, 13.4]) drawWindow(pen, x, y - 3.2, 4, 4.4, { lit: true });
    return;
  }
  for (let i = 0; i < bays; i++)
    drawWindow(pen, interpolate(-half, half, (i + 0.5) / bays), y - 3.6, 2.6, 3.2, { lit: true });
  pen.post([-half - 2, y - 2.4], [half + 2, y - 2.4], 1.7, 0.8, SETTLEMENT_COLORS.wood, 1);
  for (let x = -half - 1; x <= half + 1; x += 2.6) pen.segment([x, y - 2], [x, y + 0.6], 0.6, 0.9);
}

/** Lampion pendu au coin d'un toit. */
function drawHangingLamp(pen: SettlementPen, [x, y]: Point) {
  pen.segment([x, y], [x, y + 2.4], 0.55);
  const lamp = smoothCurve(pointsAround([x, y + 4.2], '0,-2 -1.6,-0.8 -1.5,0.9 0,1.9 1.5,0.9 1.6,-0.8 0,-2'), 3);
  pen.fill(lamp, pen.color(LAMP_LIGHT));
  pen.line(lamp, 0.7, 1, 1);
  pen.segment([x, y + 6], [x, y + 7.6], 0.5);
}

/** Lanterne de pierre posée devant un temple. */
function drawStoneLantern(pen: SettlementPen, x: number, y: number, look: AncientPlaceLook) {
  pen.outlinedFace(pointsAround([x, y], '-3,0 -2.2,-1.8 2.2,-1.8 3,0'), look.stone, 0.85);
  pen.outlinedFace(rectangle(x - 1.1, y - 1.8, 2.2, 5), look.stone, 0.8);
  pen.outlinedFace(rectangle(x - 2.4, y - 6.8, 4.8, 4), look.stone, 0.85);
  pen.fill(rectangle(x - 1.2, y - 7.6, 2.4, 2.4), pen.color(LAMP_LIGHT));
  pen.outline(rectangle(x - 1.2, y - 7.6, 2.4, 2.4), 0.5);
  pen.outlinedFace(pointsAround([x, y - 10.6], '-4,0.2 -1.4,-2.6 0,-4 1.4,-2.6 4,0.2 0,0.7'), look.stone, 0.9);
}

/** Statue colossale assise sur son trône, au sommet d'un escalier, entre deux piliers à bannière. */
export function drawGreatIdol(pen: SettlementPen, look: AncientPlaceLook) {
  drawGroundShadow(pen, 2, 1, 48, 9);
  look.drawTree(pen, -42, -4, 20);
  look.drawTree(pen, 43, -4, 18);
  drawPath(pen, '-1,6 -1,12 -3,20', 15);
  drawStoneBox(pen, { x: -30, y: 5, width: 56, depth: 11 }, 5, look.stone);
  drawStoneBox(pen, { x: -20, y: -1.6, width: 38, depth: 7 }, 6, look.stone);
  for (const x of [-26, 27]) {
    drawColumn(pen, x, -1.5, look.columnWidth * 1.15, 36, { kind: look.column, color: look.stone });
    drawPostOrnament(pen, look.ornament, x, -37.5, x < 0 ? -1 : 1);
    drawHangingBanner(pen, [x, -31], [7.4, 15], look.banner, look.hasSkullBanner);
  }
  drawThrone(pen, look);
  drawSeatedBody(pen, look);
  pen.drawAt(0.4, -52.5, 1, () => look.drawIdolHead(pen, 1, look.stone, look.accent));
  drawFrontStairs(pen, { foot: [-1, 8], top: [-0.4, -7], footHalf: 8.6, topHalf: 6.4 }, look.stone);
  for (const x of [-15, 14.5]) drawBrazier(pen, x, 1.4);
  drawOfferings(pen);
}

/** Trône : haut dossier, accoudoirs et assise. */
function drawThrone(pen: SettlementPen, look: AncientPlaceLook) {
  const back = pointsAround([0.6, 0], '-14,-8 -14,-45 -10,-50 10,-50 14,-45 14,-8');
  pen.outlinedFace(back, look.stone, 1.2, { dark: 0.45, shade: 0.7, drawTexture: () => drawStones(pen, back) });
  for (const side of [-1, 1]) {
    const arm = rectangle(side * 13.6 - 2.6, -7.6, 5.2, 18);
    pen.outlinedFace(arm, look.stone, 1.05, {
      dark: side > 0 ? 0.3 : 0,
      shade: 0.6,
      drawTexture: () => drawStones(pen, arm),
    });
    pen.outlinedFace(rectangle(side * 13.6 - 3.2, -25.6, 6.4, 2.2), look.accent, 0.85, { shade: 0.6 });
  }
}

/** Corps assis : torse drapé, mains sur les genoux, jambes sous la robe et pieds. */
function drawSeatedBody(pen: SettlementPen, look: AncientPlaceLook) {
  const form = (points: string, width: number, dark = 0) => {
    const outline = smoothCurve(pointsAround([0, 0], points), 4);
    pen.face(outline, look.stone, { dark, shade: 0.8 });
    pen.line([...outline, outline[0]], width, 1, 1);
  };
  const folds = (lines: string[]) => lines.forEach((line) => pen.line(line, 0.6, 0.8, 4));
  form('-9,-24 -10.4,-36 -10,-42 -4,-45.4 4,-45.4 10,-42 10.4,-36 9,-24 0,-21 -9,-24', 1.15);
  folds([
    '-6,-43 -3,-36 4,-31 9,-29',
    '-8,-40 -5,-33 1,-28 6,-25.6',
    '-8.6,-35 -6,-29 -3,-25.6',
    '6.6,-42 5.6,-39 6.4,-36',
  ]);
  form('-11,-25 -11.6,-20 -9.4,-9 -0.8,-8 0,-20 0.8,-8 9.8,-9 11.8,-20 11,-25 0,-28 -11,-25', 1.15);
  folds([
    '-9,-21 -7.4,-15 -7.8,-9.6',
    '-5.4,-22 -4.4,-15 -4.6,-9',
    '-2.4,-20 -2,-14 -2.4,-9',
    '3,-20 3.4,-14 3,-9',
    '6.4,-22 6.6,-15 6,-9',
    '9.6,-20 9,-15 9,-10',
  ]);
  for (const side of [-1, 1]) {
    const x = (dx: number) => side * dx;
    form(
      `${x(9)},-42 ${x(13)},-39.6 ${x(14.6)},-31 ${x(13)},-26 ${x(8)},-24 ${x(7)},-26.8 ${x(10.4)},-29 ${x(9.6)},-35 ${x(9)},-42`,
      1.05,
      side > 0 ? 0.25 : 0,
    );
    pen.outlinedFace(pointsAround([side * 13.6, -32], '-2.2,-0.9 2,-0.9 2,0.9 -2.2,0.9'), look.accent, 0.7);
    for (const dx of [7.4, 8.6, 9.8]) pen.segment([x(dx), -24.2], [x(dx - 0.4), -26.2], 0.5, 0.8);
    form(`${x(2)},-7 ${x(2.4)},-10 ${x(6)},-10.6 ${x(8.4)},-7.6 ${x(5)},-6.4 ${x(2)},-7`, 0.95);
  }
  pen.line('-7,-43.6 0,-39 7,-43.6', 1.9, 1, 5);
  pen.taperedLine('-7,-43.6 0,-39 7,-43.6', 1.1, pen.color(look.accent), 0.5, 5);
  pen.dot([0, -38.4], 1.9, pen.style.ink);
  pen.dot([0, -38.4], 1.3, pen.color(look.accent));
}

/** Jarres et fruits déposés au pied de l'escalier. */
function drawOfferings(pen: SettlementPen) {
  for (const [x, y, size] of [
    [-21, 9.4, 1.1],
    [-16.4, 11, 0.85],
    [19, 10.4, 1.05],
  ]) {
    const jar = smoothCurve(
      pointsAround([x, y], '-1.4,-6 -1,-5 -2.8,-3.2 -2.2,-0.6 0,0 2.2,-0.6 2.8,-3.2 1,-5 1.4,-6 0,-6.4 -1.4,-6', size),
      4,
    );
    pen.face(jar, SETTLEMENT_COLORS.clay, { shade: 0.9 });
    pen.line(pointsAround([x, y], '-2.6,-3.4 0,-2.7 2.6,-3.4', size), 0.6, 0.9, 3);
    pen.line(jar, 0.85, 1, 1);
  }
  for (const [x, y] of [
    [14.4, 11],
    [15.8, 11.6],
    [15.2, 10],
  ]) {
    pen.dot([x, y], 1.25, pen.style.ink);
    pen.dot([x, y], 0.85, pen.color(SETTLEMENT_COLORS.red));
  }
  for (const x of [-32, 31]) drawTuft(pen, x, 7);
}
