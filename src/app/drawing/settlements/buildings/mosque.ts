/**
 * mosque
 * La grande mosquée, ses coupoles renflées et ses minarets.
 * Ordre du dessin : minaret du fond, salle de prière, coupole, façade à arcades, portail, minaret de l'avant.
 */
import { smoothCurve } from '../../sea-waves/wave-brush.js';
import { type Point, pointsAround, readPoints, type Surface } from '../../ships/ship-surfaces.js';
import { drawWindow } from '../tools/openings.js';
import { SETTLEMENT_COLORS } from '../tools/settlement-colors.js';
import type { SettlementPen } from '../tools/settlement-pen.js';
import { bandOf, boxFaces, cylinder, DEPTH_SLOPE, rectangle, rimAt, TOWER_TILT } from '../tools/shapes.js';
import { drawMasonry, surfaceBetween } from '../tools/textures.js';
import { drawFlatHouse, drawPointedArch } from './eastern.js';
import { drawDrum } from './round-towers.js';
import { drawSquareTower } from './square-towers.js';

/** Réglages d'une coupole : côtes, croissant au sommet et frise colorée à la base. */
interface BulbLook {
  ribs?: number;
  hasCrescent?: boolean;
  frieze?: string;
}

/** Profil d'une coupole renflée, de la pointe à la base : part du rayon et part de la hauteur. */
const BULB_PROFILE = '0,0 0.05,0.05 0.14,0.13 0.34,0.25 0.62,0.4 0.88,0.57 1.03,0.74 1.05,0.87 0.97,1';
const BULB_STEPS = 5;
const BULB_RIM_STEPS = 14;
/** Hauteur de la frise et du reflet, en points du profil. */
const FRIEZE_ROWS = 6;
const GLINT_ROWS = [13, 20, 27];

const { ivory: WALL, darkIvory: TRIM, teal: TEAL, gold: GOLD, tilePattern: PATTERN } = SETTLEMENT_COLORS;
const MINARET_WALL = '#f1dfb6';
const BALCONY_FLOOR = '#8a6f4c';
const LANTERN_SHADOW = '#3a2a24';
const PRAYER_HALL_ROOF = '#f7ebcb';
const PORTAL_RECESS = '#a98556';
/** Salle de prière : coin avant gauche, largeur, hauteur et profondeur. */
const HALL = { x: -23, y: -21, width: 40, height: 17, depth: 17 };
/** Grand portail : coin bas gauche, largeur, hauteur et profondeur. */
const PORTAL = { x: -10.5, y: -19.6, width: 15, height: 21.5, depth: 4 };
const MINARET_HEIGHT = 68;
const ROOF_CRESTS = 13;

/** Coupole renflée à pointe, dont la base est centrée en (x, y). */
export function drawBulb(
  pen: SettlementPen,
  x: number,
  y: number,
  radius: number,
  height: number,
  hexColor: string,
  { ribs = 7, hasCrescent = true, frieze }: BulbLook = {},
) {
  const profile = smoothCurve(readPoints(BULB_PROFILE), BULB_STEPS),
    base = profile.length - 1;
  const at = (u: number, row: number): Point => {
    const angle = (u - 0.5) * Math.PI,
      [reach, drop] = profile[row];
    return [
      x + radius * reach * Math.sin(angle),
      y - height * (1 - drop) + radius * reach * 0.24 * Math.cos(angle) * drop,
    ];
  };
  const rim = (row: number) => rimAt((u) => at(u, row), 0, BULB_RIM_STEPS),
    left = profile.map((_, row) => at(0, row)),
    right = profile.map((_, row) => at(1, row));
  pen.face([...left, ...rim(base), ...right.slice().reverse()], hexColor, {
    shadeStart: 0.45,
    shade: 0.95,
    drawTexture: () => {
      drawBulbRibs(pen, at, profile.length, ribs, radius);
      if (frieze) drawFrieze(pen, rim(base), rim(base - FRIEZE_ROWS), rim(base - FRIEZE_ROWS / 2), frieze);
    },
  });
  pen.line(left, 1.25, 1, 1);
  pen.line(right, 1.5, 1, 1);
  pen.line(rim(base), 1.3, 1, 1);
  drawBulbFinial(pen, x, y - height, Math.max(0.75, radius / 11), hasCrescent);
}

/** Côtes d'une coupole et reflet à gauche ; `at` place un point du profil, rang par rang. */
function drawBulbRibs(
  pen: SettlementPen,
  at: (u: number, row: number) => Point,
  rowCount: number,
  ribs: number,
  radius: number,
) {
  const rows: number[] = [];
  for (let row = 6; row < rowCount; row += 3) rows.push(row);
  for (let i = 1; i <= ribs; i++)
    pen.line(
      rows.map((row) => at(i / (ribs + 1), row)),
      0.6,
      0.55,
      2,
    );
  const glint = GLINT_ROWS.map((row, i) => at([0.24, 0.2, 0.19][i], row));
  pen.taperedLine(glint, radius * 0.16, pen.light(0.45), 0.1, 6);
}

/** Frise de losanges à la base d'une coupole. */
function drawFrieze(pen: SettlementPen, bottom: Point[], top: Point[], middle: Point[], hexColor: string) {
  pen.fill([...bottom, ...top.slice().reverse()], pen.color(hexColor));
  pen.line(top, 0.7, 1, 1);
  for (const center of middle.slice(1, -1))
    pen.fill(pointsAround(center, '-0.8,0 0,-1.1 0.8,0 0,1.1'), pen.color(PATTERN));
}

/** Pointe dorée d'une coupole, avec ou sans croissant. */
function drawBulbFinial(pen: SettlementPen, x: number, top: number, scale: number, hasCrescent: boolean) {
  pen.segment([x, top + 1.4], [x, top - 4 * scale], 1.1);
  pen.dot([x, top - 1.6 * scale], 1.25 * scale, pen.style.ink);
  pen.dot([x, top - 1.7 * scale], 0.75 * scale, pen.color(GOLD));
  if (!hasCrescent) return;
  const crescent = Array.from({ length: 9 }, (_, i): Point => {
    const angle = -0.95 + (i / 8) * (Math.PI + 1.9);
    return [x + 2.1 * scale * Math.cos(angle), top + scale * (2.1 * Math.sin(angle) - 6)];
  });
  pen.taperedLine(crescent, 1.9 * scale, pen.style.ink, 0.35, 2);
  pen.taperedLine(crescent, scale, pen.color(GOLD), 0.1, 2);
}

/** Minaret : base carrée, fût effilé à bagues, deux balcons, lanterne ouverte et coupole. */
export function drawMinaret(pen: SettlementPen, x: number, y: number, height: number) {
  const axis = x + 1.4,
    levelY = (share: number) => y - height * share,
    shaft = (from: number, to: number, radius: number) =>
      drawDrum(pen, axis, levelY(from) - 1, radius, height * (to - from), MINARET_WALL, { batter: 0.35 });
  drawSquareTower(pen, x - 4, y, 7, height * 0.2, { depth: 4, wall: MINARET_WALL, windows: 0 });
  drawPointedArch(pen, x - 0.5, y - 1, 3, height * 0.13);
  shaft(0.2, 0.56, 3.1);
  drawTiledRing(pen, axis, levelY(0.3), 3.35);
  drawTiledRing(pen, axis, levelY(0.46), 3.25);
  drawWindow(pen, x + 1, levelY(0.37), 1.1, 2.8);
  drawBalconyFloor(pen, axis, levelY(0.56), 4.9);
  shaft(0.6, 0.8, 2.4);
  drawBalconyRail(pen, axis, levelY(0.56), 4.9);
  drawTiledRing(pen, axis, levelY(0.72), 2.6);
  drawBalconyFloor(pen, axis, levelY(0.8), 3.9);
  const lanternY = levelY(0.84);
  drawDrum(pen, axis, lanternY, 2.3, 6.4, TRIM, { hasStones: false });
  for (const dx of [-1.05, 0.75]) drawPointedArch(pen, axis + dx, lanternY - 0.6, 1.25, 4.8, { fill: LANTERN_SHADOW });
  drawBalconyRail(pen, axis, levelY(0.8), 3.9);
  drawDrum(pen, axis, lanternY - 6, 3, 1.5, MINARET_WALL, { hasStones: false });
  drawBulb(pen, axis, lanternY - 7.4, 3, 8, GOLD, { ribs: 3 });
}

/** Bague de faïence autour d'un fût. */
function drawTiledRing(pen: SettlementPen, x: number, y: number, radius: number) {
  const at = cylinder(x, y, radius, 1.8);
  pen.fill(bandOf(at), pen.color(TEAL));
  for (const v of [0, 1]) pen.line(rimAt(at, v), 0.6, 1, 1);
}

/** Encorbellement et sol d'un balcon. */
function drawBalconyFloor(pen: SettlementPen, x: number, y: number, radius: number) {
  const corbel: Surface = (u, v) => {
    const angle = (u - 0.5) * Math.PI,
      reach = radius - 2 * Math.pow(v, 0.7);
    return [x + reach * Math.sin(angle), y - 3.4 + 3.8 * v + reach * TOWER_TILT * Math.cos(angle)];
  };
  pen.face(bandOf(corbel), TRIM, { shade: 0.8 });
  for (const u of [0.25, 0.42, 0.58, 0.75]) pen.segment(corbel(u, 0.1), corbel(u, 0.9), 0.4, 0.7);
  pen.segment(corbel(0, 0), corbel(0, 1), 0.8);
  pen.segment(corbel(1, 0), corbel(1, 1), 1);
  pen.line(rimAt(corbel, 1), 0.7, 1, 1);
  const floor = Array.from({ length: 20 }, (_, i): Point => {
    const angle = (i * Math.PI) / 10;
    return [x + radius * Math.cos(angle), y - 3.6 + radius * TOWER_TILT * Math.sin(angle)];
  });
  pen.fill(floor, pen.color(BALCONY_FLOOR));
}

/** Garde-corps d'un balcon, dessiné après le fût qu'il entoure. */
function drawBalconyRail(pen: SettlementPen, x: number, y: number, radius: number) {
  const rail = cylinder(x, y - 3.4, radius, 2.6);
  pen.fill(bandOf(rail), pen.color(MINARET_WALL));
  for (let i = 0; i <= 7; i++) pen.segment(rail(i / 7, 0), rail(i / 7, 1), 0.5, 0.9);
  for (const v of [0, 1]) pen.line(rimAt(rail, v), 0.95, 1, 1);
}

/** La grande mosquée, avec un ou deux minarets. */
export function drawMosque(pen: SettlementPen, minarets: 1 | 2) {
  const { x, y, width, height, depth } = HALL,
    roofY = y - height,
    rise = depth * DEPTH_SLOPE;
  if (minarets === 2) drawMinaret(pen, 39, -26, MINARET_HEIGHT);
  drawPrayerHall(pen);
  drawTurret(pen, x + depth + 1, roofY - rise + 2);
  drawTurret(pen, x + width + depth - 5, roofY - rise + 2);
  drawMainDome(pen, x + (width + depth) / 2, roofY - rise / 2);
  drawArcadeFront(pen);
  drawTurret(pen, x + 4.4, roofY + 0.6);
  drawTurret(pen, x + width - 4.4, roofY + 0.6);
  drawGreatPortal(pen);
  drawMinaret(pen, -31, -19, MINARET_HEIGHT);
}

/** Côté fuyant de la salle de prière, ses niches, et son toit plat. */
function drawPrayerHall(pen: SettlementPen) {
  const { x, y, width, height, depth } = HALL,
    { side, top } = boxFaces(x, y, width, height, depth);
  pen.outlinedFace(side, WALL, 1.1, {
    dark: 0.5,
    shade: 0.2,
    drawTexture: () => drawMasonry(pen, surfaceBetween(side[1], side[2], side[3], side[0]), 5, 4, 0.2),
  });
  for (let i = 0; i < 3; i++) {
    const across = (depth * (i + 0.5)) / 3;
    drawPointedArch(pen, x + width + across, y - 2 - across * DEPTH_SLOPE, 3.2, 9.5, { slope: DEPTH_SLOPE });
  }
  pen.outlinedFace(top, PRAYER_HALL_ROOF, 0.9, { shade: 0.25 });
}

/** Grande coupole dorée sur son tambour percé de baies. */
function drawMainDome(pen: SettlementPen, x: number, y: number) {
  drawDrum(pen, x, y + 0.4, 13, 12, WALL, { hasStones: false });
  const windows = cylinder(x, y - 4.8, 13, 7);
  for (let i = 1; i < 10; i++) {
    const narrowing = Math.max(0.45, Math.sin((i / 10) * Math.PI));
    drawPointedArch(pen, ...windows(i / 10, 0.84), 2.2 * narrowing, 4.4);
  }
  drawDrum(pen, x, y - 11.2, 13.7, 1.6, TRIM, { hasStones: false });
  drawBulb(pen, x, y - 12.4, 13, 22, GOLD, { ribs: 9, frieze: TEAL });
}

/** Tourelle d'angle coiffée d'une petite coupole. */
function drawTurret(pen: SettlementPen, x: number, y: number) {
  drawDrum(pen, x, y, 3.6, 4, TRIM, { hasStones: false });
  drawBulb(pen, x, y - 3.8, 3.6, 7, TEAL, { ribs: 3, hasCrescent: false });
}

/** Façade percée d'arcades et bordée de crêtes. */
function drawArcadeFront(pen: SettlementPen) {
  const { x, y, width, height } = HALL,
    front = rectangle(x, y, width, height),
    top = y - height;
  pen.outlinedFace(front, WALL, 1.2, {
    shade: 0.35,
    drawTexture: () => drawMasonry(pen, surfaceBetween(front[1], front[2], front[3], front[0]), 5, 10, 0.18),
  });
  pen.segment([x, top + 2], [x + width, top + 2], 0.7, 0.8);
  for (const archX of [-19.5, -14.2, 8.2, 13.5]) drawPointedArch(pen, archX, y, 4, 11.5);
  for (let i = 0; i < ROOF_CRESTS; i++) {
    const crestX = x + (width * (i + 0.5)) / ROOF_CRESTS,
      crest = pointsAround([crestX, top], '-1,0 -1,-1.5 0,-2.6 1,-1.5 1,0');
    pen.fill(crest, pen.color(WALL));
    pen.outline(crest, 0.6);
  }
}

/** Grand portail : cadre de faïence semé de fleurons, puis porte en arc brisé. */
function drawGreatPortal(pen: SettlementPen) {
  const { x, y, width, height, depth } = PORTAL,
    { front, side, top } = boxFaces(x, y, width, height, depth),
    right = x + width,
    middle = x + width / 2,
    inner = rectangle(x + 2.7, y, width - 5.4, height - 4),
    pattern = pen.color(PATTERN);
  pen.outlinedFace(side, WALL, 1, { dark: 0.5, shade: 0.2 });
  pen.outlinedFace(top, WALL, 0.8);
  pen.face(front, TEAL, { shade: 0.35 });
  for (let i = 0; i < 6; i++) pen.dot([x + 2 + i * 2.2, y - height + 2], 0.62, pattern);
  for (let i = 1; i < 7; i++)
    for (const dotX of [x + 1.4, right - 1.4]) pen.dot([dotX, y - height + 2 + i * 2.7], 0.5, pattern);
  pen.fill(inner, pen.color(WALL));
  pen.outline(inner, 0.7);
  pen.outline(front, 1.25);
  drawPointedArch(pen, middle, y, 7.6, 15.6, { fill: PORTAL_RECESS });
  drawPointedArch(pen, middle, y, 4.6, 9.5, { fill: SETTLEMENT_COLORS.darkWood });
  pen.segment([middle, y], [middle, y - 9], 0.6);
}

/** Maison à toit plat coiffée d'une coupole. */
export function drawDomedHouse(
  pen: SettlementPen,
  x: number,
  y: number,
  width: number,
  height: number,
  { dome, wall = WALL, hasDoor = true }: { dome: string; wall?: string; hasDoor?: boolean },
) {
  const depth = 9,
    domeX = x + (width + depth) / 2,
    domeY = y - height - 1,
    radius = width * 0.32;
  drawFlatHouse(pen, [x, y, width, height, { depth, hasDoor, wall }]);
  drawDrum(pen, domeX, domeY, radius, 2.6, TRIM, { hasStones: false });
  drawBulb(pen, domeX, domeY - 2.4, radius, radius * 1.75, dome, { ribs: 4, hasCrescent: false });
}
