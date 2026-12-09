/**
 * export.service
 * Export PNG/JSON.
 */
import { activeMapStyle } from '../core/render-style.js';
import { showOutputDialog } from '../components/dialogs/output-dialog/output-dialog.component.js';
import { appState } from '../core/state.js';
import { $ } from '../core/utils/dom.util.js';
import { stylePixels } from '../drawing/layout.drawing.js';
import { currentMapLayout } from '../models/layout.model.js';
import { drawScene } from './scene.service.js';
import { renderRegion } from './terrain-render.service.js';
import { toast } from '../shared/toast.service.js';

const getDownloadsApi = () => {
  if (!appState.downloadsApi)
    appState.downloadsApi =
      window.claude && window.claude.use
        ? window.claude.use('downloads').catch(() => null)
        : Promise.resolve(null);
  return Promise.race([appState.downloadsApi, new Promise((r) => setTimeout(() => r(null), 4000))]);
};

export const exportFileName = (ext) => (appState.currentMap.name.replace(/[^\p{L}\p{N} ._-]/gu, '').trim() || 'carte') + '.' + ext;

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
  const Wu = appState.currentMap.w * appState.cellSize,
    Hu = appState.currentMap.h * appState.cellSize;
  const so = appState.terrainCanvas,
    soc = appState.terrainCtx,
    sK = appState.terrainScale;
  if (S > appState.terrainScale + 0.01) {
    appState.terrainCanvas = document.createElement('canvas');
    appState.terrainCanvas.width = Math.round(Wu * S);
    appState.terrainCanvas.height = Math.round(Hu * S);
    appState.terrainCtx = appState.terrainCanvas.getContext('2d');
    appState.terrainScale = S;
    renderRegion(0, 0, appState.currentMap.w - 1, appState.currentMap.h - 1);
  }
  const c = document.createElement('canvas');
  c.width = Math.round(Wu * S);
  c.height = Math.round(Hu * S);
  const x = c.getContext('2d');
  x.scale(S, S);
  const s0 = appState.selectedItem,
    pv = appState.viewport.s;
  appState.selectedItem = null;
  appState.viewport.s = S;
  try {
    drawScene(x, true, null);
    stylePixels(c, currentMapLayout().style);
    if (activeMapStyle.current.mono) stylePixels(c, 'mono');
  } finally {
    appState.selectedItem = s0;
    appState.viewport.s = pv;
    appState.terrainCanvas = so;
    appState.terrainCtx = soc;
    appState.terrainScale = sK;
  }
  return c;
}

export async function exportPNG(hd) {
  const Wu = appState.currentMap.w * appState.cellSize,
    Hu = appState.currentMap.h * appState.cellSize;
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
  saveFile(exportFileName('png'), blob, () => showOutputDialog(URL.createObjectURL(blob), null));
  if (hd) toast(c.width + ' × ' + c.height + ' pixels');
}
