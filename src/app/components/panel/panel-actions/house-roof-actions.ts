/**
 * house-roof-actions
 * Choix du toit des maisons pour toute la ville ou pour un quartier ; chaque choix s'annule d'un seul coup.
 */
import { appState } from '../../../core/state.js';
import { isHouseRoof } from '../../../models/house-roof.model.js';
import { pushUndo } from '../../../services/history.service.js';
import { markMapModified } from '../../../services/storage.service.js';

/** Retient l'état d'avant ; la maison sélectionnée aura sa propre étape d'annulation si on la modifie ensuite. */
function rememberForUndo() {
  pushUndo();
  if (appState.selectedItem) appState.selectedItem.pushed = false;
}

/** Donne ce toit à toute la ville ; vide, chaque quartier reprend le sien. */
export function chooseCityRoof(roof: string) {
  rememberForUndo();
  if (isHouseRoof(roof)) appState.currentMap.houseRoof = roof;
  else delete appState.currentMap.houseRoof;
  markMapModified();
}

/** Donne un toit à un quartier, d'après la valeur du bouton : « 4:foin », ou « 4: » pour suivre la ville. */
export function chooseDistrictRoof(buttonValue: string) {
  const [district, roof] = buttonValue.split(':'),
    districtRoofs = { ...appState.currentMap.districtRoofs };
  rememberForUndo();
  if (isHouseRoof(roof)) districtRoofs[district] = roof;
  else delete districtRoofs[district];
  if (Object.keys(districtRoofs).length) appState.currentMap.districtRoofs = districtRoofs;
  else delete appState.currentMap.districtRoofs;
  markMapModified();
}
