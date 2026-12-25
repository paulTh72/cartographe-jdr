/**
 * export.service
 * Export PNG/JSON.
 */
import { showOutputDialog } from '../components/dialogs/output-dialog/output-dialog.component.js';
import { appState } from '../core/state.js';
import { $ } from '../core/utils/dom.util.js';
import { stylePixels } from '../drawing/layout.drawing.js';
import { filterStylePixels } from '../drawing/style-filter.js';
import { currentMapLayout } from '../models/layout.model.js';
import { toPlain } from '../models/map-writing.js';
import { createPlayersMap } from './players-file/players-map.js';
import { drawScene } from './scene/map-scene.js';
import { renderRegion } from './terrain-render.service.js';
import { runBehindLoadingScreen } from '../shared/loading-screen.service.js';
import { toast } from '../shared/toast.service.js';
import { createTerrainCanvas } from '../core/utils/canvas.util.js';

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

/** Laisse au navigateur le temps de lire le fichier avant de libérer sa mémoire (ms). */
const DOWNLOAD_RELEASE_MS = 60_000;

/** Télécharge un texte comme un fichier ordinaire du navigateur. */
function downloadText(fileName: string, text: string) {
  const link = document.createElement('a');
  link.href = URL.createObjectURL(new Blob([text], { type: 'application/json' }));
  link.download = fileName;
  link.click();
  setTimeout(() => URL.revokeObjectURL(link.href), DOWNLOAD_RELEASE_MS);
  toast('Fichier prêt : ' + fileName);
}

/** Met toutes les cartes dans un seul fichier .json, que « Charger un fichier » sait relire. */
export function exportAllMaps() {
  const fileName = `cartographe-toutes-les-cartes-${new Date().toLocaleDateString('sv-SE')}.json`;
  const fileText = JSON.stringify({ app: 'cartographe', version: 2, maps: appState.savedMaps.map(toPlain) });
  saveFile(fileName, fileText, () => downloadText(fileName, fileText));
}

/** Télécharge la carte ouverte pour les joueurs : sans les notes du MJ ni ce qui est sous le brouillard. */
export function exportMapForPlayers() {
  const fileName = exportFileName('json').replace(/\.json$/, ' - joueurs.json'),
    fileText = JSON.stringify({ app: 'cartographe', version: 2, ...toPlain(createPlayersMap()) });
  saveFile(fileName, fileText, () => downloadText(fileName, fileText));
}

/**
 * Dessine toute la carte (mise en page comprise) à l'échelle S
 * (pixels par unité de carte) sur un nouveau canevas.
 * `withLegend` : avec ou sans la légende ; sans réponse, comme à l'écran.
 */
export function renderMapCanvas(S: number, withLegend: boolean | null = null): HTMLCanvasElement {
  const Wu = appState.currentMap.w * appState.cellSize,
    Hu = appState.currentMap.h * appState.cellSize;
  const so = appState.terrainCanvas,
    soc = appState.terrainCtx,
    sK = appState.terrainScale;
  if (S > appState.terrainScale + 0.01) {
    appState.terrainCanvas = createTerrainCanvas();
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
  appState.exportShowsLegend = withLegend;
  try {
    drawScene(x, true, null);
    stylePixels(c, currentMapLayout().style);
    filterStylePixels(c);
  } finally {
    appState.selectedItem = s0;
    appState.viewport.s = pv;
    appState.terrainCanvas = so;
    appState.terrainCtx = soc;
    appState.terrainScale = sK;
    appState.exportShowsLegend = null;
  }
  return c;
}

/** Exporte la carte en image PNG (`hd` : haute définition), avec ou sans sa légende. */
export async function exportPNG(hd: boolean, withLegend: boolean) {
  const Wu = appState.currentMap.w * appState.cellSize,
    Hu = appState.currentMap.h * appState.cellSize;
  let S = hd ? Math.min(4, 8192 / Math.max(Wu, Hu)) : Math.min(2, 4096 / Math.max(Wu, Hu));
  while (Wu * S * Hu * S > (hd ? 60e6 : 17e6)) S *= 0.9;
  $('#dMore').hidden = true;
  let c: HTMLCanvasElement, blob: Blob | null;
  await runBehindLoadingScreen(hd ? "Préparation de l'image haute définition…" : "Préparation de l'image…", async () => {
    c = renderMapCanvas(S, withLegend);
    blob = await new Promise<Blob | null>((r) => c.toBlob(r, 'image/png'));
  });
  if (!blob) {
    toast("Image trop grande pour cet appareil : essayez l'export normal");
    return;
  }
  saveFile(exportFileName('png'), blob, () => showOutputDialog(URL.createObjectURL(blob), null));
  if (hd) toast(c.width + ' × ' + c.height + ' pixels');
}
