/**
 * export.service
 * Export PNG/JSON.
 */
import { RS } from '../core/render-style.js';
import { showOut } from '../components/dialogs/output-dialog/output-dialog.component.js';
import { st } from '../core/state.js';
import { $ } from '../core/utils/dom.util.js';
import { stylePixels } from '../drawing/layout.drawing.js';
import { lay } from '../models/layout.model.js';
import { drawScene } from './scene.service.js';
import { renderRegion } from './terrain-render.service.js';
import { toast } from '../shared/toast.service.js';

export const getDl = () => {
  if (!st.dlP)
    st.dlP =
      window.claude && window.claude.use
        ? window.claude.use('downloads').catch(() => null)
        : Promise.resolve(null);
  return Promise.race([st.dlP, new Promise((r) => setTimeout(() => r(null), 4000))]);
};

export const fname = (ext) => (st.M.name.replace(/[^\p{L}\p{N} ._-]/gu, '').trim() || 'carte') + '.' + ext;

export async function saveFile(name, data, fallback) {
  const dl = await getDl();
  if (!dl) {
    fallback();
    return;
  }
  try {
    await dl.save({ filename: name, data });
    toast('Fichier prêt : ' + name);
  } catch (err) {
    if (err && err.code === 'declined') return;
    if (err && err.code === 'rate_limited') {
      toast('Patientez un instant puis réessayez');
      return;
    }
    fallback();
  }
}

/**
 * Dessine toute la carte (mise en page comprise) à l'échelle S
 * (pixels par unité de carte) sur un nouveau canevas.
 */
export function renderMapCanvas(S: number): HTMLCanvasElement {
  const Wu = st.M.w * st.CS,
    Hu = st.M.h * st.CS;
  const so = st.off,
    soc = st.oc,
    sK = st.K;
  if (S > st.K + 0.01) {
    st.off = document.createElement('canvas');
    st.off.width = Math.round(Wu * S);
    st.off.height = Math.round(Hu * S);
    st.oc = st.off.getContext('2d');
    st.K = S;
    renderRegion(0, 0, st.M.w - 1, st.M.h - 1);
  }
  const c = document.createElement('canvas');
  c.width = Math.round(Wu * S);
  c.height = Math.round(Hu * S);
  const x = c.getContext('2d');
  x.scale(S, S);
  const s0 = st.sel,
    pv = st.view.s;
  st.sel = null;
  st.view.s = S;
  try {
    drawScene(x, true, null);
    stylePixels(c, lay().style);
    if (RS.s.mono) stylePixels(c, 'mono');
  } finally {
    st.sel = s0;
    st.view.s = pv;
    st.off = so;
    st.oc = soc;
    st.K = sK;
  }
  return c;
}

export async function exportPNG(hd) {
  const Wu = st.M.w * st.CS,
    Hu = st.M.h * st.CS;
  let S = hd ? Math.min(4, 8192 / Math.max(Wu, Hu)) : Math.min(2, 4096 / Math.max(Wu, Hu));
  while (Wu * S * Hu * S > (hd ? 60e6 : 17e6)) S *= 0.9;
  $('#dMore').hidden = true;
  toast(hd ? "Préparation de l'image haute définition…" : "Préparation de l'image…");
  await new Promise((r) => setTimeout(r, 30));
  const c = renderMapCanvas(S);
  const blob = await new Promise<Blob | null>((r) => c.toBlob(r, 'image/png'));
  if (!blob) {
    toast("Image trop grande pour cet appareil : essayez l'export normal");
    return;
  }
  saveFile(fname('png'), blob, () => showOut(URL.createObjectURL(blob), null));
  if (hd) toast(c.width + ' × ' + c.height + ' pixels');
}
