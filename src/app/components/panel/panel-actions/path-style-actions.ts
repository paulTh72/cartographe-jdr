/**
 * path-style-actions
 * Modèle d'un quai, d'une rue ou d'une muraille : pour le tracé sélectionné, ou pour tous ceux du même genre.
 */
import { appState } from '../../../core/state.js';
import { wallUnderItem } from '../../../drawing/wall-styles/styled-wall-items.js';
import { WALL_PATHS } from '../../../models/city-automation.model.js';
import type { MapPath } from '../../../models/map.model.js';
import { QUAY_PATH_TYPES } from '../../../models/quay.model.js';
import { editSelectedItem } from './selection-actions.js';

/** Donne la matière du quai ou de la jetée sélectionnée à tous les quais et jetées de la carte. */
export function giveQuayKindToWholeHarbor() {
  const { quayKind } = appState.selectedItem.path;
  editSelectedItem(() => {
    for (const path of appState.currentMap.paths) if (QUAY_PATH_TYPES.includes(path.t)) path.quayKind = quayKind;
  });
}

/** Donne un modèle à une rue ; sans modèle, elle reprend son dessin d'origine. */
export function giveStreetKind(street: MapPath, streetKind?: string) {
  if (streetKind) street.streetKind = streetKind;
  else delete street.streetKind;
}

/** Donne le modèle de la rue sélectionnée à toutes celles du même type. */
export function giveStreetKindToSameType() {
  const { t, streetKind } = appState.selectedItem.path;
  editSelectedItem(() => {
    for (const path of appState.currentMap.paths) if (path.t === t) giveStreetKind(path, streetKind);
  });
}

/** La muraille sélectionnée, ou celle où est posée la tour ou la porte sélectionnée. */
export function selectedWall(): MapPath | null {
  const selection = appState.selectedItem;
  if (!selection) return null;
  return selection.kind === 'path' ? selection.path : wallUnderItem(selection.item);
}

/** Donne un style à une muraille ; sans style, elle reprend son dessin d'origine. */
export function giveWallStyle(wall: MapPath, style?: string) {
  if (style) wall.wallStyle = style;
  else delete wall.wallStyle;
}

/** Donne le style de la muraille sélectionnée à toutes celles du plan (une enceinte ouverte compte plusieurs morceaux). */
export function giveWallStyleToAllWalls(style?: string) {
  editSelectedItem(() => {
    for (const path of appState.currentMap.paths) if (WALL_PATHS.includes(path.t)) giveWallStyle(path, style);
  });
}
