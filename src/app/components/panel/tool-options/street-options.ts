/**
 * street-options
 * Choix du modèle d'une rue ou d'une ruelle (pavés, dalles, terre…) : outil Rues, et tracé sélectionné.
 */
import { appState } from '../../../core/state.js';
import type { MapPath } from '../../../models/map.model.js';
import { STREET_KIND_NAMES, streetKindOf, streetKindsFor } from '../../../models/street-kind.model.js';
import { chipPath } from '../chips.js';
import { blockHtml, swatchHtml } from '../panel-ui.js';

/** Nom du premier choix : la rue sans modèle, telle qu'elle est sur les anciennes cartes. */
const ORIGINAL_KIND_NAME = "D'origine";

/** L'ancien dessin, puis les cinq modèles, avec leur aperçu ; `action` est envoyée par le bouton choisi. */
export function streetKindsHtml(action: string, pathType: string, chosen: string | null): string {
  const swatch = (kind: string, name: string) =>
      swatchHtml(
        action,
        kind,
        kind === (chosen ?? ''),
        `<img src="${chipPath('city', pathType, { streetKind: kind })}" alt="">`,
        name,
      ),
    swatches = [
      swatch('', ORIGINAL_KIND_NAME),
      ...streetKindsFor(pathType).map((kind) => swatch(kind, STREET_KIND_NAMES[pathType][kind])),
    ];
  return blockHtml('Modèle', `<div class="grid">${swatches.join('')}</div>`);
}

/** Réglages d'une rue sélectionnée : son modèle, et le bouton pour toutes celles du même type s'il y en a d'autres. */
export function streetSelectionHtml(path: MapPath): string {
  const sameTypeCount = appState.currentMap.paths.filter((other) => other.t === path.t).length,
    label = path.t === 'rue' ? 'Même modèle pour toutes les rues' : 'Même modèle pour toutes les ruelles';
  return (
    streetKindsHtml('p-street-kind', path.t, streetKindOf(path)) +
    (sameTypeCount > 1
      ? `<div class="btns blk"><button class="btn" data-act="p-street-all">${label}</button></div>`
      : '')
  );
}
