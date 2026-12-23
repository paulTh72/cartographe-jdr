/**
 * port-mooring
 * Où mouille le navire d'un port : toujours sur l'eau. On essaie des places tout autour du port, avec le port tourné
 * vers la droite puis vers la gauche, et on garde la meilleure : au bout de la jetée si possible, sinon tout près,
 * sans cacher les bâtiments ni le nom écrit dessous.
 */
import type { PortWater } from '../city-roles/town-port-plan.js';
import type { MooredShip, PortModel } from './port-models.js';

/** Sens du port : 1, la jetée va vers la droite ; -1, vers la gauche. */
export type PortFacing = 1 | -1;

/** Place du navire (sa ligne de flottaison), dans le repère du port déjà tourné ; `jettyLength` : 0 sans jetée. */
export interface Mooring {
  ship: MooredShip;
  facing: PortFacing;
  x: number;
  y: number;
  jettyLength: number;
}

interface Box {
  left: number;
  right: number;
  top: number;
  bottom: number;
}

/** Hauteur de la ligne de flottaison d'un navire au bout de la jetée, et longueur habituelle de celle-ci. */
const JETTY_WATERLINE = 5;
const USUAL_JETTY_LENGTH = 22;
/** Au-delà, la jetée serait trop longue : le navire mouille au large, sans jetée. */
const LONGEST_JETTY = 46;
const SHORTEST_JETTY = 12;
/** Eau laissée entre la jetée et la coque. */
const GAP_TO_HULL = 4;
/** Balayage des places : pas, puis portée de chaque côté, au nord et au sud. */
const SEARCH_STEP = 6;
const SEARCH_REACH = { side: 102, north: 84, south: 96 };
/** Part de la demi-coque où l'on vérifie qu'il y a de l'eau, et tirant d'eau. */
const HULL_CHECKS = [-1, -0.5, 0, 0.5, 1];
const DRAFT = 6;
/** Ce que coûte une place sans jetée, un port tourné du mauvais côté, et chaque unité de dessin cachée. */
const NO_JETTY_COST = 14;
const OTHER_FACING_COST = 4;
const OVERLAP_COST = 0.03;
/** Place des bâtiments, et du nom écrit dessous. */
const COVERED_BOXES: Box[] = [
  { left: -46, right: 42, top: -48, bottom: 9 },
  { left: -46, right: 46, top: 14, bottom: 46 },
];

/** Surface commune à deux rectangles. */
function overlapArea(first: Box, second: Box): number {
  const width = Math.min(first.right, second.right) - Math.max(first.left, second.left),
    height = Math.min(first.bottom, second.bottom) - Math.max(first.top, second.top);
  return Math.max(0, width) * Math.max(0, height);
}

/** Toute la coque est-elle dans l'eau ? */
function floats(water: PortWater, { ship, facing, x, y }: Mooring): boolean {
  return (
    HULL_CHECKS.every((share) => water.isOpenWater(facing * (x + share * ship.halfLength), y + 1)) &&
    water.isOpenWater(facing * x, y + DRAFT)
  );
}

/** La place au bout d'une jetée de cette longueur. */
function mooringAtJetty({ jettyX, ship }: PortModel, facing: PortFacing, jettyLength: number): Mooring {
  return { ship, facing, x: jettyX + jettyLength + GAP_TO_HULL + ship.halfLength, y: JETTY_WATERLINE, jettyLength };
}

/** La place habituelle, celle des vignettes. */
export function usualMooring(model: PortModel, facing: PortFacing = 1): Mooring {
  return mooringAtJetty(model, facing, USUAL_JETTY_LENGTH);
}

/** Toutes les places à essayer pour un port tourné dans ce sens. */
function candidateMoorings(model: PortModel, facing: PortFacing): Mooring[] {
  const candidates: Mooring[] = [];
  for (let length = SHORTEST_JETTY; length <= LONGEST_JETTY; length += SEARCH_STEP / 2)
    candidates.push(mooringAtJetty(model, facing, length));
  for (let x = -SEARCH_REACH.side; x <= SEARCH_REACH.side; x += SEARCH_STEP)
    for (let y = -SEARCH_REACH.north; y <= SEARCH_REACH.south; y += SEARCH_STEP)
      candidates.push({ ship: model.ship, facing, x, y, jettyLength: 0 });
  return candidates;
}

/** Plus c'est petit, meilleure est la place : proche de la jetée, sans rien cacher. */
function costOf(model: PortModel, mooring: Mooring, preferredFacing: PortFacing): number {
  const { x, y, facing, jettyLength } = mooring,
    { halfLength, mastHeight } = model.ship,
    usual = usualMooring(model),
    shipBox = { left: x - halfLength, right: x + halfLength, top: y - mastHeight, bottom: y + DRAFT },
    covered = COVERED_BOXES.reduce((area, box) => area + overlapArea(shipBox, box), 0);
  return (
    Math.hypot(x - usual.x, y - usual.y) +
    covered * OVERLAP_COST +
    (jettyLength ? 0 : NO_JETTY_COST) +
    (facing === preferredFacing ? 0 : OTHER_FACING_COST)
  );
}

/** La meilleure place sur l'eau autour du port, ou null s'il n'y a pas d'eau assez près. */
export function findMooring(model: PortModel, water: PortWater, preferredFacing: PortFacing): Mooring | null {
  let best: Mooring | null = null,
    lowestCost = Infinity;
  for (const facing of [1, -1] as const)
    for (const candidate of candidateMoorings(model, facing)) {
      const cost = costOf(model, candidate, preferredFacing);
      // le coût d'abord : il est plus rapide à calculer que le test de l'eau
      if (cost >= lowestCost || !floats(water, candidate)) continue;
      best = candidate;
      lowestCost = cost;
    }
  return best;
}
