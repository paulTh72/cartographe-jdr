/**
 * clipboard.service
 * Copier-coller de zones.
 */
import { renderOptionsPanel } from '../components/panel/panel.component.js';
import { appState } from '../core/state.js';
import { round1, newUniqueId } from '../core/utils/math.util.js';
import { toolOptions } from '../models/editor.model.js';
import { pushUndo } from './history.service.js';
import { requestMapRedraw } from './scene.service.js';
import { markMapModified } from './storage.service.js';
import { renderRegion } from './terrain-render.service.js';
import { toast } from '../shared/toast.service.js';

export function copyZone() {
  if (!appState.selectedItem || appState.selectedItem.kind !== 'multi') return;
  const [x0, y0, x1, y1] = appState.selectedItem.rect,
    W = appState.currentMap.w,
    H = appState.currentMap.h,
    cx0 = Math.max(0, Math.floor(x0 / appState.cellSize)),
    cy0 = Math.max(0, Math.floor(y0 / appState.cellSize)),
    cx1 = Math.min(W - 1, Math.floor(x1 / appState.cellSize)),
    cy1 = Math.min(H - 1, Math.floor(y1 / appState.cellSize)),
    cw = cx1 - cx0 + 1,
    ch = cy1 - cy0 + 1,
    cells = [],
    dist = [];
  for (let y = cy0; y <= cy1; y++)
    for (let x = cx0; x <= cx1; x++) {
      cells.push(appState.currentMap.cells[y * W + x]);
      if (appState.currentMap.dist) dist.push(appState.currentMap.dist[y * W + x]);
    }
  const ox = cx0 * appState.cellSize,
    oy = cy0 * appState.cellSize,
    inR = (x, y) => x >= x0 && x <= x1 && y >= y0 && y <= y1;
  appState.mapClipboard = {
    kind: appState.currentMap.kind,
    cs: appState.cellSize,
    cw,
    ch,
    cells,
    dist,
    w: cw * appState.cellSize,
    h: ch * appState.cellSize,
    objs: appState.currentMap.objs.filter((o) => inR(o.x, o.y)).map((o) => ({ ...o, x: o.x - ox, y: o.y - oy, link: '' })),
    paths: appState.currentMap.paths
      .filter((p) => p.pts.every((q) => inR(q[0], q[1])))
      .map((p) => ({ ...p, pts: p.pts.map((q) => [q[0] - ox, q[1] - oy]) })),
    deco: (appState.currentMap.deco || []).filter((d) => inR(d[1], d[2])).map((d) => [d[0], d[1] - ox, d[2] - oy, d[3], d[4]]),
  };
  toast('Zone copiée. Touchez « Coller » puis la carte (même sur une autre carte du même type).');
  renderOptionsPanel();
}

export function pasteAt(w) {
  toolOptions.pasteMode = false;
  if (!appState.mapClipboard) return;
  if (appState.mapClipboard.kind !== appState.currentMap.kind) {
    toast("Cette zone vient d'un autre type de carte");
    renderOptionsPanel();
    return;
  }
  pushUndo();
  const W = appState.currentMap.w,
    H = appState.currentMap.h,
    ox = Math.round((w.x - appState.mapClipboard.w / 2) / appState.cellSize) * appState.cellSize,
    oy = Math.round((w.y - appState.mapClipboard.h / 2) / appState.cellSize) * appState.cellSize;
  const tx0 = Math.max(0, Math.floor(ox / appState.cellSize)),
    ty0 = Math.max(0, Math.floor(oy / appState.cellSize)),
    tx1 = Math.min(W - 1, Math.floor((ox + appState.mapClipboard.w - 1) / appState.cellSize)),
    ty1 = Math.min(H - 1, Math.floor((oy + appState.mapClipboard.h - 1) / appState.cellSize));
  for (let y = ty0; y <= ty1; y++)
    for (let x = tx0; x <= tx1; x++) {
      const sx = Math.floor(((x + 0.5) * appState.cellSize - ox) / appState.mapClipboard.cs),
        sy = Math.floor(((y + 0.5) * appState.cellSize - oy) / appState.mapClipboard.cs);
      if (sx < 0 || sy < 0 || sx >= appState.mapClipboard.cw || sy >= appState.mapClipboard.ch) continue;
      const k = sy * appState.mapClipboard.cw + sx;
      appState.currentMap.cells[y * W + x] = appState.mapClipboard.cells[k];
      if (appState.currentMap.dist && appState.mapClipboard.dist.length) appState.currentMap.dist[y * W + x] = appState.mapClipboard.dist[k];
    }
  const no = appState.mapClipboard.objs.map((o) => ({ ...o, id: newUniqueId(), x: round1(o.x + ox), y: round1(o.y + oy) }));
  appState.currentMap.objs.push(...no);
  for (const p of appState.mapClipboard.paths)
    appState.currentMap.paths.push({ ...p, id: newUniqueId(), pts: p.pts.map((q) => [round1(q[0] + ox), round1(q[1] + oy)]) });
  if (!appState.currentMap.deco) appState.currentMap.deco = [];
  for (const d of appState.mapClipboard.deco) appState.currentMap.deco.push([d[0], round1(d[1] + ox), round1(d[2] + oy), d[3], d[4]]);
  renderRegion(0, 0, W - 1, H - 1);
  appState.selectedItem = { kind: 'multi', items: no, rect: [ox, oy, ox + appState.mapClipboard.w, oy + appState.mapClipboard.h] };
  markMapModified();
  renderOptionsPanel();
  requestMapRedraw();
  toast('Zone collée');
}
