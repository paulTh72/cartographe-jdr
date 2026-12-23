/**
 * view.service
 * Vue : zoom, recentrage, conversions écran ↔ carte.
 */
import { appState } from '../core/state.js';
import { requestMapRedraw, requestViewRedraw } from './scene.service.js';

export function resize() {
  const r = appState.canvasContainer.getBoundingClientRect();
  appState.pixelRatio = Math.min(window.devicePixelRatio || 1, 2.5);
  appState.canvas.width = Math.round(r.width * appState.pixelRatio);
  appState.canvas.height = Math.round(r.height * appState.pixelRatio);
  requestMapRedraw();
}

export const clampZoom = (s) => Math.max(0.08, Math.min(8, s));

export function fitView() {
  const top = appState.currentMap.kind === 'world' && !appState.presentationMode ? 58 : 0,
    w = appState.canvas.clientWidth || 600,
    h = (appState.canvas.clientHeight || 400) - top,
    Wu = appState.currentMap.w * appState.cellSize,
    Hu = appState.currentMap.h * appState.cellSize,
    s = Math.min((w - 24) / Wu, (h - 24) / Hu);
  appState.viewport.s = clampZoom(s);
  appState.viewport.x = (w - Wu * appState.viewport.s) / 2;
  appState.viewport.y = top + (h - Hu * appState.viewport.s) / 2;
  requestMapRedraw();
}

export function zoomAt(f, sx, sy) {
  const s = clampZoom(appState.viewport.s * f),
    wx = (sx - appState.viewport.x) / appState.viewport.s,
    wy = (sy - appState.viewport.y) / appState.viewport.s;
  appState.viewport.s = s;
  appState.viewport.x = sx - wx * s;
  appState.viewport.y = sy - wy * s;
  requestViewRedraw();
}

export const toWorld = (x, y) => ({ x: (x - appState.viewport.x) / appState.viewport.s, y: (y - appState.viewport.y) / appState.viewport.s });
