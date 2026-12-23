/**
 * party-actions
 * Boutons et réglages de l'outil « Groupe ».
 */
import { appState } from '../../../core/state.js';
import { isPartyToken, isPartyTrail, isPartyTransport, type MapParty } from '../../../models/party.model.js';
import { pushUndo } from '../../../services/history.service.js';
import { restartTravel, returnToPreviousHalt, setPartyLiftsFog } from '../../../services/party/party-travel.service.js';
import { markMapModified } from '../../../services/storage.service.js';

/** Fait un changement du groupe qu'on peut annuler. */
function editParty(change: (party: MapParty) => void): boolean {
  const { party } = appState.currentMap;
  if (!party) return true;
  pushUndo();
  change(party);
  markMapModified();
  return true;
}

/** Applique un bouton de l'outil Groupe ; `undefined` si le bouton n'est pas de cette famille. */
export function partyButtons(action: string, choice: string): boolean | undefined {
  switch (action) {
    case 'party-back':
      return editParty(returnToPreviousHalt);
    case 'party-restart':
      return editParty(restartTravel);
    case 'party-remove':
      return editParty(() => delete appState.currentMap.party);
    case 'party-token':
      return isPartyToken(choice) ? editParty((party) => (party.token = choice)) : true;
    case 'party-trail':
      return isPartyTrail(choice) ? editParty((party) => (party.trail = choice)) : true;
    case 'party-transport':
      return isPartyTransport(choice) ? editParty((party) => (party.transport = choice)) : true;
  }
  return undefined;
}

/** Case « Lever le brouillard autour du pion ». */
export const togglePartyFog = (liftsFog: boolean) => editParty(() => setPartyLiftsFog(liftsFog));

/** Taille du rond levé ; elle sert au prochain déplacement, sans étape d'annulation. */
export function setPartyFogRadius(radius: number) {
  if (!appState.currentMap.party) return;
  appState.currentMap.party.fogRadius = radius;
  markMapModified();
}
