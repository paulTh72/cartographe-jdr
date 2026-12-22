/**
 * sea-crossing-actions
 * Choix du modèle des routes maritimes déjà tracées : celle qui est sélectionnée, ou toutes à la fois.
 */
import { appState } from '../../../core/state.js';
import type { MapPath } from '../../../models/map.model.js';
import { SEA_ROUTE } from '../../../models/sea-crossing.model.js';
import { editSelectedItem } from './selection-actions.js';

/** Donne un modèle à une route maritime ; sans modèle, elle reprend son dessin d'origine. */
function giveCrossingKind(seaRoute: MapPath, crossingKind?: string) {
  if (crossingKind) seaRoute.crossingKind = crossingKind;
  else delete seaRoute.crossingKind;
}

/** Donne ce modèle à la route maritime sélectionnée. */
export function giveCrossingKindToSelection(crossingKind: string) {
  editSelectedItem((seaRoute: MapPath) => giveCrossingKind(seaRoute, crossingKind));
}

/** Donne le modèle de la route maritime sélectionnée à toutes celles de la carte. */
export function giveCrossingKindToAllSeaRoutes() {
  const { crossingKind } = appState.selectedItem.path;
  editSelectedItem(() => {
    for (const path of appState.currentMap.paths) if (path.t === SEA_ROUTE) giveCrossingKind(path, crossingKind);
  });
}
