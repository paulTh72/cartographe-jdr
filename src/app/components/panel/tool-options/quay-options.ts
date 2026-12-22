/**
 * quay-options
 * Choix de la matière d'un quai ou d'une jetée (pierre ou bois) : outil Tracer, et tracé sélectionné.
 */
import type { MapPath } from '../../../models/map.model.js';
import { QUAY_KINDS, QUAY_KIND_NAMES, quayKindOf } from '../../../models/quay.model.js';
import { chipPath } from '../chips.js';
import { blockHtml, swatchHtml } from '../panel-ui.js';

/** Les douze matières, chacune avec son aperçu ; `action` est envoyée par le bouton choisi. */
export function quayKindsHtml(action: string, pathType: string, chosen: string | null): string {
  const swatches = QUAY_KINDS.map((kind) =>
    swatchHtml(
      action,
      kind,
      kind === chosen,
      `<img src="${chipPath('city', pathType, { quayKind: kind })}" alt="">`,
      QUAY_KIND_NAMES[kind],
    ),
  );
  return blockHtml('Matière', `<div class="grid">${swatches.join('')}</div>`);
}

/** Réglages d'un quai ou d'une jetée sélectionnés : matière, tout le port, côté de l'eau. */
export function quaySelectionHtml(path: MapPath): string {
  const kind = quayKindOf(path),
    wholeHarborButton = kind ? `<button class="btn" data-act="p-quay-all">Même matière pour tout le port</button>` : '',
    // l'ancien dessin d'un quai n'a pas de côté
    otherSideButton =
      kind && path.t === 'quai' ? `<button class="btn" data-act="p-rev">Mettre l'eau de l'autre côté</button>` : '',
    buttons = wholeHarborButton + otherSideButton;
  return quayKindsHtml('p-quay-kind', path.t, kind) + (buttons ? `<div class="btns blk">${buttons}</div>` : '');
}
