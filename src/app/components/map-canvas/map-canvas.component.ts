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
import { st } from '../../core/state.js';
import { $ } from '../../core/utils/dom.util.js';
import { distSeg, r1, uid } from '../../core/utils/math.util.js';
import { renderRegion } from '../../services/terrain-render.service.js';
import { opt } from '../../models/editor.model.js';
import { fromPlain, toPlain } from '../../models/map.model.js';
import { fillZone } from '../../services/city-fill.service.js';
import { copyZone } from '../../services/clipboard.service.js';
import { brushLine, curPath, decoAt, eraseAt, eraseLine, fillAt, fillLasso, hitObj, hitPath, paintLine, shapeF, visObj } from '../../services/editing.service.js';
import { genWorld } from '../../services/generators/world-generator.service.js';
import { pushUndo, redo, undo, updUndo } from '../../services/history.service.js';
import { openMap } from '../../services/maps.service.js';
import { SNAP, snapObj, tapAction } from '../../services/placement.service.js';
import { pruneRangeLabels } from '../../services/labels.service.js';
import { realmFill, realmLine } from '../../services/realm.service.js';
import { createRegion, zoneLabelHit } from '../../services/region.service.js';
import { req } from '../../services/scene.service.js';
import { saveLocal, saveRemote, touch } from '../../services/storage.service.js';
import { clampS, fit, resize, toWorld, zoomAt } from '../../services/view.service.js';
import { toast } from '../../shared/toast.service.js';

export const ptrs = new Map();

export const pt = (e) => {
  const r = st.cv.getBoundingClientRect();
  return { x: e.clientX - r.left, y: e.clientY - r.top };
};

/** Retire les arbres et buissons posés à la main qui tombent dans le lit d'une rivière. */
function clearTreesUnder(p) {
  if (!st.M.deco || !st.M.deco.length) return;
  const P = p.pts,
    wd = Array.isArray(p.wd) && p.wd.length === P.length ? p.wd : null;
  st.M.deco = st.M.deco.filter((d) => {
    if (d[0] !== 'arbre' && d[0] !== 'buisson') return true;
    for (let i = 1; i < P.length; i++) {
      const half = (wd ? wd[i] : 2.7 * (p.w || 1)) / 2 + 5;
      if (distSeg(d[1], d[2], P[i - 1][0], P[i - 1][1], P[i][0], P[i][1]) < half) return false;
    }
    return true;
  });
}

/** Barre d'espace enfoncée (main temporaire). */
let spaceDown = false;

export function up(e, cancel) {
  if (!ptrs.has(e.pointerId)) return;
  ptrs.delete(e.pointerId);
  if (!st.g) return;
  if (st.g.type === 'pinch') {
    if (ptrs.size < 2) st.g = null;
    return;
  }
  if (st.g.type === 'pan' && !st.g.moved && !st.g.free && !cancel && st.g.hold) {
    // toucher une icône avec l'outil Placer : on la sélectionne au lieu d'en poser une autre dessus
    st.sel = { k: 'obj', o: st.g.hold };
    st.g = null;
    panel();
    req();
    return;
  }
  if (st.g.type === 'pan' && !st.g.moved && !st.g.free && !cancel) {
    const zh = !st.g.tap && zoneLabelHit(st.g.w);
    if (zh) {
      const rm = st.maps.find((m) => m.id === zh.link);
      if (rm) {
        openMap(rm);
        st.g = null;
        req();
        return;
      }
    }
    if (st.g.pres) {
      const o = hitObj(st.g.w);
      if (o && o.t !== 'text') showFiche(o);
      else hideFiche();
    } else if (st.g.tap) tapAction(st.g.w);
    else if (st.tool === 'main') {
      const ph = hitPath(st.g.w);
      st.sel = ph ? { k: 'path', p: ph } : null;
      panel();
      req();
    }
  } else if (st.g.type === 'trace') {
    if (!cancel && st.g.pts.length >= 2) {
      pushUndo();
      const np = { id: uid(), t: curPath(), pts: st.g.pts, w: opt.pw },
        msg = finishTrace(np);
      st.M.paths.push(np);
      if (np.t === 'riviere') {
        clearTreesUnder(np);
        // le terrain se redessine sans les arbres de forêt qui tombaient dans le lit
        renderRegion(0, 0, st.M.w - 1, st.M.h - 1);
      }
      touch();
      if (msg) toast(msg.charAt(0).toUpperCase() + msg.slice(1));
    }
    req();
  } else if (st.g.type === 'paint' || st.g.type === 'shapebrush') {
    if (st.g.hit) {
      pruneRangeLabels();
      touch();
    }
    else {
      st.undoS.pop();
      updUndo();
    }
  } else if (st.g.type === 'flasso') {
    opt.fillMode = false;
    if (!cancel && st.g.pts.length >= 3) fillZone(st.g.pts);
    panel();
  } else if (st.g.type === 'lasso') {
    if (!cancel && st.g.pts.length >= 3) {
      pushUndo();
      if (fillLasso(st.g.pts)) {
        pruneRangeLabels();
        touch();
      }
      else {
        st.undoS.pop();
        updUndo();
      }
    }
  } else if (st.g.type === 'move' && st.g.pushed) {
    if (SNAP[st.g.o.t]) snapObj(st.g.o, true);
    touch();
  } else if (st.g.type === 'gmove' && st.g.pushed) touch();
  else if (st.g.type === 'rbox') {
    opt.regionMode = false;
    panel();
    if (!cancel)
      createRegion(
        Math.min(st.g.w0.x, st.g.w1.x),
        Math.min(st.g.w0.y, st.g.w1.y),
        Math.max(st.g.w0.x, st.g.w1.x),
        Math.max(st.g.w0.y, st.g.w1.y),
      );
  } else if (st.g.type === 'box' && !cancel) {
    const x0 = Math.min(st.g.w0.x, st.g.w1.x),
      x1 = Math.max(st.g.w0.x, st.g.w1.x),
      y0 = Math.min(st.g.w0.y, st.g.w1.y),
      y1 = Math.max(st.g.w0.y, st.g.w1.y);
    if ((x1 - x0) * st.view.s < 6 && (y1 - y0) * st.view.s < 6) {
      const o = hitObj(st.g.w0);
      st.sel = o ? { k: 'multi', list: [o], rect: [o.x - 10, o.y - 10, o.x + 10, o.y + 10] } : null;
    } else {
      const list = st.M.objs.filter((o) => visObj(o) && o.x >= x0 && o.x <= x1 && o.y >= y0 && o.y <= y1);
      st.sel = { k: 'multi', list, rect: [x0, y0, x1, y1] };
    }
    panel();
  } else if (st.g.type === 'annot') {
    if (!cancel && st.g.pts.length >= (opt.annT === 'zone' ? 3 : 2)) {
      pushUndo();
      if (!st.M.notes) st.M.notes = [];
      st.M.notes.push({ id: uid(), t: opt.annT, pts: st.g.pts, col: opt.annCol });
      touch();
    }
    req();
  } else if (st.g.type === 'acirc') {
    if (!cancel && st.g.r * st.view.s > 6) {
      pushUndo();
      if (!st.M.notes) st.M.notes = [];
      st.M.notes.push({ id: uid(), t: 'circle', x: st.g.x, y: st.g.y, r: st.g.r, col: opt.annCol });
      touch();
    }
    req();
  } else if (st.g.type === 'realm') {
    if (st.g.hit) touch();
    else {
      st.undoS.pop();
      updUndo();
    }
  } else if (st.g.type === 'erase' || st.g.type === 'deco') {
    if (st.g.hit) {
      // une rivière gommée : les arbres de la forêt repoussent à sa place
      if (st.g.type === 'erase' && /paths/i.test(st.g.mode || '')) renderRegion(0, 0, st.M.w - 1, st.M.h - 1);
      touch();
    }
    else {
      st.undoS.pop();
      updUndo();
    }
  }
  st.g = null;
  req();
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
    st.cv = $('#cv');
    st.ctx = st.cv.getContext('2d');
    st.stage = $('#stage');
    new ResizeObserver(resize).observe(st.stage);
    $('#fUndo').onclick = undo;
    $('#fRedo').onclick = redo;
    $('#fHand').onclick = () => {
      st.hand = !st.hand;
      $('#fHand').classList.toggle('on', st.hand);
      toast(st.hand ? 'Main : un doigt déplace la carte' : 'Outil repris');
    };
    st.cv.addEventListener('contextmenu', (e) => e.preventDefault());
    st.cv.addEventListener('pointerdown', (e) => {
      if (!st.M) return;
      try {
        st.cv.setPointerCapture(e.pointerId);
      } catch (_) {}
      const p = pt(e);
      ptrs.set(e.pointerId, p);
      if (ptrs.size === 2) {
        if (st.g && (st.g.type === 'paint' || st.g.type === 'erase' || st.g.type === 'shapebrush') && st.g.hit) {
          if (st.g.type !== 'erase') pruneRangeLabels();
          touch();
        }
        if (st.g && st.g.type === 'erase' && !st.g.hit) {
          st.undoS.pop();
          updUndo();
        }
        const [a, b] = [...ptrs.values()];
        st.g = {
          type: 'pinch',
          d: Math.hypot(a.x - b.x, a.y - b.y) || 1,
          mx: (a.x + b.x) / 2,
          my: (a.y + b.y) / 2,
          v: { ...st.view },
        };
        return;
      }
      if (ptrs.size > 2) return;
      const w = toWorld(p.x, p.y);
      if (st.present || e.button === 1 || e.button === 2 || st.hand || spaceDown) {
        st.g = { type: 'pan', sx: p.x, sy: p.y, v: { ...st.view }, moved: false, free: !st.present, pres: st.present, w };
        return;
      }
      switch (st.tool) {
        case 'main': {
          if (opt.regionMode) {
            st.g = { type: 'rbox', w0: w, w1: w };
            break;
          }
          if (opt.pasting) {
            st.g = { type: 'pan', sx: p.x, sy: p.y, v: { ...st.view }, moved: false, w, tap: true };
            break;
          }
          if (opt.multi || e.shiftKey) {
            if (st.sel && st.sel.k === 'multi') {
              const o = hitObj(w);
              if (o && st.sel.list.includes(o)) {
                st.g = { type: 'gmove', w0: w, orig: st.sel.list.map((q) => [q, q.x, q.y]), pushed: false };
                break;
              }
            }
            st.g = { type: 'box', w0: w, w1: w };
            break;
          }
          const o = hitObj(w);
          if (o) {
            st.sel = { k: 'obj', o };
            st.g = { type: 'move', o, w0: w, x0: o.x, y0: o.y, pushed: false };
            panel();
            req();
          } else st.g = { type: 'pan', sx: p.x, sy: p.y, v: { ...st.view }, moved: false, w };
          break;
        }
        case 'paint':
          pushUndo();
          if (opt.fill) {
            if (fillAt(w)) {
              pruneRangeLabels();
              touch();
            }
            else {
              st.undoS.pop();
              updUndo();
            }
            st.g = null;
          } else {
            st.g = { type: 'paint', last: w, hit: false };
            paintLine(w, w);
          }
          break;
        case 'erase':
          pushUndo();
          st.g = { type: 'erase', hit: false, last: w };
          eraseAt(w);
          break;
        case 'deco':
          pushUndo();
          st.g = { type: 'deco', hit: false };
          decoAt(w, true);
          break;
        case 'realm':
          if (!opt.realmErase && !(st.M.realms || []).some((r) => r.c === opt.realmC)) {
            toast("Créez ou choisissez d'abord un royaume");
            st.g = null;
            break;
          }
          pushUndo();
          if (opt.fill) {
            if (realmFill(w)) touch();
            else {
              st.undoS.pop();
              updUndo();
            }
            st.g = null;
          } else {
            st.g = { type: 'realm', last: w, hit: false };
            realmLine(w, w);
          }
          break;
        case 'measure':
          st.g = { type: 'pan', sx: p.x, sy: p.y, v: { ...st.view }, moved: false, w, tap: true };
          break;
        case 'annot':
          if (opt.annT === 'note') {
            st.g = { type: 'pan', sx: p.x, sy: p.y, v: { ...st.view }, moved: false, w, tap: true };
            break;
          }
          if (opt.annT === 'circle') {
            st.g = { type: 'acirc', x: r1(w.x), y: r1(w.y), r: 0 };
            break;
          }
          st.g = { type: 'annot', pts: [[r1(w.x), r1(w.y)]] };
          break;
        case 'shape':
          if (opt.shapeMode === 'lasso') st.g = { type: 'lasso', pts: [[r1(w.x), r1(w.y)]] };
          else {
            pushUndo();
            st.g = { type: 'shapebrush', last: w, hit: false };
            brushLine(w, w, opt.size, st.M.cells, shapeF());
          }
          break;
        case 'trace':
          if (opt.traceErase) {
            // outil Tracer en mode gomme : efface les tracés sous le doigt
            pushUndo();
            const tm = st.M.kind === 'world' ? (opt.step === 'terrain' ? 'terrainPaths' : 'detailPaths') : 'paths';
            st.g = { type: 'erase', hit: false, mode: tm, last: w };
            eraseAt(w, tm);
            break;
          }
          st.g = { type: 'trace', pts: [[r1(w.x), r1(w.y)]] };
          break;
        default: {
          if (st.tool === 'place' && opt.fillMode && st.M.kind === 'city') {
            st.g = { type: 'flasso', pts: [[r1(w.x), r1(w.y)]] };
            break;
          }
          const o = hitObj(w);
          if (o && st.tool === 'place') {
            // outil Placer : glisser déplace la vue ; un appui long prend l'icône ; un toucher la sélectionne
            const g = { type: 'pan', sx: p.x, sy: p.y, v: { ...st.view }, moved: false, w, tap: true, hold: o };
            st.g = g;
            setTimeout(() => {
              if (st.g !== g || g.moved) return;
              st.sel = { k: 'obj', o };
              st.g = { type: 'move', o, w0: w, x0: o.x, y0: o.y, pushed: false };
              if (navigator.vibrate) navigator.vibrate(15);
              panel();
              req();
            }, 380);
            break;
          }
          if (o) {
            st.sel = { k: 'obj', o };
            st.g = { type: 'move', o, w0: w, x0: o.x, y0: o.y, pushed: false };
            req();
            break;
          }
          st.g = { type: 'pan', sx: p.x, sy: p.y, v: { ...st.view }, moved: false, w, tap: true };
        }
      }
    });
    st.cv.addEventListener('pointermove', (e) => {
      const p = pt(e);
      if (e.pointerType === 'mouse') st.hover = p;
      if (!ptrs.has(e.pointerId)) {
        if (st.tool === 'paint' || st.tool === 'erase' || st.tool === 'shape' || st.tool === 'deco' || st.tool === 'realm')
          req();
        return;
      }
      ptrs.set(e.pointerId, p);
      if (!st.g) return;
      if (st.g.type === 'pinch') {
        if (ptrs.size < 2) return;
        const [a, b] = [...ptrs.values()],
          d = Math.hypot(a.x - b.x, a.y - b.y),
          mx = (a.x + b.x) / 2,
          my = (a.y + b.y) / 2,
          s = clampS((st.g.v.s * d) / st.g.d),
          wx = (st.g.mx - st.g.v.x) / st.g.v.s,
          wy = (st.g.my - st.g.v.y) / st.g.v.s;
        st.view.s = s;
        st.view.x = mx - wx * s;
        st.view.y = my - wy * s;
        req();
        return;
      }
      const w = toWorld(p.x, p.y);
      switch (st.g.type) {
        case 'pan':
          if (Math.hypot(p.x - st.g.sx, p.y - st.g.sy) > (e.pointerType === 'mouse' ? 6 : 12)) st.g.moved = true;
          if (st.g.moved) {
            st.view.x = st.g.v.x + p.x - st.g.sx;
            st.view.y = st.g.v.y + p.y - st.g.sy;
            req();
          }
          break;
        case 'box':
        case 'rbox':
          st.g.w1 = w;
          req();
          break;
        case 'gmove': {
          if (!st.g.pushed) {
            if (Math.hypot(w.x - st.g.w0.x, w.y - st.g.w0.y) * st.view.s < 4) break;
            pushUndo();
            st.g.pushed = true;
          }
          const dx = w.x - st.g.w0.x,
            dy = w.y - st.g.w0.y;
          for (const [q, x, y] of st.g.orig) {
            q.x = r1(x + dx);
            q.y = r1(y + dy);
          }
          req();
          break;
        }
        case 'move':
          if (!st.g.pushed) {
            if (Math.hypot(w.x - st.g.w0.x, w.y - st.g.w0.y) * st.view.s < 4) break;
            pushUndo();
            st.g.pushed = true;
          }
          st.g.o.x = r1(st.g.x0 + w.x - st.g.w0.x);
          st.g.o.y = r1(st.g.y0 + w.y - st.g.w0.y);
          req();
          break;
        case 'paint':
          paintLine(st.g.last, w);
          st.g.last = w;
          break;
        case 'erase':
          eraseLine(st.g.last || w, w, st.g.mode);
          st.g.last = w;
          req();
          break;
        case 'deco':
          decoAt(w, false);
          break;
        case 'realm':
          realmLine(st.g.last, w);
          st.g.last = w;
          break;
        case 'annot': {
          const l = st.g.pts[st.g.pts.length - 1];
          if (Math.hypot(w.x - l[0], w.y - l[1]) > Math.max(2, 5 / st.view.s)) {
            st.g.pts.push([r1(w.x), r1(w.y)]);
            req();
          }
          break;
        }
        case 'acirc':
          st.g.r = r1(Math.hypot(w.x - st.g.x, w.y - st.g.y));
          req();
          break;
        case 'shapebrush':
          brushLine(st.g.last, w, opt.size, st.M.cells, shapeF());
          st.g.last = w;
          break;
        case 'flasso':
        case 'lasso': {
          const l = st.g.pts[st.g.pts.length - 1];
          if (Math.hypot(w.x - l[0], w.y - l[1]) > Math.max(2, 5 / st.view.s)) {
            st.g.pts.push([r1(w.x), r1(w.y)]);
            req();
          }
          break;
        }
        case 'trace': {
          const l = st.g.pts[st.g.pts.length - 1];
          if (Math.hypot(w.x - l[0], w.y - l[1]) > Math.max(3, 8 / st.view.s)) {
            st.g.pts.push([r1(w.x), r1(w.y)]);
            req();
          }
          break;
        }
      }
    });
    st.cv.addEventListener('pointerup', (e) => up(e, false));
    st.cv.addEventListener('pointercancel', (e) => up(e, true));
    st.cv.addEventListener('pointerleave', () => {
      st.hover = null;
      req();
    });
    st.cv.addEventListener(
      'wheel',
      (e) => {
        e.preventDefault();
        const p = pt(e);
        zoomAt(Math.exp(-e.deltaY * (e.ctrlKey ? 0.01 : 0.0016)), p.x, p.y);
      },
      { passive: false },
    );
    st.cv.addEventListener(
      'pointerdown',
      () => {
        const a = document.activeElement;
        if (a && a !== document.body && (a as any).blur) (a as any).blur();
      },
      true,
    );
    $('#zIn').onclick = () => zoomAt(1.35, st.cv.clientWidth / 2, st.cv.clientHeight / 2);
    $('#zOut').onclick = () => zoomAt(1 / 1.35, st.cv.clientWidth / 2, st.cv.clientHeight / 2);
    $('#zFit').onclick = () => st.M && fit();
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
      if ((e.ctrlKey || e.metaKey) && k === 'c' && st.sel && st.sel.k === 'multi') {
        e.preventDefault();
        copyZone();
        return;
      }
      if ((e.ctrlKey || e.metaKey) && k === 'v' && st.CLIP) {
        e.preventDefault();
        if (st.tool !== 'main') setTool('main');
        opt.pasting = true;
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
      if ((k === 'delete' || k === 'backspace') && st.sel) {
        e.preventDefault();
        delSel();
        return;
      }
      if (k === 'escape') {
        if (!$('#fiche').hidden) {
          hideFiche();
          return;
        }
        if (st.present) setPresent(false);
        else {
          st.sel = null;
          panel();
          req();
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
      const m = st.maps.find((x) => x.id === row.dataset.id);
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
              if (m === st.M) $('#mapName').textContent = v;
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
            id: 'map-' + Date.now().toString(36) + uid().slice(0, 4),
            name: m.name + ' (copie)',
            created: Date.now(),
            updated: Date.now(),
            sample: false,
          });
          st.maps.push(d);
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
          st.maps = st.maps.filter((x) => x !== m);
          if (st.db && st.dbUid)
            st.db.collection('data/users/' + st.dbUid)
              .doc(m.id)
              .delete()
              .catch(() => {});
          if (!st.maps.length) {
            const n = genWorld(192, 128, 8);
            st.maps.push(n);
          }
          if (m === st.M) openMap(st.maps[0]);
          saveLocal();
          renderList();
          toast('Carte supprimée');
          break;
      }
    });
  },
};
