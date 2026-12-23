/**
 * harbor-tower
 * La tour de la capitainerie : lanterne vitrée sous un toit pointu ou un bulbe, tour crénelée, ou vigie de bois.
 */
import { smoothCurve } from '../../sea-waves/wave-brush.js';
import { pointsAround } from '../../ships/ship-surfaces.js';
import { drawCone, drawDrum, drawFlag } from '../../settlements/buildings/round-towers.js';
import { drawSquareTower } from '../../settlements/buildings/square-towers.js';
import { drawWindow } from '../../settlements/tools/openings.js';
import { SETTLEMENT_COLORS } from '../../settlements/tools/settlement-colors.js';
import type { SettlementPen } from '../../settlements/tools/settlement-pen.js';
import type { PortLook } from '../port-looks.js';

const { wood } = SETTLEMENT_COLORS;
const RADIUS = 6.4;
const HEIGHT = 34;
const LANTERN_LIGHT = '#f3cf6a';
/** Fenêtres d'une tour ronde : décalage du milieu (part du rayon) et hauteur (part de la tour). */
const WINDOWS = [
  [-0.1, 0.22],
  [0.35, 0.45],
  [-0.25, 0.66],
];
/** Vigie : pied et haut de ses quatre poteaux, en part du rayon, puis hauteur de ses traverses. */
const LOOKOUT_POSTS = [
  [-1.1, -0.6],
  [1.1, 0.6],
  [-0.5, -0.2],
  [1.6, 1],
];
const LOOKOUT_BRACES = [0.25, 0.5, 0.75];

/** Dessine la tour du style, son pied en (x, y). */
export function drawHarborTower(pen: SettlementPen, look: PortLook, x: number, y: number) {
  if (look.tower === 'crenel') {
    drawSquareTower(pen, x - RADIUS, y, RADIUS * 1.7, HEIGHT, { wall: look.towerWall, top: 'crenel', windows: 3 });
    drawFlag(pen, x + RADIUS * 0.5, y - HEIGHT - 4, 13, look.flag);
  } else if (look.tower === 'lookout') drawWoodenLookout(pen, look, x, y);
  else drawLanternTower(pen, look, x, y);
}

/** Tour ronde et sa lanterne vitrée. */
function drawLanternTower(pen: SettlementPen, look: PortLook, x: number, y: number) {
  const top = y - HEIGHT,
    glassRadius = RADIUS * 0.8;
  drawDrum(pen, x, y, RADIUS, HEIGHT, look.towerWall);
  pen.line(pointsAround([x, y - HEIGHT / 2], `${-RADIUS},0 0,${RADIUS * 0.26} ${RADIUS},0`), 0.9, 1, 5);
  for (const [across, up] of WINDOWS) drawWindow(pen, x + RADIUS * across, y - HEIGHT * up, 2, 3.4, { arched: true });
  drawDrum(pen, x, top, RADIUS * 1.25, 2.2, look.towerWall, { hasStones: false });
  drawDrum(pen, x, top - 2, glassRadius, 6, LANTERN_LIGHT, { hasStones: false });
  for (let i = 0; i < 5; i++) {
    const angle = -1.2 + i * 0.6,
      barX = x + glassRadius * Math.sin(angle),
      curve = RADIUS * 0.2 * Math.cos(angle);
    pen.segment([barX, top - 8 + curve], [barX, top - 2 + curve], 0.6, 0.9);
  }
  if (look.tower === 'domed') return drawBulbDome(pen, look.towerRoof, x, top - 7.6);
  drawCone(pen, x, top - 7.4, RADIUS * 1.25, 11, look.towerRoof);
  drawFlag(pen, x, top - 18, 11, look.flag);
}

/** Coupole en bulbe et sa boule. */
function drawBulbDome(pen: SettlementPen, hexColor: string, x: number, y: number) {
  const profile = '-6.7,0 -7.7,-3.4 -3.2,-7.4 0,-10.4 3.2,-7.4 7.7,-3.4 6.7,0 0,1.4 -6.7,0',
    outline = smoothCurve(pointsAround([x, y], profile), 6);
  pen.face(outline, hexColor, { shade: 0.9 });
  for (const rib of ['-4.2,0.4 -4.8,-3.4 0,-9.8', '0,0.4 0,-3.4 0,-9.8', '4.2,0.4 4.8,-3.4 0,-9.8'])
    pen.line(pointsAround([x, y], rib), 0.45, 0.7, 4);
  pen.line(outline, 1.1, 1, 1);
  pen.segment([x, y - 9.4], [x, y - 13.4], 0.9);
  pen.dot([x, y - 13.4], 1.1);
}

/** Vigie sur quatre poteaux croisillonnés, coiffée de chaume. */
function drawWoodenLookout(pen: SettlementPen, look: PortLook, x: number, y: number) {
  const top = y - HEIGHT;
  for (const [foot, head] of LOOKOUT_POSTS) pen.post([x + RADIUS * foot, y], [x + RADIUS * head, top], 2.5, 1.4, wood);
  for (const up of LOOKOUT_BRACES) {
    const half = RADIUS * (1.1 - 0.5 * up),
      braceY = y - HEIGHT * up,
      nextY = braceY - HEIGHT * 0.22;
    pen.segment([x - half, braceY], [x + half, braceY], 1.1);
    pen.segment([x - half, braceY], [x + half * 0.9, nextY], 0.7);
    pen.segment([x + half, braceY], [x - half * 0.9, nextY], 0.7);
  }
  drawDrum(pen, x + 0.5, top + 1, RADIUS, 6, look.towerWall, { hasStones: false });
  for (let i = 0; i < 8; i++) {
    const angle = -1.3 + i * 0.37,
      plankX = x + 0.5 + RADIUS * Math.sin(angle),
      curve = RADIUS * 0.24 * Math.cos(angle);
    pen.segment([plankX, top - 5 + curve], [plankX, top + 1 + curve], 0.6, 0.9);
  }
  for (const across of [-0.7, 0.8]) pen.segment([x + RADIUS * across, top - 5], [x + RADIUS * across, top - 13], 1.4);
  drawCone(pen, x + 0.5, top - 12, RADIUS * 1.4, 10, look.towerRoof);
  drawFlag(pen, x + 0.5, top - 21, 12, look.flag);
}
