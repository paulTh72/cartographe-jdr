/**
 * panel.component
 * Composant d’interface.
 */
import { nameRanges } from '../../services/labels.service.js';
import { measureAction, measureInput } from './measure-panel.js';
import { ComponentDef } from '../../core/component.js';
import { setEditStep, setTool } from '../toolbar/toolbar.component.js';
import { appState } from '../../core/state.js';
import { $ } from '../../core/utils/dom.util.js';
import { fractalNoise, newUniqueId } from '../../core/utils/math.util.js';
import { toolOptions } from '../../models/editor.model.js';
import { isWater } from '../../models/terrain.model.js';
import { copyZone } from '../../services/clipboard.service.js';
import { generateTerrain, distanceField, generateLandShape, smoothTerrainByMajority, editMapWithUndo, roughenCoasts } from '../../services/editing.service.js';
import { pushUndo, updateUndoButtons } from '../../services/history.service.js';
import { openMap } from '../../services/maps.service.js';
import { generateInfrastructure } from '../../services/placement.service.js';
import { addRealm, realmBorders, realmNames, realmByColor, realmRename } from '../../services/realm.service.js';
import { cityMapOf } from '../../services/region.service.js';
import { autoRivers, clearAutoRivers } from '../../services/rivers.service.js';
import { autoRoads } from '../../services/roads.service.js';
import { autoSettlements, clearAutoSettlements } from '../../services/settlements.service.js';
import { requestMapRedraw } from '../../services/scene.service.js';
import { autoDepths } from '../../services/sea.service.js';
import { markMapModified } from '../../services/storage.service.js';
import { renderRegion } from '../../services/terrain-render.service.js';
import { toast } from '../../shared/toast.service.js';
import { TOOL_OPTIONS } from './tool-options/tool-options.js';

/** Retracé différé des rivières quand on bouge un curseur. */
let rivTimer: any = 0;

/** Remplit le panneau d’options avec les réglages de l’outil actif. */
export function renderOptionsPanel() {
  if (!appState.currentMap) return;
  const world = appState.currentMap.kind === 'world';
  const fill = TOOL_OPTIONS[appState.activeTool];
  const { title, html } = fill ? fill(world) : { title: '', html: '' };
  $('#pTitle').textContent = title;
  $('#opts').innerHTML = html;
}

function editSel(fn) {
  if (!appState.selectedItem) return;
  if (!appState.selectedItem.pushed) {
    pushUndo();
    appState.selectedItem.pushed = true;
  }
  fn(appState.selectedItem.kind === 'obj' ? appState.selectedItem.item : appState.selectedItem.path);
  markMapModified();
  requestMapRedraw();
}

export function duplicateSelection() {
  if (appState.selectedItem && appState.selectedItem.kind === 'multi') {
    pushUndo();
    const nl = appState.selectedItem.items.map((o) => ({ ...o, id: newUniqueId(), x: o.x + 20, y: o.y + 20, link: '' }));
    appState.currentMap.objs.push(...nl);
    const [a, b, c2, d2] = appState.selectedItem.rect;
    appState.selectedItem = { kind: 'multi', items: nl, rect: [a + 20, b + 20, c2 + 20, d2 + 20] };
    appState.selectionBarKey = null;
    markMapModified();
    renderOptionsPanel();
    requestMapRedraw();
    return;
  }
  if (!appState.selectedItem || appState.selectedItem.kind !== 'obj') return;
  pushUndo();
  const o = { ...appState.selectedItem.item, id: newUniqueId(), x: appState.selectedItem.item.x + 14, y: appState.selectedItem.item.y + 14, link: '' };
  appState.currentMap.objs.push(o);
  appState.selectedItem = { kind: 'obj', item: o };
  markMapModified();
  renderOptionsPanel();
  requestMapRedraw();
}

export function deleteSelection() {
  if (!appState.selectedItem) return;
  pushUndo();
  if (appState.selectedItem.kind === 'multi') {
    const L = appState.selectedItem.items;
    appState.currentMap.objs = appState.currentMap.objs.filter((o) => !L.includes(o));
  } else if (appState.selectedItem.kind === 'obj') appState.currentMap.objs = appState.currentMap.objs.filter((o) => o !== appState.selectedItem.item);
  else appState.currentMap.paths = appState.currentMap.paths.filter((p) => p !== appState.selectedItem.path);
  appState.selectedItem = null;
  markMapModified();
  renderOptionsPanel();
  requestMapRedraw();
}

/** Composant PanelComponent : template + styles + initialisation des interactions. */
export const PanelComponent: ComponentDef = {
  selector: 'app-panel',
  template: `
<aside id="panel">
  <div class="ph"><h2 id="pTitle">Déplacer</h2><button class="ib" id="pCol" title="Replier les options"><svg class="i" viewBox="0 0 24 24"><path d="M6 9l6 6 6-6"/></svg></button></div>
  <div id="opts"></div>
</aside>
`,
  styles: `
#panel{grid-area:panel;background:var(--bar);border-left:1px solid var(--line);overflow:auto;padding:14px 14px 24px}
.ph{display:flex;align-items:center;gap:8px;margin-bottom:10px}
.ph h2{font:600 17px Cinzel,serif;margin:0;flex:1;letter-spacing:.03em}
#pCol{display:none}
.blk{margin:0 0 14px}
.lab{font-size:13px;color:var(--mut);margin:0 0 6px;font-weight:500}
.grid{display:grid;grid-template-columns:repeat(auto-fill,minmax(80px,1fr));gap:8px}
.sw{display:flex;flex-direction:column;align-items:center;gap:4px;padding:5px 4px 6px;background:var(--chip);border:2px solid transparent;border-radius:11px;font-size:13px;line-height:1.15;text-align:center}
.sw img{width:100%;border-radius:7px;display:block}
.sw .dot{width:100%;height:40px;border-radius:7px;display:block}
.sw.on{border-color:var(--acc);background:var(--chip2)}
.seg{display:flex;background:var(--chip);border-radius:11px;padding:3px;gap:3px}
.seg button{flex:1;min-height:38px;border:0;border-radius:8px;background:none;color:var(--mut);font-weight:500}
.seg button.on{background:var(--acc);color:#0c1d20}
.rng{display:grid;grid-template-columns:5.6em 1fr 3.2em;align-items:center;gap:8px;min-height:42px;font-size:14px}
.rng output{text-align:right;color:var(--mut);font-variant-numeric:tabular-nums}
input[type=range]{width:100%;accent-color:var(--acc);height:28px}
.txt{width:100%;font:16px "Alegreya Sans",sans-serif;background:#0a1719;color:var(--ink);border:1px solid var(--line);border-radius:9px;padding:9px 11px;min-height:44px}
.chk{display:flex;align-items:center;gap:10px;min-height:42px;font-size:14px}
.chk input{width:20px;height:20px;accent-color:var(--acc)}
.cols{display:flex;gap:8px}
.cols button{width:40px;height:40px;border-radius:50%;border:2px solid var(--line)}
.cols button.on{outline:2px solid var(--acc);outline-offset:2px}
.btns{display:flex;flex-wrap:wrap;gap:8px}
.btn{min-height:44px;padding:0 14px;border-radius:10px;background:var(--chip);border:1px solid var(--line);font-weight:500;display:inline-flex;align-items:center;gap:8px}
.btn:hover{background:var(--chip2)}
.btn.pri{background:var(--acc);color:#0c1d20;border:0;font-weight:700}
.btn.dng{color:var(--red)}
.help{color:var(--mut);font-size:14px;margin:0 0 12px}
.help b{color:var(--ink);font-weight:500}
@media(max-width:760px){
  #panel{border-left:0;border-top:1px solid var(--line);max-height:36dvh;padding:8px 12px 10px}
  #panel.min{max-height:none;overflow:hidden}#panel.min #opts{display:none}
  .ph{margin-bottom:6px}.ph h2{font-size:15px}#pCol{display:grid}
  .grid{display:flex;overflow-x:auto;gap:8px;padding-bottom:4px;scroll-snap-type:x proximity}
  .grid>.sw{flex:0 0 76px;scroll-snap-align:start}
  .blk{margin-bottom:10px}
}
`,
  init(): void {
    appState.optionsPanelEl = $('#opts');
    appState.optionsPanelEl.addEventListener('click', (e) => {
      const b = e.target.closest('button[data-act]');
      if (!b) return;
      const a = b.dataset.act,
        v = b.dataset.v;
      if (a.startsWith('ms-') && measureAction(a, v)) {
        renderOptionsPanel();
        requestMapRedraw();
        return;
      }
      switch (a) {
        case 'layer':
          toolOptions.cityPaintLayer = v;
          break;
        case 'nameranges': {
          pushUndo();
          const n = nameRanges();
          if (n) {
            markMapModified();
            toast(n + ' chaîne' + (n > 1 ? 's' : '') + ' de montagnes nommée' + (n > 1 ? 's' : '') + ' (renommez-les d’un toucher)');
          } else {
            appState.undoStack.pop();
            toast('Aucune chaîne assez grande : peignez des montagnes plus larges');
          }
          break;
        }
        case 'relief':
          pushUndo();
          appState.currentMap.relief = v === 'plat' ? 'plat' : '';
          renderRegion(0, 0, appState.currentMap.w - 1, appState.currentMap.h - 1);
          markMapModified();
          break;
        case 'fill':
          toolOptions.bucketFill = v === '1';
          break;
        case 'terr':
          appState.currentMap.kind === 'world' ? (toolOptions.worldTerrain = v) : (toolOptions.cityTerrain = v);
          break;
        case 'dist':
          toolOptions.cityDistrict = v;
          break;
        case 'path':
          appState.currentMap.kind === 'world' ? (toolOptions.worldPathType = v) : (toolOptions.cityPathType = v);
          break;
        case 'asset':
          appState.currentMap.kind === 'world' ? (toolOptions.worldAssetType = v) : (toolOptions.cityAssetType = v);
          break;
        case 'tfont':
          toolOptions.textFont = v;
          break;
        case 'tcol':
          toolOptions.textColor = v;
          break;
        case 'o-font':
          editSel((o) => (o.font = v));
          break;
        case 'o-col':
          editSel((o) => (o.col = v));
          break;
        case 'o-dup':
          duplicateSelection();
          return;
        case 'o-front': {
          pushUndo();
          appState.currentMap.objs = appState.currentMap.objs.filter((o) => o !== appState.selectedItem.item);
          appState.currentMap.objs.push(appState.selectedItem.item);
          markMapModified();
          requestMapRedraw();
          break;
        }
        case 'o-del':
        case 'p-del':
          deleteSelection();
          return;
        case 'fillk':
          toolOptions.cityFillKind = v;
          break;
        case 'fillz':
          toolOptions.cityFillMode = !toolOptions.cityFillMode;
          if (toolOptions.cityFillMode) toast('Entourez la zone à remplir');
          break;
        case 'region':
          toolOptions.regionDrawMode = !toolOptions.regionDrawMode;
          if (toolOptions.regionDrawMode) {
            appState.selectedItem = null;
            toast('Tracez un cadre autour de la région à détailler');
          }
          break;
        case 'autopont':
          appState.selectedItem = null;
          editMapWithUndo(() => generateInfrastructure('pont'), null);
          break;
        case 'autoposte':
          appState.selectedItem = null;
          editMapWithUndo(() => generateInfrastructure('poste'), null);
          break;
        case 'rpick':
          toolOptions.realmCode = v;
          toolOptions.realmEraseMode = false;
          break;
        case 'radd':
          pushUndo();
          if (addRealm()) {
            markMapModified();
          } else {
            appState.undoStack.pop();
            updateUndoButtons();
          }
          break;
        case 'rerase':
          toolOptions.realmEraseMode = !toolOptions.realmEraseMode;
          break;
        case 'rdel': {
          pushUndo();
          appState.currentMap.realms = appState.currentMap.realms.filter((r) => r.c !== v);
          if (appState.currentMap.realm) for (let i = 0; i < appState.currentMap.realm.length; i++) if (appState.currentMap.realm[i] === v) appState.currentMap.realm[i] = '0';
          appState.currentMap.objs = appState.currentMap.objs.filter((o) => !(o.auto === 'realm' && o.text && 0));
          if (toolOptions.realmCode === v) toolOptions.realmCode = appState.currentMap.realms[0] ? appState.currentMap.realms[0].c : '';
          renderRegion(0, 0, appState.currentMap.w - 1, appState.currentMap.h - 1);
          markMapModified();
          break;
        }
        case 'rborders':
          appState.selectedItem = null;
          editMapWithUndo(realmBorders, null);
          break;
        case 'rnames':
          editMapWithUndo(realmNames, null);
          break;
        case 'rrename':
          editMapWithUndo(realmRename, null);
          break;
        case 'annt':
          toolOptions.annotationType = v;
          break;
        case 'ancol':
          toolOptions.annotationColor = v;
          break;
        case 'annclear':
          if (appState.currentMap.notes && appState.currentMap.notes.length) {
            pushUndo();
            appState.currentMap.notes = [];
            markMapModified();
            requestMapRedraw();
            toast('Annotations effacées (Annuler pour revenir)');
          }
          break;
        case 'multi':
          toolOptions.multiSelect = v === '1';
          appState.selectedItem = null;
          break;
        case 'paste':
          toolOptions.pasteMode = !toolOptions.pasteMode;
          if (toolOptions.pasteMode) toast("Touchez la carte à l'endroit où coller");
          break;
        case 'm-copy':
          copyZone();
          return;
        case 'm-big':
        case 'm-small':
          if (appState.selectedItem && appState.selectedItem.kind === 'multi') {
            pushUndo();
            const f2 = a === 'm-big' ? 1.15 : 1 / 1.15;
            for (const o of appState.selectedItem.items) {
              if (o.t === 'text') o.size = Math.round(o.size * f2);
              else o.s = Math.round((o.s || 1) * f2 * 100) / 100;
            }
            markMapModified();
            requestMapRedraw();
          }
          return;
        case 'm-var':
          $('#sbVar').click();
          return;
        case 'o-type':
          editSel((o) => (o.t = v));
          break;
        case 'o-port':
          editSel((o) => (v ? (o.port = v) : delete o.port));
          break;
        case 'o-role':
          editSel((o) => (v ? (o.role = v) : delete o.role));
          break;
        case 'p-rev':
          editSel((p) => p.pts.reverse());
          break;
        case 'p-tap':
          editSel((p) => (p.taper = p.taper === false));
          break;
        case 'o-reroll':
          editSel((o) => (o.v = Math.random()));
          return;
        case 'settledens':
          toolOptions.settleDensity = +v;
          break;
        case 'autosettle':
          appState.selectedItem = null;
          editMapWithUndo(autoSettlements, null);
          break;
        case 'clearsettle':
          appState.selectedItem = null;
          editMapWithUndo(clearAutoSettlements, 'Lieux automatiques effacés');
          break;
        case 'autoroads':
          appState.selectedItem = null;
          editMapWithUndo(autoRoads, null);
          break;
        case 'clearauto':
          appState.selectedItem = null;
          editMapWithUndo(() => {
            const n = appState.currentMap.paths.length;
            appState.currentMap.paths = appState.currentMap.paths.filter((p) => p.auto !== true);
            return appState.currentMap.paths.length < n;
          }, 'Routes automatiques effacées');
          break;
        case 'o-mk':
          cityMapOf(appState.selectedItem.item);
          return;
        case 'o-open': {
          const c = appState.savedMaps.find((x) => x.id === appState.selectedItem.item.link);
          if (c) openMap(c);
          return;
        }
        case 'edit-last':
          if (appState.lastPlacedItem && appState.currentMap.objs.includes(appState.lastPlacedItem)) {
            const o = appState.lastPlacedItem;
            setTool('main');
            appState.selectedItem = { kind: 'obj', item: o };
            renderOptionsPanel();
            requestMapRedraw();
            const li = appState.optionsPanelEl.querySelector('[data-act=o-label]');
            if (li) li.focus();
          } else toast("Posez d'abord un élément sur la carte");
          return;
        case 'emode':
          toolOptions.eraserTarget = v;
          break;
        case 'tmode':
          toolOptions.pathEraseMode = v === 'erase';
          break;
        case 'eall':
          toolOptions.eraserAllLegacy = v === '1';
          break;
        case 'smode':
          toolOptions.landShapeMode = v;
          break;
        case 'sadd':
          toolOptions.landShapeAdds = v === '1';
          break;
        case 'rough':
          editMapWithUndo(roughenCoasts, 'Côtes redécoupées');
          break;
        case 'smooth':
          editMapWithUndo(() => smoothTerrainByMajority(true), 'Côtes adoucies');
          break;
        case 'gshape':
          editMapWithUndo(generateLandShape, 'Nouvelle forme : retouchez-la');
          break;
        case 'clear':
          editMapWithUndo(() => {
            appState.currentMap.cells.fill('o');
            return true;
          }, 'Tout est en mer. Annuler pour revenir.');
          break;
        case 'derase':
          toolOptions.decorEraseMode = v === '1';
          break;
        case 'decot':
          toolOptions.decorType = v;
          break;
        case 'rivers':
          appState.selectedItem = null;
          editMapWithUndo(() => autoRivers(false), null);
          break;
        case 'clearriv':
          appState.selectedItem = null;
          editMapWithUndo(() => clearAutoRivers(), "Rivières automatiques effacées");
          break;
        case 'shallow':
          editMapWithUndo(() => {
            const dl = distanceField((c2) => !isWater(c2)),
              f = 16 / appState.cellSize,
              W = appState.currentMap.w,
              C = appState.currentMap.cells,
              sd = (Math.random() * 1e5) | 0,
              base = 0.8 + Math.random() * 0.8,
              shoals = 0.66 + Math.random() * 0.08;
            // un nouveau tirage remplace les hauts-fonds côtiers précédents
            for (let i = 0; i < C.length; i++) if (C[i] === 'e' && dl[i] > 0 && dl[i] <= 7 * f) C[i] = 'o';
            let ch = false;
            for (let i = 0; i < C.length; i++) {
              if (C[i] !== 'o' || dl[i] <= 0) continue;
              const x = i % W,
                y = (i / W) | 0,
                // largeur de la bande qui varie le long de la côte
                w = (base + fractalNoise(x / (6 * f), y / (6 * f), sd) * 3) * f,
                // bancs de sable isolés un peu plus au large
                bank = dl[i] <= 7 * f && fractalNoise(x / (3 * f), y / (3 * f), sd + 41) > shoals;
              if (dl[i] <= w || bank) {
                C[i] = 'e';
                ch = true;
              }
            }
            return ch;
          }, 'Hauts-fonds tirés au hasard le long des côtes');
          break;
        case 'depths':
          editMapWithUndo(() => autoDepths(appState.currentMap.cells, appState.currentMap.w, appState.currentMap.h, appState.cellSize), 'Profondeurs tirées : océan, haute mer, abysses');
          break;
        case 'auto':
          editMapWithUndo(generateTerrain, 'Relief généré : repeignez ce qui ne vous plaît pas');
          break;
        case 'next':
          setEditStep(v);
          return;
      }
      renderOptionsPanel();
      requestMapRedraw();
    });
    appState.optionsPanelEl.addEventListener('change', (e) => {
      if (e.target.tagName === 'SELECT') e.target.dispatchEvent(new Event('input', { bubbles: true }));
    });
    appState.optionsPanelEl.addEventListener('input', (e) => {
      const t = e.target,
        a = t.dataset.act;
      if (!a) return;
      const v = t.type === 'checkbox' ? t.checked : t.value,
        n = +v;
      if (measureInput(a, v)) {
        requestMapRedraw();
        return;
      }
      const out = t.parentElement.querySelector('output');
      switch (a) {
        case 'size':
          toolOptions.brushSize = n;
          break;
        case 'pw':
          toolOptions.pathWidth = n / 100;
          break;
        case 'rot':
          toolOptions.placeRotation = n;
          break;
        case 'sc':
          toolOptions.placeScale = n / 100;
          break;
        case 'jit':
          toolOptions.placeRandomAngle = v;
          break;
        case 'cul':
          toolOptions.placeNameCulture = v;
          break;
        case 'anntext':
          toolOptions.annotationText = v;
          break;
        case 'rname': {
          const r = realmByColor(t.dataset.c);
          if (r) {
            r.name = String(v).slice(0, 50);
            markMapModified();
          }
          break;
        }
        case 'rcul': {
          const r = realmByColor(t.dataset.c);
          if (r) {
            r.cul = v;
            markMapModified();
          }
          break;
        }
        case 'hills':
          toolOptions.hillAmount = n;
          break;
        case 'ddens':
          toolOptions.decorDensity = n;
          break;
        case 'rivdens':
        case 'rivlen':
        case 'rivsin':
        case 'rivmerge':
          if (a === 'rivdens') toolOptions.riverAmount = n;
          else if (a === 'rivlen') toolOptions.riverLength = n;
          else if (a === 'rivmerge') toolOptions.mergeCloseRivers = !!v;
          else toolOptions.riverWindiness = n;
          // retrace le même réseau (même graine) si des rivières automatiques existent déjà
          if (appState.currentMap.paths.some((p) => p.auto === 'river')) {
            clearTimeout(rivTimer);
            rivTimer = setTimeout(() => editMapWithUndo(() => autoRivers(true, true), null), 180);
          }
          break;
        case 'dsc':
          toolOptions.decorScale = n / 100;
          break;
        case 'shade':
          pushUndo();
          appState.currentMap.shade = !!v;
          renderRegion(0, 0, appState.currentMap.w - 1, appState.currentMap.h - 1);
          markMapModified();
          break;
        case 'smartTrace':
          toolOptions.autoConnectPaths = !!v;
          break;
        case 'landOnly':
          toolOptions.paintLandOnly = v;
          break;
        case 'settletowns':
          toolOptions.settleTowns = !!v;
          break;
        case 'settleroads':
          toolOptions.settleRoads = !!v;
          break;
        case 'label':
          toolOptions.placeName = v;
          break;
        case 'txt':
          toolOptions.textToPlace = v;
          break;
        case 'tsize':
          toolOptions.textSize = n;
          break;
        case 'tcurve':
          toolOptions.textCurve = n;
          break;
        case 'o-curve':
          editSel((o) => (o.curve = n));
          break;
        case 'o-text':
          editSel((o) => {
            o.text = String(v).slice(0, 80);
            // un nom de chaîne retouché à la main est gardé quand on renomme les chaînes
            if (o.auto === 'range') o.hand = true;
          });
          break;
        case 'o-label':
          editSel((o) => (o.label = String(v).slice(0, 60)));
          break;
        case 'o-note':
          editSel((o) => (o.note = String(v).slice(0, 4000)));
          break;
        case 'o-size':
          editSel((o) => (o.size = n));
          break;
        case 'o-rot':
          editSel((o) => (o.r = (n * Math.PI) / 180));
          break;
        case 'o-sc':
          editSel((o) => (o.s = n / 100));
          break;
        case 'o-span':
          editSel((o) => (o.span = n / 100));
          break;
        case 'p-w':
          editSel((p) => {
            // une rivière à largeur variable (wd) garde ses proportions
            if (Array.isArray(p.wd)) {
              const r = n / 100 / (p.w || 1);
              p.wd = p.wd.map((v) => Math.round(v * r * 100) / 100);
            }
            p.w = n / 100;
          });
          break;
      }
      if (out)
        out.textContent =
          v + (['rot', 'o-rot'].includes(a) ? '°' : ['pw', 'sc', 'o-sc', 'o-span', 'p-w', 'dsc'].includes(a) ? '%' : '');
      requestMapRedraw();
    });
    $('#pCol').onclick = () => $('#panel').classList.toggle('min');
  },
};
