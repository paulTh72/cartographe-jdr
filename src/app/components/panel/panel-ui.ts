/**
 * panel-ui
 * 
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

export const segmentedHtml = (act, items, cur) =>
  `<div class="seg">${items.map(([v, l]) => `<button data-act="${act}" data-v="${v}" class="${String(v) === String(cur) ? 'on' : ''}">${l}</button>`).join('')}</div>`;

export const blockHtml = (lab, html) => `<div class="blk">${lab ? `<p class="lab">${lab}</p>` : ''}${html}</div>`;

export const colorsHtml = (act, cur) =>
  `<div class="cols">${TEXT_COLORS.map((c) => `<button data-act="${act}" data-v="${c}" class="${c === cur ? 'on' : ''}" style="background:${c}" aria-label="Couleur ${c}"></button>`).join('')}</div>`;
