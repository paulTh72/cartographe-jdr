/**
 * party-gesture
 * Gestes de l'outil Groupe : toucher la carte pose le pion ou le fait avancer ; tirer le pion lui fait suivre le doigt.
 */
import { appState } from '../../../core/state.js';
import { isOnPartyToken } from '../../../drawing/party/party-token-image.js';
import { toolOptions } from '../../../models/editor.model.js';
import type { MapPoint, PointerGesture } from '../../../models/pointer-gesture.model.js';
import { pushUndo } from '../../../services/history.service.js';
import { advanceParty, isOnMap, placeParty } from '../../../services/party/party-travel.service.js';
import { markMapModified } from '../../../services/storage.service.js';
import { renderOptionsPanel } from '../../panel/panel.component.js';

/** Fait un déplacement du groupe en une étape d'annulation, puis met à jour les jours de voyage du panneau. */
function moveWithUndo(move: () => void) {
  pushUndo();
  move();
  markMapModified();
  renderOptionsPanel();
}

/** Doigt posé sur le pion : on le tire. Renvoie false s'il est ailleurs (glisser déplace alors la vue). */
export function startPartyDrag(point: MapPoint): boolean {
  const { party } = appState.currentMap;
  if (!party || toolOptions.hiddenLayers.groupe) return false;
  const [x, y] = party.course[party.course.length - 1];
  if (!isOnPartyToken(point, x, y, appState.viewport.s)) return false;
  appState.pointerGesture = { type: 'party', pts: [[x, y]] };
  return true;
}

/** Le pion est lâché : le chemin suivi devient une nouvelle étape. */
export function finishPartyDrag({ pts }: PointerGesture, isCancelled: boolean) {
  const walkedLine = pts!.slice(1);
  if (isCancelled || !walkedLine.length) return;
  const [x, y] = walkedLine[walkedLine.length - 1];
  if (isOnMap({ x, y })) moveWithUndo(() => advanceParty(walkedLine));
}

/** Toucher la carte : pose le groupe, ou l'envoie tout droit jusque-là. */
export function tapParty(point: MapPoint) {
  if (!isOnMap(point)) return;
  moveWithUndo(() => (appState.currentMap.party ? advanceParty([[point.x, point.y]]) : placeParty(point)));
}
