/**
 * path-crossings
 * Passages des sentiers : passerelle de planches, pont de corde et gué de pierres plates.
 */
import { W_INK, ellipsePath, fillShapeInMapStyle, iconRandom, polyPath, rectPath, wline } from '../watercolor.js';
import { DECK_HALF_WIDTH, FLANK_HEIGHT, BridgeView, drawBridgeShadow, viewBridge } from './bridge-parts.js';

/** Un sentier est plus étroit qu'une route : demi-largeur de la passerelle et du pont de corde, en part du tablier d'une route. */
const FOOTBRIDGE_WIDTH_SHARE = 0.6;
const ROPE_BRIDGE_WIDTH_SHARE = 0.55;

/** Écart entre deux pieux de la passerelle, à l'échelle 1. */
const PILE_SPACING = 7;

/** Le pont de corde ploie au milieu de cette hauteur, en hauteurs de flanc ; ses mains courantes sont à cette hauteur. */
const ROPE_SAG = 1.1;
const HANDRAIL_HEIGHT = 0.9;

/** Écart entre deux pierres du gué, à l'échelle 1. */
const STEPPING_STONE_SPACING = 3.6;

/** Passerelle de planches sur pieux, main courante d'un seul côté (sentier). */
export function drawFootbridge(c: CanvasRenderingContext2D, angle: number, halfLength: number) {
  const halfWidth = DECK_HALF_WIDTH * FOOTBRIDGE_WIDTH_SHARE,
    view = viewBridge(angle, FLANK_HEIGHT * 0.55);
  drawBridgeShadow(c, view, halfLength, halfWidth, 2.2);
  c.strokeStyle = '#4a3420';
  c.lineWidth = 0.7;
  c.beginPath();
  const pileCount = Math.max(1, Math.round((halfLength * 2) / PILE_SPACING));
  for (let k = 0; k <= pileCount; k++) {
    const u = -halfLength + (k * halfLength * 2) / pileCount;
    for (const v of [-halfWidth, halfWidth]) {
      c.moveTo(u, v);
      c.lineTo(...view.flankPoint(u, v, 1.6));
    }
  }
  c.stroke();
  fillShapeInMapStyle(c, rectPath(c, -halfLength, -halfWidth, halfLength * 2, halfWidth * 2), '#a8834f');
  const planks = [];
  for (let x = -halfLength + 1.4; x < halfLength; x += 1.7) planks.push([x, -halfWidth, x, halfWidth]);
  wline(c, '#5e4329', 0.45, 0.7, planks);
  wline(c, '#4a3420', 0.5, 0.85, [[-halfLength, -halfWidth - 0.2, halfLength, -halfWidth - 0.2]]);
  c.strokeStyle = W_INK;
  c.lineWidth = 0.5;
  c.strokeRect(-halfLength, -halfWidth, halfLength * 2, halfWidth * 2);
}

/** Pont de corde : planches espacées qui ploient au milieu, deux mains courantes, poteaux aux deux bouts (montagne). */
export function drawRopeBridge(c: CanvasRenderingContext2D, angle: number, halfLength: number) {
  const halfWidth = DECK_HALF_WIDTH * ROPE_BRIDGE_WIDTH_SHARE,
    view = viewBridge(angle, FLANK_HEIGHT * 0.6),
    sag = (u: number) => ROPE_SAG * (1 - (u / halfLength) ** 2);
  drawBridgeShadow(c, view, halfLength, halfWidth, 1.6);
  const plankCount = Math.max(4, Math.round((halfLength * 2) / 1.6));
  for (let k = 0; k < plankCount; k++) {
    const start = -halfLength + (k * 2 * halfLength) / plankCount + 0.25,
      end = -halfLength + ((k + 1) * 2 * halfLength) / plankCount - 0.25,
      dip = sag((start + end) / 2);
    const plank = [
      ...view.flankPoint(start, -halfWidth, dip),
      ...view.flankPoint(end, -halfWidth, dip),
      ...view.flankPoint(end, halfWidth, dip),
      ...view.flankPoint(start, halfWidth, dip),
    ];
    fillShapeInMapStyle(c, polyPath(c, plank), k % 2 ? '#a98455' : '#9a774a', false);
  }
  drawRopes(c, view, halfLength, halfWidth, sag);
}

/** Cordes du pont de corde : main courante et corde du tablier de chaque côté, puis les quatre poteaux. */
function drawRopes(
  c: CanvasRenderingContext2D,
  view: BridgeView,
  halfLength: number,
  halfWidth: number,
  sag: (u: number) => number,
) {
  const step = halfLength / 8;
  c.strokeStyle = '#5a4128';
  c.lineWidth = 0.45;
  for (const v of [-halfWidth, halfWidth])
    for (const lift of [HANDRAIL_HEIGHT, 0]) {
      c.beginPath();
      for (let u = -halfLength; u <= halfLength + 0.01; u += step) c.lineTo(...view.flankPoint(u, v, sag(u) - lift));
      c.stroke();
    }
  c.strokeStyle = '#3f2c1a';
  c.lineWidth = 0.9;
  c.beginPath();
  for (const u of [-halfLength, halfLength])
    for (const v of [-halfWidth, halfWidth]) {
      c.moveTo(...view.flankPoint(u, v, 0.4));
      c.lineTo(...view.flankPoint(u, v, -1.2));
    }
  c.stroke();
}

/** Gué : une file de pierres plates d'une rive à l'autre, l'eau qui les contourne en clair (sentier, ruisseau). */
export function drawFord(c: CanvasRenderingContext2D, halfLength: number) {
  const stoneCount = Math.max(3, Math.round((halfLength * 2) / STEPPING_STONE_SPACING));
  for (let k = 0; k < stoneCount; k++) {
    const x = -halfLength + ((k + 0.5) * halfLength * 2) / stoneCount,
      y = (iconRandom() - 0.5) * 1.6;
    fillShapeInMapStyle(c, ellipsePath(c, x, y, 1.5 + iconRandom() * 0.5, 1.1), k % 2 ? '#b8b0a0' : '#a9a190');
    c.globalAlpha = 0.6;
    c.strokeStyle = '#eef6fa';
    c.lineWidth = 0.45;
    c.beginPath();
    c.ellipse(x + 0.5, y + 0.35, 2.2, 1.5, 0, 0, Math.PI);
    c.stroke();
    c.globalAlpha = 1;
  }
}
