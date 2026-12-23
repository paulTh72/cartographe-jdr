/**
 * column-temple
 * Le temple à colonnes de la carte du monde, vu de face : marches, porte entre deux rangs de colonnes, fronton et toit
 * bien centrés l'un sur l'autre. Son pied est en (0, 0).
 */
import { drawBrazier } from '../border-posts/pieces/camp-pieces.js';
import { drawGroundShadow, drawPath } from '../settlements/buildings/ground.js';
import type { SettlementPen } from '../settlements/tools/settlement-pen.js';
import { rectangle } from '../settlements/tools/shapes.js';
import type { Point } from '../ships/ship-surfaces.js';
import type { AncientPlaceLook } from './ancient-place-looks.js';
import { drawColumn, drawStones } from './masonry.js';
import { drawDoorway } from './temple-entrances.js';
import { drawPediment } from './temple-roofs.js';

/** Demi-largeur de chaque marche, du bas vers le haut, et leur hauteur. */
const STEP_HALF_WIDTHS = [35, 32, 29];
const STEP_HEIGHT = 3;
/** Profondeur visible du dessus d'une marche, et du sol du temple. */
const TREAD_DEPTH = 1.6;
const FLOOR_DEPTH = 5;
/** Colonnes de devant et du fond, de part et d'autre de l'entrée. */
const FRONT_COLUMNS = [24.5, 16, 7.6];
const BACK_COLUMNS = [21, 12.4];
const COLUMN_HEIGHT = 23;
/** Linteau posé sur les colonnes. */
const BEAM_HALF_WIDTH = 28;
const BEAM_HEIGHT = 4.8;
const BEAM_NOTCHES = 13;

/** Temple à colonnes, sur ses marches, un fronton sculpté au-dessus de l'entrée. */
export function drawColumnTemple(pen: SettlementPen, look: AncientPlaceLook) {
  drawGroundShadow(pen, 2, 1, 50, 9);
  look.drawTree(pen, -43, -4, 23);
  look.drawTree(pen, 43, -4, 20);
  drawPath(pen, '0,3 0,9 -2,18', 15);
  const floorY = drawFrontSteps(pen, look);
  drawInnerHall(pen, floorY - FLOOR_DEPTH + 1, look);
  const column = { kind: look.column, color: look.stone };
  for (const reach of FRONT_COLUMNS)
    for (const side of [-1, 1])
      drawColumn(pen, side * reach, floorY - 0.6, look.columnWidth * 1.08, COLUMN_HEIGHT, column);
  const beamY = floorY - 0.6 - COLUMN_HEIGHT;
  drawBeam(pen, beamY, look);
  drawPediment(pen, [0, beamY - BEAM_HEIGHT], BEAM_HALF_WIDTH, look);
  for (const x of [-27, 27]) drawBrazier(pen, x, 11);
}

/** Marches vues de face, leur dessus éclairé ; rend la hauteur du sol du temple. */
function drawFrontSteps(pen: SettlementPen, look: AncientPlaceLook): number {
  let y = 5;
  STEP_HALF_WIDTHS.forEach((half, i) => {
    const top = y - STEP_HEIGHT,
      treadDepth = i === STEP_HALF_WIDTHS.length - 1 ? FLOOR_DEPTH : TREAD_DEPTH,
      tread: Point[] = [
        [-half, top],
        [-half + treadDepth, top - treadDepth],
        [half - treadDepth, top - treadDepth],
        [half, top],
      ];
    pen.outlinedFace(tread, look.stone, 0.85, { shade: 0.3 });
    pen.fill(tread, pen.light(0.28));
    const riser = rectangle(-half, y, half * 2, STEP_HEIGHT);
    pen.outlinedFace(riser, look.stone, 1.05, { shade: 0.6 });
    for (let k = 0; k < 6; k++) {
      const jointX = half * pen.random(-0.95, 0.95);
      pen.segment([jointX, y - 0.4], [jointX, top + 0.5], 0.45, 0.6);
    }
    y = top - TREAD_DEPTH * 0.6;
  });
  return y;
}

/** La salle derrière les colonnes : mur à l'ombre, second rang de colonnes et porte éclairée. */
function drawInnerHall(pen: SettlementPen, y: number, look: AncientPlaceLook) {
  const wall = rectangle(-19, y, 38, COLUMN_HEIGHT);
  pen.outlinedFace(wall, look.stone, 1, { dark: 0.55, shade: 0.4, drawTexture: () => drawStones(pen, wall) });
  for (const reach of BACK_COLUMNS)
    for (const side of [-1, 1]) {
      const x = side * reach,
        width = look.columnWidth * 0.8;
      drawColumn(pen, x, y + 1, width, COLUMN_HEIGHT, { kind: look.column, color: look.stone });
      pen.fill(rectangle(x - width / 2, y + 1, width, COLUMN_HEIGHT), pen.shadeColor(0.9));
    }
  drawDoorway(pen, 0, y + 0.6, 8.6, 17);
}

/** Linteau aux entailles régulières, posé sur les colonnes. */
function drawBeam(pen: SettlementPen, y: number, look: AncientPlaceLook) {
  pen.outlinedFace(rectangle(-BEAM_HALF_WIDTH, y, BEAM_HALF_WIDTH * 2, BEAM_HEIGHT), look.stone, 1.15, { shade: 0.6 });
  pen.segment([-BEAM_HALF_WIDTH, y - 1.7], [BEAM_HALF_WIDTH, y - 1.7], 0.5, 0.7);
  for (let i = 0; i < BEAM_NOTCHES; i++) {
    const notchX = (BEAM_HALF_WIDTH - 2) * ((i / (BEAM_NOTCHES - 1)) * 2 - 1);
    for (const dx of [-0.5, 0.5]) pen.segment([notchX + dx, y - 2.3], [notchX + dx, y - 4.2], 0.42, 0.7);
  }
}
