/**
 * clipboard.service
 * Copier-coller de zones.
 */
import { panel } from '../components/panel/panel.component.js';
import { state } from '../core/state.js';
import { round1, newId } from '../core/utils/math.util.js';
import { options } from '../models/editor.model.js';
import { pushUndo } from './history.service.js';
import { requestRedraw } from './scene.service.js';
import { markModified } from './storage.service.js';
import { renderRegion } from './terrain-render.service.js';
import { toast } from '../shared/toast.service.js';

export function copyZone() {
  if (!state.selection || state.selection.k !== 'multi') return;
  const [x0, y0, x1, y1] = state.selection.rect,
    W = state.map.w,
    H = state.map.h,
    cx0 = Math.max(0, Math.floor(x0 / state.cellSize)),
    cy0 = Math.max(0, Math.floor(y0 / state.cellSize)),
    cx1 = Math.min(W - 1, Math.floor(x1 / state.cellSize)),
    cy1 = Math.min(H - 1, Math.floor(y1 / state.cellSize)),
    cw = cx1 - cx0 + 1,
    ch = cy1 - cy0 + 1,
    cells = [],
    dist = [];
  for (let y = cy0; y <= cy1; y++)
    for (let x = cx0; x <= cx1; x++) {
      cells.push(state.map.cells[y * W + x]);
      if (state.map.dist) dist.push(state.map.dist[y * W + x]);
    }
  const ox = cx0 * state.cellSize,
    oy = cy0 * state.cellSize,
    inR = (x, y) => x >= x0 && x <= x1 && y >= y0 && y <= y1;
  state.clipboard = {
    kind: state.map.kind,
    cs: state.cellSize,
    cw,
    ch,
    cells,
    dist,
    w: cw * state.cellSize,
    h: ch * state.cellSize,
    objs: state.map.objs.filter((o) => inR(o.x, o.y)).map((o) => ({ ...o, x: o.x - ox, y: o.y - oy, link: '' })),
    paths: state.map.paths
      .filter((p) => p.pts.every((q) => inR(q[0], q[1])))
      .map((p) => ({ ...p, pts: p.pts.map((q) => [q[0] - ox, q[1] - oy]) })),
    deco: (state.map.deco || []).filter((d) => inR(d[1], d[2])).map((d) => [d[0], d[1] - ox, d[2] - oy, d[3], d[4]]),
  };
  toast('Zone copiée. Touchez « Coller » puis la carte (même sur une autre carte du même type).');
  panel();
}

export function pasteAt(w) {
  options.pasting = false;
  if (!state.clipboard) return;
  if (state.clipboard.kind !== state.map.kind) {
    toast("Cette zone vient d'un autre type de carte");
    panel();
    return;
  }
  pushUndo();
  const W = state.map.w,
    H = state.map.h,
    ox = Math.round((w.x - state.clipboard.w / 2) / state.cellSize) * state.cellSize,
    oy = Math.round((w.y - state.clipboard.h / 2) / state.cellSize) * state.cellSize;
  const tx0 = Math.max(0, Math.floor(ox / state.cellSize)),
    ty0 = Math.max(0, Math.floor(oy / state.cellSize)),
    tx1 = Math.min(W - 1, Math.floor((ox + state.clipboard.w - 1) / state.cellSize)),
    ty1 = Math.min(H - 1, Math.floor((oy + state.clipboard.h - 1) / state.cellSize));
  for (let y = ty0; y <= ty1; y++)
    for (let x = tx0; x <= tx1; x++) {
      const sx = Math.floor(((x + 0.5) * state.cellSize - ox) / state.clipboard.cs),
        sy = Math.floor(((y + 0.5) * state.cellSize - oy) / state.clipboard.cs);
      if (sx < 0 || sy < 0 || sx >= state.clipboard.cw || sy >= state.clipboard.ch) continue;
      const k = sy * state.clipboard.cw + sx;
      state.map.cells[y * W + x] = state.clipboard.cells[k];
      if (state.map.dist && state.clipboard.dist.length) state.map.dist[y * W + x] = state.clipboard.dist[k];
    }
  const no = state.clipboard.objs.map((o) => ({ ...o, id: newId(), x: round1(o.x + ox), y: round1(o.y + oy) }));
  state.map.objs.push(...no);
  for (const p of state.clipboard.paths)
    state.map.paths.push({ ...p, id: newId(), pts: p.pts.map((q) => [round1(q[0] + ox), round1(q[1] + oy)]) });
  if (!state.map.deco) state.map.deco = [];
  for (const d of state.clipboard.deco) state.map.deco.push([d[0], round1(d[1] + ox), round1(d[2] + oy), d[3], d[4]]);
  renderRegion(0, 0, W - 1, H - 1);
  state.selection = { k: 'multi', list: no, rect: [ox, oy, ox + state.clipboard.w, oy + state.clipboard.h] };
  markModified();
  panel();
  requestRedraw();
  toast('Zone collée');
}
