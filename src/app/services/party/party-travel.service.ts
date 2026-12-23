/**
 * party-travel.service
 * Le voyage du groupe : le poser, le faire avancer, revenir en arrière, et compter ses jours de route avec la règle
 * de voyage. Ces fonctions changent la carte ; celui qui les appelle s'occupe d'annuler et d'enregistrer.
 */
import { appState } from '../../core/state.js';
import { round1 } from '../../core/utils/math.util.js';
import { smoothPts } from '../../drawing/paths.drawing.js';
import { type MapParty, newParty } from '../../models/party.model.js';
import type { MapPoint } from '../../models/pointer-gesture.model.js';
import { liftFogAroundLine } from '../fog/fog-lifting.service.js';
import { placeNear, travelStats } from '../travel.service.js';

/** Vrai si ce point est sur la carte ouverte. */
export function isOnMap({ x, y }: MapPoint): boolean {
  const { currentMap, cellSize } = appState;
  return x >= 0 && y >= 0 && x <= currentMap.w * cellSize && y <= currentMap.h * cellSize;
}

/** Le lieu proche de ce point, s'il y en a un : le groupe s'arrête dessus, pas à côté. */
function haltAt(point: MapPoint): MapPoint {
  const { x, y } = placeNear(point) ?? point;
  return { x: round1(x), y: round1(y) };
}

/** Lève le brouillard le long de `line`, si le groupe le demande. */
function liftFogForParty(party: MapParty, line: number[][]) {
  if (party.liftsFog) liftFogAroundLine(line, party.fogRadius * appState.cellSize);
}

/** Pose le groupe à son point de départ. */
export function placeParty(point: MapPoint) {
  const { x, y } = haltAt(point);
  appState.currentMap.party = newParty(x, y);
}

/** Fait avancer le groupe jusqu'au dernier point de `line`, en passant par les autres ; il y fait étape. */
export function advanceParty(line: number[][]) {
  const { party } = appState.currentMap;
  if (!party) return;
  const [endX, endY] = line[line.length - 1],
    halt = haltAt({ x: endX, y: endY }),
    walked = party.course.length - 1;
  for (const [x, y] of line.slice(0, -1)) party.course.push([round1(x), round1(y), 0]);
  party.course.push([halt.x, halt.y, 1]);
  // la partie courbe, telle qu'elle est dessinée : le brouillard suit le chemin qu'on voit
  liftFogForParty(party, smoothPts(party.course.slice(walked)));
}

/** Indice de l'étape d'avant celle du pion ; 0 au départ. */
function previousHaltIndex({ course }: MapParty): number {
  let index = course.length - 2;
  while (index > 0 && !course[index][2]) index--;
  return Math.max(0, index);
}

/** Le pion revient à l'étape d'avant. Le brouillard levé le reste : les joueurs l'ont déjà vu. */
export function returnToPreviousHalt() {
  const { party } = appState.currentMap;
  if (party) party.course.length = previousHaltIndex(party) + 1;
}

/** Efface le chemin : le voyage repart d'où est le pion. */
export function restartTravel() {
  const { party } = appState.currentMap;
  if (party) party.course = party.course.slice(-1);
}

/** Choisit si le brouillard se lève avec le groupe ; en l'allumant, il se lève aussitôt là où est le pion. */
export function setPartyLiftsFog(liftsFog: boolean) {
  const { party } = appState.currentMap;
  if (!party) return;
  party.liftsFog = liftsFog;
  liftFogForParty(party, party.course.slice(-1));
}

/** Distances et durées depuis le départ, et depuis l'étape d'avant ; `null` tant que le groupe n'a pas bougé. */
export function partyTravel(party: MapParty) {
  const total = travelStats(smoothPts(party.course));
  return total && { total, lastLeg: travelStats(smoothPts(party.course.slice(previousHaltIndex(party)))) };
}
