/**
 * export.service
 * Export PNG/JSON.
 */
import { renderStyle } from '../core/render-style.js';
import { showOut } from '../components/dialogs/output-dialog/output-dialog.component.js';
import { state } from '../core/state.js';
import { $ } from '../core/utils/dom.util.js';
import { stylePixels } from '../drawing/layout.drawing.js';
import { currentLayout } from '../models/layout.model.js';
import { drawScene } from './scene.service.js';
import { renderRegion } from './terrain-render.service.js';
import { toast } from '../shared/toast.service.js';

const getDownloadsApi = () => {
  if (!state.downloadsApi)
    state.downloadsApi =
      window.claude && window.claude.use
        ? window.claude.use('downloads').catch(() => null)
        : Promise.resolve(null);
  return Promise.race([state.downloadsApi, new Promise((r) => setTimeout(() => r(null), 4000))]);
};

export const exportFileName = (ext) => (state.map.name.replace(/[^\p{L}\p{N} ._-]/gu, '').trim() || 'carte') + '.' + ext;

export async function saveFile(name, data, fallback) {
  const dl = await getDownloadsApi();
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
  const Wu = state.map.w * state.cellSize,
    Hu = state.map.h * state.cellSize;
  const so = state.offCanvas,
    soc = state.offCtx,
    sK = state.offScale;
  if (S > state.offScale + 0.01) {
    state.offCanvas = document.createElement('canvas');
    state.offCanvas.width = Math.round(Wu * S);
    state.offCanvas.height = Math.round(Hu * S);
    state.offCtx = state.offCanvas.getContext('2d');
    state.offScale = S;
    renderRegion(0, 0, state.map.w - 1, state.map.h - 1);
  }
  const c = document.createElement('canvas');
  c.width = Math.round(Wu * S);
  c.height = Math.round(Hu * S);
  const x = c.getContext('2d');
  x.scale(S, S);
  const s0 = state.selection,
    pv = state.view.s;
  state.selection = null;
  state.view.s = S;
  try {
    drawScene(x, true, null);
    stylePixels(c, currentLayout().style);
    if (renderStyle.current.mono) stylePixels(c, 'mono');
  } finally {
    state.selection = s0;
    state.view.s = pv;
    state.offCanvas = so;
    state.offCtx = soc;
    state.offScale = sK;
  }
  return c;
}

export async function exportPNG(hd) {
  const Wu = state.map.w * state.cellSize,
    Hu = state.map.h * state.cellSize;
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
  saveFile(exportFileName('png'), blob, () => showOut(URL.createObjectURL(blob), null));
  if (hd) toast(c.width + ' × ' + c.height + ' pixels');
}
