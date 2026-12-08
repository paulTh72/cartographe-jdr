/**
 * panel-ui
 * 
 */
import { esc } from '../../core/utils/dom.util.js';
import { CULT } from '../../models/culture.model.js';
import { TCOLS } from '../../models/editor.model.js';

export const culOpts = (cur) =>
  Object.keys(CULT)
    .map((k2) => `<option value="${k2}" ${k2 === cur ? 'selected' : ''}>${CULT[k2].n}</option>`)
    .join('');

export const sw = (act, v, on, img, name) =>
  `<button class="sw${on ? ' on' : ''}" data-act="${act}" data-v="${v}">${img}<span>${esc(name)}</span></button>`;

export const rng = (act, lab, min, max, step, val, unit) =>
  `<label class="rng"><span>${lab}</span><input type="range" data-act="${act}" min="${min}" max="${max}" step="${step}" value="${val}"><output>${val}${unit || ''}</output></label>`;

export const seg = (act, items, cur) =>
  `<div class="seg">${items.map(([v, l]) => `<button data-act="${act}" data-v="${v}" class="${String(v) === String(cur) ? 'on' : ''}">${l}</button>`).join('')}</div>`;

export const blk = (lab, html) => `<div class="blk">${lab ? `<p class="lab">${lab}</p>` : ''}${html}</div>`;

export const cols = (act, cur) =>
  `<div class="cols">${TCOLS.map((c) => `<button data-act="${act}" data-v="${c}" class="${c === cur ? 'on' : ''}" style="background:${c}" aria-label="Couleur ${c}"></button>`).join('')}</div>`;
