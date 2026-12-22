/**
 * sea-crossing-options
 * Choix du modèle d'une route maritime (tirets, points, barque, vaguelettes) : outil Routes, et tracé sélectionné.
 */
import { appState } from '../../../core/state.js';
import type { MapPath } from '../../../models/map.model.js';
import { CROSSING_KIND_NAMES, CROSSING_KINDS, SEA_ROUTE, crossingKindOf } from '../../../models/sea-crossing.model.js';
import { chipPath } from '../chips.js';
import { blockHtml, swatchHtml } from '../panel-ui.js';

/** Nom du premier choix : la route maritime sans modèle, telle qu'elle est sur les anciennes cartes. */
const ORIGINAL_KIND_NAME = "D'origine";

/** L'ancien dessin, puis les quatre modèles, avec leur aperçu ; `action` est envoyée par le bouton choisi. */
export function crossingKindsHtml(action: string, chosen: string | null): string {
  const swatch = (kind: string, name: string) =>
      swatchHtml(
        action,
        kind,
        kind === (chosen ?? ''),
        `<img src="${chipPath('world', SEA_ROUTE, { crossingKind: kind })}" alt="">`,
        name,
      ),
    swatches = [
      swatch('', ORIGINAL_KIND_NAME),
      ...CROSSING_KINDS.map((kind) => swatch(kind, CROSSING_KIND_NAMES[kind])),
    ];
  return blockHtml('Modèle', `<div class="grid">${swatches.join('')}</div>`);
}

/** Réglages d'une route maritime sélectionnée : son modèle, et le bouton pour toutes les autres s'il y en a. */
export function crossingSelectionHtml(path: MapPath): string {
  const seaRouteCount = appState.currentMap.paths.filter((other) => other.t === SEA_ROUTE).length;
  return (
    crossingKindsHtml('p-crossing-kind', crossingKindOf(path)) +
    (seaRouteCount > 1
      ? `<div class="btns blk"><button class="btn" data-act="p-crossing-all">Même modèle pour toutes les routes maritimes</button></div>`
      : '')
  );
}
