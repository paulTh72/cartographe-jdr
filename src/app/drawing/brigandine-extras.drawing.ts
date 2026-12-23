/**
 * brigandine-extras.drawing
 * Finitions du style Brigandine : bandeau de titre en ruban avec rose des vents,
 * navires dessinés dans les grandes mers, grain de papier.
 */
import { appState } from '../core/state.js';
import type { Lettering } from '../models/lettering.model.js';
import { randomAt } from '../core/utils/math.util.js';
import { isPackIce, isWater } from '../models/terrain.model.js';
import { coastKey } from '../services/contour.service.js';
import { createMemoryCanvas } from '../core/utils/canvas.util.js';

const INK = '#161616';

/* ---- bandeau de titre en ruban ------------------------------------- */

/**
 * Ruban de titre (style Brigandine), posé à gauche, avec la rose des vents à son extrémité,
 * écrit dans l'écriture des noms de la carte.
 * `freeCorners` : les coins bas pris par la légende (à droite) ou l'échelle (à gauche), où le ruban ne va pas.
 */
export function ribbonTitle(
  c,
  title: string,
  sub: string,
  k: number,
  Wu: number,
  Hu: number,
  B: number,
  freeCorners: { bottomLeft: boolean; bottomRight: boolean },
  lettering: Lettering,
) {
  let T = Math.round(34 * k);
  c.save();
  const measure = () => {
    c.font = lettering.title.replace('{s}', String(T));
    if ('letterSpacing' in c) c.letterSpacing = T * 0.18 + 'px';
    return c.measureText(title).width;
  };
  let tw = measure();
  // le ruban ne dépasse pas 42 % de la largeur de la carte
  while (tw + T * 2.2 > Wu * 0.42 && T > 12) {
    T -= 2;
    tw = measure();
  }
  const w = tw + T * 2.2,
    h = T * 1.75,
    tail = T * 1.5,
    sag = T * 0.25;
  // on le pose là où il cache le moins de terres : un des quatre coins
  const pad = B + tail + 16 * k,
    spots = [
      [pad, Hu - B - h * 1.6 - T * 1.6],
      [pad, B + T * 2.4],
      [Wu - pad - w, Hu - B - h * 1.6 - T * 1.6],
      [Wu - pad - w, B + T * 2.4],
    ].filter((spot, index) => !(freeCorners.bottomLeft && index === 0) && !(freeCorners.bottomRight && index === 2));
  const land = ([sx, sy]: number[]) => {
    let n = 0;
    const CS = appState.cellSize,
      W = appState.currentMap.w;
    for (
      let yy = Math.max(0, Math.floor((sy - T * 2) / CS));
      yy < Math.min(appState.currentMap.h, Math.ceil((sy + h * 1.6) / CS));
      yy++
    )
      for (let xx = Math.max(0, Math.floor((sx - tail) / CS)); xx < Math.min(W, Math.ceil((sx + w + tail) / CS)); xx++)
        if (!isWater(appState.currentMap.cells[yy * W + xx])) n++;
    return n;
  };
  const [x, y] = spots.reduce((best, s2) => (land(s2) < land(best) ? s2 : best));
  // queues repliées derrière
  for (const s of [-1, 1]) {
    const ex = s < 0 ? x : x + w,
      ox = ex + s * tail * 0.15;
    c.beginPath();
    c.moveTo(ox, y + h * 0.35);
    c.lineTo(ox + s * tail, y + h * 0.35 + sag);
    c.lineTo(ox + s * tail * 0.7, y + h * 0.85 + sag);
    c.lineTo(ox + s * tail, y + h * 1.35 + sag);
    c.lineTo(ox, y + h * 1.35);
    c.closePath();
    c.fillStyle = '#8c8c88';
    c.fill();
    c.strokeStyle = INK;
    c.lineWidth = 1.6 * k;
    c.stroke();
    // pli
    c.beginPath();
    c.moveTo(ex, y + h);
    c.lineTo(ox, y + h * 1.35);
    c.lineTo(ox, y + h * 0.35);
    c.closePath();
    c.fillStyle = '#4e4e4b';
    c.fill();
    c.stroke();
  }
  // bande principale, légèrement ondulée
  const band = () => {
    c.beginPath();
    c.moveTo(x, y);
    c.bezierCurveTo(x + w * 0.3, y - sag, x + w * 0.7, y + sag, x + w, y);
    c.lineTo(x + w, y + h);
    c.bezierCurveTo(x + w * 0.7, y + h + sag, x + w * 0.3, y + h - sag, x, y + h);
    c.closePath();
  };
  band();
  c.fillStyle = '#b4b4b0';
  c.fill();
  c.save();
  c.clip();
  // usure : taches et rayures du ruban
  for (let i = 0; i < 40; i++) {
    c.fillStyle = `rgba(${randomAt(i, 1, 5) < 0.5 ? '255,255,255' : '40,40,40'},${0.05 + randomAt(i, 2, 5) * 0.1})`;
    c.beginPath();
    c.ellipse(
      x + randomAt(i, 3, 5) * w,
      y + randomAt(i, 4, 5) * h,
      T * (0.2 + randomAt(i, 5, 5) * 0.6),
      T * 0.12,
      0,
      0,
      Math.PI * 2,
    );
    c.fill();
  }
  c.fillStyle = 'rgba(30,30,30,.25)';
  c.fillRect(x, y + h * 0.78, w, h);
  c.restore();
  band();
  c.strokeStyle = INK;
  c.lineWidth = 2 * k;
  c.stroke();
  c.lineWidth = 0.8 * k;
  c.beginPath();
  c.moveTo(x + 6 * k, y + 5 * k);
  c.bezierCurveTo(x + w * 0.3, y - sag + 5 * k, x + w * 0.7, y + sag + 5 * k, x + w - 6 * k, y + 5 * k);
  c.moveTo(x + 6 * k, y + h - 5 * k);
  c.bezierCurveTo(x + w * 0.3, y + h - sag - 5 * k, x + w * 0.7, y + h + sag - 5 * k, x + w - 6 * k, y + h - 5 * k);
  c.stroke();
  // titre
  c.textAlign = 'center';
  c.textBaseline = 'middle';
  c.lineJoin = 'round';
  c.strokeStyle = INK;
  c.lineWidth = T * 0.16;
  c.strokeText(title, x + w / 2 + T * 0.09, y + h / 2 + T * 0.04);
  c.fillStyle = '#ffffff';
  c.fillText(title, x + w / 2 + T * 0.09, y + h / 2 + T * 0.04);
  if ('letterSpacing' in c) c.letterSpacing = '0px';
  if (sub) {
    c.font = lettering.place.replace('{s}', String(Math.round(T * 0.5)));
    c.fillStyle = INK;
    c.fillText(sub, x + w / 2, y + h + T * 0.75);
  }
  // rose des vents accrochée au bout du ruban
  compass(c, x + w - T * 0.2, y - T * 0.55, T * 1.25);
  c.restore();
}

/** Rose des vents à huit branches, en gris. */
function compass(c, x, y, R) {
  c.save();
  c.translate(x, y);
  for (const [n, r, off] of [
    [4, R * 0.62, Math.PI / 4],
    [4, R, 0],
  ] as [number, number, number][])
    for (let i = 0; i < n; i++) {
      const a = off + (i * Math.PI) / 2 - Math.PI / 2;
      for (const side of [-1, 1]) {
        c.beginPath();
        c.moveTo(0, 0);
        c.lineTo(Math.cos(a) * r, Math.sin(a) * r);
        c.lineTo(Math.cos(a + side * 0.35) * r * 0.28, Math.sin(a + side * 0.35) * r * 0.28);
        c.closePath();
        c.fillStyle = side > 0 ? '#3a3a38' : '#d6d6d2';
        c.fill();
        c.strokeStyle = INK;
        c.lineWidth = R * 0.025;
        c.stroke();
      }
    }
  c.beginPath();
  c.arc(0, 0, R * 0.16, 0, Math.PI * 2);
  c.fillStyle = '#9a9a96';
  c.fill();
  c.stroke();
  c.restore();
}

/* ---- navires ------------------------------------------------------- */

let shipCache: { key: string; pts: number[][] } | null = null;

/** Positions des navires : en pleine mer, loin des côtes, des banquises et éloignés les uns des autres. */
function shipSpots() {
  const key = coastKey();
  if (shipCache && shipCache.key === key) return shipCache.pts;
  const W = appState.currentMap.w,
    H = appState.currentMap.h,
    C = appState.currentMap.cells,
    f = Math.max(1, Math.round(16 / appState.cellSize)),
    d = new Int16Array(W * H).fill(-1),
    q: number[] = [];
  for (let i = 0; i < W * H; i++)
    if (!isWater(C[i]) || isPackIce(C[i])) {
      d[i] = 0;
      q.push(i);
    }
  for (let h = 0; h < q.length; h++) {
    const i = q[h],
      x = i % W,
      y = (i / W) | 0;
    for (const [dx, dy] of [
      [1, 0],
      [-1, 0],
      [0, 1],
      [0, -1],
    ]) {
      const nx = x + dx,
        ny = y + dy;
      if (nx < 0 || ny < 0 || nx >= W || ny >= H) continue;
      const j = ny * W + nx;
      if (d[j] < 0) {
        d[j] = d[i] + 1;
        q.push(j);
      }
    }
  }
  const cand: number[] = [];
  const mg = 6 * f;
  for (let y = mg; y < H - mg; y++)
    for (let x = mg; x < W - mg; x++) {
      const i = y * W + x;
      if (d[i] >= 5 * f || (d[i] < 0 && q.length === 0)) cand.push(i);
    }
  cand.sort((a, b) => randomAt(a, 3, 71) - randomAt(b, 3, 71));
  const max = Math.min(5, Math.floor(cand.length / (900 * f * f)) + (cand.length > 200 * f * f ? 1 : 0)),
    pts: number[][] = [];
  for (const i of cand) {
    if (pts.length >= max) break;
    const x = ((i % W) + 0.5) * appState.cellSize,
      y = (((i / W) | 0) + 0.5) * appState.cellSize;
    if (pts.every((p) => Math.hypot(p[0] - x, p[1] - y) > 26 * 16)) pts.push([x, y, randomAt(i, 9, 71) < 0.5 ? -1 : 1]);
  }
  shipCache = { key, pts };
  return pts;
}

/** Galion à l'encre grise, vu de profil. */
function galleon(c, x, y, s, dir) {
  c.save();
  c.translate(x, y);
  c.scale(s * dir, s);
  c.lineJoin = 'round';
  c.lineCap = 'round';
  // sillage
  c.strokeStyle = 'rgba(40,40,40,.45)';
  c.lineWidth = 0.6;
  c.beginPath();
  for (const [a, b, w] of [
    [-16, 9, 7],
    [-22, 11, 6],
    [8, 9.5, 6],
  ]) {
    c.moveTo(a, b);
    c.quadraticCurveTo(a + w / 2, b - 1.2, a + w, b);
  }
  c.stroke();
  // coque
  c.beginPath();
  c.moveTo(-15, 1);
  c.lineTo(13, 1);
  c.quadraticCurveTo(16, 1, 18, -1);
  c.lineTo(15, 6);
  c.quadraticCurveTo(0, 9.5, -12, 7);
  c.lineTo(-16, -3);
  c.closePath();
  c.fillStyle = '#5a5a57';
  c.fill();
  c.strokeStyle = INK;
  c.lineWidth = 0.8;
  c.stroke();
  c.strokeStyle = 'rgba(230,230,230,.7)';
  c.lineWidth = 0.4;
  c.beginPath();
  c.moveTo(-14, 3);
  c.quadraticCurveTo(0, 5, 15, 3);
  c.stroke();
  c.fillStyle = '#dcdcd8';
  for (let i = -10; i < 12; i += 4) c.fillRect(i, 3.6, 1.4, 1);
  // mâts et voiles
  for (const [mx, top, wv] of [
    [-8, -20, 6],
    [0, -26, 8],
    [8, -19, 5.5],
  ] as [number, number, number][]) {
    c.strokeStyle = INK;
    c.lineWidth = 0.8;
    c.beginPath();
    c.moveTo(mx, 1);
    c.lineTo(mx, top);
    c.stroke();
    for (let t = 0; t < 2; t++) {
      const sy = top + 3 + t * ((1 - top) * 0.42),
        sh = (1 - top) * 0.34;
      c.beginPath();
      c.moveTo(mx - wv, sy);
      c.quadraticCurveTo(mx + 1.5, sy - 1, mx + wv, sy);
      c.quadraticCurveTo(mx + wv + 1.5, sy + sh / 2, mx + wv, sy + sh);
      c.quadraticCurveTo(mx + 1.5, sy + sh + 1.6, mx - wv, sy + sh);
      c.quadraticCurveTo(mx - wv + 1.2, sy + sh / 2, mx - wv, sy);
      c.closePath();
      c.fillStyle = '#ececea';
      c.fill();
      c.save();
      c.clip();
      c.fillStyle = 'rgba(80,80,80,.35)';
      c.fillRect(mx + 1, sy - 2, wv + 2, sh + 4);
      c.restore();
      c.strokeStyle = INK;
      c.lineWidth = 0.55;
      c.stroke();
    }
    // fanion
    c.beginPath();
    c.moveTo(mx, top);
    c.lineTo(mx - 4, top + 1);
    c.lineTo(mx, top + 2);
    c.fillStyle = '#2a2a2a';
    c.fill();
  }
  // beaupré
  c.strokeStyle = INK;
  c.lineWidth = 0.7;
  c.beginPath();
  c.moveTo(15, -1);
  c.lineTo(23, -6);
  c.moveTo(23, -6);
  c.lineTo(8, -19);
  c.stroke();
  c.restore();
}

/** Navires décoratifs dans les grandes mers. */
export function drawShips(c, k: number) {
  for (const [x, y, dir] of shipSpots()) galleon(c, x, y, 1.15 * k, dir);
}

/* ---- grain de papier ---------------------------------------------- */

let grain: HTMLCanvasElement | null = null;

/** Grain de papier et lavis irrégulier, en multiplication sur toute la carte. */
export function paperGrain(c, Wu: number, Hu: number) {
  if (!grain) {
    grain = createMemoryCanvas();
    grain.width = grain.height = 192;
    const g = grain.getContext('2d');
    g.fillStyle = '#ffffff';
    g.fillRect(0, 0, 192, 192);
    for (let i = 0; i < 900; i++) {
      const v = 170 + Math.floor(randomAt(i, 1, 33) * 70);
      g.fillStyle = `rgba(${v},${v},${v},${0.25 + randomAt(i, 2, 33) * 0.4})`;
      g.beginPath();
      g.arc(randomAt(i, 3, 33) * 192, randomAt(i, 4, 33) * 192, 0.4 + randomAt(i, 5, 33) * 1.4, 0, Math.PI * 2);
      g.fill();
    }
  }
  c.save();
  c.globalCompositeOperation = 'multiply';
  c.globalAlpha = 0.35;
  c.fillStyle = c.createPattern(grain, 'repeat');
  c.fillRect(0, 0, Wu, Hu);
  c.restore();
}
