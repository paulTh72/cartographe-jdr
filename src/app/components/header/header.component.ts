/**
 * header.component
 * Barre du haut : la carte ouverte et la recherche d'un lieu à gauche, les étapes de la carte (cinq pour un
 * monde, quatre pour un plan de ville) et le mode Jouer au milieu, puis Annuler / Rétablir et les menus Affichage,
 * Apparence et Fichier à droite (dans un menu « ⋮ » sur téléphone).
 */
import { openAppearance } from '../dialogs/appearance-dialog/appearance-dialog.component.js';
import { ComponentDef } from '../../core/component.js';
import { focusOnItem } from '../fiche/fiche.component.js';
import { setPlaying } from '../toolbar/toolbar.component.js';
import { appState } from '../../core/state.js';
import { $ } from '../../core/utils/dom.util.js';
import { COMPACT_SCREEN, TOUCH_SIDE_PANEL_SCREEN } from '../../core/utils/screen.util.js';
import { ACTIONS_MENU_BUTTON, ACTIONS_MENU_STYLES, initActionsMenu } from './actions-menu.js';
import { DISPLAY_MENU_STYLES, DISPLAY_MENU_TEMPLATE, initDisplayMenu } from './display-menu.js';
import { CITY_STEP_KEYS, CITY_STEPS } from '../../models/city-step.model.js';
import { redo, undo } from '../../services/history.service.js';
import { openMapBehindLoadingScreen } from '../../services/maps.service.js';
import { requestMapRedraw } from '../../services/scene.service.js';
import { clampZoom, fitView, resize } from '../../services/view.service.js';
import { runWithLoadingBadge } from '../../shared/loading-badge.service.js';
import type { MapData } from '../../models/map.model.js';

/** Montre l'entrée « Noms affichés » du menu Affichage sur une carte du monde seulement : un plan de ville n'a pas ces familles de noms. */
export function syncNamesButton() {
  const hidden = !appState.currentMap || appState.currentMap.kind !== 'world';
  const button = $('#namesBtn');
  if (button && button.hidden !== hidden) button.hidden = hidden;
}

export function setPresent(on) {
  appState.presentationMode = on;
  document.body.classList.toggle('present', on);
  $('#exitPres').hidden = !on;
  appState.selectedItem = null;
  setTimeout(() => {
    resize();
    appState.currentMap && fitView();
  }, 30);
}

/** Marges laissées autour d'une région quand on revient à la carte qui la contient, en pixels. */
const REGION_SIDE_MARGIN = 60;
const REGION_TOP_MARGIN = 120;
/** La région est montrée un peu sous le milieu de l'écran (pixels) : les messages passent au-dessus. */
const REGION_SHIFT_DOWN = 20;

/** De retour sur la carte du monde : montre le lieu ou la région d'où l'on vient. */
function showWhereMapWas(worldMap: MapData, leftMapId: string) {
  const place = worldMap.objs.find((item) => item.link === leftMapId);
  if (place) {
    focusOnItem(place);
    return;
  }
  const zone = (worldMap.zones || []).find((candidate) => candidate.link === leftMapId);
  if (!zone) return;
  const [left, top, right, bottom] = zone.rect,
    { viewport } = appState,
    { clientWidth, clientHeight } = appState.canvas;
  viewport.s = clampZoom(
    Math.min((clientWidth - REGION_SIDE_MARGIN) / (right - left), (clientHeight - REGION_TOP_MARGIN) / (bottom - top)),
  );
  viewport.x = clientWidth / 2 - ((left + right) / 2) * viewport.s;
  viewport.y = clientHeight / 2 + REGION_SHIFT_DOWN - ((top + bottom) / 2) * viewport.s;
  requestMapRedraw();
}

/** Nom d'une étape ; sur téléphone, « Lieux et routes » se réduit à « Lieux » pour que tous les noms tiennent. */
const stepNameHtml = (name: string) => name.replace(/ et .*/, '<i>$&</i>');

/** Boutons des étapes d'un plan de ville. */
const cityStepButtonsHtml = () =>
  CITY_STEP_KEYS.map((step, i) => {
    const { name, description } = CITY_STEPS[step];
    return `<button data-step="${step}" title="Étape ${i + 1} : ${description}"><b>${i + 1}</b><span>${stepNameHtml(name)}</span></button>`;
  }).join('');

/** Composant HeaderComponent : template + styles + initialisation des interactions. */
export const HeaderComponent: ComponentDef = {
  selector: 'app-header',
  template: `
<header id="top">
  <div class="brand">Cartographe</div>
  <button class="ib" id="backBtn" hidden title="Retour à la carte du monde"><svg class="i" viewBox="0 0 24 24"><path d="M15 5l-7 7 7 7"/></svg></button>
  <button class="mapbtn" id="mapBtn" title="Mes cartes"><span class="kind" id="mapKind">Monde</span><span class="mname" id="mapName">…</span><svg class="i" viewBox="0 0 24 24" style="width:16px"><path d="M6 9l6 6 6-6"/></svg></button>
  <button class="ib" id="placesBtn" title="Trouver un lieu"><svg class="i" viewBox="0 0 24 24"><path d="M12 21s-6-5.5-6-11a6 6 0 0112 0c0 1.2-.3 2.4-.8 3.5"/><circle cx="12" cy="10" r="2.2"/><circle cx="17.5" cy="17.5" r="2.6"/><path d="M19.4 19.4L21.5 21.5"/></svg></button>
  <div class="sp"></div>
  <div class="modes">
  <div class="steps" id="steps" hidden><button data-step="forme" title="Étape 1 : les terres et les mers"><b>1</b><span>Terres</span></button><button data-step="terrain" title="Étape 2 : le relief, les forêts, les lacs et les fonds marins"><b>2</b><span>Relief</span></button><button data-step="rivieres" title="Étape 3 : les rivières, les canaux et les courants marins"><b>3</b><span>Rivières</span></button><button data-step="details" title="Étape 4 : les lieux, les routes, les royaumes et les textes"><b>4</b><span>${stepNameHtml('Lieux et routes')}</span></button><button data-step="decoration" title="Étape 5 : les navires, les vagues, les créatures, les arbres et les rochers"><b>5</b><span>Décoration</span></button></div>
  <div class="steps" id="citySteps" hidden>${cityStepButtonsHtml()}</div>
  <div class="steps" id="playModes"><button id="drawBtn" title="Revenir au dessin de la carte" hidden>Dessiner</button><button id="playBtn" title="Les outils de la partie : brouillard, groupe, règle, notes du MJ et présentation">Jouer</button></div>
  </div>
  <div class="sp"></div>
  <button class="ib" id="undo" title="Annuler (Ctrl+Z)" disabled><svg class="i" viewBox="0 0 24 24"><path d="M9 14L4 9l5-5M4 9h10a6 6 0 010 12h-3"/></svg></button>
  <button class="ib" id="redo" title="Rétablir (Ctrl+Y)" disabled><svg class="i" viewBox="0 0 24 24"><path d="M15 14l5-5-5-5M20 9H10a6 6 0 000 12h3"/></svg></button>
  <div class="hsep"></div>
  ${ACTIONS_MENU_BUTTON}
  <div id="actionsMenu" hidden>
  <button class="hb" id="displayBtn" title="Ce qui est affiché sur la carte : grille, noms, calques" aria-haspopup="menu" aria-expanded="false"><svg class="i" viewBox="0 0 24 24"><path d="M12 3l9 5-9 5-9-5zM3 13l9 5 9-5"/></svg><span>Affichage</span><svg class="i car" viewBox="0 0 24 24"><path d="M6 9l6 6 6-6"/></svg></button>
  <button class="hb" id="styleBtn" title="Apparence : style, écriture, cadre, légende"><svg class="i" viewBox="0 0 24 24"><path d="M12 3a9 9 0 100 18c1.1 0 1.7-.9 1.7-1.8 0-.5-.2-.9-.5-1.2-.3-.3-.5-.7-.5-1.2 0-1 .8-1.8 1.8-1.8H16a5 5 0 005-5c0-3.9-4-7-9-7z"/><circle cx="7.5" cy="11" r="1.2"/><circle cx="10" cy="7" r="1.2"/><circle cx="15" cy="7.5" r="1.2"/></svg><span>Apparence</span></button>
  <button class="hb" id="moreBtn" title="Sauvegarder, charger, versions, exporter"><svg class="i" viewBox="0 0 24 24"><path d="M5 4h11l3 3v13H5zM8 4v5h7V4M8 20v-6h8v6"/></svg><span>Fichier</span></button>
  </div>
  ${DISPLAY_MENU_TEMPLATE}
</header>
`,
  styles: `
#top{grid-area:top;display:flex;align-items:center;gap:6px;padding:0 10px;background:var(--bar);border-bottom:1px solid var(--line)}
.brand{font:700 19px Cinzel,serif;letter-spacing:.06em;margin-right:8px;white-space:nowrap;color:#d9e8e1}
.mapbtn{display:flex;align-items:center;gap:8px;background:var(--chip);border:1px solid var(--line);border-radius:10px;min-height:40px;padding:0 10px 0 6px;max-width:min(340px,24vw)}
.kind{flex:none;font-size:13px;font-weight:700;background:var(--acc);color:#0c1d20;border-radius:6px;padding:2px 7px}
.mname{white-space:nowrap;overflow:hidden;text-overflow:ellipsis;font-weight:500}
.sp{flex:1}
.ib{display:grid;place-items:center;width:40px;height:40px;border-radius:10px;background:transparent;border:0;color:var(--ink)}
.ib:hover{background:var(--chip)}.ib:disabled{opacity:.35;cursor:default;background:none}
.hb{display:flex;align-items:center;gap:6px;height:40px;padding:0 10px;border-radius:10px;background:transparent;border:0;color:var(--ink);font-weight:500;white-space:nowrap}
.hb:hover,.hb[aria-expanded=true]{background:var(--chip)}
.hb .car{width:15px;height:15px;opacity:.7}
.hsep{flex:none;width:1px;height:26px;background:var(--line);margin:0 4px}
.steps{flex:none;display:flex;gap:2px;background:var(--chip);border:1px solid var(--line);border-radius:12px;padding:3px}
.steps button{min-height:36px;padding:0 13px 0 7px;border:0;border-radius:9px;background:none;color:var(--mut);font-weight:500;display:flex;align-items:center;gap:7px;white-space:nowrap}
.modes{flex:none;display:flex;gap:6px}#playModes button{padding:0 13px}
.steps i{font-style:normal}
.steps b{display:grid;place-items:center;width:22px;height:22px;border-radius:50%;background:var(--chip2);color:var(--ink);font-size:13px}
.steps button.on{background:var(--acc);color:#0c1d20}.steps button.on b{background:#0c1d20;color:var(--acc)}
${DISPLAY_MENU_STYLES}
@media(max-width:1400px){.hb span{display:none}.hb{padding:0 9px}}
@media(max-width:1580px){.brand{display:none}}
@media(max-width:1180px){.steps button:not(.on) span{display:none}.steps button:not(.on){padding:0 7px}}
/* au doigt, rien ne dit ce que veut dire un numéro d'étape : la tablette couchée montre les noms à la place */
@media ${TOUCH_SIDE_PANEL_SCREEN} and (min-width:1000px) and (max-width:1180px){.steps b,.steps i{display:none}.steps button,.steps button:not(.on){padding:0 9px}.steps button:not(.on) span{display:inline}}
@media ${COMPACT_SCREEN}{.brand,#top .sp,.hsep{display:none}#top{gap:0;padding:0 6px;flex-wrap:wrap;min-height:50px}.mapbtn{flex:1 1 0;min-width:0;max-width:none;padding-right:6px;margin-right:2px}#top .ib{flex:0 0 44px;width:44px;height:44px}.modes{order:1;flex:0 0 100%;justify-content:center;padding-bottom:6px}.steps{padding:0;background:none;border-color:transparent}.steps button{padding:0 7px;font-size:13px}.steps button:not(.on){padding:0 5px}.steps button span,.steps button:not(.on) span{display:inline}.steps b,.steps i{display:none}#steps,#citySteps{flex:1;max-width:460px}#steps button,#citySteps button{flex:1 1 auto;justify-content:center}#playModes{background:var(--chip);border-color:var(--line)}}
/* tablette debout : la place permet des noms d'étape plus grands */
@media(min-width:600px) and (max-width:1100px) and (pointer:coarse) and (orientation:portrait){.steps button{font-size:15px}#steps,#citySteps{max-width:600px}}
@media(max-width:420px){#playModes button{padding:0 8px}.modes{gap:3px}.steps{gap:0}.kind{display:none}.mapbtn{padding-left:10px}}
${ACTIONS_MENU_STYLES}`,
  init(): void {
    $('#undo').onclick = () => runWithLoadingBadge(undo);
    $('#redo').onclick = () => runWithLoadingBadge(redo);
    initActionsMenu();
    initDisplayMenu();
    $('#presBtn').onclick = () => setPresent(true);
    $('#playBtn').onclick = () => setPlaying(true);
    $('#drawBtn').onclick = () => setPlaying(false);
    $('#styleBtn').onclick = () => openAppearance();
    $('#backBtn').onclick = () => {
      const cur = appState.currentMap,
        p = appState.savedMaps.find((x) => x.id === cur.parent);
      if (!p) return;
      openMapBehindLoadingScreen(p, () => showWhereMapWas(p, cur.id));
    };
  },
};
