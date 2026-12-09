/**
 * covered-bridges
 * Ponts qui portent une construction : pont couvert (bois et toit de bardeaux) et pont fortifié (tour-porte).
 */
import { W_SLATE, W_RED, fillShapeInMapStyle, polyPath, wbanner, wline, wtower } from '../watercolor.js';
import {
  DECK_HALF_WIDTH,
  VISIBLE_SIDE_SHARE,
  WOOD_COLORS,
  BridgeView,
  drawBridgeFlanks,
  drawBridgeShadow,
  drawWoodTrestles,
  outlineBridgeFlank,
  viewBridge,
} from './bridge-parts.js';
import { drawStoneArchesBridge } from './road-bridges.js';

/** Hauteur des murs du pont couvert, en hauteurs de flanc. */
const COVERED_WALL_HEIGHT = 1.15;

/** Hauteur du faîte au-dessus des murs, en hauteurs de flanc. */
const RIDGE_HEIGHT = 0.6;

/** Débord du toit au-delà des murs. */
const ROOF_OVERHANG = 0.9;

/** Longueur d'une travée de chevalets ou d'une fenêtre du pont couvert, à l'échelle 1. */
const COVERED_SPAN_LENGTH = 10;
const WINDOW_SPACING = 6;

/** Tour-porte du pont fortifié : largeur, hauteur et position du pied sous l'axe du pont. */
const GATEHOUSE_WIDTH = 6.5;
const GATEHOUSE_HEIGHT = 9;
const GATEHOUSE_FOOT = 3;

/** Pont couvert : chevalets de bois, murs percés de fenêtres et toit à deux pans (forêts, pays froids). */
export function drawCoveredBridge(c: CanvasRenderingContext2D, angle: number, halfLength: number) {
  const view = viewBridge(angle);
  drawBridgeShadow(c, view, halfLength, DECK_HALF_WIDTH, 1.9);
  const edge = drawBridgeFlanks(c, view, halfLength, DECK_HALF_WIDTH, WOOD_COLORS);
  if (edge !== null) {
    drawWoodTrestles(c, view, halfLength, edge, Math.max(1, Math.round((halfLength * 2) / COVERED_SPAN_LENGTH)));
    outlineBridgeFlank(c, view, halfLength, edge);
    drawCoveredWall(c, view, halfLength, edge);
  }
  drawCoveredEntrance(c, view, halfLength);
  drawCoveredRoof(c, view, halfLength);
}

/** Mur du côté visible, du tablier jusqu'au toit, percé de petites fenêtres. */
function drawCoveredWall(c: CanvasRenderingContext2D, view: BridgeView, halfLength: number, edge: number) {
  const { flankPoint } = view,
    top = -COVERED_WALL_HEIGHT;
  const wall = [
    ...flankPoint(-halfLength, edge, 0),
    ...flankPoint(halfLength, edge, 0),
    ...flankPoint(halfLength, edge, top),
    ...flankPoint(-halfLength, edge, top),
  ];
  fillShapeInMapStyle(c, polyPath(c, wall), '#8f6a44', false);
  c.fillStyle = 'rgba(40,28,18,.75)';
  const windowCount = Math.max(1, Math.round((halfLength * 2) / WINDOW_SPACING));
  for (let k = 0; k < windowCount; k++) {
    const middle = -halfLength + ((k + 0.5) * halfLength * 2) / windowCount;
    c.beginPath();
    c.moveTo(...flankPoint(middle - 1, edge, top * 0.35));
    c.lineTo(...flankPoint(middle + 1, edge, top * 0.35));
    c.lineTo(...flankPoint(middle + 1, edge, top * 0.75));
    c.lineTo(...flankPoint(middle - 1, edge, top * 0.75));
    c.closePath();
    c.fill();
  }
}

/** Pignon et porche d'entrée, quand le bout du pont est tourné vers le bas de l'écran. */
function drawCoveredEntrance(c: CanvasRenderingContext2D, view: BridgeView, halfLength: number) {
  if (Math.abs(view.downX) <= view.flankHeight * VISIBLE_SIDE_SHARE) return;
  const { flankPoint } = view,
    endU = view.downX > 0 ? halfLength : -halfLength,
    top = -COVERED_WALL_HEIGHT,
    halfWidth = DECK_HALF_WIDTH;
  const gable = [
    ...flankPoint(endU, -halfWidth, 0),
    ...flankPoint(endU, halfWidth, 0),
    ...flankPoint(endU, halfWidth, top),
    ...flankPoint(endU, 0, top - RIDGE_HEIGHT),
    ...flankPoint(endU, -halfWidth, top),
  ];
  fillShapeInMapStyle(c, polyPath(c, gable), '#6e4f31', false);
  c.fillStyle = 'rgba(30,20,12,.8)';
  c.beginPath();
  c.moveTo(...flankPoint(endU, -halfWidth * 0.5, 0));
  c.lineTo(...flankPoint(endU, halfWidth * 0.5, 0));
  c.lineTo(...flankPoint(endU, halfWidth * 0.5, top * 0.7));
  c.lineTo(...flankPoint(endU, -halfWidth * 0.5, top * 0.7));
  c.closePath();
  c.fill();
}

/** Toit à deux pans, le pan tourné vers le bas de l'écran plus clair ; rangs de bardeaux et faîtage. */
function drawCoveredRoof(c: CanvasRenderingContext2D, view: BridgeView, halfLength: number) {
  const roofPoint = (u: number, v: number, rise: number) => view.flankPoint(u, v, -COVERED_WALL_HEIGHT - rise),
    start = -halfLength - ROOF_OVERHANG,
    end = halfLength + ROOF_OVERHANG,
    eave = DECK_HALF_WIDTH + ROOF_OVERHANG,
    light = '#a2523c',
    dark = '#7f3d2c';
  const backSlope = [
    ...roofPoint(start, -eave, 0),
    ...roofPoint(end, -eave, 0),
    ...roofPoint(end, 0, RIDGE_HEIGHT),
    ...roofPoint(start, 0, RIDGE_HEIGHT),
  ];
  const frontSlope = [
    ...roofPoint(start, 0, RIDGE_HEIGHT),
    ...roofPoint(end, 0, RIDGE_HEIGHT),
    ...roofPoint(end, eave, 0),
    ...roofPoint(start, eave, 0),
  ];
  fillShapeInMapStyle(c, polyPath(c, backSlope), view.downY > 0 ? dark : light);
  fillShapeInMapStyle(c, polyPath(c, frontSlope), view.downY > 0 ? light : dark);
  const shingles = [];
  for (let u = -halfLength; u <= halfLength; u += 1.8)
    shingles.push(
      [...roofPoint(u, -eave, 0), ...roofPoint(u, 0, RIDGE_HEIGHT)],
      [...roofPoint(u, 0, RIDGE_HEIGHT), ...roofPoint(u, eave, 0)],
    );
  wline(c, '#4e2418', 0.3, 0.45, shingles);
  wline(c, '#3e1d14', 0.6, 0.8, [[...roofPoint(start, 0, RIDGE_HEIGHT), ...roofPoint(end, 0, RIDGE_HEIGHT)]]);
}

/** Pont fortifié : arches de pierre et tour-porte au milieu, droite à l'écran (grande route, grande ville). */
export function drawFortifiedBridge(c: CanvasRenderingContext2D, angle: number, halfLength: number) {
  drawStoneArchesBridge(c, angle, halfLength);
  c.save();
  c.rotate(-angle);
  wtower(c, 0, GATEHOUSE_FOOT, GATEHOUSE_WIDTH, GATEHOUSE_HEIGHT, W_SLATE);
  // passage voûté sous la tour
  c.fillStyle = 'rgba(30,24,20,.85)';
  c.beginPath();
  c.moveTo(-1.6, GATEHOUSE_FOOT);
  c.lineTo(-1.6, GATEHOUSE_FOOT - 3.6);
  c.quadraticCurveTo(0, GATEHOUSE_FOOT - 5.6, 1.6, GATEHOUSE_FOOT - 3.6);
  c.lineTo(1.6, GATEHOUSE_FOOT);
  c.closePath();
  c.fill();
  wbanner(c, 0, GATEHOUSE_FOOT - GATEHOUSE_HEIGHT - GATEHOUSE_WIDTH * 1.35 + 0.3, W_RED);
  c.restore();
}
