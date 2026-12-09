/**
 * style-dialog.component
 * Choix du style de rendu de la carte, avec un aperçu dessiné dans chaque style.
 */
import { cypress, mountainRange } from '../../../drawing/brigandine-decor.js';
import { stylePixels } from '../../../drawing/layout.drawing.js';
import { townStar } from '../../../services/scene.service.js';
import { ComponentDef } from '../../../core/component.js';
import { activeMapStyle, useStyle, worldTerrainColor } from '../../../core/render-style.js';
import { appState } from '../../../core/state.js';
import { $ } from '../../../core/utils/dom.util.js';
import { WORLD_ASSETS } from '../../../drawing/world-assets.js';
import { wMountain, wTree } from '../../../drawing/terrain-decor.js';
import { STYLES, STYLE_IDS } from '../../../models/style.model.js';
import { WORLD_TERRAINS } from '../../../models/terrain.model.js';
import { renderOptionsPanel } from '../../panel/panel.component.js';
import { setIcons, setStyle, styleOf } from '../../../services/style.service.js';

/** Petit paysage (mer, côte, montagne, forêt, château) dessiné dans le style `id`. */
function preview(cv: HTMLCanvasElement, id: string) {
  const prev = activeMapStyle.current,
    dpr = Math.min(2, window.devicePixelRatio || 1),
    W = 168,
    H = 96;
  cv.width = W * dpr;
  cv.height = H * dpr;
  const c = cv.getContext('2d');
  useStyle(id);
  c.setTransform(dpr, 0, 0, dpr, 0, 0);
  const S = activeMapStyle.current;
  // mer et terre
  c.fillStyle = worldTerrainColor('o', WORLD_TERRAINS.o.c);
  c.fillRect(0, 0, W, H);
  const land = () => {
    c.beginPath();
    c.moveTo(38, H);
    c.bezierCurveTo(30, 60, 52, 30, 84, 22);
    c.bezierCurveTo(120, 12, 150, 20, W, 14);
    c.lineTo(W, H);
    c.closePath();
  };
  if (S.coast.ripples) {
    c.save();
    for (let k = S.coast.ripples.n; k >= 1; k--) {
      land();
      c.strokeStyle = S.coast.ripples.col;
      c.lineWidth = k * S.coast.ripples.gap * 2 + 1;
      c.stroke();
      c.strokeStyle = worldTerrainColor('o', WORLD_TERRAINS.o.c);
      c.lineWidth = k * S.coast.ripples.gap * 2 - 0.4;
      c.stroke();
    }
    c.restore();
  }
  land();
  c.fillStyle = worldTerrainColor('p', WORLD_TERRAINS.p.c);
  c.fill();
  c.strokeStyle = S.coast.halo[0];
  c.lineWidth = S.coast.halo[1];
  c.stroke();
  c.strokeStyle = S.coast.line[0];
  c.lineWidth = S.coast.line[1];
  c.stroke();
  // décor
  appState.iconRandomSeed = 7;
  if (S.mono) {
    // Brigandine : chaîne dentelée, cyprès, ville en étoile
    mountainRange(c, 128, 54, 15, 30, false, 3);
    mountainRange(c, 150, 60, 11, 20, false, 8);
    for (const [x, y] of [
      [66, 80],
      [74, 84],
      [60, 88],
      [86, 88],
    ])
      cypress(c, x, y, 5, 12);
    c.save();
    c.translate(108, 76);
    c.scale(1.8, 1.8);
    townStar(c, 'capitale');
    c.restore();
  } else {
    wMountain(c, 132, 52, 16, 26, false);
    wMountain(c, 150, 58, 12, 18, false);
    for (const [x, y] of [
      [70, 74],
      [80, 80],
      [62, 84],
      [92, 86],
    ])
      wTree(c, x, y, 5, '#6e9c55');
    c.save();
    c.translate(112, 72);
    c.scale(1.3, 1.3);
    WORLD_ASSETS.chateau.d(c, { v: 0.3 });
    c.restore();
  }
  c.setTransform(1, 0, 0, 1, 0, 0);
  if (S.mono) stylePixels(cv, 'mono');
  activeMapStyle.current = prev;
}

export function openStyles() {
  const cur = styleOf();
  const list = $('#styleList');
  list.innerHTML = STYLE_IDS.map(
    (id) => `<button class="stcard${id === cur ? ' on' : ''}" data-style="${id}">
      <canvas width="168" height="96"></canvas>
      <b>${STYLES[id].name}</b><small>${STYLES[id].desc}</small></button>`,
  ).join('');
  document.querySelectorAll('#iconSet button').forEach((b: any) => b.classList.toggle('on', (appState.currentMap.icons || '') === b.dataset.v));
  list.querySelectorAll('.stcard').forEach((b: any) => preview(b.querySelector('canvas'), b.dataset.style));
  $('#dStyle').hidden = false;
}

/** Composant StyleDialogComponent : choix du style de la carte. */
export const StyleDialogComponent: ComponentDef = {
  selector: 'app-style-dialog',
  template: `
<div class="ov" id="dStyle" hidden>
  <div class="dlg" role="dialog" aria-label="Style de la carte">
    <div class="dh"><h2>Style de la carte</h2><button class="ib" data-close title="Fermer"><svg class="i" viewBox="0 0 24 24"><path d="M6 6l12 12M18 6L6 18"/></svg></button></div>
    <p class="help">Tout est redessiné : terrain, côtes, icônes, routes et noms. Le style est enregistré avec la carte ; Ctrl+Z revient au précédent.</p>
    <div class="stlist" id="styleList"></div>
    <p class="lab" style="margin-top:14px">Icônes des villes et lieux d’intérêt</p>
    <div class="seg" id="iconSet"><button data-v="">Illustrées</button><button data-v="blason">Blasons</button></div>
    <p class="help">En blason : un écu aux couleurs du royaume, chargé de la silhouette du lieu, couronné pour les grandes villes. Fonctionne avec tous les styles (en encre, les couleurs deviennent des hachures héraldiques).</p>
  </div>
</div>
`,
  styles: `
.stlist{display:grid;grid-template-columns:repeat(2,minmax(0,1fr));gap:10px;margin-top:10px}
.stcard{display:flex;flex-direction:column;align-items:stretch;gap:4px;text-align:left;background:var(--chip);border:2px solid var(--line);border-radius:12px;padding:8px;color:var(--ink)}
.stcard canvas{width:100%;height:auto;aspect-ratio:168/96;border-radius:8px;display:block}
.stcard b{font-weight:700;margin-top:2px}.stcard small{color:var(--mut);font-size:12.5px;line-height:1.3}
.stcard.on{border-color:var(--acc);background:var(--chip2)}
@media(max-width:480px){.stlist{gap:8px}.stcard small{font-size:12px}}
`,
  init(): void {
    $('#iconSet').addEventListener('click', (e: any) => {
      const b = e.target.closest('button[data-v]');
      if (!b) return;
      setIcons(b.dataset.v);
      document.querySelectorAll('#iconSet button').forEach((x: any) => x.classList.toggle('on', x === b));
    });
    $('#styleList').addEventListener('click', (e: any) => {
      const b = e.target.closest('.stcard');
      if (!b) return;
      setStyle(b.dataset.style);
      $('#dStyle').hidden = true;
      renderOptionsPanel();
    });
  },
};
