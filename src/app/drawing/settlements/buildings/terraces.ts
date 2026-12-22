/**
 * terraces
 * Les étages de la cité en terrasses : murs de soutènement arrondis sous un sol d'herbe, et le palais à coupole.
 */
import type { Point } from '../../ships/ship-surfaces.js';
import { SETTLEMENT_COLORS } from '../tools/settlement-colors.js';
import type { SettlementPen } from '../tools/settlement-pen.js';
import { drawBulb } from './mosque.js';
import { drawDrum, drawRoundTower } from './round-towers.js';
import { drawSquareTower } from './square-towers.js';
import { drawWall } from './walls.js';

/** Milieu de toutes les terrasses. */
const TERRACE_CENTER = 2;
const TERRACE_STEPS = 12;

/** Terrasse demi-ronde : son mur avant et le sol au-dessus. */
export function drawTerrace(pen: SettlementPen, y: number, radiusX: number, radiusY: number, height: number) {
  const base = Array.from({ length: TERRACE_STEPS + 1 }, (_, i): Point => {
    const angle = (i / TERRACE_STEPS) * Math.PI;
    return [TERRACE_CENTER - radiusX * Math.cos(angle), y + radiusY * Math.sin(angle)];
  });
  const front = base.map(([x, baseY]): Point => [x, baseY - height]),
    back = base.map(([x, baseY]): Point => [x, y - height - (baseY - y)]);
  pen.face([...front, ...back.slice().reverse()], SETTLEMENT_COLORS.grass, { shade: 0.3 });
  pen.line(back, 1);
  drawWall(pen, base, height, { hasMerlons: false, shade: 1.1 });
}

/** Palais blanc à coupole dorée, au sommet des terrasses. */
export function drawTerracePalace(pen: SettlementPen) {
  const { white, copper, gold } = SETTLEMENT_COLORS;
  drawRoundTower(pen, -14, 0, 4.6, 26, { wall: white, roof: copper, roofHeight: 16 });
  drawRoundTower(pen, 12, 0, 4.6, 22, { wall: white, roof: copper, roofHeight: 14 });
  drawSquareTower(pen, -8, 1, 13, 23, { depth: 8, wall: white, windows: 1, top: 'spire', roof: copper, roofHeight: 5 });
  drawDrum(pen, 2.5, -28, 6.3, 6, white, { hasStones: false });
  drawBulb(pen, 2.5, -33, 6.2, 12, gold, { ribs: 5, hasCrescent: false });
}
