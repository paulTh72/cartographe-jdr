/**
 * farm-buildings
 * Morceaux des fermes et des moulins : maison ou grange vue de trois quarts (long mur de face, pignon à l'ombre
 * sur la droite), botte de foin, champ labouré, clôture et arbre. Chaque morceau se peint en couches : aplat,
 * ombre à droite, hachures, contour effilé, rehauts.
 */
import { activeMapStyle } from '../../core/render-style.js';
import { foliageColors, treePaintFor, type TreeSpecies } from '../forest/tree-paint.js';
import { TREE_DRAWERS } from '../forest/tree-species.js';
import { randomBetween, type VariantRandom } from '../grass/grass-brush.js';
import {
  drawGroundShadow,
  drawHatches,
  fillFace,
  insidePolygon,
  penOutline,
  penStroke,
  type Point,
} from './countryside-brush.js';
import type { CountrysideTones, MaterialTones } from './countryside-tones.js';

/** Fuite de la profondeur d'un bâtiment, vers le haut à droite (part de la profondeur en x et en y). */
const DEPTH_SLANT_X = 0.55;
const DEPTH_SLANT_Y = -0.5;
/** Débord du toit au-delà des murs. */
const ROOF_OVERHANG = 0.6;
/** Épaisseur du contour des bâtiments, et des hachures. */
const OUTLINE_WIDTH = 0.34;
const HATCH_WIDTH = 0.2;
/** Écart des brins de chaume, et des rangs de tuiles. */
const THATCH_SPACING = 0.75;
const TILE_ROW_SPACING = 1.1;

/** Une maison ou une grange : posée par le coin bas gauche de son mur de face. */
export interface BuildingShape {
  x: number;
  y: number;
  length: number;
  wallHeight: number;
  roofHeight: number;
  depth: number;
  walls: MaterialTones;
  roof: MaterialTones;
  roofKind: 'thatch' | 'tile';
  door: 'cottage' | 'barn';
  windows: number;
  /** Murs à colombages (maison) ou en planches (grange). */
  facing?: 'timber' | 'planks';
  chimney?: boolean;
}

/** Les sommets utiles d'un bâtiment. */
interface BuildingPoints {
  front: Point[];
  gable: Point[];
  roof: Point[];
  ridgeEnd: Point;
  backEave: Point;
}

/** Calcule le mur de face, le pignon et le pan de toit visible. */
function buildingPoints(shape: BuildingShape): BuildingPoints {
  const { x, y, length, wallHeight, roofHeight, depth } = shape;
  const backX = depth * DEPTH_SLANT_X,
    backY = depth * DEPTH_SLANT_Y,
    top = y - wallHeight,
    right = x + length;
  const apex: Point = [right + backX / 2, top + backY / 2 - roofHeight];
  const ridgeStart: Point = [x - ROOF_OVERHANG + backX / 2, top + backY / 2 - roofHeight];
  const ridgeEnd: Point = [apex[0] + ROOF_OVERHANG, apex[1]];
  return {
    front: [
      [x, y],
      [right, y],
      [right, top],
      [x, top],
    ],
    gable: [[right, y], [right + backX, y + backY], [right + backX, top + backY], apex, [right, top]],
    roof: [[x - ROOF_OVERHANG, top + 0.2], [right + ROOF_OVERHANG, top + 0.2], ridgeEnd, ridgeStart],
    ridgeEnd,
    backEave: [right + backX + ROOF_OVERHANG * 0.6, top + backY + 0.2],
  };
}

/** Dessine une maison ou une grange, en couches. */
export function drawBuilding(
  c: CanvasRenderingContext2D,
  tones: CountrysideTones,
  random: VariantRandom,
  shape: BuildingShape,
) {
  const points = buildingPoints(shape);
  drawGroundShadow(c, tones, shape.x + shape.length * 0.6, shape.y, shape.length * 0.75);
  paintGable(c, tones, shape, points.gable);
  paintFrontWall(c, tones, shape, points.front);
  paintRoof(c, tones, random, shape, points);
  penOutline(c, tones, points.gable, OUTLINE_WIDTH);
  penOutline(c, tones, points.front, OUTLINE_WIDTH);
  penOutline(c, tones, points.roof, OUTLINE_WIDTH);
  penStroke(c, points.ridgeEnd, points.backEave, OUTLINE_WIDTH, tones.ink);
  if (shape.chimney) drawChimney(c, tones, points.roof);
}

/** Pignon à l'ombre : aplat foncé et hachures verticales serrées. */
function paintGable(c: CanvasRenderingContext2D, tones: CountrysideTones, shape: BuildingShape, gable: Point[]) {
  fillFace(c, tones, gable, shape.walls[2]);
  insidePolygon(c, gable, () => {
    const lines: number[][] = [];
    for (let x = gable[0][0] + 0.5; x < gable[1][0]; x += 0.7)
      lines.push([x, shape.y + 1, x, shape.y - shape.wallHeight * 2.5]);
    drawHatches(c, lines, HATCH_WIDTH, tones.hatch);
  });
}

/** Mur de face éclairé : aplat, ombre du débord de toit, colombages ou planches, porte et fenêtres. */
function paintFrontWall(c: CanvasRenderingContext2D, tones: CountrysideTones, shape: BuildingShape, front: Point[]) {
  const { x, y, length, wallHeight } = shape;
  fillFace(c, tones, front, shape.walls[1]);
  insidePolygon(c, front, () => {
    // l'ombre du débord de toit sur le haut du mur
    c.fillStyle = shape.walls[2];
    c.globalAlpha = 0.55;
    c.fillRect(x, y - wallHeight, length, wallHeight * 0.22);
    c.globalAlpha = 1;
    if (shape.facing) drawFacing(c, tones, shape);
    penStroke(c, [x + 0.3, y - 0.35], [x + length * 0.45, y - 0.3], 0.35, shape.walls[0]);
  });
  if (shape.door === 'barn') drawBarnDoor(c, tones, shape);
  else drawCottageDoor(c, tones, shape);
  drawWindows(c, tones, shape);
}

/** Colombages en croix ou planches verticales sur le mur de face. */
function drawFacing(c: CanvasRenderingContext2D, tones: CountrysideTones, shape: BuildingShape) {
  const { x, y, length, wallHeight } = shape,
    top = y - wallHeight,
    lines: number[][] = [];
  if (shape.facing === 'planks') {
    for (let plankX = x + 0.8; plankX < x + length; plankX += 0.9) lines.push([plankX, y, plankX, top]);
    drawHatches(c, lines, HATCH_WIDTH * 0.8, tones.hatch);
    return;
  }
  const bays = Math.max(2, Math.round(length / 2.4)),
    bay = length / bays;
  lines.push([x, top + wallHeight * 0.45, x + length, top + wallHeight * 0.45]);
  for (let i = 1; i < bays; i++) lines.push([x + i * bay, y, x + i * bay, top]);
  for (let i = 0; i < bays; i += 2) lines.push([x + i * bay, top + wallHeight * 0.45, x + (i + 1) * bay, top]);
  drawHatches(c, lines, HATCH_WIDTH * 1.4, tones.beam);
}

/** Porte cintrée de maison, avec son seuil clair. */
function drawCottageDoor(c: CanvasRenderingContext2D, tones: CountrysideTones, shape: BuildingShape) {
  const doorWidth = Math.min(1.3, shape.length * 0.16),
    doorHeight = shape.wallHeight * 0.58,
    doorX = shape.x + shape.length * 0.32;
  c.fillStyle = tones.opening;
  c.beginPath();
  c.moveTo(doorX, shape.y);
  c.lineTo(doorX, shape.y - doorHeight + doorWidth / 2);
  c.quadraticCurveTo(
    doorX + doorWidth / 2,
    shape.y - doorHeight - doorWidth * 0.2,
    doorX + doorWidth,
    shape.y - doorHeight + doorWidth / 2,
  );
  c.lineTo(doorX + doorWidth, shape.y);
  c.fill();
  penStroke(c, [doorX - 0.3, shape.y + 0.05], [doorX + doorWidth + 0.3, shape.y + 0.05], 0.3, tones.stone[0]);
}

/** Grande porte de grange à deux battants, renforcée d'une croix. */
function drawBarnDoor(c: CanvasRenderingContext2D, tones: CountrysideTones, shape: BuildingShape) {
  const doorWidth = shape.length * 0.36,
    doorHeight = shape.wallHeight * 0.78,
    doorX = shape.x + (shape.length - doorWidth) / 2,
    door: Point[] = [
      [doorX, shape.y],
      [doorX + doorWidth, shape.y],
      [doorX + doorWidth, shape.y - doorHeight],
      [doorX, shape.y - doorHeight],
    ];
  fillFace(c, tones, door, tones.wood[1]);
  drawHatches(
    c,
    [
      [doorX, shape.y, doorX + doorWidth, shape.y - doorHeight],
      [doorX + doorWidth, shape.y, doorX, shape.y - doorHeight],
      [doorX + doorWidth / 2, shape.y, doorX + doorWidth / 2, shape.y - doorHeight],
    ],
    HATCH_WIDTH * 1.3,
    tones.beam,
  );
  penOutline(c, tones, door, OUTLINE_WIDTH * 0.7);
}

/** Petites fenêtres sombres, chacune avec un appui clair. */
function drawWindows(c: CanvasRenderingContext2D, tones: CountrysideTones, shape: BuildingShape) {
  const size = Math.min(0.95, shape.wallHeight * 0.22),
    windowY = shape.y - shape.wallHeight * 0.68;
  for (let i = 0; i < shape.windows; i++) {
    const windowX = shape.x + shape.length * (0.58 + i * 0.2);
    if (windowX + size > shape.x + shape.length - 0.4) break;
    c.fillStyle = tones.opening;
    c.fillRect(windowX, windowY, size, size);
    penStroke(
      c,
      [windowX - 0.15, windowY + size + 0.1],
      [windowX + size + 0.15, windowY + size + 0.1],
      0.25,
      tones.stone[0],
    );
  }
}

/** Pan de toit : aplat, chaume en brins ou tuiles en rangs, ombre près du faîte, rehaut, rive du pignon. */
function paintRoof(
  c: CanvasRenderingContext2D,
  tones: CountrysideTones,
  random: VariantRandom,
  shape: BuildingShape,
  points: BuildingPoints,
) {
  const roof = points.roof;
  fillFace(c, tones, roof, shape.roof[1]);
  insidePolygon(c, roof, () => {
    if (shape.roofKind === 'thatch') drawThatch(c, random, shape, roof);
    else drawTiles(c, shape, roof);
    // la moitié droite du pan, vers le pignon, est un peu plus sombre
    c.globalAlpha = 0.25;
    c.fillStyle = shape.roof[2];
    c.fillRect(roof[0][0] + (roof[1][0] - roof[0][0]) * 0.72, roof[3][1] - 1, shape.length, shape.roofHeight + 3);
    c.globalAlpha = 1;
  });
  penStroke(
    c,
    [roof[3][0] + 0.3, roof[3][1] + 0.35],
    [roof[3][0] + (roof[2][0] - roof[3][0]) * 0.55, roof[2][1] + 0.35],
    0.45,
    shape.roof[0],
  );
  penStroke(c, points.ridgeEnd, points.backEave, 0.9, shape.roof[2]);
}

/** Brins de chaume qui descendent du faîte vers l'égout, en deux rangs inégaux. */
function drawThatch(c: CanvasRenderingContext2D, random: VariantRandom, shape: BuildingShape, roof: Point[]) {
  const [eaveLeft, eaveRight, , ridgeLeft] = roof,
    slopeX = ridgeLeft[0] - eaveLeft[0],
    slopeY = ridgeLeft[1] - eaveLeft[1],
    lines: number[][] = [];
  for (let along = 0.3; along < eaveRight[0] - eaveLeft[0]; along += THATCH_SPACING) {
    const startShare = randomBetween(random, 0.05, 0.35),
      endShare = randomBetween(random, 0.55, 0.98);
    const baseX = eaveLeft[0] + along;
    lines.push([
      baseX + slopeX * startShare,
      eaveLeft[1] + slopeY * startShare,
      baseX + slopeX * endShare,
      eaveLeft[1] + slopeY * endShare,
    ]);
  }
  drawHatches(c, lines, HATCH_WIDTH, shape.roof[2]);
  penStroke(c, [eaveLeft[0], eaveLeft[1] - 0.25], [eaveRight[0], eaveRight[1] - 0.25], 0.5, shape.roof[2]);
}

/** Rangs de tuiles parallèles à l'égout, coupés de petits joints. */
function drawTiles(c: CanvasRenderingContext2D, shape: BuildingShape, roof: Point[]) {
  const [eaveLeft, eaveRight, , ridgeLeft] = roof,
    slopeX = ridgeLeft[0] - eaveLeft[0],
    slopeY = ridgeLeft[1] - eaveLeft[1],
    rows = Math.max(2, Math.round(Math.abs(slopeY) / TILE_ROW_SPACING)),
    lines: number[][] = [];
  for (let row = 1; row <= rows; row++) {
    const share = row / (rows + 1),
      rowY = eaveLeft[1] + slopeY * share,
      rowX = eaveLeft[0] + slopeX * share;
    lines.push([rowX, rowY, rowX + eaveRight[0] - eaveLeft[0], rowY]);
    for (let jointX = rowX + (row % 2) * 0.6; jointX < rowX + eaveRight[0] - eaveLeft[0]; jointX += 1.2)
      lines.push([jointX, rowY, jointX + slopeX / (rows + 1), rowY + slopeY / (rows + 1)]);
  }
  drawHatches(c, lines, HATCH_WIDTH * 0.9, shape.roof[2]);
}

/** Cheminée de pierre sur le pan de toit, côté pignon. */
function drawChimney(c: CanvasRenderingContext2D, tones: CountrysideTones, roof: Point[]) {
  const baseX = roof[0][0] + (roof[1][0] - roof[0][0]) * 0.74,
    baseY = roof[0][1] + (roof[3][1] - roof[0][1]) * 0.7,
    chimney: Point[] = [
      [baseX, baseY + 0.4],
      [baseX + 1.1, baseY + 0.4],
      [baseX + 1.1, baseY - 1.8],
      [baseX, baseY - 1.8],
    ];
  fillFace(c, tones, chimney, tones.stone[1]);
  insidePolygon(c, chimney, () =>
    fillFace(
      c,
      tones,
      [
        [baseX + 0.6, baseY + 1],
        [baseX + 1.2, baseY + 1],
        [baseX + 1.2, baseY - 2],
        [baseX + 0.6, baseY - 2],
      ],
      tones.stone[2],
    ),
  );
  penOutline(c, tones, chimney, OUTLINE_WIDTH * 0.8);
}

/** Botte de foin en dôme : aplat doré, ombre à droite, brins qui tombent, rehaut en haut à gauche. */
export function drawHaystack(
  c: CanvasRenderingContext2D,
  tones: CountrysideTones,
  random: VariantRandom,
  x: number,
  y: number,
  size: number,
) {
  const outline: Point[] = [];
  for (let i = 0; i <= 10; i++) {
    const angle = Math.PI + (i / 10) * Math.PI;
    outline.push([x + Math.cos(angle) * size, y + Math.sin(angle) * size * 1.15]);
  }
  drawGroundShadow(c, tones, x + size * 0.3, y, size * 1.3);
  fillFace(c, tones, outline, tones.wheat[1]);
  insidePolygon(c, outline, () => {
    fillFace(
      c,
      tones,
      outline.map(([pointX, pointY]) => [pointX + size * 0.55, pointY + size * 0.1] as Point),
      tones.wheat[2],
    );
    const straws: number[][] = [];
    for (let i = 0; i < 9; i++) {
      const strawX = x - size * 0.85 + (i / 8) * size * 1.7,
        lean = (strawX - x) * 0.25;
      straws.push([
        strawX - lean,
        y - size * randomBetween(random, 0.75, 1.05),
        strawX + lean,
        y - size * randomBetween(random, 0.05, 0.3),
      ]);
    }
    drawHatches(c, straws, HATCH_WIDTH, tones.hatch);
  });
  penStroke(c, [x - size * 0.75, y - size * 0.7], [x - size * 0.1, y - size * 1.08], 0.4, tones.wheat[0]);
  // le contour : deux coups de plume, du pied au sommet de chaque côté, plus appuyé à droite
  penStroke(c, [x - size, y], [x, y - size * 1.15], OUTLINE_WIDTH, tones.ink, -0.28);
  penStroke(c, [x, y - size * 1.15], [x + size, y], OUTLINE_WIDTH * 1.3, tones.ink, -0.28);
  penStroke(c, [x - size, y], [x + size, y], OUTLINE_WIDTH * 1.1, tones.ink);
}

/** Champ en losange vu de biais, rayé de sillons ; `furrowColor` foncé sur fond `fieldColor`. */
export function drawField(
  c: CanvasRenderingContext2D,
  tones: CountrysideTones,
  field: Point[],
  colors: MaterialTones,
  furrows: number,
) {
  fillFace(c, tones, field, colors[1]);
  const [start, end, , before] = field,
    lines: number[][] = [];
  for (let i = 1; i < furrows; i++) {
    const share = i / furrows;
    lines.push([
      start[0] + (before[0] - start[0]) * share,
      start[1] + (before[1] - start[1]) * share,
      end[0] + (field[2][0] - end[0]) * share,
      end[1] + (field[2][1] - end[1]) * share,
    ]);
  }
  const onParchment = tones.mode === 'ink' || tones.mode === 'mono';
  drawHatches(c, lines, HATCH_WIDTH * 1.1, onParchment ? tones.hatch : colors[2]);
  penStroke(c, [before[0] + 0.3, before[1] + 0.3], [field[2][0] - 0.3, field[2][1] + 0.3], 0.35, colors[0]);
  if (onParchment) penOutline(c, tones, field, HATCH_WIDTH);
}

/** Clôture de piquets reliés par deux lisses, le long de `from` → `to`. */
export function drawFence(c: CanvasRenderingContext2D, tones: CountrysideTones, from: Point, to: Point, posts: number) {
  const color = tones.beam;
  for (let i = 0; i <= posts; i++) {
    const share = i / posts,
      postX = from[0] + (to[0] - from[0]) * share,
      postY = from[1] + (to[1] - from[1]) * share;
    penStroke(c, [postX, postY + 0.3], [postX + 0.05, postY - 1.7], 0.38, color);
  }
  penStroke(c, [from[0], from[1] - 0.6], [to[0], to[1] - 0.6], 0.3, color);
  penStroke(c, [from[0], from[1] - 1.3], [to[0], to[1] - 1.3], 0.28, color);
}

/** Arbre d'une essence des forêts, peint comme dans les forêts du style courant. */
export function drawFarmTree(c: CanvasRenderingContext2D, species: TreeSpecies, x: number, y: number, size: number) {
  const paint = treePaintFor(activeMapStyle.current);
  TREE_DRAWERS[species](c, x, y, size, foliageColors(paint, species), paint, 0);
}
