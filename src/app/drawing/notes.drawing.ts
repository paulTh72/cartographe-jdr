/**
 * notes.drawing
 * Dessin des annotations MJ.
 */
import { TAU } from '../core/constants.js';
import { appState } from '../core/state.js';
import { tracePolyline } from './paths.drawing.js';
import { toolOptions } from '../models/editor.model.js';

export function drawNotes(c, exp) {
  if (!appState.currentMap.notes || !appState.currentMap.notes.length || toolOptions.hiddenLayers.notes || (appState.presentationMode && !exp)) return;
  for (const n of appState.currentMap.notes) drawNote(c, n);
}

export function drawNote(c, n) {
  {
    c.save();
    c.strokeStyle = n.col;
    c.fillStyle = n.col;
    c.lineCap = 'round';
    c.lineJoin = 'round';
    if (n.t === 'arrow' && n.pts.length > 1) {
      c.lineWidth = 3;
      tracePolyline(c, n.pts);
      c.stroke();
      const p = n.pts,
        a = p[p.length - 1],
        b = p[Math.max(0, p.length - 3)],
        an = Math.atan2(a[1] - b[1], a[0] - b[0]);
      c.beginPath();
      c.moveTo(a[0], a[1]);
      c.lineTo(a[0] - Math.cos(an - 0.45) * 12, a[1] - Math.sin(an - 0.45) * 12);
      c.moveTo(a[0], a[1]);
      c.lineTo(a[0] - Math.cos(an + 0.45) * 12, a[1] - Math.sin(an + 0.45) * 12);
      c.stroke();
    } else if (n.t === 'zone' && n.pts.length > 2) {
      c.beginPath();
      c.moveTo(n.pts[0][0], n.pts[0][1]);
      for (const q of n.pts) c.lineTo(q[0], q[1]);
      c.closePath();
      c.save();
      c.clip();
      let x0 = 1e9,
        y0 = 1e9,
        x1 = -1e9,
        y1 = -1e9;
      for (const [a, b] of n.pts) {
        x0 = Math.min(x0, a);
        y0 = Math.min(y0, b);
        x1 = Math.max(x1, a);
        y1 = Math.max(y1, b);
      }
      c.globalAlpha = 0.5;
      c.lineWidth = 1.4;
      c.beginPath();
      for (let k = x0 - (y1 - y0); k < x1; k += 7) {
        c.moveTo(k, y1);
        c.lineTo(k + (y1 - y0), y0);
      }
      c.stroke();
      c.restore();
      c.lineWidth = 2;
      c.setLineDash([7, 5]);
      c.beginPath();
      c.moveTo(n.pts[0][0], n.pts[0][1]);
      for (const q of n.pts) c.lineTo(q[0], q[1]);
      c.closePath();
      c.stroke();
      c.setLineDash([]);
    } else if (n.t === 'circle') {
      c.lineWidth = 2.6;
      c.beginPath();
      c.ellipse(n.x, n.y, n.r, n.r * 0.96, 0.1, 0, TAU * 1.04);
      c.stroke();
      c.globalAlpha = 0.5;
      c.lineWidth = 1.2;
      c.beginPath();
      c.ellipse(n.x + 1.5, n.y - 1, n.r * 1.03, n.r * 0.98, -0.05, 0.3, TAU * 0.95);
      c.stroke();
    } else if (n.t === 'note') {
      c.translate(n.x, n.y);
      c.rotate(-0.04);
      c.font = 'italic 13px "IM Fell English", serif';
      const words = String(n.text || '').split(/\s+/),
        lines = [];
      let cur = '';
      for (const w of words) {
        const t2 = cur ? cur + ' ' + w : w;
        if (c.measureText(t2).width > 130 && cur) {
          lines.push(cur);
          cur = w;
        } else cur = t2;
      }
      if (cur) lines.push(cur);
      const W2 = Math.max(...lines.map((l) => c.measureText(l).width), 30) + 16,
        H2 = lines.length * 16 + 12;
      c.globalAlpha = 0.25;
      c.fillStyle = '#000';
      c.fillRect(3, 3, W2, H2);
      c.globalAlpha = 1;
      c.fillStyle = '#fbf0b3';
      c.fillRect(0, 0, W2, H2);
      c.fillStyle = n.col;
      c.fillRect(0, 0, W2, 3);
      c.fillStyle = '#3a2e22';
      c.textBaseline = 'top';
      lines.forEach((l, i) => c.fillText(l, 8, 8 + i * 16));
    }
    c.restore();
  }
}
