/**
 * tap-gesture
 * Ce que fait un toucher sans glisser sur la carte : ouvrir une région, montrer la fiche d'un lieu,
 * ou sélectionner ce qui est touché avec l'outil Choisir.
 */
import { appState } from '../../../core/state.js';
import { toolOptions } from '../../../models/editor.model.js';
import type { MapPoint } from '../../../models/pointer-gesture.model.js';
import { itemAt, pathAt, settlementNearFinger } from '../../../services/editing/item-picking.service.js';
import { isUnderFog } from '../../../services/fog/fog-lifting.service.js';
import { openMapBehindLoadingScreen } from '../../../services/maps.service.js';
import { zoneLabelHit } from '../../../services/region.service.js';
import { requestViewRedraw } from '../../../services/scene.service.js';
import { hideFiche, showFiche } from '../../fiche/fiche.component.js';
import { renderOptionsPanel } from '../../panel/panel.component.js';

/** Ouvre la carte de région dont le nom est touché ; renvoie true si une carte s'est ouverte. */
export function openTappedRegion(point: MapPoint): boolean {
  const regionLabel = zoneLabelHit(point),
    regionMap = regionLabel && appState.savedMaps.find((savedMap) => savedMap.id === regionLabel.link);
  if (!regionMap) return false;
  openMapBehindLoadingScreen(regionMap);
  appState.pointerGesture = null;
  return true;
}

/** En présentation : montre la fiche du lieu touché, ou ferme celle qui est ouverte. */
export function showTappedFiche(point: MapPoint) {
  const item = itemAt(point);
  if (item && item.t !== 'text' && !isUnderFog(item)) showFiche(item);
  else hideFiche();
}

/** Mode Jouer : ouvre le lieu touché pour lire ses notes ; les tracés et les textes n'en ont pas à montrer. */
function selectTappedPlace(point: MapPoint, isFinger: boolean) {
  const touchedItem = itemAt(point),
    place = touchedItem?.t === 'text' ? null : touchedItem || (isFinger && settlementNearFinger(point));
  appState.selectedItem = place ? { kind: 'obj', item: place } : null;
  renderOptionsPanel();
  requestViewRedraw();
}

/**
 * Outil Choisir, quand le toucher n'est pas tombé pile sur une icône : sélectionne le tracé touché.
 * Au doigt, une ville toute proche passe avant : sinon la route qui y mène serait prise à sa place.
 */
export function selectTappedElement(point: MapPoint, isFinger: boolean) {
  if (toolOptions.isPlaying) return selectTappedPlace(point, isFinger);
  const shapeEdit = appState.selectedItem?.shapeEdit,
    settlement = isFinger && !shapeEdit ? settlementNearFinger(point) : null,
    path = settlement ? null : pathAt(point);
  if (settlement) appState.selectedItem = { kind: 'obj', item: settlement };
  // toucher le tracé qu'on remodèle le laisse en mode « Modifier la forme »
  else if (!shapeEdit || shapeEdit.path !== path) appState.selectedItem = path ? { kind: 'path', path } : null;
  renderOptionsPanel();
  requestViewRedraw();
}
