/**
 * map-canvas.component
 * Composant d’interface.
 */
import { finishTrace } from '../../services/junctions.service.js';
import { ComponentDef } from '../../core/component.js';
import { renderMapList } from '../dialogs/maps-dialog/maps-dialog.component.js';
import { hideFiche, showFiche } from '../fiche/fiche.component.js';
import { setPresent } from '../header/header.component.js';
import { renderOptionsPanel } from '../panel/panel.component.js';
import { deleteSelection } from '../panel/panel-actions/selection-actions.js';
import { allowedTools, setTool } from '../toolbar/toolbar.component.js';
import { appState } from '../../core/state.js';
import { $ } from '../../core/utils/dom.util.js';
import { distToSegment, round1, newUniqueId } from '../../core/utils/math.util.js';
import { renderRegion } from '../../services/terrain-render.service.js';
import { toolOptions } from '../../models/editor.model.js';
import { fromPlain, toPlain } from '../../models/map.model.js';
import { fillZone } from '../../services/city-fill.service.js';
import { copyZone } from '../../services/clipboard.service.js';
import { brushLine, currentPathType, decorationAt, eraseAt, eraseLine, fillAt, fillLasso, itemAt, pathAt, paintLine, shapeBrushEffect, isItemVisible } from '../../services/editing.service.js';
import { genWorld } from '../../services/generators/world-generator.service.js';
import { pushUndo, redo, undo, updateUndoButtons } from '../../services/history.service.js';
import { openMap } from '../../services/maps.service.js';
import { SNAP_TO_PATHS, snapItemToPath, handleMapTap } from '../../services/placement.service.js';
import { pruneRangeLabels } from '../../services/labels.service.js';
import { realmFill, realmLine } from '../../services/realm.service.js';
import { createRegion, zoneLabelHit } from '../../services/region.service.js';
import { requestMapRedraw } from '../../services/scene.service.js';
import { saveLocal, saveRemote, markMapModified } from '../../services/storage.service.js';
import { clampZoom, fitView, resize, toWorld, zoomAt } from '../../services/view.service.js';
import { toast } from '../../shared/toast.service.js';

export const activePointers = new Map();

export const pointerScreenPos = (e) => {
  const r = appState.canvas.getBoundingClientRect();
  return { x: e.clientX - r.left, y: e.clientY - r.top };
};

/** Retire les arbres et buissons posés à la main qui tombent dans le lit d'une rivière. */
function clearTreesUnder(p) {
  if (!appState.currentMap.deco || !appState.currentMap.deco.length) return;
  const P = p.pts,
    wd = Array.isArray(p.wd) && p.wd.length === P.length ? p.wd : null;
  appState.currentMap.deco = appState.currentMap.deco.filter((d) => {
    if (d[0] !== 'arbre' && d[0] !== 'buisson') return true;
    for (let i = 1; i < P.length; i++) {
      const half = (wd ? wd[i] : 2.7 * (p.w || 1)) / 2 + 5;
      if (distToSegment(d[1], d[2], P[i - 1][0], P[i - 1][1], P[i][0], P[i][1]) < half) return false;
    }
    return true;
  });
}

/** Barre d'espace enfoncée (main temporaire). */
let spaceDown = false;

function up(e, cancel) {
  if (!activePointers.has(e.pointerId)) return;
  activePointers.delete(e.pointerId);
  if (!appState.pointerGesture) return;
  if (appState.pointerGesture.type === 'pinch') {
    if (activePointers.size < 2) appState.pointerGesture = null;
    return;
  }
  if (appState.pointerGesture.type === 'pan' && !appState.pointerGesture.moved && !appState.pointerGesture.free && !cancel && appState.pointerGesture.hold) {
    // toucher une icône avec l'outil Placer : on la sélectionne au lieu d'en poser une autre dessus
    appState.selectedItem = { kind: 'obj', item: appState.pointerGesture.hold };
    appState.pointerGesture = null;
    renderOptionsPanel();
    requestMapRedraw();
    return;
  }
  if (appState.pointerGesture.type === 'pan' && !appState.pointerGesture.moved && !appState.pointerGesture.free && !cancel) {
    const zh = !appState.pointerGesture.tap && zoneLabelHit(appState.pointerGesture.w);
    if (zh) {
      const rm = appState.savedMaps.find((m) => m.id === zh.link);
      if (rm) {
        openMap(rm);
        appState.pointerGesture = null;
        requestMapRedraw();
        return;
      }
    }
    if (appState.pointerGesture.pres) {
      const o = itemAt(appState.pointerGesture.w);
      if (o && o.t !== 'text') showFiche(o);
      else hideFiche();
    } else if (appState.pointerGesture.tap) handleMapTap(appState.pointerGesture.w);
    else if (appState.activeTool === 'main') {
      const ph = pathAt(appState.pointerGesture.w);
      appState.selectedItem = ph ? { kind: 'path', path: ph } : null;
      renderOptionsPanel();
      requestMapRedraw();
    }
  } else if (appState.pointerGesture.type === 'trace') {
    if (!cancel && appState.pointerGesture.pts.length >= 2) {
      pushUndo();
      const np = { id: newUniqueId(), t: currentPathType(), pts: appState.pointerGesture.pts, w: toolOptions.pathWidth },
        msg = finishTrace(np);
      appState.currentMap.paths.push(np);
      if (np.t === 'riviere') {
        clearTreesUnder(np);
        // le terrain se redessine sans les arbres de forêt qui tombaient dans le lit
        renderRegion(0, 0, appState.currentMap.w - 1, appState.currentMap.h - 1);
      }
      markMapModified();
      if (msg) toast(msg.charAt(0).toUpperCase() + msg.slice(1));
    }
    requestMapRedraw();
  } else if (appState.pointerGesture.type === 'paint' || appState.pointerGesture.type === 'shapebrush') {
    if (appState.pointerGesture.hit) {
      pruneRangeLabels();
      markMapModified();
    }
    else {
      appState.undoStack.pop();
      updateUndoButtons();
    }
  } else if (appState.pointerGesture.type === 'flasso') {
    toolOptions.cityFillMode = false;
    if (!cancel && appState.pointerGesture.pts.length >= 3) fillZone(appState.pointerGesture.pts);
    renderOptionsPanel();
  } else if (appState.pointerGesture.type === 'lasso') {
    if (!cancel && appState.pointerGesture.pts.length >= 3) {
      pushUndo();
      if (fillLasso(appState.pointerGesture.pts)) {
        pruneRangeLabels();
        markMapModified();
      }
      else {
        appState.undoStack.pop();
        updateUndoButtons();
      }
    }
  } else if (appState.pointerGesture.type === 'move' && appState.pointerGesture.pushed) {
    if (SNAP_TO_PATHS[appState.pointerGesture.o.t]) snapItemToPath(appState.pointerGesture.o, true);
    markMapModified();
  } else if (appState.pointerGesture.type === 'gmove' && appState.pointerGesture.pushed) markMapModified();
  else if (appState.pointerGesture.type === 'rbox') {
    toolOptions.regionDrawMode = false;
    renderOptionsPanel();
    if (!cancel)
      createRegion(
        Math.min(appState.pointerGesture.w0.x, appState.pointerGesture.w1.x),
        Math.min(appState.pointerGesture.w0.y, appState.pointerGesture.w1.y),
        Math.max(appState.pointerGesture.w0.x, appState.pointerGesture.w1.x),
        Math.max(appState.pointerGesture.w0.y, appState.pointerGesture.w1.y),
      );
  } else if (appState.pointerGesture.type === 'box' && !cancel) {
    const x0 = Math.min(appState.pointerGesture.w0.x, appState.pointerGesture.w1.x),
      x1 = Math.max(appState.pointerGesture.w0.x, appState.pointerGesture.w1.x),
      y0 = Math.min(appState.pointerGesture.w0.y, appState.pointerGesture.w1.y),
      y1 = Math.max(appState.pointerGesture.w0.y, appState.pointerGesture.w1.y);
    if ((x1 - x0) * appState.viewport.s < 6 && (y1 - y0) * appState.viewport.s < 6) {
      const o = itemAt(appState.pointerGesture.w0);
      appState.selectedItem = o ? { kind: 'multi', items: [o], rect: [o.x - 10, o.y - 10, o.x + 10, o.y + 10] } : null;
    } else {
      const list = appState.currentMap.objs.filter((o) => isItemVisible(o) && o.x >= x0 && o.x <= x1 && o.y >= y0 && o.y <= y1);
      appState.selectedItem = { kind: 'multi', items: list, rect: [x0, y0, x1, y1] };
    }
    renderOptionsPanel();
  } else if (appState.pointerGesture.type === 'annot') {
    if (!cancel && appState.pointerGesture.pts.length >= (toolOptions.annotationType === 'zone' ? 3 : 2)) {
      pushUndo();
      if (!appState.currentMap.notes) appState.currentMap.notes = [];
      appState.currentMap.notes.push({ id: newUniqueId(), t: toolOptions.annotationType, pts: appState.pointerGesture.pts, col: toolOptions.annotationColor });
      markMapModified();
    }
    requestMapRedraw();
  } else if (appState.pointerGesture.type === 'acirc') {
    if (!cancel && appState.pointerGesture.r * appState.viewport.s > 6) {
      pushUndo();
      if (!appState.currentMap.notes) appState.currentMap.notes = [];
      appState.currentMap.notes.push({ id: newUniqueId(), t: 'circle', x: appState.pointerGesture.x, y: appState.pointerGesture.y, r: appState.pointerGesture.r, col: toolOptions.annotationColor });
      markMapModified();
    }
    requestMapRedraw();
  } else if (appState.pointerGesture.type === 'realm') {
    if (appState.pointerGesture.hit) markMapModified();
    else {
      appState.undoStack.pop();
      updateUndoButtons();
    }
  } else if (appState.pointerGesture.type === 'erase' || appState.pointerGesture.type === 'deco') {
    if (appState.pointerGesture.hit) {
      // une rivière gommée : les arbres de la forêt repoussent à sa place
      if (appState.pointerGesture.type === 'erase' && /paths/i.test(appState.pointerGesture.mode || '')) renderRegion(0, 0, appState.currentMap.w - 1, appState.currentMap.h - 1);
      markMapModified();
    }
    else {
      appState.undoStack.pop();
      updateUndoButtons();
    }
  }
  appState.pointerGesture = null;
  requestMapRedraw();
}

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
    appState.canvas.addEventListener('contextmenu', (e) => e.preventDefault());
    appState.canvas.addEventListener('pointerdown', (e) => {
      if (!appState.currentMap) return;
      try {
        appState.canvas.setPointerCapture(e.pointerId);
      } catch (_) {}
      const p = pointerScreenPos(e);
      activePointers.set(e.pointerId, p);
      if (activePointers.size === 2) {
        if (appState.pointerGesture && (appState.pointerGesture.type === 'paint' || appState.pointerGesture.type === 'erase' || appState.pointerGesture.type === 'shapebrush') && appState.pointerGesture.hit) {
          if (appState.pointerGesture.type !== 'erase') pruneRangeLabels();
          markMapModified();
        }
        if (appState.pointerGesture && appState.pointerGesture.type === 'erase' && !appState.pointerGesture.hit) {
          appState.undoStack.pop();
          updateUndoButtons();
        }
        const [a, b] = [...activePointers.values()];
        appState.pointerGesture = {
          type: 'pinch',
          d: Math.hypot(a.x - b.x, a.y - b.y) || 1,
          mx: (a.x + b.x) / 2,
          my: (a.y + b.y) / 2,
          v: { ...appState.viewport },
        };
        return;
      }
      if (activePointers.size > 2) return;
      const w = toWorld(p.x, p.y);
      if (appState.presentationMode || e.button === 1 || e.button === 2 || appState.handMode || spaceDown) {
        appState.pointerGesture = { type: 'pan', sx: p.x, sy: p.y, v: { ...appState.viewport }, moved: false, free: !appState.presentationMode, pres: appState.presentationMode, w };
        return;
      }
      switch (appState.activeTool) {
        case 'main': {
          if (toolOptions.regionDrawMode) {
            appState.pointerGesture = { type: 'rbox', w0: w, w1: w };
            break;
          }
          if (toolOptions.pasteMode) {
            appState.pointerGesture = { type: 'pan', sx: p.x, sy: p.y, v: { ...appState.viewport }, moved: false, w, tap: true };
            break;
          }
          if (toolOptions.multiSelect || e.shiftKey) {
            if (appState.selectedItem && appState.selectedItem.kind === 'multi') {
              const o = itemAt(w);
              if (o && appState.selectedItem.items.includes(o)) {
                appState.pointerGesture = { type: 'gmove', w0: w, orig: appState.selectedItem.items.map((q) => [q, q.x, q.y]), pushed: false };
                break;
              }
            }
            appState.pointerGesture = { type: 'box', w0: w, w1: w };
            break;
          }
          const o = itemAt(w);
          if (o) {
            appState.selectedItem = { kind: 'obj', item: o };
            appState.pointerGesture = { type: 'move', o, w0: w, x0: o.x, y0: o.y, pushed: false };
            renderOptionsPanel();
            requestMapRedraw();
          } else appState.pointerGesture = { type: 'pan', sx: p.x, sy: p.y, v: { ...appState.viewport }, moved: false, w };
          break;
        }
        case 'paint':
          pushUndo();
          if (toolOptions.bucketFill) {
            if (fillAt(w)) {
              pruneRangeLabels();
              markMapModified();
            }
            else {
              appState.undoStack.pop();
              updateUndoButtons();
            }
            appState.pointerGesture = null;
          } else {
            appState.pointerGesture = { type: 'paint', last: w, hit: false };
            paintLine(w, w);
          }
          break;
        case 'erase':
          pushUndo();
          appState.pointerGesture = { type: 'erase', hit: false, last: w };
          eraseAt(w);
          break;
        case 'deco':
          pushUndo();
          appState.pointerGesture = { type: 'deco', hit: false };
          decorationAt(w, true);
          break;
        case 'realm':
          if (!toolOptions.realmEraseMode && !(appState.currentMap.realms || []).some((r) => r.c === toolOptions.realmCode)) {
            toast("Créez ou choisissez d'abord un royaume");
            appState.pointerGesture = null;
            break;
          }
          pushUndo();
          if (toolOptions.bucketFill) {
            if (realmFill(w)) markMapModified();
            else {
              appState.undoStack.pop();
              updateUndoButtons();
            }
            appState.pointerGesture = null;
          } else {
            appState.pointerGesture = { type: 'realm', last: w, hit: false };
            realmLine(w, w);
          }
          break;
        case 'measure':
          appState.pointerGesture = { type: 'pan', sx: p.x, sy: p.y, v: { ...appState.viewport }, moved: false, w, tap: true };
          break;
        case 'annot':
          if (toolOptions.annotationType === 'note') {
            appState.pointerGesture = { type: 'pan', sx: p.x, sy: p.y, v: { ...appState.viewport }, moved: false, w, tap: true };
            break;
          }
          if (toolOptions.annotationType === 'circle') {
            appState.pointerGesture = { type: 'acirc', x: round1(w.x), y: round1(w.y), r: 0 };
            break;
          }
          appState.pointerGesture = { type: 'annot', pts: [[round1(w.x), round1(w.y)]] };
          break;
        case 'shape':
          if (toolOptions.landShapeMode === 'lasso') appState.pointerGesture = { type: 'lasso', pts: [[round1(w.x), round1(w.y)]] };
          else {
            pushUndo();
            appState.pointerGesture = { type: 'shapebrush', last: w, hit: false };
            brushLine(w, w, toolOptions.brushSize, appState.currentMap.cells, shapeBrushEffect());
          }
          break;
        case 'trace':
          if (toolOptions.pathEraseMode) {
            // outil Tracer en mode gomme : efface les tracés sous le doigt
            pushUndo();
            const tm = appState.currentMap.kind === 'world' ? (toolOptions.worldBuildStep === 'terrain' ? 'terrainPaths' : 'detailPaths') : 'paths';
            appState.pointerGesture = { type: 'erase', hit: false, mode: tm, last: w };
            eraseAt(w, tm);
            break;
          }
          appState.pointerGesture = { type: 'trace', pts: [[round1(w.x), round1(w.y)]] };
          break;
        default: {
          if (appState.activeTool === 'place' && toolOptions.cityFillMode && appState.currentMap.kind === 'city') {
            appState.pointerGesture = { type: 'flasso', pts: [[round1(w.x), round1(w.y)]] };
            break;
          }
          const o = itemAt(w);
          if (o && appState.activeTool === 'place') {
            // outil Placer : glisser déplace la vue ; un appui long prend l'icône ; un toucher la sélectionne
            const g = { type: 'pan', sx: p.x, sy: p.y, v: { ...appState.viewport }, moved: false, w, tap: true, hold: o };
            appState.pointerGesture = g;
            setTimeout(() => {
              if (appState.pointerGesture !== g || g.moved) return;
              appState.selectedItem = { kind: 'obj', item: o };
              appState.pointerGesture = { type: 'move', o, w0: w, x0: o.x, y0: o.y, pushed: false };
              if (navigator.vibrate) navigator.vibrate(15);
              renderOptionsPanel();
              requestMapRedraw();
            }, 380);
            break;
          }
          if (o) {
            appState.selectedItem = { kind: 'obj', item: o };
            appState.pointerGesture = { type: 'move', o, w0: w, x0: o.x, y0: o.y, pushed: false };
            requestMapRedraw();
            break;
          }
          appState.pointerGesture = { type: 'pan', sx: p.x, sy: p.y, v: { ...appState.viewport }, moved: false, w, tap: true };
        }
      }
    });
    appState.canvas.addEventListener('pointermove', (e) => {
      const p = pointerScreenPos(e);
      if (e.pointerType === 'mouse') appState.hoverPoint = p;
      if (!activePointers.has(e.pointerId)) {
        if (appState.activeTool === 'paint' || appState.activeTool === 'erase' || appState.activeTool === 'shape' || appState.activeTool === 'deco' || appState.activeTool === 'realm')
          requestMapRedraw();
        return;
      }
      activePointers.set(e.pointerId, p);
      if (!appState.pointerGesture) return;
      if (appState.pointerGesture.type === 'pinch') {
        if (activePointers.size < 2) return;
        const [a, b] = [...activePointers.values()],
          d = Math.hypot(a.x - b.x, a.y - b.y),
          mx = (a.x + b.x) / 2,
          my = (a.y + b.y) / 2,
          s = clampZoom((appState.pointerGesture.v.s * d) / appState.pointerGesture.d),
          wx = (appState.pointerGesture.mx - appState.pointerGesture.v.x) / appState.pointerGesture.v.s,
          wy = (appState.pointerGesture.my - appState.pointerGesture.v.y) / appState.pointerGesture.v.s;
        appState.viewport.s = s;
        appState.viewport.x = mx - wx * s;
        appState.viewport.y = my - wy * s;
        requestMapRedraw();
        return;
      }
      const w = toWorld(p.x, p.y);
      switch (appState.pointerGesture.type) {
        case 'pan':
          if (Math.hypot(p.x - appState.pointerGesture.sx, p.y - appState.pointerGesture.sy) > (e.pointerType === 'mouse' ? 6 : 12)) appState.pointerGesture.moved = true;
          if (appState.pointerGesture.moved) {
            appState.viewport.x = appState.pointerGesture.v.x + p.x - appState.pointerGesture.sx;
            appState.viewport.y = appState.pointerGesture.v.y + p.y - appState.pointerGesture.sy;
            requestMapRedraw();
          }
          break;
        case 'box':
        case 'rbox':
          appState.pointerGesture.w1 = w;
          requestMapRedraw();
          break;
        case 'gmove': {
          if (!appState.pointerGesture.pushed) {
            if (Math.hypot(w.x - appState.pointerGesture.w0.x, w.y - appState.pointerGesture.w0.y) * appState.viewport.s < 4) break;
            pushUndo();
            appState.pointerGesture.pushed = true;
          }
          const dx = w.x - appState.pointerGesture.w0.x,
            dy = w.y - appState.pointerGesture.w0.y;
          for (const [q, x, y] of appState.pointerGesture.orig) {
            q.x = round1(x + dx);
            q.y = round1(y + dy);
          }
          requestMapRedraw();
          break;
        }
        case 'move':
          if (!appState.pointerGesture.pushed) {
            if (Math.hypot(w.x - appState.pointerGesture.w0.x, w.y - appState.pointerGesture.w0.y) * appState.viewport.s < 4) break;
            pushUndo();
            appState.pointerGesture.pushed = true;
          }
          appState.pointerGesture.o.x = round1(appState.pointerGesture.x0 + w.x - appState.pointerGesture.w0.x);
          appState.pointerGesture.o.y = round1(appState.pointerGesture.y0 + w.y - appState.pointerGesture.w0.y);
          requestMapRedraw();
          break;
        case 'paint':
          paintLine(appState.pointerGesture.last, w);
          appState.pointerGesture.last = w;
          break;
        case 'erase':
          eraseLine(appState.pointerGesture.last || w, w, appState.pointerGesture.mode);
          appState.pointerGesture.last = w;
          requestMapRedraw();
          break;
        case 'deco':
          decorationAt(w, false);
          break;
        case 'realm':
          realmLine(appState.pointerGesture.last, w);
          appState.pointerGesture.last = w;
          break;
        case 'annot': {
          const l = appState.pointerGesture.pts[appState.pointerGesture.pts.length - 1];
          if (Math.hypot(w.x - l[0], w.y - l[1]) > Math.max(2, 5 / appState.viewport.s)) {
            appState.pointerGesture.pts.push([round1(w.x), round1(w.y)]);
            requestMapRedraw();
          }
          break;
        }
        case 'acirc':
          appState.pointerGesture.r = round1(Math.hypot(w.x - appState.pointerGesture.x, w.y - appState.pointerGesture.y));
          requestMapRedraw();
          break;
        case 'shapebrush':
          brushLine(appState.pointerGesture.last, w, toolOptions.brushSize, appState.currentMap.cells, shapeBrushEffect());
          appState.pointerGesture.last = w;
          break;
        case 'flasso':
        case 'lasso': {
          const l = appState.pointerGesture.pts[appState.pointerGesture.pts.length - 1];
          if (Math.hypot(w.x - l[0], w.y - l[1]) > Math.max(2, 5 / appState.viewport.s)) {
            appState.pointerGesture.pts.push([round1(w.x), round1(w.y)]);
            requestMapRedraw();
          }
          break;
        }
        case 'trace': {
          const l = appState.pointerGesture.pts[appState.pointerGesture.pts.length - 1];
          if (Math.hypot(w.x - l[0], w.y - l[1]) > Math.max(3, 8 / appState.viewport.s)) {
            appState.pointerGesture.pts.push([round1(w.x), round1(w.y)]);
            requestMapRedraw();
          }
          break;
        }
      }
    });
    appState.canvas.addEventListener('pointerup', (e) => up(e, false));
    appState.canvas.addEventListener('pointercancel', (e) => up(e, true));
    appState.canvas.addEventListener('pointerleave', () => {
      appState.hoverPoint = null;
      requestMapRedraw();
    });
    appState.canvas.addEventListener(
      'wheel',
      (e) => {
        e.preventDefault();
        const p = pointerScreenPos(e);
        zoomAt(Math.exp(-e.deltaY * (e.ctrlKey ? 0.01 : 0.0016)), p.x, p.y);
      },
      { passive: false },
    );
    appState.canvas.addEventListener(
      'pointerdown',
      () => {
        const a = document.activeElement;
        if (a && a !== document.body && (a as any).blur) (a as any).blur();
      },
      true,
    );
    $('#zIn').onclick = () => zoomAt(1.35, appState.canvas.clientWidth / 2, appState.canvas.clientHeight / 2);
    $('#zOut').onclick = () => zoomAt(1 / 1.35, appState.canvas.clientWidth / 2, appState.canvas.clientHeight / 2);
    $('#zFit').onclick = () => appState.currentMap && fitView();
    // barre d'espace maintenue : main temporaire (ordinateur)
    window.addEventListener('keyup', (e) => {
      if (e.code === 'Space') spaceDown = false;
    });
    window.addEventListener('keydown', (e) => {
      if (e.code === 'Space' && !(e.target as any)?.closest?.('input,textarea,select,button')) {
        spaceDown = true;
        e.preventDefault();
      }
      const tg = e.target,
        typing =
          tg &&
          (tg as any).closest &&
          ((tg as any).closest('textarea') ||
            ((tg as any).tagName === 'INPUT' && !['range', 'checkbox', 'button'].includes((tg as any).type)));
      if (typing) return;
      const k = (e.key || '').toLowerCase();
      if ((e.ctrlKey || e.metaKey) && k === 'c' && appState.selectedItem && appState.selectedItem.kind === 'multi') {
        e.preventDefault();
        copyZone();
        return;
      }
      if ((e.ctrlKey || e.metaKey) && k === 'v' && appState.mapClipboard) {
        e.preventDefault();
        if (appState.activeTool !== 'main') setTool('main');
        toolOptions.pasteMode = true;
        renderOptionsPanel();
        toast("Touchez la carte à l'endroit où coller");
        return;
      }
      if ((e.ctrlKey || e.metaKey) && !e.altKey && (k === 'z' || k === 'y')) {
        e.preventDefault();
        e.stopPropagation();
        k === 'y' || e.shiftKey ? redo() : undo();
        return;
      }
      if ((e.ctrlKey || e.metaKey) && k === 'z') {
        e.preventDefault();
        e.shiftKey ? redo() : undo();
        return;
      }
      if ((e.ctrlKey || e.metaKey) && k === 'y') {
        e.preventDefault();
        redo();
        return;
      }
      if ((k === 'delete' || k === 'backspace') && appState.selectedItem) {
        e.preventDefault();
        deleteSelection();
        return;
      }
      if (k === 'escape') {
        if (!$('#fiche').hidden) {
          hideFiche();
          return;
        }
        if (appState.presentationMode) setPresent(false);
        else {
          appState.selectedItem = null;
          renderOptionsPanel();
          requestMapRedraw();
        }
        return;
      }
      const i = '123456'.indexOf(k),
        al = allowedTools();
      if (i >= 0 && i < al.length && !e.ctrlKey && !e.metaKey) setTool(al[i]);
    });
    $('#exitPres').onclick = () => setPresent(false);
    $('#mapList').addEventListener('click', (e) => {
      const b = e.target.closest('[data-act]'),
        row = e.target.closest('.mi');
      if (!b || !row) return;
      const m = appState.savedMaps.find((x) => x.id === row.dataset.id);
      if (!m) return;
      switch (b.dataset.act) {
        case 'open':
          openMap(m);
          $('#dMaps').hidden = true;
          break;
        case 'ren': {
          const bb = row.querySelector('.mo b');
          const inp = document.createElement('input');
          inp.className = 'txt';
          inp.value = m.name;
          inp.maxLength = 80;
          bb.replaceWith(inp);
          inp.focus();
          inp.select();
          const done = () => {
            const v = inp.value.trim();
            if (v && v !== m.name) {
              m.name = v;
              m.updated = Date.now();
              m.sample = false;
              saveLocal();
              saveRemote(m);
              if (m === appState.currentMap) $('#mapName').textContent = v;
            }
            renderMapList();
          };
          inp.addEventListener('keydown', (ev) => {
            if (ev.key === 'Enter') inp.blur();
            if (ev.key === 'Escape') {
              inp.value = m.name;
              inp.blur();
            }
          });
          inp.addEventListener('blur', done);
          inp.addEventListener('click', (ev) => ev.stopPropagation());
          break;
        }
        case 'dup': {
          const d = fromPlain({
            ...toPlain(m),
            id: 'map-' + Date.now().toString(36) + newUniqueId().slice(0, 4),
            name: m.name + ' (copie)',
            created: Date.now(),
            updated: Date.now(),
            sample: false,
          });
          appState.savedMaps.push(d);
          saveLocal();
          saveRemote(d);
          renderMapList();
          break;
        }
        case 'del':
          if (!b.classList.contains('warn')) {
            b.classList.add('warn');
            b.textContent = 'Supprimer ?';
            setTimeout(() => {
              if (b.isConnected) renderMapList();
            }, 3500);
            return;
          }
          appState.savedMaps = appState.savedMaps.filter((x) => x !== m);
          if (appState.remoteDb && appState.remoteUserId)
            appState.remoteDb.collection('data/users/' + appState.remoteUserId)
              .doc(m.id)
              .delete()
              .catch(() => {});
          if (!appState.savedMaps.length) {
            const n = genWorld(192, 128, 8);
            appState.savedMaps.push(n);
          }
          if (m === appState.currentMap) openMap(appState.savedMaps[0]);
          saveLocal();
          renderMapList();
          toast('Carte supprimée');
          break;
      }
    });
  },
};
