/**
 * road-bridges
 * Ponts des routes : pierre à une arche, pierre à plusieurs arches, bois sur chevalets.
 * Ce sont aussi les deux dessins des ponts enregistrés avant qu'ils aient une sorte (bois ou pierre).
 */
import {
  DECK_HALF_WIDTH,
  STONE_COLORS,
  WOOD_COLORS,
  drawBridgeDeck,
  drawBridgeFlanks,
  drawBridgeShadow,
  drawSingleArch,
  drawStoneArches,
  drawWoodTrestles,
  outlineBridgeFlank,
  viewBridge,
} from './bridge-parts.js';

/** Longueur d'une arche ou d'une travée de chevalets, à l'échelle 1. */
const SPAN_LENGTH = 9;

/** Décalage de l'ombre sous un pont de route, en hauteurs de flanc. */
const SHADOW_DEPTH = 1.7;

/** Pont de pierre à une seule arche, pour une petite rivière. */
export function drawStoneArchBridge(c: CanvasRenderingContext2D, angle: number, halfLength: number) {
  const view = viewBridge(angle);
  drawBridgeShadow(c, view, halfLength, DECK_HALF_WIDTH, SHADOW_DEPTH);
  const edge = drawBridgeFlanks(c, view, halfLength, DECK_HALF_WIDTH, STONE_COLORS);
  if (edge !== null) {
    drawSingleArch(c, view, halfLength, edge);
    outlineBridgeFlank(c, view, halfLength, edge);
  }
  drawStoneDeck(c, halfLength);
}

/** Pont de pierre à plusieurs arches, pour une grande rivière ou un bras de mer. Au moins `minimumArches` arches. */
export function drawStoneArchesBridge(
  c: CanvasRenderingContext2D,
  angle: number,
  halfLength: number,
  minimumArches = 2,
) {
  const view = viewBridge(angle);
  drawBridgeShadow(c, view, halfLength, DECK_HALF_WIDTH, SHADOW_DEPTH);
  const edge = drawBridgeFlanks(c, view, halfLength, DECK_HALF_WIDTH, STONE_COLORS);
  if (edge !== null) {
    drawStoneArches(c, view, halfLength, edge, Math.max(minimumArches, Math.round((halfLength * 2) / SPAN_LENGTH)));
    outlineBridgeFlank(c, view, halfLength, edge);
  }
  drawStoneDeck(c, halfLength);
}

/** Pont de bois posé sur des chevalets, pour une route de campagne. */
export function drawWoodTrestleBridge(c: CanvasRenderingContext2D, angle: number, halfLength: number) {
  const view = viewBridge(angle);
  drawBridgeShadow(c, view, halfLength, DECK_HALF_WIDTH, SHADOW_DEPTH);
  const edge = drawBridgeFlanks(c, view, halfLength, DECK_HALF_WIDTH, WOOD_COLORS);
  if (edge !== null) {
    drawWoodTrestles(c, view, halfLength, edge, Math.max(1, Math.round((halfLength * 2) / SPAN_LENGTH)));
    outlineBridgeFlank(c, view, halfLength, edge);
  }
  drawBridgeDeck(c, halfLength, DECK_HALF_WIDTH, WOOD_COLORS, 2, 2.4);
}

/** Tablier dallé des ponts de pierre. */
function drawStoneDeck(c: CanvasRenderingContext2D, halfLength: number) {
  drawBridgeDeck(c, halfLength, DECK_HALF_WIDTH, STONE_COLORS, 4, 6);
}
