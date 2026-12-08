/**
 * view.service
 * Vue : zoom, recentrage, conversions écran ↔ carte.
 */
import { st } from '../core/state.js';
import { req } from './scene.service.js';

export function resize() {
  const r = st.stage.getBoundingClientRect();
  st.dpr = Math.min(window.devicePixelRatio || 1, 2.5);
  st.cv.width = Math.round(r.width * st.dpr);
  st.cv.height = Math.round(r.height * st.dpr);
  req();
}

export const clampS = (s) => Math.max(0.08, Math.min(8, s));

export function fit() {
  const top = st.M.kind === 'world' && !st.present ? 58 : 0,
    w = st.cv.clientWidth || 600,
    h = (st.cv.clientHeight || 400) - top,
    Wu = st.M.w * st.CS,
    Hu = st.M.h * st.CS,
    s = Math.min((w - 24) / Wu, (h - 24) / Hu);
  st.view.s = clampS(s);
  st.view.x = (w - Wu * st.view.s) / 2;
  st.view.y = top + (h - Hu * st.view.s) / 2;
  req();
}

export function zoomAt(f, sx, sy) {
  const s = clampS(st.view.s * f),
    wx = (sx - st.view.x) / st.view.s,
    wy = (sy - st.view.y) / st.view.s;
  st.view.s = s;
  st.view.x = sx - wx * s;
  st.view.y = sy - wy * s;
  req();
}

export const toWorld = (x, y) => ({ x: (x - st.view.x) / st.view.s, y: (y - st.view.y) / st.view.s });
