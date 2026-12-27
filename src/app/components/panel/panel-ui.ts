/**
 * panel-ui
 * Petits morceaux de HTML communs à tous les panneaux d'outils (choix, curseurs, blocs…).
 * Chaque panneau suit le même ordre : le mode de l'outil, ce qu'on pose ou trace, les réglages,
 * puis le cadre « Faire automatiquement » (replié), et enfin le passage à l'étape suivante.
 */
import { escapeHtml } from '../../core/utils/dom.util.js';
import { CULTURES } from '../../models/culture.model.js';
import { TEXT_COLORS } from '../../models/editor.model.js';

export const cultureOptionsHtml = (cur) =>
  Object.keys(CULTURES)
    .map((k2) => `<option value="${k2}" ${k2 === cur ? 'selected' : ''}>${CULTURES[k2].n}</option>`)
    .join('');

export const swatchHtml = (act, v, on, img, name) =>
  `<button class="sw${on ? ' on' : ''}" data-act="${act}" data-v="${v}">${img}<span>${escapeHtml(name)}</span></button>`;

export const rangeHtml = (act, lab, min, max, step, val, unit) =>
  `<label class="rng"><span>${lab}</span><input type="range" data-act="${act}" min="${min}" max="${max}" step="${step}" value="${val}"><output>${val}${unit || ''}</output></label>`;

/** Choix côte à côte ; `segmentClass` vaut « seg wrap » pour passer à la ligne quand il y en a trop pour la largeur. */
export const segmentedHtml = (act, items, cur, segmentClass = 'seg') =>
  `<div class="${segmentClass}">${items.map(([v, l]) => `<button data-act="${act}" data-v="${v}" class="${String(v) === String(cur) ? 'on' : ''}">${l}</button>`).join('')}</div>`;

export const blockHtml = (lab, html) => `<div class="blk">${lab ? `<p class="lab">${lab}</p>` : ''}${html}</div>`;

export const colorsHtml = (act, cur) =>
  `<div class="cols">${TEXT_COLORS.map((c) => `<button data-act="${act}" data-v="${c}" class="${c === cur ? 'on' : ''}" style="background:${c}" aria-label="Couleur ${c}"></button>`).join('')}</div>`;

/** Cadres repliables que l'utilisateur a dépliés : ils restent ouverts quand le panneau se redessine. */
const openFoldableBlocks = new Set<string>();

/** Retient qu'un cadre repliable a été déplié ou replié. */
export function rememberFoldableBlock(details: HTMLDetailsElement) {
  const key = details.dataset.fold;
  if (!key) return;
  if (details.open) openFoldableBlocks.add(key);
  else openFoldableBlocks.delete(key);
}

/** Déplie un cadre au prochain dessin du panneau. */
export const openFoldableBlock = (key: string) => openFoldableBlocks.add(key);

/** Cadre qui se déplie en touchant son titre. */
export const foldableBlockHtml = (key: string, titleHtml: string, html: string, frameClass = 'autoblk') =>
  `<details class="${frameClass}" data-fold="${key}"${openFoldableBlocks.has(key) ? ' open' : ''}><summary>${titleHtml}</summary><div class="autobody">${html}</div></details>`;

/** Cadre repliable qui regroupe la génération automatique d'un outil, à part du dessin à la main. */
export const automaticBlockHtml = (key: string, html: string) =>
  foldableBlockHtml(
    key,
    '<svg class="i" viewBox="0 0 24 24"><path d="M4 20L15 9M14 4v3M19 9h-3M18 5l-2 2M11 3l.5 1.5M20 12l-1.5.5"/></svg>Faire automatiquement',
    html,
  );

/** Bouton qui passe à l'étape suivante de la carte, toujours en bas du panneau. */
export const nextStepHtml = (step: string, label: string) =>
  `<div class="btns nextstep"><button class="btn pri" data-act="next" data-v="${step}">${label}</button></div>`;

/** Les réglages des outils Placer, Peindre et Décors sont-ils dépliés ? Ils le restent d'un outil à l'autre. */
let toolSettingsOpen = false;

/** Déplie ou replie les réglages de l'outil. */
export function toggleToolSettings() {
  toolSettingsOpen = !toolSettingsOpen;
}

/** Une ligne avec le mode de l'outil et le bouton des réglages, puis les réglages s'ils sont dépliés. */
export const foldedSettingsHtml = (modeHtml: string, buttonLabel: string, settingsHtml: string) =>
  `<div class="toolrow">${modeHtml}<button class="btn${toolSettingsOpen ? ' on' : ''}" data-act="tool-settings" aria-expanded="${toolSettingsOpen}">${buttonLabel}</button></div>` +
  (toolSettingsOpen ? `<div class="blk">${settingsHtml}</div>` : '');
