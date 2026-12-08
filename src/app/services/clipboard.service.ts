/**
 * clipboard.service
 * Copier-coller de zones.
 */
import { panel } from '../components/panel/panel.component.js';
import { st } from '../core/state.js';
import { r1, uid } from '../core/utils/math.util.js';
import { opt } from '../models/editor.model.js';
import { pushUndo } from './history.service.js';
import { req } from './scene.service.js';
import { touch } from './storage.service.js';
import { renderRegion } from './terrain-render.service.js';
import { toast } from '../shared/toast.service.js';

export function copyZone() {
  if (!st.sel || st.sel.k !== 'multi') return;
  const [x0, y0, x1, y1] = st.sel.rect,
    W = st.M.w,
    H = st.M.h,
    cx0 = Math.max(0, Math.floor(x0 / st.CS)),
    cy0 = Math.max(0, Math.floor(y0 / st.CS)),
    cx1 = Math.min(W - 1, Math.floor(x1 / st.CS)),
    cy1 = Math.min(H - 1, Math.floor(y1 / st.CS)),
    cw = cx1 - cx0 + 1,
    ch = cy1 - cy0 + 1,
    cells = [],
    dist = [];
  for (let y = cy0; y <= cy1; y++)
    for (let x = cx0; x <= cx1; x++) {
      cells.push(st.M.cells[y * W + x]);
      if (st.M.dist) dist.push(st.M.dist[y * W + x]);
    }
  const ox = cx0 * st.CS,
    oy = cy0 * st.CS,
    inR = (x, y) => x >= x0 && x <= x1 && y >= y0 && y <= y1;
  st.CLIP = {
    kind: st.M.kind,
    cs: st.CS,
    cw,
    ch,
    cells,
    dist,
    w: cw * st.CS,
    h: ch * st.CS,
    objs: st.M.objs.filter((o) => inR(o.x, o.y)).map((o) => ({ ...o, x: o.x - ox, y: o.y - oy, link: '' })),
    paths: st.M.paths
      .filter((p) => p.pts.every((q) => inR(q[0], q[1])))
      .map((p) => ({ ...p, pts: p.pts.map((q) => [q[0] - ox, q[1] - oy]) })),
    deco: (st.M.deco || []).filter((d) => inR(d[1], d[2])).map((d) => [d[0], d[1] - ox, d[2] - oy, d[3], d[4]]),
  };
  toast('Zone copiée. Touchez « Coller » puis la carte (même sur une autre carte du même type).');
  panel();
}

export function pasteAt(w) {
  opt.pasting = false;
  if (!st.CLIP) return;
  if (st.CLIP.kind !== st.M.kind) {
    toast("Cette zone vient d'un autre type de carte");
    panel();
    return;
  }
  pushUndo();
  const W = st.M.w,
    H = st.M.h,
    ox = Math.round((w.x - st.CLIP.w / 2) / st.CS) * st.CS,
    oy = Math.round((w.y - st.CLIP.h / 2) / st.CS) * st.CS;
  const tx0 = Math.max(0, Math.floor(ox / st.CS)),
    ty0 = Math.max(0, Math.floor(oy / st.CS)),
    tx1 = Math.min(W - 1, Math.floor((ox + st.CLIP.w - 1) / st.CS)),
    ty1 = Math.min(H - 1, Math.floor((oy + st.CLIP.h - 1) / st.CS));
  for (let y = ty0; y <= ty1; y++)
    for (let x = tx0; x <= tx1; x++) {
      const sx = Math.floor(((x + 0.5) * st.CS - ox) / st.CLIP.cs),
        sy = Math.floor(((y + 0.5) * st.CS - oy) / st.CLIP.cs);
      if (sx < 0 || sy < 0 || sx >= st.CLIP.cw || sy >= st.CLIP.ch) continue;
      const k = sy * st.CLIP.cw + sx;
      st.M.cells[y * W + x] = st.CLIP.cells[k];
      if (st.M.dist && st.CLIP.dist.length) st.M.dist[y * W + x] = st.CLIP.dist[k];
    }
  const no = st.CLIP.objs.map((o) => ({ ...o, id: uid(), x: r1(o.x + ox), y: r1(o.y + oy) }));
  st.M.objs.push(...no);
  for (const p of st.CLIP.paths)
    st.M.paths.push({ ...p, id: uid(), pts: p.pts.map((q) => [r1(q[0] + ox), r1(q[1] + oy)]) });
  if (!st.M.deco) st.M.deco = [];
  for (const d of st.CLIP.deco) st.M.deco.push([d[0], r1(d[1] + ox), r1(d[2] + oy), d[3], d[4]]);
  renderRegion(0, 0, W - 1, H - 1);
  st.sel = { k: 'multi', list: no, rect: [ox, oy, ox + st.CLIP.w, oy + st.CLIP.h] };
  touch();
  panel();
  req();
  toast('Zone collée');
}
