/**
 * town-port
 * Dessin du port d'une ville : jetée, navires, phare et bassin. Leurs places viennent de `town-port-plan.ts`.
 */
import { TAU } from '../../core/constants.js';
import type { RiverMooring } from '../../services/river-mooring.service.js';
import { drawPortShip, riverBoat } from '../ships/port-ships.js';
import { ellipsePath, fillShapeInMapStyle, polyPath, rectPath, W_RED, W_WOOD, wline } from '../watercolor.js';
import {
  chooseFleet,
  isPortNear,
  type Pier,
  PIER_WIDTH,
  pierToBank,
  planOpenWaterPort,
  type PortPlan,
  type PortSpot,
  type PortWater,
} from './town-port-plan.js';

/** Côtés où essayer le port, après celui où il y a le plus d'eau. */
const PORT_SIDES = [-1, 1, 0, 2] as const;

/** Hauteur du pied des maisons, en part du rayon : une barque plus haut que cette ligne est derrière la ville. */
const TOWN_FOOT_Y = 0.5;
/** Lavis d'eau avec deux vaguelettes. */
function water(c, x, y, rx, ry) {
  c.globalAlpha = 0.45;
  c.fillStyle = '#7fb0c8';
  c.beginPath();
  c.ellipse(x, y, rx, ry, 0, 0, TAU);
  c.fill();
  c.globalAlpha = 0.75;
  c.strokeStyle = '#eef6fa';
  c.lineWidth = 0.7;
  c.beginPath();
  for (const k of [-0.35, 0.3]) {
    const yy = y + k * ry;
    c.moveTo(x - rx * 0.55, yy);
    c.quadraticCurveTo(x - rx * 0.25, yy - 1.3, x, yy);
    c.quadraticCurveTo(x + rx * 0.25, yy + 1.3, x + rx * 0.5, yy);
  }
  c.stroke();
  c.globalAlpha = 1;
}

/** Phare trapu à rayures (grandes villes portuaires). */
function lighthouse(c, x, y, k) {
  fillShapeInMapStyle(
    c,
    polyPath(c, [x - 2.6 * k, y, x - 1.6 * k, y - 11 * k, x + 1.6 * k, y - 11 * k, x + 2.6 * k, y]),
    '#f3ead6',
  );
  fillShapeInMapStyle(c, rectPath(c, x - 2.2 * k, y - 4.5 * k, 4.4 * k, 2 * k), W_RED, false);
  fillShapeInMapStyle(c, rectPath(c, x - 1.9 * k, y - 8.6 * k, 3.8 * k, 1.8 * k), W_RED, false);
  fillShapeInMapStyle(c, rectPath(c, x - 1.8 * k, y - 14 * k, 3.6 * k, 3 * k), '#f6d36a');
  fillShapeInMapStyle(c, polyPath(c, [x - 2.3 * k, y - 14 * k, x, y - 16.5 * k, x + 2.3 * k, y - 14 * k]), W_RED);
}

/** Bassin d'un port forcé sans eau autour, pour que le navire flotte vraiment. */
function basin(c, x, y, rx, ry) {
  fillShapeInMapStyle(c, ellipsePath(c, x, y, rx, ry), '#7fb0c8');
  water(c, x, y, rx * 0.85, ry * 0.75);
}

/**
 * Port : jetée et navires posés sur l'eau, du côté de l'eau.
 * `R` : rayon de l'icône ; `rank` : 0 (hameau) à 5 (capitale).
 * En mer, les navires grandissent avec la ville jusqu'au galion ou à la caraque ; sur un lac, la caravelle au plus.
 * Une courte jetée en bois part de la rive, et le grand navire mouille à son bout ou un peu au large ; si l'eau est
 * un peu loin, un chemin de terre mène à la jetée ; bien plus loin, on essaie les autres côtés de la ville, puis la
 * rivière. Sur une rivière, une barque dans le lit, tout près. Aucun navire n'est jamais posé sur la terre.
 * `layer` : 'back' dessine ce qui passe derrière la ville (eau au nord, rivière au-dessus du pied des maisons),
 * 'front' le reste.
 */
export function drawPort(c, R: number, rank: number, h: PortSpot, water: PortWater | null, layer: 'back' | 'front') {
  const isBack = layer === 'back',
    spots = [h, ...PORT_SIDES.filter((side) => side !== h.side).map((side): PortSpot => ({ ...h, side }))],
    spot =
      spots.find((candidate) => isPortNear(R, candidate.side, planOpenWaterPort(R, rank, candidate, water))) ?? null;
  if (!spot && h.river) {
    if (h.river.ship[1] < R * TOWN_FOOT_Y === isBack) drawRiverMooring(c, R, h.river, chooseFleet(rank, h.sea).k);
    return;
  }
  if (!spot && !h.isForced) return;
  const chosen = spot ?? h;
  if ((chosen.side === 2) !== isBack) return;
  drawOpenWaterPort(c, planOpenWaterPort(R, rank, chosen, water), chosen, rank >= 4 && h.sea && chosen.side !== 2);
}

/** Dessine la jetée, puis les navires d'un port de mer ou de lac. */
function drawOpenWaterPort(c, { fleet, big, small, pier }: PortPlan, h: PortSpot, hasLighthouse: boolean) {
  if (pier) {
    drawPier(c, pier, fleet.k);
    if (hasLighthouse) drawPierLighthouse(c, pier, fleet.k);
  }
  // seul un port forcé loin de l'eau a un navire qui ne flotte pas : on lui creuse un bassin
  if (!big.ok) basin(c, big.x, big.y + 1, fleet.big.length / 2 + 3, 4 * fleet.k);
  if (small) drawPortShip(c, fleet.small, small.x, small.y, small.x < big.x ? -1 : 1);
  drawPortShip(c, fleet.big, big.x, big.y, h.side === -1 ? -1 : 1);
}

/** Rivière : une barque, assez petite pour le lit, et un ponton sur la berge si la ville n'y touche pas. */
function drawRiverMooring(c, R: number, { ship, bank }: RiverMooring, k: number) {
  const pier = bank && pierToBank(R, bank, k),
    [x, y] = ship;
  if (pier) drawPier(c, pier, k);
  drawPortShip(c, riverBoat(k), x, y + 1, x < 0 ? 1 : -1);
}

/** Chemin de terre puis planches de la jetée, avec leurs joints (ou leurs pilotis, vue de côté). */
function drawPier(c, pier: Pier, k: number) {
  const { x, y, ux, uy, pathLength, length } = pier,
    width = PIER_WIDTH * k,
    seenFromSide = Math.abs(ux) > Math.abs(uy);
  if (pathLength > 0) drawDirtPath(c, x, y, x + ux * pathLength, y + uy * pathLength);
  c.save();
  c.translate(x, y);
  c.rotate(Math.atan2(uy, ux));
  fillShapeInMapStyle(c, rectPath(c, pathLength, -width / 2, length - pathLength, width), W_WOOD);
  const joints = [];
  if (!seenFromSide)
    for (let t = pathLength + 2; t < length; t += 3.2) joints.push([t, -width / 2 - 0.6, t, width / 2 + 0.6]);
  wline(c, '#5b4128', 0.5, 0.7, joints);
  c.restore();
  if (!seenFromSide) return;
  const piles = [];
  for (let t = pathLength + 2; t < length; t += 3.2)
    piles.push([x + ux * t, y + width / 2, x + ux * t, y + width / 2 + 2.2 * k]);
  wline(c, '#5b4128', 0.5, 0.7, piles);
}

/** Chemin de terre en pointillés, de la ville jusqu'à la jetée. */
function drawDirtPath(c, x0: number, y0: number, x1: number, y1: number) {
  c.setLineDash([3, 2]);
  wline(c, '#8a6a44', 1.7, 0.9, [[x0, y0, x1, y1]]);
  c.setLineDash([]);
}

/** Phare au bout de la jetée (grandes villes portuaires de mer). */
function drawPierLighthouse(c, pier: Pier, k: number) {
  lighthouse(c, pier.x + pier.ux * pier.length, pier.y + pier.uy * pier.length, k * 0.85);
}
