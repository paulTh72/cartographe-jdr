/**
 * automatic-street-kinds
 * Le modèle des rues posées par les boutons automatiques d'un plan de ville : celui de l'outil « Rues » pour de
 * nouvelles rues, celui des rues déjà là pour ce qui s'y ajoute.
 */
import { toolOptions } from '../../models/editor.model.js';
import type { MapPath } from '../../models/map.model.js';
import { hasStreetKinds } from '../../models/street-kind.model.js';

/** Donne le modèle choisi dans l'outil « Rues ». */
export function giveChosenStreetKinds(paths: MapPath[]) {
  for (const path of paths) {
    const kind = hasStreetKinds(path.t) && toolOptions.streetKinds[path.t];
    if (kind) path.streetKind = kind;
    else delete path.streetKind;
  }
}

/** Donne aux tracés sans modèle celui des rues du même type déjà là, ou celui de l'outil s'il n'y en a aucune. */
export function matchStreetKinds(paths: MapPath[], existingPaths: MapPath[]) {
  for (const path of paths) {
    if (!hasStreetKinds(path.t) || path.streetKind) continue;
    const neighbor = existingPaths.find((existing) => existing.t === path.t),
      kind = neighbor ? neighbor.streetKind : toolOptions.streetKinds[path.t];
    if (kind) path.streetKind = kind;
  }
}
