/**
 * brigandine-extras.drawing
 * Finitions du style Brigandine : bandeau de titre en ruban avec rose des vents, grain de papier.
 */
import { appState } from '../core/state.js';
import type { Lettering } from '../models/lettering.model.js';
import { randomAt } from '../core/utils/math.util.js';
import { isWater } from '../models/terrain.model.js';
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
