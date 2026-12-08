/**
 * primitives
 * Primitives de dessin historiques (formes de base).
 */
import { INK, TAU } from '../core/constants.js';
import { lit } from '../core/utils/color.util.js';

export function poly(c, p) {
  c.beginPath();
  c.moveTo(p[0], p[1]);
  for (let i = 2; i < p.length; i += 2) c.lineTo(p[i], p[i + 1]);
  c.closePath();
}

export function fs(c, f, s?, lw?) {
  if (f) {
    c.fillStyle = f;
    c.fill();
  }
  if (s) {
    c.strokeStyle = s;
    c.lineWidth = lw || 0.9;
    c.stroke();
  }
}

export function circ(c, x, y, r) {
  c.beginPath();
  c.arc(x, y, r, 0, TAU);
}

export const ROOFS = ['#b6573d', '#a8492f', '#c46a45', '#6b7680', '#5d6a73', '#c9a45c', '#9a5a3c'];

export const roofOf = (o) => ROOFS[Math.floor((o.v || 0) * ROOFS.length) % ROOFS.length];

export function hut(c, x, y, w, h, roof) {
  c.beginPath();
  c.rect(x - w / 2, y - h * 0.15, w, h * 0.65);
  fs(c, '#f3ead6', INK, 0.9);
  poly(c, [x - w / 2 - 1.2, y - h * 0.15, x, y - h * 0.62, x + w / 2 + 1.2, y - h * 0.15]);
  fs(c, roof, INK, 0.9);
  c.fillStyle = INK;
  c.fillRect(x - 1, y + h * 0.2, 2, h * 0.3);
}

export function cren(c, x, y, w) {
  c.beginPath();
  for (let k = x; k < x + w - 1; k += 3) c.rect(k, y - 2.2, 2, 2.2);
  fs(c, '#efe5cf', INK, 0.6);
}

export function flag(c, x, y) {
  c.strokeStyle = INK;
  c.lineWidth = 0.9;
  c.beginPath();
  c.moveTo(x, y);
  c.lineTo(x, y - 8);
  c.stroke();
  poly(c, [x, y - 8, x + 7, y - 6.2, x, y - 4.4]);
  fs(c, '#b8402f', INK, 0.6);
}

export function tree(c, x, y, R, col) {
  col = col || '#4f7d43';
  c.fillStyle = 'rgba(30,40,20,.25)';
  circ(c, x + 1.2, y + 1.2, R);
  c.fill();
  circ(c, x, y, R);
  fs(c, col, lit(col, -0.42), 0.6);
  circ(c, x - R * 0.3, y - R * 0.3, R * 0.45);
  fs(c, 'rgba(190,215,140,.35)');
}

export function pine(c, x, y, h, col) {
  col = col || '#335e46';
  poly(c, [x, y - h * 1.6, x - h * 0.75, y, x + h * 0.75, y]);
  fs(c, col, lit(col, -0.4), 0.6);
  poly(c, [x, y - h * 1.6, x + h * 0.75, y, x + h * 0.1, y]);
  fs(c, 'rgba(0,0,0,.14)');
}

export function mount(c, cx, base, hw, h, L, S, ink) {
  const px = cx - hw * 0.1,
    py = base - h;
  poly(c, [cx - hw, base, px, py, cx + hw, base]);
  fs(c, L);
  poly(c, [px, py, cx + hw, base, cx + hw * 0.15, base]);
  fs(c, S);
  c.strokeStyle = ink;
  c.lineWidth = 0.9;
  c.beginPath();
  c.moveTo(cx - hw, base);
  c.lineTo(px, py);
  c.lineTo(cx + hw, base);
  c.stroke();
  c.lineWidth = 0.5;
  c.beginPath();
  c.moveTo(px, py);
  c.lineTo(cx + hw * 0.15, base);
  c.stroke();
}

export function tuft(c, x, y, col) {
  c.strokeStyle = col;
  c.lineWidth = 0.7;
  c.beginPath();
  c.moveTo(x - 2, y);
  c.lineTo(x - 2.6, y - 2.4);
  c.moveTo(x, y);
  c.lineTo(x, y - 3.2);
  c.moveTo(x + 2, y);
  c.lineTo(x + 2.6, y - 2.4);
  c.stroke();
}

export function gnd(c, x, y, rx, ry) {
  c.fillStyle = 'rgba(60,45,25,.22)';
  c.beginPath();
  c.ellipse(x, y, rx, ry, 0, 0, TAU);
  c.fill();
}

export function house(c, x, y, w, h, rh, roof) {
  const d = w * 0.45,
    k = 0.5;
  poly(c, [x + w / 2, y, x + w / 2 + d, y - d * k, x + w / 2 + d, y - d * k - h, x + w / 2, y - h]);
  fs(c, '#cbbb98', INK, 0.7);
  c.beginPath();
  c.rect(x - w / 2, y - h, w, h);
  fs(c, '#f3e8cf', INK, 0.7);
  poly(c, [x, y - h - rh, x + d, y - h - rh - d * k, x + w / 2 + d, y - h - d * k, x + w / 2, y - h]);
  fs(c, lit(roof, -0.14), INK, 0.7);
  poly(c, [x - w / 2 - 0.6, y - h, x, y - h - rh, x + w / 2 + 0.6, y - h]);
  fs(c, lit(roof, 0.06), INK, 0.7);
  c.fillStyle = INK;
  c.fillRect(x - w * 0.11, y - h * 0.55, w * 0.22, h * 0.55);
  c.fillStyle = 'rgba(43,35,30,.75)';
  c.fillRect(x + w / 2 + d * 0.35, y - h * 0.75 - d * 0.2, 1.3, 1.6);
}

export function tower(c, x, y, w, h, roof) {
  const r = w / 2;
  c.beginPath();
  c.rect(x - r, y - h, w, h);
  fs(c, '#e4dac5');
  c.fillStyle = 'rgba(0,0,0,.14)';
  c.fillRect(x + r * 0.2, y - h, r * 0.8, h);
  c.beginPath();
  c.rect(x - r, y - h, w, h);
  fs(c, null, INK, 0.75);
  c.fillStyle = INK;
  c.fillRect(x - 0.5, y - h * 0.62, 1, h * 0.18);
  if (roof) {
    poly(c, [x - r - 1, y - h, x, y - h - w * 1.3, x + r + 1, y - h]);
    fs(c, roof, INK, 0.75);
    poly(c, [x, y - h - w * 1.3, x + r + 1, y - h, x + r * 0.2, y - h]);
    fs(c, 'rgba(0,0,0,.18)');
  } else {
    c.beginPath();
    for (let k = x - r; k < x + r - 0.5; k += w / 3.5) c.rect(k, y - h - 1.8, w / 7, 1.8);
    fs(c, '#e4dac5', INK, 0.6);
  }
}

export function spire(c, x, y, w, h, roof) {
  tower(c, x, y, w, h, null);
  const r = w / 2;
  poly(c, [x - r - 0.6, y - h, x, y - h - w * 2.4, x + r + 0.6, y - h]);
  fs(c, roof, INK, 0.75);
  poly(c, [x, y - h - w * 2.4, x + r + 0.6, y - h, x + r * 0.15, y - h]);
  fs(c, 'rgba(0,0,0,.2)');
  c.strokeStyle = INK;
  c.lineWidth = 0.8;
  c.beginPath();
  const t = y - h - w * 2.4;
  c.moveTo(x, t);
  c.lineTo(x, t - 3.5);
  c.moveTo(x - 1.5, t - 2.3);
  c.lineTo(x + 1.5, t - 2.3);
  c.stroke();
}

export function wallF(c, hw, y, h, sag) {
  c.beginPath();
  c.moveTo(-hw, y - h);
  c.quadraticCurveTo(0, y - h + sag * 2, hw, y - h);
  c.lineTo(hw, y);
  c.quadraticCurveTo(0, y + sag * 2, -hw, y);
  c.closePath();
  fs(c, '#ddd3bd', INK, 0.8);
  c.save();
  c.setLineDash([1.6, 1.6]);
  c.lineWidth = 1.8;
  c.strokeStyle = '#ddd3bd';
  c.beginPath();
  c.moveTo(-hw, y - h - 0.9);
  c.quadraticCurveTo(0, y - h + sag * 2 - 0.9, hw, y - h - 0.9);
  c.stroke();
  c.restore();
  c.strokeStyle = 'rgba(0,0,0,.18)';
  c.lineWidth = 0.5;
  c.beginPath();
  c.moveTo(-hw, y - h / 2);
  c.quadraticCurveTo(0, y - h / 2 + sag * 2, hw, y - h / 2);
  c.stroke();
}

export function gate(c, x, y) {
  c.beginPath();
  c.moveTo(x - 2.4, y);
  c.lineTo(x - 2.4, y - 3.2);
  c.arc(x, y - 3.2, 2.4, Math.PI, 0);
  c.lineTo(x + 2.4, y);
  c.closePath();
  fs(c, '#2b231e');
}

export function stakes(c, hw, y, h) {
  c.fillStyle = '#8a6440';
  c.strokeStyle = INK;
  c.lineWidth = 0.5;
  for (let i = -hw; i <= hw; i += 2.1) {
    const yy = y + (1 - (i / hw) ** 2) * 2.2;
    c.beginPath();
    c.moveTo(i - 0.8, yy);
    c.lineTo(i - 0.8, yy - h + 1);
    c.lineTo(i, yy - h);
    c.lineTo(i + 0.8, yy - h + 1);
    c.lineTo(i + 0.8, yy);
    c.closePath();
    c.fill();
    c.stroke();
  }
}

export function fence(c, x1, y1, x2, y2) {
  c.strokeStyle = '#7a5535';
  c.lineWidth = 0.8;
  c.beginPath();
  c.moveTo(x1, y1 - 1.6);
  c.lineTo(x2, y2 - 1.6);
  for (let t = 0; t <= 1.001; t += 0.25) {
    const x = x1 + (x2 - x1) * t,
      y = y1 + (y2 - y1) * t;
    c.moveTo(x, y);
    c.lineTo(x, y - 2.8);
  }
  c.stroke();
}

export function treeS(c, x, y, R) {
  c.strokeStyle = '#5b4128';
  c.lineWidth = 1;
  c.beginPath();
  c.moveTo(x, y);
  c.lineTo(x, y - R);
  c.stroke();
  circ(c, x, y - R * 1.6, R);
  fs(c, '#5d8a47', '#2c4a26', 0.7);
  circ(c, x - R * 0.35, y - R * 1.95, R * 0.4);
  fs(c, 'rgba(210,235,160,.35)');
}

export function banner(c, x, y, col) {
  c.strokeStyle = INK;
  c.lineWidth = 0.8;
  c.beginPath();
  c.moveTo(x, y + 4);
  c.lineTo(x, y - 4);
  c.stroke();
  poly(c, [x, y - 4, x + 7, y - 2.6, x + 5.4, y - 1.6, x + 7, y - 0.6, x, y - 0.6]);
  fs(c, col, INK, 0.5);
}

export function bigPeak(c, x, base, hw, h, snow) {
  const px = x - hw * 0.08,
    py = base - h,
    rx = x + hw * 0.12;
  poly(c, [x - hw, base, px, py, x + hw, base]);
  fs(c, '#d3c7b1');
  poly(c, [px, py, x + hw, base, rx, base]);
  fs(c, '#8c7f6c');
  c.strokeStyle = 'rgba(80,70,58,.55)';
  c.lineWidth = 0.6;
  c.beginPath();
  for (const t of [0.35, 0.6, 0.82]) {
    c.moveTo(px + (x - hw - px) * t * 0.55, py + h * t * 0.55);
    c.lineTo(px + (x - hw - px) * t, py + h * t);
  }
  for (const t of [0.45, 0.75]) {
    c.moveTo(px + (x + hw - px) * t * 0.5, py + h * t * 0.5);
    c.lineTo(px + (x + hw - px) * t * 0.95, py + h * t);
  }
  c.stroke();
  const ys = py + h * snow,
    xl = px + (x - hw - px) * snow,
    xr = px + (x + hw - px) * snow,
    xm = px + (rx - px) * snow,
    n = 6,
    pts = [px, py];
  for (let i = 0; i <= n; i++) {
    const t = i / n,
      xx = xl + (xr - xl) * t,
      yy = ys + (i % 2 ? h * 0.07 : -h * 0.02);
    pts.push(xx, yy);
  }
  const L = [px, py, xl, ys];
  for (let i = 1; i < n; i++) {
    const t = i / n,
      xx = xl + (xr - xl) * t;
    if (xx > xm) break;
    L.push(xx, ys + (i % 2 ? h * 0.07 : -h * 0.02));
  }
  L.push(xm, ys + h * 0.04);
  poly(c, [px, py, ...pts.slice(2)]);
  fs(c, '#c8d3dc');
  poly(c, L);
  fs(c, '#fbfcfd');
  c.strokeStyle = INK;
  c.lineWidth = 1;
  c.lineJoin = 'round';
  c.beginPath();
  c.moveTo(x - hw, base);
  c.lineTo(px, py);
  c.lineTo(x + hw, base);
  c.stroke();
  c.lineWidth = 0.6;
  c.beginPath();
  c.moveTo(px, py);
  c.lineTo(rx, base);
  c.stroke();
}
