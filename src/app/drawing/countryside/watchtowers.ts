/**
 * watchtowers
 * Les trois tours de guet de la carte du monde, dessinées une fois pour toutes :
 *  - le poste de bois : cabane de guet sur quatre jambes croisillonnées, avec son échelle ;
 *  - la tour à feu : tour ronde de pierre sur un rocher, un feu d'alerte en haut ;
 *  - la tour à hourd : tour carrée de pierre coiffée d'une galerie de bois et d'un toit pointu.
 */
import {
  drawGroundShadow,
  drawHatches,
  fillFace,
  insidePolygon,
  penOutline,
  penStroke,
  type Point,
} from './countryside-brush.js';
import type { CountrysideTones } from './countryside-tones.js';

/** Épaisseur du contour, et des hachures. */
const OUTLINE_WIDTH = 0.34;
const HATCH_WIDTH = 0.2;
/** Écart des hachures sur un côté à l'ombre. */
const SHADE_HATCH_SPACING = 0.45;

/** Hachures verticales serrées dans une face à l'ombre. */
function hatchShadedFace(c: CanvasRenderingContext2D, tones: CountrysideTones, face: Point[]) {
  const left = Math.min(...face.map((point) => point[0])),
    right = Math.max(...face.map((point) => point[0])),
    top = Math.min(...face.map((point) => point[1])),
    bottom = Math.max(...face.map((point) => point[1])),
    hatches: number[][] = [];
  for (let x = left + 0.2; x < right; x += SHADE_HATCH_SPACING) hatches.push([x, bottom + 0.5, x, top - 0.5]);
  insidePolygon(c, face, () => drawHatches(c, hatches, HATCH_WIDTH, tones.hatch));
}

/** Toit en pyramide : pan éclairé à gauche, pan à l'ombre à droite, rehaut sur l'arête. */
function drawPyramidRoof(c: CanvasRenderingContext2D, tones: CountrysideTones, left: Point, right: Point, apex: Point) {
  const middle: Point = [(left[0] + right[0]) / 2 + 0.6, left[1]];
  const litSide: Point[] = [left, middle, apex],
    shadedSide: Point[] = [middle, right, apex];
  fillFace(c, tones, litSide, tones.tile[1]);
  fillFace(c, tones, shadedSide, tones.tile[2]);
  const rows: number[][] = [];
  for (let share = 0.25; share < 0.9; share += 0.22)
    rows.push([left[0] + (apex[0] - left[0]) * share, left[1] + (apex[1] - left[1]) * share, middle[0] + (apex[0] - middle[0]) * share, left[1] + (apex[1] - left[1]) * share + 0.25]);
  drawHatches(c, rows, HATCH_WIDTH, tones.hatch);
  hatchShadedFace(c, tones, shadedSide);
  penStroke(c, [left[0] + 0.5, left[1] - 0.4], [apex[0] - 0.2, apex[1] + 0.6], 0.4, tones.tile[0]);
  penOutline(c, tones, [left, right, apex], OUTLINE_WIDTH);
  penStroke(c, middle, apex, OUTLINE_WIDTH * 0.7, tones.ink);
}

/** Le poste de bois. */
function drawWoodenLookout(c: CanvasRenderingContext2D, tones: CountrysideTones) {
  drawGroundShadow(c, tones, 0.8, 6, 5);
  // jambes de derrière, plus fines, puis croisillons et jambes de devant
  penStroke(c, [-1.6, 4.8], [-0.9, -6.4], 0.45, tones.beam, 0.01);
  penStroke(c, [4, 4.8], [2.6, -6.4], 0.45, tones.beam, 0.01);
  drawHatches(c, [[-3, 6, 2.3, -1.5], [3, 6, -2.3, -1.5], [-2.3, -1.5, 1.9, -6], [2.3, -1.5, -1.9, -6], [-2.6, 2.3, 2.6, 2.3]], 0.4, tones.beam);
  penStroke(c, [-3.3, 6], [-1.9, -6], 0.75, tones.wood[1], 0.01);
  penStroke(c, [3.3, 6], [1.9, -6], 0.85, tones.beam, 0.01);
  penStroke(c, [-3.1, 5.6], [-2, -5], 0.25, tones.wood[0], 0.01);
  // échelle jusqu'à la cabane
  penStroke(c, [-0.9, 6.2], [-0.5, -6], 0.3, tones.beam, 0.01);
  penStroke(c, [0.6, 6.2], [0.7, -6], 0.3, tones.beam, 0.01);
  const rungs: number[][] = [];
  for (let y = 5; y > -6; y -= 1.2) rungs.push([-0.8, y, 0.7, y]);
  drawHatches(c, rungs, HATCH_WIDTH * 1.2, tones.beam);
  drawLookoutCabin(c, tones);
}

/** La cabane du poste de bois, et son toit pointu. */
function drawLookoutCabin(c: CanvasRenderingContext2D, tones: CountrysideTones) {
  const front: Point[] = [[-2.8, -5.6], [2.6, -5.6], [2.6, -9.2], [-2.8, -9.2]],
    side: Point[] = [[2.6, -5.6], [3.9, -6.6], [3.9, -10], [2.6, -9.2]];
  fillFace(c, tones, side, tones.wood[2]);
  hatchShadedFace(c, tones, side);
  fillFace(c, tones, front, tones.wood[1]);
  insidePolygon(c, front, () => {
    const planks: number[][] = [];
    for (let x = -2.2; x < 2.6; x += 0.8) planks.push([x, -5.6, x + 0.05, -7.6]);
    drawHatches(c, planks, HATCH_WIDTH, tones.hatch);
    c.fillStyle = tones.opening;
    c.fillRect(-2.8, -9.2, 5.4, 1.5);
    penStroke(c, [-2.5, -6], [-2.4, -7.4], 0.35, tones.wood[0]);
  });
  penOutline(c, tones, side, OUTLINE_WIDTH);
  penOutline(c, tones, front, OUTLINE_WIDTH);
  drawPyramidRoof(c, tones, [-3.6, -9.1], [4.5, -9.4], [0.4, -13.6]);
  penStroke(c, [0.4, -13.6], [0.4, -15.4], 0.3, tones.ink, 0.01);
  fillFace(c, tones, [[0.5, -15.4], [2.6, -14.9], [0.5, -14.3]], tones.tile[1]);
}

/** La tour à feu. */
function drawBeaconTower(c: CanvasRenderingContext2D, tones: CountrysideTones) {
  const rock: Point[] = [[-6, 6.2], [6.4, 6.2], [5, 3.6], [2.6, 2.6], [-2.4, 2.4], [-4.8, 3.8]];
  drawGroundShadow(c, tones, 1, 6.2, 6.5);
  fillFace(c, tones, rock, tones.stone[1]);
  insidePolygon(c, rock, () => fillFace(c, tones, [[1.5, 7], [7, 7], [6, 2], [1, 2]], tones.stone[2]));
  drawHatches(c, [[-4.6, 5.6, -2.8, 3.6], [-1.6, 5.8, 0, 3.4], [2.6, 5.8, 4, 3.6], [4.2, 5.8, 5.4, 4.2]], HATCH_WIDTH, tones.hatch);
  penOutline(c, tones, rock, OUTLINE_WIDTH);
  drawRoundTowerBody(c, tones);
  drawBeacon(c, tones, 0, -9.4);
}

/** Le fût rond de la tour à feu : modelé par bandes, assises de pierre courbes, créneaux. */
function drawRoundTowerBody(c: CanvasRenderingContext2D, tones: CountrysideTones) {
  const body: Point[] = [[-2.7, 3], [-1.4, 3.6], [1.4, 3.6], [2.7, 3], [2.5, -7.5], [-2.5, -7.5]];
  fillFace(c, tones, body, tones.stone[1]);
  insidePolygon(c, body, () => {
    fillFace(c, tones, [[1, 4], [3, 4], [3, -8], [0.9, -8]], tones.stone[2]);
    fillFace(c, tones, [[-2.3, 4], [-1.3, 4], [-1.3, -8], [-2.3, -8]], tones.stone[0]);
    const courses: number[][] = [];
    for (let y = -6; y < 3.5; y += 1.4) courses.push([-2.7, y, 2.7, y + 0.5]);
    drawHatches(c, courses, HATCH_WIDTH, tones.hatch);
    hatchShadedFace(c, tones, [[1.2, 4], [3, 4], [3, -8], [1.2, -8]]);
  });
  c.fillStyle = tones.opening;
  c.fillRect(-0.3, -3.4, 0.6, 1.8);
  penOutline(c, tones, body, OUTLINE_WIDTH);
  for (let x = -2.6; x < 2.6; x += 1.4) {
    const merlon: Point[] = [[x, -7.4], [x + 0.9, -7.4], [x + 0.9, -8.6], [x, -8.6]];
    fillFace(c, tones, merlon, x > 0.5 ? tones.stone[2] : tones.stone[1]);
    penOutline(c, tones, merlon, OUTLINE_WIDTH * 0.7);
  }
}

/** Feu d'alerte dans sa corbeille de fer : trois flammes l'une dans l'autre. */
function drawBeacon(c: CanvasRenderingContext2D, tones: CountrysideTones, x: number, y: number) {
  drawHatches(c, [[x - 1.2, y + 1.2, x - 0.6, y - 0.4], [x + 1.2, y + 1.2, x + 0.6, y - 0.4], [x - 1.3, y - 0.3, x + 1.3, y - 0.3]], 0.3, tones.ink);
  const flameLayers: [number, string][] = [
    [1, tones.flame[2]],
    [0.72, tones.flame[1]],
    [0.4, tones.flame[0]],
  ];
  for (const [size, color] of flameLayers) {
    c.fillStyle = color;
    c.beginPath();
    c.moveTo(x - 1.3 * size, y - 0.3);
    c.quadraticCurveTo(x - 1.4 * size, y - 2.4 * size, x + 0.3, y - 4 * size - 0.3);
    c.quadraticCurveTo(x + 0.1, y - 2 * size, x + 1.3 * size, y - 1.6 * size - 0.3);
    c.quadraticCurveTo(x + 1.5 * size, y - 0.6, x - 1.3 * size, y - 0.3);
    c.fill();
  }
  penStroke(c, [x - 1.3, y - 0.3], [x + 0.3, y - 4.3], OUTLINE_WIDTH * 0.8, tones.ink, -0.2);
}

/** La tour à hourd. */
function drawHoardTower(c: CanvasRenderingContext2D, tones: CountrysideTones) {
  const front: Point[] = [[-2.8, 6], [2, 6], [1.7, -6], [-2.4, -6]],
    side: Point[] = [[2, 6], [3.6, 4.8], [3.2, -7], [1.7, -6]];
  drawGroundShadow(c, tones, 1, 6, 5.5);
  fillFace(c, tones, side, tones.stone[2]);
  hatchShadedFace(c, tones, side);
  fillFace(c, tones, front, tones.stone[1]);
  insidePolygon(c, front, () => {
    const courses: number[][] = [];
    for (let y = -4.6; y < 6; y += 1.3) courses.push([-3, y, 2.2, y + 0.1]);
    for (let y = -4.6; y < 6; y += 2.6) courses.push([-0.6, y, -0.6, y + 1.3], [1, y + 1.3, 1, y + 2.6]);
    drawHatches(c, courses, HATCH_WIDTH, tones.hatch);
    penStroke(c, [-2.5, 5.4], [-2.2, -5.4], 0.45, tones.stone[0]);
  });
  c.fillStyle = tones.opening;
  c.fillRect(-0.7, -1.6, 0.5, 1.9);
  c.fillRect(-0.7, 3.4, 1.4, 2.6);
  penOutline(c, tones, side, OUTLINE_WIDTH);
  penOutline(c, tones, front, OUTLINE_WIDTH);
  drawHoarding(c, tones);
}

/** La galerie de bois en surplomb, ses corbeaux et son toit. */
function drawHoarding(c: CanvasRenderingContext2D, tones: CountrysideTones) {
  const front: Point[] = [[-3.8, -5.8], [2.8, -5.8], [2.8, -8.6], [-3.8, -8.6]],
    side: Point[] = [[2.8, -5.8], [4.6, -7.1], [4.6, -9.9], [2.8, -8.6]];
  drawHatches(c, [[-2.4, -4.6, -3.4, -5.9], [1.7, -4.6, 2.5, -5.9], [-0.4, -4.6, -0.4, -5.9]], 0.45, tones.beam);
  fillFace(c, tones, side, tones.wood[2]);
  hatchShadedFace(c, tones, side);
  fillFace(c, tones, front, tones.wood[1]);
  insidePolygon(c, front, () => {
    const planks: number[][] = [];
    for (let x = -3.1; x < 2.8; x += 0.75) planks.push([x, -5.8, x + 0.05, -8.6]);
    drawHatches(c, planks, HATCH_WIDTH, tones.hatch);
    c.fillStyle = tones.opening;
    for (let x = -2.9; x < 2.4; x += 1.6) c.fillRect(x, -7.9, 0.5, 1.1);
  });
  penOutline(c, tones, side, OUTLINE_WIDTH);
  penOutline(c, tones, front, OUTLINE_WIDTH);
  drawPyramidRoof(c, tones, [-4.6, -8.5], [5.4, -8.9], [0.3, -14.2]);
}

/** Les trois tours de guet, dans l'ordre de la planche. */
export const WATCHTOWER_VARIANTS = [drawWoodenLookout, drawBeaconTower, drawHoardTower];
