/**
 * view.service
 * Vue : zoom, recentrage, conversions écran ↔ carte.
 */
import { state } from '../core/state.js';
import { requestRedraw } from './scene.service.js';

export function resize() {
  const r = state.stage.getBoundingClientRect();
  state.pixelRatio = Math.min(window.devicePixelRatio || 1, 2.5);
  state.canvas.width = Math.round(r.width * state.pixelRatio);
  state.canvas.height = Math.round(r.height * state.pixelRatio);
  requestRedraw();
}

export const clampZoom = (s) => Math.max(0.08, Math.min(8, s));

export function fitView() {
  const top = state.map.kind === 'world' && !state.presenting ? 58 : 0,
    w = state.canvas.clientWidth || 600,
    h = (state.canvas.clientHeight || 400) - top,
    Wu = state.map.w * state.cellSize,
    Hu = state.map.h * state.cellSize,
    s = Math.min((w - 24) / Wu, (h - 24) / Hu);
  state.view.s = clampZoom(s);
  state.view.x = (w - Wu * state.view.s) / 2;
  state.view.y = top + (h - Hu * state.view.s) / 2;
  requestRedraw();
}

export function zoomAt(f, sx, sy) {
  const s = clampZoom(state.view.s * f),
    wx = (sx - state.view.x) / state.view.s,
    wy = (sy - state.view.y) / state.view.s;
  state.view.s = s;
  state.view.x = sx - wx * s;
  state.view.y = sy - wy * s;
  requestRedraw();
}

export const toWorld = (x, y) => ({ x: (x - state.view.x) / state.view.s, y: (y - state.view.y) / state.view.s });
