/**
 * map-canvas.component
 * Composant d’interface.
 */
import { finishTrace } from '../../services/junctions.service.js';
import { ComponentDef } from '../../core/component.js';
import { renderList } from '../dialogs/maps-dialog/maps-dialog.component.js';
import { hideFiche, showFiche } from '../fiche/fiche.component.js';
import { setPresent } from '../header/header.component.js';
import { delSel, panel } from '../panel/panel.component.js';
import { allowed, setTool } from '../toolbar/toolbar.component.js';
import { state } from '../../core/state.js';
import { $ } from '../../core/utils/dom.util.js';
import { distToSegment, round1, newId } from '../../core/utils/math.util.js';
import { renderRegion } from '../../services/terrain-render.service.js';
import { options } from '../../models/editor.model.js';
import { fromPlain, toPlain } from '../../models/map.model.js';
import { fillZone } from '../../services/city-fill.service.js';
import { copyZone } from '../../services/clipboard.service.js';
import { brushLine, curPath, decoAt, eraseAt, eraseLine, fillAt, fillLasso, hitObj, hitPath, paintLine, shapeF, visObj } from '../../services/editing.service.js';
import { genWorld } from '../../services/generators/world-generator.service.js';
import { pushUndo, redo, undo, updUndo } from '../../services/history.service.js';
import { openMap } from '../../services/maps.service.js';
import { SNAP_TO_PATHS, snapObj, tapAction } from '../../services/placement.service.js';
import { pruneRangeLabels } from '../../services/labels.service.js';
import { realmFill, realmLine } from '../../services/realm.service.js';
import { createRegion, zoneLabelHit } from '../../services/region.service.js';
import { requestRedraw } from '../../services/scene.service.js';
import { saveLocal, saveRemote, markModified } from '../../services/storage.service.js';
import { clampZoom, fitView, resize, toWorld, zoomAt } from '../../services/view.service.js';
import { toast } from '../../shared/toast.service.js';

export const activePointers = new Map();

export const screenPoint = (e) => {
  const r = state.canvas.getBoundingClientRect();
  return { x: e.clientX - r.left, y: e.clientY - r.top };
};

/** Retire les arbres et buissons posés à la main qui tombent dans le lit d'une rivière. */
function clearTreesUnder(p) {
  if (!state.map.deco || !state.map.deco.length) return;
  const P = p.pts,
    wd = Array.isArray(p.wd) && p.wd.length === P.length ? p.wd : null;
  state.map.deco = state.map.deco.filter((d) => {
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
  if (!state.gesture) return;
  if (state.gesture.type === 'pinch') {
    if (activePointers.size < 2) state.gesture = null;
    return;
  }
  if (state.gesture.type === 'pan' && !state.gesture.moved && !state.gesture.free && !cancel && state.gesture.hold) {
    // toucher une icône avec l'outil Placer : on la sélectionne au lieu d'en poser une autre dessus
    state.selection = { k: 'obj', o: state.gesture.hold };
    state.gesture = null;
    panel();
    requestRedraw();
    return;
  }
  if (state.gesture.type === 'pan' && !state.gesture.moved && !state.gesture.free && !cancel) {
    const zh = !state.gesture.tap && zoneLabelHit(state.gesture.w);
    if (zh) {
      const rm = state.maps.find((m) => m.id === zh.link);
      if (rm) {
        openMap(rm);
        state.gesture = null;
        requestRedraw();
        return;
      }
    }
    if (state.gesture.pres) {
      const o = hitObj(state.gesture.w);
      if (o && o.t !== 'text') showFiche(o);
      else hideFiche();
    } else if (state.gesture.tap) tapAction(state.gesture.w);
    else if (state.tool === 'main') {
      const ph = hitPath(state.gesture.w);
      state.selection = ph ? { k: 'path', p: ph } : null;
      panel();
      requestRedraw();
    }
  } else if (state.gesture.type === 'trace') {
    if (!cancel && state.gesture.pts.length >= 2) {
      pushUndo();
      const np = { id: newId(), t: curPath(), pts: state.gesture.pts, w: options.pw },
        msg = finishTrace(np);
      state.map.paths.push(np);
      if (np.t === 'riviere') {
        clearTreesUnder(np);
        // le terrain se redessine sans les arbres de forêt qui tombaient dans le lit
        renderRegion(0, 0, state.map.w - 1, state.map.h - 1);
      }
      markModified();
      if (msg) toast(msg.charAt(0).toUpperCase() + msg.slice(1));
    }
    requestRedraw();
  } else if (state.gesture.type === 'paint' || state.gesture.type === 'shapebrush') {
    if (state.gesture.hit) {
      pruneRangeLabels();
      markModified();
    }
    else {
      state.undoStack.pop();
      updUndo();
    }
  } else if (state.gesture.type === 'flasso') {
    options.fillMode = false;
    if (!cancel && state.gesture.pts.length >= 3) fillZone(state.gesture.pts);
    panel();
  } else if (state.gesture.type === 'lasso') {
    if (!cancel && state.gesture.pts.length >= 3) {
      pushUndo();
      if (fillLasso(state.gesture.pts)) {
        pruneRangeLabels();
        markModified();
      }
      else {
        state.undoStack.pop();
        updUndo();
      }
    }
  } else if (state.gesture.type === 'move' && state.gesture.pushed) {
    if (SNAP_TO_PATHS[state.gesture.o.t]) snapObj(state.gesture.o, true);
    markModified();
  } else if (state.gesture.type === 'gmove' && state.gesture.pushed) markModified();
  else if (state.gesture.type === 'rbox') {
    options.regionMode = false;
    panel();
    if (!cancel)
      createRegion(
        Math.min(state.gesture.w0.x, state.gesture.w1.x),
        Math.min(state.gesture.w0.y, state.gesture.w1.y),
        Math.max(state.gesture.w0.x, state.gesture.w1.x),
        Math.max(state.gesture.w0.y, state.gesture.w1.y),
      );
  } else if (state.gesture.type === 'box' && !cancel) {
    const x0 = Math.min(state.gesture.w0.x, state.gesture.w1.x),
      x1 = Math.max(state.gesture.w0.x, state.gesture.w1.x),
      y0 = Math.min(state.gesture.w0.y, state.gesture.w1.y),
      y1 = Math.max(state.gesture.w0.y, state.gesture.w1.y);
    if ((x1 - x0) * state.view.s < 6 && (y1 - y0) * state.view.s < 6) {
      const o = hitObj(state.gesture.w0);
      state.selection = o ? { k: 'multi', list: [o], rect: [o.x - 10, o.y - 10, o.x + 10, o.y + 10] } : null;
    } else {
      const list = state.map.objs.filter((o) => visObj(o) && o.x >= x0 && o.x <= x1 && o.y >= y0 && o.y <= y1);
      state.selection = { k: 'multi', list, rect: [x0, y0, x1, y1] };
    }
    panel();
  } else if (state.gesture.type === 'annot') {
    if (!cancel && state.gesture.pts.length >= (options.annT === 'zone' ? 3 : 2)) {
      pushUndo();
      if (!state.map.notes) state.map.notes = [];
      state.map.notes.push({ id: newId(), t: options.annT, pts: state.gesture.pts, col: options.annCol });
      markModified();
    }
    requestRedraw();
  } else if (state.gesture.type === 'acirc') {
    if (!cancel && state.gesture.r * state.view.s > 6) {
      pushUndo();
      if (!state.map.notes) state.map.notes = [];
      state.map.notes.push({ id: newId(), t: 'circle', x: state.gesture.x, y: state.gesture.y, r: state.gesture.r, col: options.annCol });
      markModified();
    }
    requestRedraw();
  } else if (state.gesture.type === 'realm') {
    if (state.gesture.hit) markModified();
    else {
      state.undoStack.pop();
      updUndo();
    }
  } else if (state.gesture.type === 'erase' || state.gesture.type === 'deco') {
    if (state.gesture.hit) {
      // une rivière gommée : les arbres de la forêt repoussent à sa place
      if (state.gesture.type === 'erase' && /paths/i.test(state.gesture.mode || '')) renderRegion(0, 0, state.map.w - 1, state.map.h - 1);
      markModified();
    }
    else {
      state.undoStack.pop();
      updUndo();
    }
  }
  state.gesture = null;
  requestRedraw();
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
    state.canvas = $('#cv');
    state.ctx = state.canvas.getContext('2d');
    state.stage = $('#stage');
    new ResizeObserver(resize).observe(state.stage);
    $('#fUndo').onclick = undo;
    $('#fRedo').onclick = redo;
    $('#fHand').onclick = () => {
      state.handMode = !state.handMode;
      $('#fHand').classList.toggle('on', state.handMode);
      toast(state.handMode ? 'Main : un doigt déplace la carte' : 'Outil repris');
    };
    state.canvas.addEventListener('contextmenu', (e) => e.preventDefault());
    state.canvas.addEventListener('pointerdown', (e) => {
      if (!state.map) return;
      try {
        state.canvas.setPointerCapture(e.pointerId);
      } catch (_) {}
      const p = screenPoint(e);
      activePointers.set(e.pointerId, p);
      if (activePointers.size === 2) {
        if (state.gesture && (state.gesture.type === 'paint' || state.gesture.type === 'erase' || state.gesture.type === 'shapebrush') && state.gesture.hit) {
          if (state.gesture.type !== 'erase') pruneRangeLabels();
          markModified();
        }
        if (state.gesture && state.gesture.type === 'erase' && !state.gesture.hit) {
          state.undoStack.pop();
          updUndo();
        }
        const [a, b] = [...activePointers.values()];
        state.gesture = {
          type: 'pinch',
          d: Math.hypot(a.x - b.x, a.y - b.y) || 1,
          mx: (a.x + b.x) / 2,
          my: (a.y + b.y) / 2,
          v: { ...state.view },
        };
        return;
      }
      if (activePointers.size > 2) return;
      const w = toWorld(p.x, p.y);
      if (state.presenting || e.button === 1 || e.button === 2 || state.handMode || spaceDown) {
        state.gesture = { type: 'pan', sx: p.x, sy: p.y, v: { ...state.view }, moved: false, free: !state.presenting, pres: state.presenting, w };
        return;
      }
      switch (state.tool) {
        case 'main': {
          if (options.regionMode) {
            state.gesture = { type: 'rbox', w0: w, w1: w };
            break;
          }
          if (options.pasting) {
            state.gesture = { type: 'pan', sx: p.x, sy: p.y, v: { ...state.view }, moved: false, w, tap: true };
            break;
          }
          if (options.multi || e.shiftKey) {
            if (state.selection && state.selection.k === 'multi') {
              const o = hitObj(w);
              if (o && state.selection.list.includes(o)) {
                state.gesture = { type: 'gmove', w0: w, orig: state.selection.list.map((q) => [q, q.x, q.y]), pushed: false };
                break;
              }
            }
            state.gesture = { type: 'box', w0: w, w1: w };
            break;
          }
          const o = hitObj(w);
          if (o) {
            state.selection = { k: 'obj', o };
            state.gesture = { type: 'move', o, w0: w, x0: o.x, y0: o.y, pushed: false };
            panel();
            requestRedraw();
          } else state.gesture = { type: 'pan', sx: p.x, sy: p.y, v: { ...state.view }, moved: false, w };
          break;
        }
        case 'paint':
          pushUndo();
          if (options.fill) {
            if (fillAt(w)) {
              pruneRangeLabels();
              markModified();
            }
            else {
              state.undoStack.pop();
              updUndo();
            }
            state.gesture = null;
          } else {
            state.gesture = { type: 'paint', last: w, hit: false };
            paintLine(w, w);
          }
          break;
        case 'erase':
          pushUndo();
          state.gesture = { type: 'erase', hit: false, last: w };
          eraseAt(w);
          break;
        case 'deco':
          pushUndo();
          state.gesture = { type: 'deco', hit: false };
          decoAt(w, true);
          break;
        case 'realm':
          if (!options.realmErase && !(state.map.realms || []).some((r) => r.c === options.realmC)) {
            toast("Créez ou choisissez d'abord un royaume");
            state.gesture = null;
            break;
          }
          pushUndo();
          if (options.fill) {
            if (realmFill(w)) markModified();
            else {
              state.undoStack.pop();
              updUndo();
            }
            state.gesture = null;
          } else {
            state.gesture = { type: 'realm', last: w, hit: false };
            realmLine(w, w);
          }
          break;
        case 'measure':
          state.gesture = { type: 'pan', sx: p.x, sy: p.y, v: { ...state.view }, moved: false, w, tap: true };
          break;
        case 'annot':
          if (options.annT === 'note') {
            state.gesture = { type: 'pan', sx: p.x, sy: p.y, v: { ...state.view }, moved: false, w, tap: true };
            break;
          }
          if (options.annT === 'circle') {
            state.gesture = { type: 'acirc', x: round1(w.x), y: round1(w.y), r: 0 };
            break;
          }
          state.gesture = { type: 'annot', pts: [[round1(w.x), round1(w.y)]] };
          break;
        case 'shape':
          if (options.shapeMode === 'lasso') state.gesture = { type: 'lasso', pts: [[round1(w.x), round1(w.y)]] };
          else {
            pushUndo();
            state.gesture = { type: 'shapebrush', last: w, hit: false };
            brushLine(w, w, options.size, state.map.cells, shapeF());
          }
          break;
        case 'trace':
          if (options.traceErase) {
            // outil Tracer en mode gomme : efface les tracés sous le doigt
            pushUndo();
            const tm = state.map.kind === 'world' ? (options.step === 'terrain' ? 'terrainPaths' : 'detailPaths') : 'paths';
            state.gesture = { type: 'erase', hit: false, mode: tm, last: w };
            eraseAt(w, tm);
            break;
          }
          state.gesture = { type: 'trace', pts: [[round1(w.x), round1(w.y)]] };
          break;
        default: {
          if (state.tool === 'place' && options.fillMode && state.map.kind === 'city') {
            state.gesture = { type: 'flasso', pts: [[round1(w.x), round1(w.y)]] };
            break;
          }
          const o = hitObj(w);
          if (o && state.tool === 'place') {
            // outil Placer : glisser déplace la vue ; un appui long prend l'icône ; un toucher la sélectionne
            const g = { type: 'pan', sx: p.x, sy: p.y, v: { ...state.view }, moved: false, w, tap: true, hold: o };
            state.gesture = g;
            setTimeout(() => {
              if (state.gesture !== g || g.moved) return;
              state.selection = { k: 'obj', o };
              state.gesture = { type: 'move', o, w0: w, x0: o.x, y0: o.y, pushed: false };
              if (navigator.vibrate) navigator.vibrate(15);
              panel();
              requestRedraw();
            }, 380);
            break;
          }
          if (o) {
            state.selection = { k: 'obj', o };
            state.gesture = { type: 'move', o, w0: w, x0: o.x, y0: o.y, pushed: false };
            requestRedraw();
            break;
          }
          state.gesture = { type: 'pan', sx: p.x, sy: p.y, v: { ...state.view }, moved: false, w, tap: true };
        }
      }
    });
    state.canvas.addEventListener('pointermove', (e) => {
      const p = screenPoint(e);
      if (e.pointerType === 'mouse') state.hover = p;
      if (!activePointers.has(e.pointerId)) {
        if (state.tool === 'paint' || state.tool === 'erase' || state.tool === 'shape' || state.tool === 'deco' || state.tool === 'realm')
          requestRedraw();
        return;
      }
      activePointers.set(e.pointerId, p);
      if (!state.gesture) return;
      if (state.gesture.type === 'pinch') {
        if (activePointers.size < 2) return;
        const [a, b] = [...activePointers.values()],
          d = Math.hypot(a.x - b.x, a.y - b.y),
          mx = (a.x + b.x) / 2,
          my = (a.y + b.y) / 2,
          s = clampZoom((state.gesture.v.s * d) / state.gesture.d),
          wx = (state.gesture.mx - state.gesture.v.x) / state.gesture.v.s,
          wy = (state.gesture.my - state.gesture.v.y) / state.gesture.v.s;
        state.view.s = s;
        state.view.x = mx - wx * s;
        state.view.y = my - wy * s;
        requestRedraw();
        return;
      }
      const w = toWorld(p.x, p.y);
      switch (state.gesture.type) {
        case 'pan':
          if (Math.hypot(p.x - state.gesture.sx, p.y - state.gesture.sy) > (e.pointerType === 'mouse' ? 6 : 12)) state.gesture.moved = true;
          if (state.gesture.moved) {
            state.view.x = state.gesture.v.x + p.x - state.gesture.sx;
            state.view.y = state.gesture.v.y + p.y - state.gesture.sy;
            requestRedraw();
          }
          break;
        case 'box':
        case 'rbox':
          state.gesture.w1 = w;
          requestRedraw();
          break;
        case 'gmove': {
          if (!state.gesture.pushed) {
            if (Math.hypot(w.x - state.gesture.w0.x, w.y - state.gesture.w0.y) * state.view.s < 4) break;
            pushUndo();
            state.gesture.pushed = true;
          }
          const dx = w.x - state.gesture.w0.x,
            dy = w.y - state.gesture.w0.y;
          for (const [q, x, y] of state.gesture.orig) {
            q.x = round1(x + dx);
            q.y = round1(y + dy);
          }
          requestRedraw();
          break;
        }
        case 'move':
          if (!state.gesture.pushed) {
            if (Math.hypot(w.x - state.gesture.w0.x, w.y - state.gesture.w0.y) * state.view.s < 4) break;
            pushUndo();
            state.gesture.pushed = true;
          }
          state.gesture.o.x = round1(state.gesture.x0 + w.x - state.gesture.w0.x);
          state.gesture.o.y = round1(state.gesture.y0 + w.y - state.gesture.w0.y);
          requestRedraw();
          break;
        case 'paint':
          paintLine(state.gesture.last, w);
          state.gesture.last = w;
          break;
        case 'erase':
          eraseLine(state.gesture.last || w, w, state.gesture.mode);
          state.gesture.last = w;
          requestRedraw();
          break;
        case 'deco':
          decoAt(w, false);
          break;
        case 'realm':
          realmLine(state.gesture.last, w);
          state.gesture.last = w;
          break;
        case 'annot': {
          const l = state.gesture.pts[state.gesture.pts.length - 1];
          if (Math.hypot(w.x - l[0], w.y - l[1]) > Math.max(2, 5 / state.view.s)) {
            state.gesture.pts.push([round1(w.x), round1(w.y)]);
            requestRedraw();
          }
          break;
        }
        case 'acirc':
          state.gesture.r = round1(Math.hypot(w.x - state.gesture.x, w.y - state.gesture.y));
          requestRedraw();
          break;
        case 'shapebrush':
          brushLine(state.gesture.last, w, options.size, state.map.cells, shapeF());
          state.gesture.last = w;
          break;
        case 'flasso':
        case 'lasso': {
          const l = state.gesture.pts[state.gesture.pts.length - 1];
          if (Math.hypot(w.x - l[0], w.y - l[1]) > Math.max(2, 5 / state.view.s)) {
            state.gesture.pts.push([round1(w.x), round1(w.y)]);
            requestRedraw();
          }
          break;
        }
        case 'trace': {
          const l = state.gesture.pts[state.gesture.pts.length - 1];
          if (Math.hypot(w.x - l[0], w.y - l[1]) > Math.max(3, 8 / state.view.s)) {
            state.gesture.pts.push([round1(w.x), round1(w.y)]);
            requestRedraw();
          }
          break;
        }
      }
    });
    state.canvas.addEventListener('pointerup', (e) => up(e, false));
    state.canvas.addEventListener('pointercancel', (e) => up(e, true));
    state.canvas.addEventListener('pointerleave', () => {
      state.hover = null;
      requestRedraw();
    });
    state.canvas.addEventListener(
      'wheel',
      (e) => {
        e.preventDefault();
        const p = screenPoint(e);
        zoomAt(Math.exp(-e.deltaY * (e.ctrlKey ? 0.01 : 0.0016)), p.x, p.y);
      },
      { passive: false },
    );
    state.canvas.addEventListener(
      'pointerdown',
      () => {
        const a = document.activeElement;
        if (a && a !== document.body && (a as any).blur) (a as any).blur();
      },
      true,
    );
    $('#zIn').onclick = () => zoomAt(1.35, state.canvas.clientWidth / 2, state.canvas.clientHeight / 2);
    $('#zOut').onclick = () => zoomAt(1 / 1.35, state.canvas.clientWidth / 2, state.canvas.clientHeight / 2);
    $('#zFit').onclick = () => state.map && fitView();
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
      if ((e.ctrlKey || e.metaKey) && k === 'c' && state.selection && state.selection.k === 'multi') {
        e.preventDefault();
        copyZone();
        return;
      }
      if ((e.ctrlKey || e.metaKey) && k === 'v' && state.clipboard) {
        e.preventDefault();
        if (state.tool !== 'main') setTool('main');
        options.pasting = true;
        panel();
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
      if ((k === 'delete' || k === 'backspace') && state.selection) {
        e.preventDefault();
        delSel();
        return;
      }
      if (k === 'escape') {
        if (!$('#fiche').hidden) {
          hideFiche();
          return;
        }
        if (state.presenting) setPresent(false);
        else {
          state.selection = null;
          panel();
          requestRedraw();
        }
        return;
      }
      const i = '123456'.indexOf(k),
        al = allowed();
      if (i >= 0 && i < al.length && !e.ctrlKey && !e.metaKey) setTool(al[i]);
    });
    $('#exitPres').onclick = () => setPresent(false);
    $('#mapList').addEventListener('click', (e) => {
      const b = e.target.closest('[data-act]'),
        row = e.target.closest('.mi');
      if (!b || !row) return;
      const m = state.maps.find((x) => x.id === row.dataset.id);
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
              if (m === state.map) $('#mapName').textContent = v;
            }
            renderList();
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
            id: 'map-' + Date.now().toString(36) + newId().slice(0, 4),
            name: m.name + ' (copie)',
            created: Date.now(),
            updated: Date.now(),
            sample: false,
          });
          state.maps.push(d);
          saveLocal();
          saveRemote(d);
          renderList();
          break;
        }
        case 'del':
          if (!b.classList.contains('warn')) {
            b.classList.add('warn');
            b.textContent = 'Supprimer ?';
            setTimeout(() => {
              if (b.isConnected) renderList();
            }, 3500);
            return;
          }
          state.maps = state.maps.filter((x) => x !== m);
          if (state.remoteDb && state.remoteUserId)
            state.remoteDb.collection('data/users/' + state.remoteUserId)
              .doc(m.id)
              .delete()
              .catch(() => {});
          if (!state.maps.length) {
            const n = genWorld(192, 128, 8);
            state.maps.push(n);
          }
          if (m === state.map) openMap(state.maps[0]);
          saveLocal();
          renderList();
          toast('Carte supprimée');
          break;
      }
    });
  },
};
