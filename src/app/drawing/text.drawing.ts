/**
 * text.drawing
 * Textes (courbés) et étiquettes des lieux.
 */
import { TOWN_RANK, SETTLE } from '../models/asset.model.js';
import { activeMapStyle } from '../core/render-style.js';
import { INK } from '../core/constants.js';
import { appState } from '../core/state.js';
import { hexToRgb } from '../core/utils/color.util.js';

export const fontFor = (o) =>
  o.font === 'titre' ? `600 ${o.size}px Cinzel, serif` : `italic ${o.size}px "IM Fell English", serif`;

const isLight = (h) => {
  const [r, g, b] = hexToRgb(h);
  return r * 0.3 + g * 0.59 + b * 0.11 > 150;
};

export function drawLabel(c, o, def, kind, s, exp) {
  let fz = kind === 'world' ? (o.t === 'capitale' ? 13 : 12) : 10.5;
  if (kind === 'world' && !exp && fz * appState.viewport.s < 9) {
    if (!['capitale', 'grandeville', 'ville'].includes(o.t) && fz * appState.viewport.s < 6) return;
    fz = Math.max(fz, 9 / appState.viewport.s);
  }
  const L = activeMapStyle.current.label;
  c.save();
  c.font = (o.t === 'capitale' ? L.cap : L.place).replace('{s}', String(fz));
  c.textAlign = 'center';
  c.textBaseline = 'middle';
  c.lineJoin = 'round';
  const star = (activeMapStyle.current.stars || activeMapStyle.current.dots) && kind === 'world' && SETTLE.includes(o.t) && appState.currentMap.icons !== 'blason';
  const y = star ? o.y + ((activeMapStyle.current.dots ? 5 : 9) + (TOWN_RANK[o.t] ?? 2)) * s + fz * 0.35 : o.y + def.r * s * 0.95 + fz * 0.7;
  if (L.plate) {
    // plaque de nom (style jeu de stratégie)
    const w = c.measureText(o.label).width + fz * 0.9,
      h = fz * 1.35,
      r = h * 0.3;
    c.beginPath();
    c.roundRect(o.x - w / 2, y - h / 2, w, h, r);
    c.fillStyle = L.plate.fill;
    c.fill();
    c.strokeStyle = L.plate.stroke;
    c.lineWidth = Math.max(0.6, fz * 0.08);
    c.stroke();
    c.fillStyle = L.col;
    c.fillText(o.label, o.x, y + fz * 0.04);
  } else {
    c.strokeStyle = L.halo;
    c.lineWidth = L.haloW;
    c.strokeText(o.label, o.x, y);
    c.fillStyle = L.col;
    c.fillText(o.label, o.x, y);
  }
  c.restore();
}

export function drawText(c, o) {
  if (!o.text) return;
  c.save();
  c.translate(o.x, o.y);
  c.rotate(o.r || 0);
  c.font = fontFor(o);
  if ('letterSpacing' in c) c.letterSpacing = '0px';
  c.textAlign = 'center';
  c.textBaseline = 'middle';
  c.lineJoin = 'round';
  const sp = o.font === 'titre' ? o.size * (activeMapStyle.current.textLight ? 0.38 : 0.12) : 0,
    chars = [...o.text],
    ws = chars.map((ch) => c.measureText(ch).width + sp),
    tot = ws.reduce((a, b) => a + b, 0) - sp,
    cv2 = (o.curve || 0) / 100,
    pl = [];
  let acc = 0;
  if (Math.abs(cv2) < 0.01) {
    for (let i = 0; i < chars.length; i++) {
      pl.push([acc + (ws[i] - sp) / 2 - tot / 2, 0, 0]);
      acc += ws[i];
    }
  } else {
    const A = cv2 * Math.PI * 0.9,
      R = tot / Math.abs(A),
      sg = Math.sign(A);
    for (let i = 0; i < chars.length; i++) {
      const th = (acc + (ws[i] - sp) / 2 - tot / 2) / R;
      pl.push([
        R * Math.sin(th),
        sg * R * (1 - Math.cos(th)) - (sg * R * (1 - Math.cos(A / 2))) / 2,
        sg * th,
      ]);
      acc += ws[i];
    }
  }
  // noir et blanc : titres (royaumes) en blanc cerné de noir, écritures à la plume (mers…) en noir
  const light = activeMapStyle.current.textLight && o.font === 'titre',
    dark = activeMapStyle.current.textLight && o.font !== 'titre';
  const col = light ? '#ffffff' : dark ? '#1e1e1e' : o.col || INK;
  c.strokeStyle = light ? 'rgba(24,24,24,.9)' : dark ? 'rgba(255,255,255,.9)' : isLight(col) ? 'rgba(30,25,20,.6)' : 'rgba(250,244,230,.85)';
  c.lineWidth = Math.max(2, o.size * 0.22);
  c.fillStyle = col;
  for (const pass of [0, 1])
    for (let i = 0; i < chars.length; i++) {
      const [x, y, r] = pl[i];
      c.save();
      c.translate(x, y);
      c.rotate(r);
      pass ? c.fillText(chars[i], 0, 0) : c.strokeText(chars[i], 0, 0);
      c.restore();
    }
  c.restore();
}
