/**
 * watercolor
 * Rendu aquarelle : lavis, bâtiments, tours, pics…
 */
import { activeMapStyle, celColor, inkColor, detailLineColor, paintColor } from '../core/render-style.js';
import { TAU } from '../core/constants.js';
import { appState } from '../core/state.js';
import { lightenOrDarken } from '../core/utils/color.util.js';
import { tuft } from './primitives.js';

export const iconRandom = () => {
  appState.iconRandomSeed = (appState.iconRandomSeed * 16807) % 2147483647;
  return appState.iconRandomSeed / 2147483647;
};

export const W_INK = 'rgba(72,48,32,.62)',
  W_WALL = '#efe0c4',
  W_SIDE = '#cdb895',
  W_STONE = '#d9cdb6',
  W_STONES = '#a89a82',
  W_ROCK = '#bfae92',
  W_ROCKS = '#86776a',
  W_WOOD = '#9a7050',
  W_DARK = '#3d2f26',
  W_GOLD = '#d9a441',
  W_RED = '#c0473a',
  W_SLATE = '#6d8299',
  W_TERRA = '#c46a4e',
  W_TUILE = '#b4513a',
  W_THATCH = '#cfa75e',
  W_GREEN = '#7fa66a';

export const seedIconRandom = (o) => {
  appState.iconRandomSeed = 1 + ((((o && o.v) || 0.37) * 1e6) | 0);
};

/** Encre des contours selon le mode d'icône. */
const OUTLINE = { ink: '#241a12', cel: '#1c1a2a' };

/**
 * Remplit une forme d'icône dans le style courant (voir IconMode).
 * Consomme toujours deux tirages aléatoires, pour que les variations
 * (positions, nombre d'éléments) restent identiques d'un style à l'autre.
 */
export function fillShapeInMapStyle(c, path, col, ink?) {
  const mode = activeMapStyle.current.icon;
  if (mode !== 'wash') {
    iconRandom();
    iconRandom();
    if (mode === 'ink') wcInk(c, path, col, ink);
    else shaded(c, path, mode === 'cel' ? celColor(col) : paintColor(col), mode, ink);
    return;
  }
  c.beginPath();
  path();
  c.globalAlpha = 0.9;
  c.fillStyle = col;
  c.fill();
  c.save();
  c.globalAlpha = 0.34;
  c.translate((iconRandom() - 0.5) * 1.2, (iconRandom() - 0.5) * 1.2);
  c.beginPath();
  path();
  c.fillStyle = lightenOrDarken(col, 0.3);
  c.fill();
  c.restore();
  c.globalAlpha = 0.42;
  c.strokeStyle = lightenOrDarken(col, -0.34);
  c.lineWidth = 1.1;
  c.lineJoin = 'round';
  c.beginPath();
  path();
  c.stroke();
  c.globalAlpha = 1;
  if (ink !== false) {
    c.strokeStyle = W_INK;
    c.lineWidth = 0.5;
    c.stroke();
  }
}

/** Encre sur parchemin : aplat clair, trait noir net. */
function wcInk(c, path, col, ink) {
  c.beginPath();
  path();
  c.globalAlpha = 1;
  c.fillStyle = inkColor(col);
  c.fill();
  c.strokeStyle = OUTLINE.ink;
  c.lineWidth = ink !== false ? 0.7 : 0.4;
  c.lineJoin = 'round';
  c.stroke();
}

/**
 * Modelé : bande claire en haut à gauche, bande d'ombre en bas à droite, puis contour.
 * `cel` : ombre franche et contour épais ; `paint` : modelé doux et contour fin.
 */
function shaded(c, path, col, mode, ink) {
  const cel = mode === 'cel',
    shift = (dx, dy) => {
      c.save();
      c.translate(dx, dy);
      c.beginPath();
      path();
      c.restore();
    };
  c.save();
  c.beginPath();
  path();
  c.globalAlpha = 1;
  c.fillStyle = lightenOrDarken(col, cel ? 0.22 : 0.18);
  c.fill();
  c.clip();
  // ombre : tout ce qui n'est pas recouvert par la forme décalée vers le haut-gauche
  shift(0.6, 0.7);
  c.clip();
  c.fillStyle = lightenOrDarken(col, cel ? -0.3 : -0.24);
  c.fillRect(-1e4, -1e4, 2e4, 2e4);
  shift(cel ? -0.9 : -1.1, cel ? -1 : -1.2);
  c.clip();
  c.fillStyle = col;
  c.fillRect(-1e4, -1e4, 2e4, 2e4);
  c.restore();
  c.beginPath();
  path();
  c.lineJoin = 'round';
  if (cel) {
    c.strokeStyle = OUTLINE.cel;
    c.lineWidth = ink !== false ? 0.95 : 0.5;
  } else {
    c.globalAlpha = 0.85;
    c.strokeStyle = lightenOrDarken(col, -0.5);
    c.lineWidth = ink !== false ? 0.55 : 0.35;
  }
  c.stroke();
  c.globalAlpha = 1;
}

export const rectPath = (c, x, y, w, h) => () => c.rect(x, y, w, h);

export const polyPath = (c, a) => () => {
  c.moveTo(a[0], a[1]);
  for (let i = 2; i < a.length; i += 2) c.lineTo(a[i], a[i + 1]);
  c.closePath();
};

export const circPath = (c, x, y, r) => () => {
  c.moveTo(x + r, y);
  c.arc(x, y, r, 0, TAU);
};

export const ellipsePath = (c, x, y, rx, ry) => () => {
  c.moveTo(x + rx, y);
  c.ellipse(x, y, rx, ry, 0, 0, TAU);
};

export function wline(c, col, lw, a, segs) {
  c.globalAlpha = activeMapStyle.current.icon === 'ink' ? Math.min(1, a * 1.3) : a;
  c.strokeStyle = detailLineColor(col);
  c.lineWidth = lw;
  c.beginPath();
  for (const s of segs) {
    c.moveTo(s[0], s[1]);
    c.lineTo(s[2], s[3]);
  }
  c.stroke();
  c.globalAlpha = 1;
}

export function wgnd(c, x, y, rx, ry) {
  c.globalAlpha = 0.22;
  c.fillStyle = '#6e5a3e';
  c.beginPath();
  c.ellipse(x, y, rx, ry, 0, 0, TAU);
  c.fill();
  c.globalAlpha = 0.3;
  c.fillStyle = '#8fb174';
  c.beginPath();
  c.ellipse(x - rx * 0.15, y - ry * 0.2, rx * 0.8, ry * 0.75, 0, 0, TAU);
  c.fill();
  c.globalAlpha = 1;
  for (let i = 0; i < 3; i++) {
    const tx = x + (iconRandom() - 0.5) * rx * 1.6,
      ty = y + (iconRandom() - 0.3) * ry;
    tuft(c, tx, ty, 'rgba(80,110,55,.7)');
  }
}

export function whouse(c, x, y, w, h, rh, roof) {
  const d = w * 0.45,
    k = 0.5,
    v = iconRandom();
  fillShapeInMapStyle(
    c,
    polyPath(c, [x + w / 2, y, x + w / 2 + d, y - d * k, x + w / 2 + d, y - d * k - h, x + w / 2, y - h]),
    W_SIDE,
  );
  fillShapeInMapStyle(c, rectPath(c, x - w / 2, y - h, w, h), W_WALL);
  if (v > 0.55)
    wline(c, '#7a5a40', 0.55, 0.75, [
      [x - w / 2, y - h * 0.5, x + w / 2, y - h * 0.5],
      [x - w / 2, y - h, x - w / 2 + w * 0.3, y - h * 0.5],
      [x + w / 2, y - h, x + w / 2 - w * 0.3, y - h * 0.5],
    ]);
  fillShapeInMapStyle(
    c,
    polyPath(c, [x, y - h - rh, x + d, y - h - rh - d * k, x + w / 2 + d, y - h - d * k, x + w / 2, y - h]),
    lightenOrDarken(roof, -0.1),
  );
  const tl = [];
  for (let t = 0.25; t < 1; t += 0.25)
    tl.push([x + (w / 2) * t, y - h - rh + rh * t, x + (w / 2) * t + d, y - h - rh + rh * t - d * k]);
  wline(c, lightenOrDarken(roof, -0.4), 0.4, 0.5, tl);
  fillShapeInMapStyle(c, polyPath(c, [x - w / 2 - 0.7, y - h, x, y - h - rh, x + w / 2 + 0.7, y - h]), roof);
  if (v < 0.6) {
    const cx = x + w * 0.28 + d * 0.45,
      cy = y - h - rh * 0.45 - d * 0.22;
    fillShapeInMapStyle(c, rectPath(c, cx - 1, cy - 3.6, 2.1, 3.8), '#9b8a78');
  }
  fillShapeInMapStyle(c, rectPath(c, x - w * 0.1, y - h * 0.52, w * 0.2, h * 0.52), '#6a4a34', false);
  c.fillStyle = 'rgba(60,75,90,.8)';
  c.fillRect(x - w * 0.36, y - h * 0.78, w * 0.15, w * 0.15);
  if (w > 7) c.fillRect(x + w * 0.22, y - h * 0.78, w * 0.15, w * 0.15);
  c.fillRect(x + w / 2 + d * 0.35, y - h * 0.72 - d * 0.2, 1.2, 1.5);
}

export function wtower(c, x, y, w, h, roof) {
  const r = w / 2;
  fillShapeInMapStyle(c, rectPath(c, x - r, y - h, w, h), W_STONE);
  c.globalAlpha = 0.22;
  c.fillStyle = '#5a4632';
  c.fillRect(x + r * 0.15, y - h, r * 0.85, h);
  c.globalAlpha = 1;
  const sl = [];
  for (let yy = y - h + 3; yy < y; yy += 3) sl.push([x - r, yy, x + r, yy]);
  wline(c, '#7d6c58', 0.35, 0.45, sl);
  c.fillStyle = W_DARK;
  c.fillRect(x - 0.55, y - h * 0.66, 1.1, h * 0.2);
  if (roof) {
    fillShapeInMapStyle(c, polyPath(c, [x - r - 1.2, y - h, x, y - h - w * 1.35, x + r + 1.2, y - h]), roof);
    c.globalAlpha = 0.25;
    c.fillStyle = '#2a1f18';
    c.beginPath();
    c.moveTo(x, y - h - w * 1.35);
    c.lineTo(x + r + 1.2, y - h);
    c.lineTo(x + r * 0.2, y - h);
    c.closePath();
    c.fill();
    c.globalAlpha = 1;
  } else {
    for (let k = 0; k < 4; k++) {
      const mx = x - r + k * (w / 3.5);
      fillShapeInMapStyle(c, rectPath(c, mx, y - h - 2.6, w / 6.2, 2.6), W_STONE);
    }
  }
}

export function wspire(c, x, y, w, h, roof) {
  wtower(c, x, y, w, h, null);
  const r = w / 2,
    t = y - h - w * 2.5;
  fillShapeInMapStyle(c, polyPath(c, [x - r - 0.6, y - h, x, t, x + r + 0.6, y - h]), roof);
  c.globalAlpha = 0.25;
  c.fillStyle = '#2a1f18';
  c.beginPath();
  c.moveTo(x, t);
  c.lineTo(x + r + 0.6, y - h);
  c.lineTo(x + r * 0.15, y - h);
  c.closePath();
  c.fill();
  c.globalAlpha = 1;
  wline(c, W_GOLD, 1, 1, [
    [x, t, x, t - 3.8],
    [x - 1.6, t - 2.5, x + 1.6, t - 2.5],
  ]);
  c.fillStyle = 'rgba(60,75,90,.8)';
  c.beginPath();
  c.arc(x, y - h * 0.7, 1.2, 0, TAU);
  c.fill();
}

export function wwall(c, hw, y, h, sag) {
  fillShapeInMapStyle(
    c,
    () => {
      c.moveTo(-hw, y - h);
      c.quadraticCurveTo(0, y - h + sag * 2, hw, y - h);
      c.lineTo(hw, y);
      c.quadraticCurveTo(0, y + sag * 2, -hw, y);
      c.closePath();
    },
    W_STONE,
  );
  c.globalAlpha = 0.4;
  c.strokeStyle = '#7d6c58';
  c.lineWidth = 0.4;
  c.beginPath();
  c.moveTo(-hw, y - h / 2);
  c.quadraticCurveTo(0, y - h / 2 + sag * 2, hw, y - h / 2);
  c.stroke();
  c.globalAlpha = 1;
  for (let t = 0.04; t < 0.97; t += 0.085) {
    const u = 1 - t,
      px = u * u * -hw + t * t * hw,
      py = u * u * (y - h) + 2 * u * t * (y - h + sag * 2) + t * t * (y - h);
    fillShapeInMapStyle(c, rectPath(c, px - 0.9, py - 2.2, 1.8, 2.2), W_STONE, false);
  }
}

export function wgate(c, x, y) {
  fillShapeInMapStyle(
    c,
    () => {
      c.moveTo(x - 2.6, y);
      c.lineTo(x - 2.6, y - 3.4);
      c.arc(x, y - 3.4, 2.6, Math.PI, 0);
      c.lineTo(x + 2.6, y);
      c.closePath();
    },
    W_DARK,
  );
  wline(c, '#9a7050', 0.5, 0.8, [
    [x - 1.3, y, x - 1.3, y - 4.5],
    [x + 1.3, y, x + 1.3, y - 4.5],
  ]);
}

export function wtree(c, x, y, R, col) {
  col = col || W_GREEN;
  c.strokeStyle = '#6b4e34';
  c.lineWidth = 1;
  c.beginPath();
  c.moveTo(x, y);
  c.lineTo(x, y - R);
  c.stroke();
  fillShapeInMapStyle(c, circPath(c, x - R * 0.45, y - R * 1.4, R * 0.7), lightenOrDarken(col, -0.08));
  fillShapeInMapStyle(c, circPath(c, x + R * 0.45, y - R * 1.45, R * 0.72), lightenOrDarken(col, -0.15));
  fillShapeInMapStyle(c, circPath(c, x, y - R * 1.9, R * 0.8), col);
  c.globalAlpha = 0.35;
  c.fillStyle = '#eaf3c8';
  c.beginPath();
  c.arc(x - R * 0.3, y - R * 2.15, R * 0.3, 0, TAU);
  c.fill();
  c.globalAlpha = 1;
}

export function wbanner(c, x, y, col) {
  wline(c, '#4a3a30', 0.8, 1, [[x, y + 4, x, y - 5]]);
  fillShapeInMapStyle(c, polyPath(c, [x, y - 5, x + 7.5, y - 3.6, x + 5.8, y - 2.4, x + 7.5, y - 1.2, x, y - 1.2]), col);
}

export function wstakes(c, hw, y, h) {
  for (let i = -hw; i <= hw; i += 2.2) {
    const yy = y + (1 - (i / hw) ** 2) * 2.2;
    fillShapeInMapStyle(
      c,
      polyPath(c, [i - 0.85, yy, i - 0.85, yy - h + 1, i, yy - h, i + 0.85, yy - h + 1, i + 0.85, yy]),
      W_WOOD,
      false,
    );
  }
  wline(c, '#5b4128', 0.5, 0.7, [[-hw, y - h * 0.45 + 1, hw, y - h * 0.45 + 1]]);
}

export function wfence(c, x1, y1, x2, y2) {
  const s = [[x1, y1 - 1.6, x2, y2 - 1.6]];
  for (let t = 0; t <= 1.001; t += 0.25) {
    const x = x1 + (x2 - x1) * t,
      y = y1 + (y2 - y1) * t;
    s.push([x, y, x, y - 2.8]);
  }
  wline(c, '#7a5535', 0.8, 0.9, s);
}

export function wpeak(c, x, b, hw, h, snow) {
  const px = x - hw * 0.08,
    py = b - h,
    rx = x + hw * 0.12;
  fillShapeInMapStyle(c, polyPath(c, [x - hw, b, px, py, x + hw, b]), W_ROCK, false);
  fillShapeInMapStyle(c, polyPath(c, [px, py, x + hw, b, rx, b]), W_ROCKS, false);
  const rl = [];
  for (const t of [0.35, 0.6, 0.82])
    rl.push([px + (x - hw - px) * t * 0.55, py + h * t * 0.55, px + (x - hw - px) * t, py + h * t]);
  for (const t of [0.45, 0.75])
    rl.push([px + (x + hw - px) * t * 0.5, py + h * t * 0.5, px + (x + hw - px) * t * 0.95, py + h * t]);
  wline(c, '#5e5042', 0.5, 0.55, rl);
  const ys = py + h * snow,
    xl = px + (x - hw - px) * snow,
    xr = px + (x + hw - px) * snow,
    xm = px + (rx - px) * snow,
    n = 6,
    cap = [px, py],
    L = [px, py, xl, ys];
  for (let i = 0; i <= n; i++) {
    const t = i / n,
      xx = xl + (xr - xl) * t,
      yy = ys + (i % 2 ? h * 0.07 : -h * 0.02);
    cap.push(xx, yy);
    if (i > 0 && xx < xm) L.push(xx, yy);
  }
  L.push(xm, ys + h * 0.04);
  fillShapeInMapStyle(c, polyPath(c, cap), '#c3d3e2', false);
  fillShapeInMapStyle(c, polyPath(c, L), '#ffffff', false);
  c.strokeStyle = W_INK;
  c.lineWidth = 0.8;
  c.lineJoin = 'round';
  c.beginPath();
  c.moveTo(x - hw, b);
  c.lineTo(px, py);
  c.lineTo(x + hw, b);
  c.stroke();
}

export function wwater(c, x, y, rx, ry) {
  c.globalAlpha = 0.4;
  c.fillStyle = '#7fb0c8';
  c.beginPath();
  c.ellipse(x, y, rx, ry, 0, 0, TAU);
  c.fill();
  c.globalAlpha = 0.7;
  c.strokeStyle = '#eef6fa';
  c.lineWidth = 0.7;
  c.beginPath();
  c.moveTo(x - rx * 0.6, y);
  c.quadraticCurveTo(x - rx * 0.3, y - 1.5, x, y);
  c.quadraticCurveTo(x + rx * 0.3, y + 1.5, x + rx * 0.6, y);
  c.stroke();
  c.globalAlpha = 1;
}

const W_ROOFS = [W_TUILE, W_TERRA, W_SLATE, W_THATCH, '#a5553f', '#7d8c9c', '#b98a52', '#94604a'];
export const W_TREES = ['#7fa66a', '#6f9a5a', '#8db06a', '#5f8c52', '#9ab46e'],
  W_BANNERS = [W_RED, W_GOLD, '#3d6c9c', '#4f7d4a', '#7b4a8a'];

export const randomRoof = () => W_ROOFS[(iconRandom() * W_ROOFS.length) | 0];

export function scatterPoints(n, rx, ry, cy, minD) {
  const out = [];
  let t = 0;
  while (out.length < n && t < 240) {
    t++;
    const a = iconRandom() * TAU,
      r = Math.sqrt(iconRandom()),
      x = Math.cos(a) * rx * r,
      y = cy + Math.sin(a) * ry * r;
    if (out.every((q) => Math.abs(q[0] - x) > minD || Math.abs(q[1] - y) > minD * 0.55)) out.push([x, y]);
  }
  return out;
}

export function drawSorted(it) {
  it.sort((a, b) => a[0] - b[0]);
  for (const x of it) x[1]();
}
