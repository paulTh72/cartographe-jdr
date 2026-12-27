/**
 * style-dialog.component
 * Onglets « Style » et « Écriture » de la fenêtre Apparence : choix du style de rendu de la carte
 * (avec un aperçu dessiné dans chaque style), des icônes des lieux et de l'écriture des noms.
 */
import { drawPath } from '../../../drawing/paths.drawing.js';
import { seedIconRandom } from '../../../drawing/watercolor.js';
import { engravedSeaColor, strokeRipples } from '../../../drawing/coast/coast-painter.js';
import { engraveSea } from '../../../drawing/coast/engraved-sea.js';
import { filterStylePixels } from '../../../drawing/style-filter.js';
import { vignette } from '../../../services/scene/map-scene.js';
import { ComponentDef } from '../../../core/component.js';
import { activeMapStyle, useStyle, worldTerrainColor } from '../../../core/render-style.js';
import { appState } from '../../../core/state.js';
import { $ } from '../../../core/utils/dom.util.js';
import { WORLD_ASSETS } from '../../../drawing/world-assets.js';
import { drawWorldCellDecor } from '../../../drawing/terrain-decor.js';
import { drawWithSwatchLandmarks } from '../../../drawing/biomes/biome-landmarks.js';
import { currentMapLayout, MAX_GRASS_AMOUNT } from '../../../models/layout.model.js';
import { STYLES, STYLE_IDS } from '../../../models/style.model.js';
import { WORLD_TERRAINS } from '../../../models/terrain.model.js';
import { renderOptionsPanel } from '../../panel/panel.component.js';
import { setIcons, setLettering, setStyle, styleOf } from '../../../services/style.service.js';
import { setGrassAmount } from '../../../services/layout.service.js';
import { loadLetteringFonts } from '../../../core/map-fonts.js';
import { LETTERINGS, LETTERING_LIST } from '../../../models/lettering.model.js';
import { runWithLoadingBadge } from '../../../shared/loading-badge.service.js';
import { runBehindLoadingScreen } from '../../../shared/loading-screen.service.js';
import { fillColorsPane } from '../appearance-dialog/colors-pane.component.js';
import { fillLayoutPane } from '../layout-dialog/layout-dialog.component.js';
import { drawIconSetPreviews } from './icon-set-previews.js';

/** Terrain de chaque case de l'aperçu (cases de 16 px) : montagnes au nord-est, forêt au sud-ouest. */
function previewCell(x: number, y: number): string {
  if (x >= 7 && y <= 2) return 'm';
  if (x >= 9 && y === 3) return 'h';
  if (x <= 5 && y >= 4) return 'f';
  return 'p';
}

/**
 * Petit paysage (mer, côte, rivière, montagnes, forêt, ville, route) dessiné dans
 * le style `id` avec les mêmes fonctions que la carte : décor du terrain, tracés,
 * icône de ville, bords roussis et noir et blanc.
 */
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
  const traceLand = () => {
    c.moveTo(30, H);
    c.bezierCurveTo(22, 64, 40, 34, 76, 24);
    c.bezierCurveTo(112, 14, 140, 10, W, 6);
    c.lineTo(W, H);
    c.closePath();
  };
  const land = () => {
    c.beginPath();
    traceLand();
  };
  strokeRipples(c, traceLand);
  const engraving = engravedSeaColor();
  if (engraving) engravePreviewSea(c, land, engraving);
  land();
  c.fillStyle = S.meadow ? S.meadow.mid : worldTerrainColor('p', WORLD_TERRAINS.p.c);
  c.fill();
  c.save();
  land();
  c.clip();
  // rivière (contour et largeur du style) jusqu'à la mer, sous le trait de côte
  drawPath(
    c,
    {
      t: 'riviere',
      pts: [
        [132, 46],
        [112, 50],
        [96, 44],
        [78, 50],
        [60, 46],
        [44, 52],
        [24, 50],
      ],
      wd: [0.9, 1.1, 1.3, 1.5, 1.7, 2, 2.2],
      w: 1,
    },
    'world',
  );
  c.restore();
  land();
  c.strokeStyle = S.coast.halo[0];
  c.lineWidth = S.coast.halo[1];
  c.stroke();
  c.strokeStyle = S.coast.line[0];
  c.lineWidth = S.coast.line[1];
  c.stroke();
  // route vers la ville
  drawPath(
    c,
    {
      t: 'route',
      pts: [
        [118, 78],
        [134, 82],
        [152, 78],
        [W + 4, 88],
      ],
      w: 0.8,
    },
    'world',
  );
  // décor du terrain : le même que sur la carte (montagnes, forêts, herbes)
  c.save();
  land();
  c.clip();
  drawWithSwatchLandmarks(() => {
    for (let y = 0; y < 6; y++) for (let x = 0; x < 11; x++) drawWorldCellDecor(c, previewCell(x, y), x, y);
  });
  c.restore();
  // ville, comme sur la carte
  c.save();
  c.translate(108, 76);
  seedIconRandom({ v: 0.3 });
  c.scale(0.8, 0.8);
  WORLD_ASSETS.grandeville.d(c, { v: 0.3, s: 1 });
  c.restore();
  if (S.vignette) vignette(c, W, H);
  c.setTransform(1, 0, 0, 1, 0, 0);
  filterStylePixels(cv);
  activeMapStyle.current = prev;
}

/** Taille des cases qui servent à graver la mer de l'aperçu. */
const PREVIEW_SEA_CELL = 4;

/** Grave la mer de l'aperçu autour de la terre tracée par `land`, qui est peinte ensuite par-dessus. */
function engravePreviewSea(context: CanvasRenderingContext2D, land: () => void, color: string) {
  const { a: pixelRatio } = context.getTransform(),
    columns = context.canvas.width / pixelRatio / PREVIEW_SEA_CELL,
    rows = context.canvas.height / pixelRatio / PREVIEW_SEA_CELL,
    centerOf = (index: number) => (index + 0.5) * PREVIEW_SEA_CELL * pixelRatio;
  land();
  const seaCells = Array.from(
    { length: columns * rows },
    (_, cell) => !context.isPointInPath(centerOf(cell % columns), centerOf(Math.floor(cell / columns))),
  );
  const previewMap = { columns, rows, cellSize: PREVIEW_SEA_CELL, isSea: (cell: number) => seaCells[cell] };
  engraveSea(context, previewMap, color, { top: 0, bottom: rows * PREVIEW_SEA_CELL });
}

/** Taille de l'échantillon écrit sur chaque bouton du choix de l'écriture. */
const LETTERING_SAMPLE_SIZE = 19;

/**
 * Remplit le choix de l'écriture des noms : « celle du style », puis chaque écriture,
 * avec un nom de royaume et un nom de mer écrits dans ses polices.
 */
function renderLetteringChoices() {
  const chosen = appState.currentMap.lettering || '',
    styleLettering = LETTERINGS[STYLES[styleOf()].lettering],
    choices = [{ id: '', name: 'Celle du style : ' + styleLettering.name, lettering: styleLettering }].concat(
      LETTERING_LIST.map((lettering) => ({ id: lettering.id, name: lettering.name, lettering })),
    );
  const list: HTMLElement = $('#letteringList');
  list.innerHTML = choices
    .map(
      (choice) => `<button class="ltcard${choice.id === chosen ? ' on' : ''}" data-lettering="${choice.id}">
      <span class="lttitle">Selsil</span> <span class="ltscript">Mer de Falca</span><small>${choice.name}</small></button>`,
    )
    .join('');
  list.querySelectorAll<HTMLElement>('.ltcard').forEach((button, i) => {
    const fonts = choices[i].lettering,
      size = String(LETTERING_SAMPLE_SIZE);
    button.querySelector<HTMLElement>('.lttitle').style.font = fonts.cap.replace('{s}', size);
    button.querySelector<HTMLElement>('.ltscript').style.font = fonts.script.replace('{s}', size);
  });
  // les échantillons s'affichent dans leur police dès qu'elle est arrivée
  loadLetteringFonts(LETTERING_LIST);
}

/** Place le curseur des herbes sur le réglage de la carte ; un plan de ville n'a pas de plaines, il n'a pas ce réglage. */
function fillGrassSetting() {
  const { grassAmount } = currentMapLayout();
  $('#grassSetting').hidden = appState.currentMap.kind !== 'world';
  $('#grassAmount').value = String(grassAmount);
  $('#grassAmountOutput').textContent = String(grassAmount);
}

/** Remplit les onglets « Style » et « Écriture » selon la carte ouverte. */
export function fillStylePanes() {
  const cur = styleOf();
  const list = $('#styleList');
  list.innerHTML = STYLE_IDS.map(
    (id) => `<button class="stcard${id === cur ? ' on' : ''}" data-style="${id}">
      <canvas width="168" height="96"></canvas>
      <b>${STYLES[id].name}</b><small>${STYLES[id].desc}</small></button>`,
  ).join('');
  document.querySelectorAll('#iconSet button').forEach((b: any) => b.classList.toggle('on', (appState.currentMap.icons || '') === b.dataset.v));
  list.querySelectorAll('.stcard').forEach((b: any) => preview(b.querySelector('canvas'), b.dataset.style));
  drawIconSetPreviews();
  fillGrassSetting();
  renderLetteringChoices();
}

/** Applique un style à la carte, et remet à jour le panneau et les onglets qui en dépendent. */
function changeStyle(styleId: string) {
  setStyle(styleId);
  renderOptionsPanel();
  drawIconSetPreviews();
  // un autre style change sa palette de noms et parfois le cadre (Brigandine, Atlas)
  fillColorsPane();
  fillLayoutPane();
}

/** Composant StyleDialogComponent : onglets « Style » et « Écriture » de la fenêtre Apparence. */
export const StyleDialogComponent: ComponentDef = {
  selector: 'app-style-dialog',
  template: `
<section class="appane" data-pane="style" hidden>
  <p class="help">Tout est redessiné : terrain, côtes, icônes, routes et noms. Le style est enregistré avec la carte ; <b>Annuler</b> revient au précédent.</p>
  <div class="stlist" id="styleList"></div>
  <div id="grassSetting">
    <p class="lab" style="margin-top:14px">Herbes des plaines</p>
    <label class="rng"><span>Quantité</span><input type="range" id="grassAmount" min="0" max="${MAX_GRASS_AMOUNT}" step="1"><output id="grassAmountOutput"></output></label>
    <p class="help">À 0, aucune herbe ; à 1, très peu ; à ${MAX_GRASS_AMOUNT}, beaucoup. Règle aussi l’herbe rase des marais (pas leurs grandes plantes). Dans le style DnD peint, seuls les marais ont de l’herbe dessinée.</p>
  </div>
  <p class="lab" style="margin-top:14px">Icônes des villes et lieux d’intérêt</p>
  <div class="iconsets" id="iconSet">
    <button data-v=""><canvas></canvas><b>Illustré</b></button>
    <button data-v="blason"><canvas></canvas><b>Blason</b></button>
  </div>
  <p class="help">En blason : un écu aux couleurs du royaume, qui porte le signe du lieu ou l’emblème choisi dans ses réglages. Chaque style a ses écus ; celui d’une capitale porte une coiffe.</p>
</section>
<section class="appane" data-pane="lettering" hidden>
  <p class="help">Par défaut, chaque style a sa propre écriture. Une écriture choisie ici reste quand on change de style ; <b>Annuler</b> revient à la précédente.</p>
  <div class="ltlist" id="letteringList"></div>
</section>
`,
  styles: `
.stlist{display:grid;grid-template-columns:repeat(2,minmax(0,1fr));gap:10px;margin-top:10px}
.stcard{display:flex;flex-direction:column;align-items:stretch;gap:4px;text-align:left;background:var(--chip);border:2px solid var(--line);border-radius:12px;padding:8px;color:var(--ink)}
.stcard canvas{width:100%;height:auto;aspect-ratio:168/96;border-radius:8px;display:block}
.stcard b{font-weight:700;margin-top:2px}.stcard small{color:var(--mut);font-size:12.5px;line-height:1.3}
.stcard.on{border-color:var(--acc);background:var(--chip2)}
.iconsets{display:flex;gap:10px;margin:8px 0}
.iconsets button{display:flex;flex-direction:column;align-items:center;gap:4px;background:var(--chip);border:2px solid var(--line);border-radius:12px;padding:6px;color:var(--ink)}
.iconsets canvas{width:132px;max-width:100%;height:auto;aspect-ratio:132/84;border-radius:8px;display:block}
.iconsets button.on{border-color:var(--acc);background:var(--chip2)}
.ltlist{display:grid;grid-template-columns:repeat(2,minmax(0,1fr));gap:8px;margin-top:8px}
.ltcard{background:#efe6cf;color:#2b231e;border:2px solid var(--line);border-radius:10px;padding:8px 10px;text-align:left;line-height:1.25;white-space:nowrap;overflow:hidden}
.ltcard small{display:block;font:12px 'Alegreya Sans',sans-serif;color:#6b5d50;margin-top:2px;white-space:normal}
.ltcard.on{border-color:var(--acc);box-shadow:0 0 0 2px var(--acc)}
@media(max-width:480px){.stlist{gap:8px}.stcard small{font-size:12px}}
`,
  init(): void {
    $('#iconSet').addEventListener('click', (e: any) => {
      const b = e.target.closest('button[data-v]');
      if (!b) return;
      setIcons(b.dataset.v);
      document.querySelectorAll('#iconSet button').forEach((x: any) => x.classList.toggle('on', x === b));
    });
    $('#grassAmount').addEventListener('input', (event: Event) => {
      $('#grassAmountOutput').textContent = (event.target as HTMLInputElement).value;
    });
    // la carte n'est repeinte qu'au relâchement : un seul rendu et une seule étape d'annulation par réglage
    $('#grassAmount').addEventListener('change', (event: Event) => {
      const grassAmount = Number((event.target as HTMLInputElement).value);
      runWithLoadingBadge(() => {
        setGrassAmount(grassAmount);
        fillStylePanes();
      });
    });
    $('#styleList').addEventListener('click', (e: any) => {
      const b = e.target.closest('.stcard');
      if (!b || b.dataset.style === styleOf()) return;
      // la fenêtre reste ouverte : on voit la carte changer derrière et on peut essayer un autre style
      document.querySelectorAll('#styleList .stcard').forEach((card) => card.classList.toggle('on', card === b));
      runBehindLoadingScreen('Changement de style…', () => changeStyle(b.dataset.style));
    });
    $('#letteringList').addEventListener('click', (event: MouseEvent) => {
      const button = (event.target as HTMLElement).closest<HTMLElement>('.ltcard');
      if (!button) return;
      setLettering(button.dataset.lettering);
      renderLetteringChoices();
    });
  },
};
