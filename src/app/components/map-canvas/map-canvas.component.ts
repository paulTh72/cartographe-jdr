/**
 * map-canvas.component
 * La carte affichée : son canevas, les boutons de zoom, d'annulation et la main,
 * et le branchement des gestes (dossier gestures/) et des raccourcis clavier.
 */
import { ComponentDef } from '../../core/component.js';
import { setPresent } from '../header/header.component.js';
import { appState } from '../../core/state.js';
import { $ } from '../../core/utils/dom.util.js';
import { redo, undo } from '../../services/history.service.js';
import { fitView, resize, zoomAt } from '../../services/view.service.js';
import { toast } from '../../shared/toast.service.js';
import { listenToPointerGestures } from './gestures/listen-to-gestures.js';
import { listenToKeyboardShortcuts } from './keyboard-shortcuts.js';

/** Chaque bouton + ou − multiplie (ou divise) le zoom par ce facteur. */
const ZOOM_BUTTON_FACTOR = 1.35;

/** Composant MapCanvasComponent : template + styles + initialisation des interactions. */
export const MapCanvasComponent: ComponentDef = {
  selector: 'app-map-canvas',
  template: `
<main id="stage">
  <canvas id="cv"></canvas>
  <div class="steps" id="steps" hidden><button data-step="forme"><b>1</b>Forme</button><button data-step="terrain"><b>2</b>Terrain</button><button data-step="details"><b>3</b>Détails</button></div>
  <div class="zoom">
    <button class="ib" id="fUndo" title="Annuler (Ctrl+Z)" disabled><svg class="i" viewBox="0 0 24 24"><path d="M9 14L4 9l5-5M4 9h10a6 6 0 010 12h-3"/></svg></button>
    <button class="ib" id="fRedo" title="Rétablir (Ctrl+Y)" disabled><svg class="i" viewBox="0 0 24 24"><path d="M15 14l5-5-5-5M20 9H10a6 6 0 000 12h3"/></svg></button>
    <span style="height:6px"></span>
    <button class="ib" id="fHand" title="Main : déplacer la carte sans utiliser l'outil (ou maintenir Espace)"><svg class="i" viewBox="0 0 24 24"><path d="M8 13V6.5a1.5 1.5 0 013 0V12M11 11V4.5a1.5 1.5 0 013 0V12M14 11.5V6a1.5 1.5 0 013 0v7.5c0 4-2.5 6.5-6 6.5-2.6 0-4.2-1.2-5.6-3.4L3.6 13.4a1.5 1.5 0 012.5-1.6L8 14"/></svg></button>
    <button class="ib" id="zIn" title="Zoomer"><svg class="i" viewBox="0 0 24 24"><path d="M12 5v14M5 12h14"/></svg></button>
    <button class="ib" id="zOut" title="Dézoomer"><svg class="i" viewBox="0 0 24 24"><path d="M5 12h14"/></svg></button>
    <button class="ib" id="zFit" title="Voir toute la carte"><svg class="i" viewBox="0 0 24 24"><path d="M4 9V4h5M15 4h5v5M20 15v5h-5M9 20H4v-5"/></svg></button>
  </div>
  <button id="exitPres" hidden><svg class="i" viewBox="0 0 24 24"><path d="M6 6l12 12M18 6L6 18"/></svg>Quitter la présentation</button>
  <div id="toast" role="status"></div>
  <div class="toolpop" id="toolPop" hidden></div>
  <div class="selbar" id="selBar" hidden><span id="sbName"></span><button class="btn ic" id="sbRotL" title="Tourner à gauche (15°)"><svg class="i" viewBox="0 0 24 24"><path d="M4 4v5h5"/><path d="M4.6 9A8 8 0 1 1 6 17"/></svg></button><button class="btn ic" id="sbRotR" title="Tourner à droite (15°)"><svg class="i" viewBox="0 0 24 24"><path d="M20 4v5h-5"/><path d="M19.4 9A8 8 0 1 0 18 17"/></svg></button><button class="btn pri" id="sbCity" title="Plan de la ville" hidden><svg class="i" viewBox="0 0 24 24"><path d="M3 21h18M5 21V10l4-3 4 3v11M13 21V6l3-2 3 2v15M8 13h2M8 17h2M15 10h2M15 14h2"/></svg><b>Plan</b></button><button class="btn" id="sbVar" title="Changer d'aspect"><svg class="i" viewBox="0 0 24 24"><rect x="4" y="4" width="16" height="16" rx="3"/><circle cx="9" cy="9" r="1.2"/><circle cx="15" cy="15" r="1.2"/><circle cx="15" cy="9" r="1.2"/><circle cx="9" cy="15" r="1.2"/></svg><b>Autre aspect</b></button><button class="btn" id="sbDup" title="Dupliquer"><svg class="i" viewBox="0 0 24 24"><rect x="8" y="8" width="12" height="12" rx="2"/><path d="M16 8V5a1 1 0 0 0-1-1H5a1 1 0 0 0-1 1v10a1 1 0 0 0 1 1h3"/></svg><b>Dupliquer</b></button><button class="btn dng" id="sbDel" title="Supprimer"><svg class="i" viewBox="0 0 24 24"><path d="M4 7h16M9 7V4h6v3M6 7l1 13h10l1-13"/></svg><b>Supprimer</b></button></div>
  <div class="fiche" id="fiche" hidden><div class="fh"><img id="fImg" alt=""><div><h3 id="fName"></h3><small id="fType"></small></div><button class="ib" id="fClose" title="Fermer"><svg class="i" viewBox="0 0 24 24"><path d="M6 6l12 12M18 6L6 18"/></svg></button></div><p id="fNote"></p><div class="btns"><button class="btn pri" id="fCity" hidden>Voir le plan de la ville</button><button class="btn" id="fEdit">Modifier</button></div></div>
</main>
`,
  styles: `
#stage{grid-area:stage;position:relative;overflow:hidden;background:#0b1b1d radial-gradient(circle,rgba(160,200,190,.07) 1px,transparent 1.5px) 0 0/22px 22px}
#cv{position:absolute;inset:0;width:100%;height:100%;touch-action:none;cursor:grab}
#cv.cross{cursor:crosshair}
.zoom{position:absolute;right:12px;bottom:12px;display:flex;flex-direction:column;gap:6px}
#fHand.on{background:var(--acc);color:#10221c}
.zoom .ib{background:rgba(12,29,32,.88);border:1px solid var(--line);width:44px;height:44px}
#exitPres{position:absolute;top:12px;right:12px;background:rgba(12,29,32,.85);border:1px solid var(--line);border-radius:12px;padding:0 14px;min-height:44px;display:flex;align-items:center;gap:8px}
.steps{position:absolute;top:10px;left:50%;transform:translateX(-50%);display:flex;gap:4px;background:rgba(12,29,32,.92);border:1px solid var(--line);border-radius:14px;padding:4px;z-index:2}
.steps button{min-height:40px;padding:0 14px 0 8px;border:0;border-radius:10px;background:none;color:var(--mut);font-weight:500;display:flex;align-items:center;gap:7px;white-space:nowrap}
.steps b{display:grid;place-items:center;width:22px;height:22px;border-radius:50%;background:var(--chip2);color:var(--ink);font-size:13px}
.steps button.on{background:var(--acc);color:#0c1d20}.steps button.on b{background:#0c1d20;color:var(--acc)}
@media(max-width:760px){.steps button{padding:0 10px 0 6px}.selbar{left:10px;transform:none;bottom:10px;max-width:calc(100% - 76px)}.selbar #sbName{display:none}.selbar .btn b{display:none}.selbar .btn{padding:0 10px}}
body.present .steps{display:none!important}
#toast{position:absolute;left:50%;top:66px;transform:translateX(-50%);background:#0a1719;border:1px solid var(--line);color:var(--ink);padding:9px 16px;border-radius:999px;opacity:0;transition:opacity .25s;pointer-events:none;white-space:nowrap;max-width:90%;overflow:hidden;text-overflow:ellipsis}
#toast.show{opacity:1}
.toolpop{position:absolute;right:8px;bottom:8px;z-index:4;background:#0c1d20;border:1px solid var(--line);border-radius:14px;padding:6px;display:grid;gap:4px;min-width:170px;box-shadow:0 10px 30px rgba(0,0,0,.45)}
.toolpop button{display:flex;align-items:center;gap:10px;min-height:46px;padding:0 12px;border:0;border-radius:10px;background:none;color:var(--ink);font-size:15px;text-align:left}.toolpop button.on{background:var(--chip2);color:var(--acc)}
.rrow{display:grid;grid-template-columns:40px minmax(0,1fr) 112px 40px;gap:6px;align-items:center;margin-bottom:6px;padding:3px;border-radius:10px}.rrow.on{background:var(--chip2)}.rpick{width:34px;height:34px;border-radius:50%;border:2px solid rgba(255,255,255,.4);margin:auto}.rrow.on .rpick{outline:2px solid var(--acc);outline-offset:2px}select.txt{padding:6px 8px;min-height:40px}
.selbar{position:absolute;left:50%;bottom:14px;transform:translateX(-50%);display:flex;align-items:center;gap:6px;background:rgba(12,29,32,.94);border:1px solid var(--line);border-radius:14px;padding:6px;z-index:2;max-width:calc(100% - 80px)}
.selbar .btn b{font-weight:inherit}.selbar .btn.ic{padding:0 10px}.selbar span{padding:0 6px;font-weight:500;white-space:nowrap;overflow:hidden;text-overflow:ellipsis;max-width:120px}.selbar .btn{min-height:42px;padding:0 12px}
.pgrp{display:flex;align-items:center;gap:8px}.pgrp span{flex:1}.pclr{background:none;border:1px solid var(--line);border-radius:8px;color:var(--red);font:500 13px 'Alegreya Sans',sans-serif;min-height:34px;padding:0 10px}
.plr{display:flex;gap:4px;align-items:center;margin-bottom:6px}.plr .pl{margin:0;flex:1}.plr .ib{flex:none;color:var(--mut)}.plr .ib.warn{width:auto;padding:0 10px;color:var(--red);font-weight:700;font-size:14px}
.fiche{position:absolute;left:12px;bottom:12px;width:min(380px,calc(100% - 76px));max-height:62%;overflow:auto;background:#f3ead6;color:#2b231e;border-radius:14px;padding:12px 14px 14px;box-shadow:0 14px 40px rgba(0,0,0,.45);z-index:3}
.fh{display:flex;align-items:center;gap:10px}.fh img{width:52px;height:42px;border-radius:8px;flex:none}.fh div{flex:1}
.fh h3{font:700 18px Cinzel,serif;margin:0;line-height:1.15}.fh small{color:#6b5d50;font-size:13px}.fiche .ib{color:#2b231e}.fiche .ib:hover{background:rgba(0,0,0,.08)}
#fNote{font:17px/1.45 "IM Fell English",serif;white-space:pre-wrap;margin:10px 0 12px}#fNote.empty{color:#7d6f62;font-style:italic;font-size:15px}
.fiche .btn{background:#e6dbc2;border-color:rgba(0,0,0,.12);color:#2b231e}.fiche .btn.pri{background:#2b5a4c;color:#f3ead6;border:0}
body.present{grid-template:"stage" minmax(0,1fr)/minmax(0,1fr)!important}
body.present #top,body.present #tools,body.present #panel,body.present .zoom{display:none}
`,
  init(): void {
    appState.canvas = $('#cv');
    appState.canvasCtx = appState.canvas.getContext('2d');
    appState.canvasContainer = $('#stage');
    new ResizeObserver(resize).observe(appState.canvasContainer);
    $('#fUndo').onclick = undo;
    $('#fRedo').onclick = redo;
    $('#fHand').onclick = () => {
      appState.handMode = !appState.handMode;
      $('#fHand').classList.toggle('on', appState.handMode);
      toast(appState.handMode ? 'Main : un doigt déplace la carte' : 'Outil repris');
    };
    listenToPointerGestures();
    $('#zIn').onclick = () =>
      zoomAt(ZOOM_BUTTON_FACTOR, appState.canvas.clientWidth / 2, appState.canvas.clientHeight / 2);
    $('#zOut').onclick = () =>
      zoomAt(1 / ZOOM_BUTTON_FACTOR, appState.canvas.clientWidth / 2, appState.canvas.clientHeight / 2);
    $('#zFit').onclick = () => appState.currentMap && fitView();
    listenToKeyboardShortcuts();
    $('#exitPres').onclick = () => setPresent(false);
  },
};
