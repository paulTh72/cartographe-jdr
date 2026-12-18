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
  const ink = activeMapStyle.current.icon === 'ink';
  // ombre portée douce
  c.globalAlpha = ink ? 0.12 : 0.16;
  c.fillStyle = '#4d3c28';
  c.beginPath();
  c.ellipse(x, y + ry * 0.12, rx, ry * 0.92, 0, 0, TAU);
  c.fill();
  // même nombre de tirages dans tous les styles
  const nj = [];
  for (let i = 0; i < 11; i++) nj.push(0.82 + iconRandom() * 0.32);
  const blob = (sx, sy, dx, dy, a = 1) => {
    c.beginPath();
    for (let i = 0; i <= 11; i++) {
      const q = i % 11,
        ang = (q / 11) * TAU,
        px = x + dx + Math.cos(ang) * sx * nj[q] * a,
        py = y + dy + Math.sin(ang) * sy * nj[q] * a;
      i ? c.lineTo(px, py) : c.moveTo(px, py);
    }
    c.closePath();
  };
  if (!ink) {
    // deux lavis de prairie irréguliers : vert frais, puis touche sèche
    c.globalAlpha = 0.28;
    c.fillStyle = '#93b477';
    blob(rx * 0.94, ry * 0.86, -rx * 0.03, -ry * 0.06);
    c.fill();
    c.globalAlpha = 0.18;
    c.fillStyle = '#d2c684';
    blob(rx * 0.62, ry * 0.58, rx * 0.24, ry * 0.12);
    c.fill();
    c.globalAlpha = 1;
  }
  const grass = ink ? 'rgba(36,26,18,.55)' : 'rgba(74,104,52,.78)';
  // toujours 3 touffes : même nombre de tirages dans tous les styles
  for (let i = 0; i < 3; i++) {
    const tx = x + (iconRandom() - 0.5) * rx * 1.55,
      ty = y + (iconRandom() - 0.35) * ry * 0.9;
    tuft(c, tx, ty, grass);
  }
}

/** Pierre de taille : assises en escalier et éclat clair sur le bord gauche. */
function stoneFace(c, x, y, w, h, rows = 3) {
  c.globalAlpha = 0.16;
  c.fillStyle = '#5a4632';
  c.fillRect(x + w * 0.62, y, w * 0.38, h);
  c.globalAlpha = 0.18;
  c.fillStyle = '#fff8e8';
  c.fillRect(x, y, Math.max(0.6, w * 0.15), h);
  c.globalAlpha = 1;
  const sl = [];
  for (let yy = y + h / (rows + 1); yy < y + h - 0.5; yy += h / (rows + 1)) sl.push([x + 0.35, yy, x + w - 0.35, yy]);
  wline(c, '#8a7862', 0.3, 0.42, sl);
}

export function whouse(c, x, y, w, h, rh, roof, flip = false) {
  const d0 = w * 0.44,
    k = 0.46,
    v = iconRandom(),
    cv = iconRandom(),
    s = flip ? -1 : 1,
    d = d0 * s;
  // ombre au sol
  c.globalAlpha = 0.16;
  c.fillStyle = '#3d2f26';
  c.beginPath();
  c.ellipse(x + d * 0.35, y + 0.55, w * 0.62, Math.max(1.2, w * 0.17), 0, 0, TAU);
  c.fill();
  c.globalAlpha = 1;
  // pignon côté ombre
  fillShapeInMapStyle(
    c,
    polyPath(c, [x + s * (w / 2), y, x + s * (w / 2 + d0), y - d0 * k, x + s * (w / 2 + d0), y - d0 * k - h, x + s * (w / 2), y - h]),
    W_SIDE,
  );
  c.globalAlpha = 0.1;
  c.fillStyle = '#4a3a30';
  c.beginPath();
  c.moveTo(x + s * (w / 2 + d0 * 0.4), y - d0 * k * 0.4);
  c.lineTo(x + s * (w / 2 + d0), y - d0 * k);
  c.lineTo(x + s * (w / 2 + d0), y - d0 * k - h);
  c.lineTo(x + s * (w / 2 + d0 * 0.4), y - d0 * k * 0.4 - h);
  c.closePath();
  c.fill();
  c.globalAlpha = 1;
  // fenêtre du côté
  const sw = Math.max(0.85, w * 0.1),
    shh = Math.max(1.25, h * 0.2);
  fillShapeInMapStyle(c, rectPath(c, x + s * (w / 2 + d0 * 0.52) - sw / 2, y - d0 * k * 0.55 - h * 0.72, sw, shh), v > 0.56 ? '#e9c46b' : '#445a6e', false);
  // mur de façade
  fillShapeInMapStyle(c, rectPath(c, x - w / 2, y - h, w, h), W_WALL);
  c.globalAlpha = 0.11;
  c.fillStyle = '#6b543c';
  c.fillRect(x - w / 2, y - h * 0.18, w, h * 0.18);
  c.globalAlpha = 1;
  // colombages
  if (w >= 6.4 && v > 0.34) {
    const beam = '#8a6342';
    wline(c, beam, 0.45, 0.7, [
      [x - w / 2 + w * 0.13, y - h, x - w / 2 + w * 0.13, y],
      [x + w / 2 - w * 0.13, y - h, x + w / 2 - w * 0.13, y],
      [x - w / 2, y - h * 0.58, x + w / 2, y - h * 0.58],
    ]);
    if (v > 0.66)
      wline(c, beam, 0.4, 0.5, [
        [x - w / 2 + w * 0.13, y - h * 0.58, x + w * 0.03, y - h],
        [x + w / 2 - w * 0.13, y - h * 0.58, x - w * 0.03, y - h],
      ]);
  }
  // porte cintrée
  const dw = Math.max(1.5, w * 0.2),
    dh = Math.max(2.6, h * 0.46),
    doorX = x - s * w * 0.06;
  fillShapeInMapStyle(
    c,
    () => {
      c.moveTo(doorX - dw / 2, y);
      c.lineTo(doorX - dw / 2, y - dh + dw * 0.45);
      c.quadraticCurveTo(doorX - dw / 2, y - dh, doorX, y - dh);
      c.quadraticCurveTo(doorX + dw / 2, y - dh, doorX + dw / 2, y - dh + dw * 0.45);
      c.lineTo(doorX + dw / 2, y);
      c.closePath();
    },
    '#5d3d28',
    false,
  );
  // fenêtres, parfois éclairées
  const wcol = v > 0.56 ? '#e9c46b' : '#445a6e',
    ww = Math.max(1.05, w * 0.13),
    wh = Math.max(1.45, h * 0.26),
    wy = y - h * 0.78;
  fillShapeInMapStyle(c, rectPath(c, x - w * 0.37, wy, ww, wh), wcol, false);
  if (w >= 6.3) fillShapeInMapStyle(c, rectPath(c, x + w * 0.23, wy, ww, wh), wcol, false);
  // pan de toit côté ombre
  fillShapeInMapStyle(
    c,
    polyPath(c, [x, y - h - rh, x + s * d0, y - h - rh - d0 * k, x + s * (w / 2 + d0), y - h - d0 * k, x + s * (w / 2), y - h]),
    lightenOrDarken(roof, -0.16),
  );
  const rl = [];
  for (let t = 0.3; t < 0.95; t += 0.3)
    rl.push([x + s * (w / 2) * t, y - h - rh + rh * t, x + s * (w / 2) * t + s * d0, y - h - rh + rh * t - d0 * k]);
  wline(c, lightenOrDarken(roof, -0.42), 0.35, 0.42, rl);
  // pignon / toit de façade
  fillShapeInMapStyle(c, polyPath(c, [x - w / 2 - 0.9, y - h + 0.1, x, y - h - rh, x + w / 2 + 0.9, y - h + 0.1]), roof);
  wline(c, lightenOrDarken(roof, 0.3), 0.4, 0.5, [[x - w * 0.03, y - h - rh + rh * 0.15, x + s * d0 * 0.65, y - h - rh - d0 * k * 0.6 + rh * 0.12]]);
  wline(c, lightenOrDarken(roof, -0.42), 0.45, 0.5, [[x - w / 2 - 0.6, y - h + 0.2, x + w / 2 + 0.6, y - h + 0.2]]);
  // cheminée fine sur le pan de toit, seulement sur certaines maisons
  if (w >= 6.2 && cv > 0.36) {
    const dx = s * w * (0.17 + (cv - 0.36) * 0.16),
      yRoof = y - h + 0.1 - rh * (1 - Math.abs(dx) / (w / 2 + 0.9)),
      cw = Math.max(1.25, w * 0.175),
      ch = Math.max(2.05, w * 0.3),
      top = yRoof - ch,
      cx = x + dx,
      body = cv > 0.62 ? '#b5674f' : '#d6c3a4';
    // fût de la cheminée, pied enfoncé dans le toit
    fillShapeInMapStyle(c, rectPath(c, cx - cw / 2, top, cw, ch + 0.55), body, false);
    c.globalAlpha = 0.22;
    c.fillStyle = '#fff6e4';
    c.fillRect(cx - cw / 2, top + 0.25, Math.max(0.4, cw * 0.24), ch - 0.05);
    c.globalAlpha = 1;
    // chapeau débordant et bouche sombre
    fillShapeInMapStyle(c, rectPath(c, cx - cw / 2 - 0.25, top - 0.42, cw + 0.5, 0.62), lightenOrDarken(body, -0.2), false);
    c.fillStyle = 'rgba(48,33,24,.5)';
    c.fillRect(cx - cw * 0.26, top - 0.3, cw * 0.52, 0.24);
  }
}

/** Corps de tour (sans toit ni créneaux) : assises, plinthe, meurtrières. */
function towerBody(c, x, y, w, h) {
  const r = w / 2;
  c.globalAlpha = 0.16;
  c.fillStyle = '#3d2f26';
  c.beginPath();
  c.ellipse(x + r * 0.15, y + 0.5, w * 0.62, Math.max(1.2, w * 0.18), 0, 0, TAU);
  c.fill();
  c.globalAlpha = 1;
  fillShapeInMapStyle(c, rectPath(c, x - r, y - h, w, h), W_STONE);
  stoneFace(c, x - r, y - h, w, h, Math.max(2, Math.round(h / 4)));
  // ouvertures : archères et petite fenêtre cintrée
  c.fillStyle = W_DARK;
  c.fillRect(x - 0.55, y - h * 0.66, 1.1, h * 0.2);
  if (w > 4.5) c.fillRect(x - 0.5, y - h * 0.36, 1, h * 0.14);
  fillShapeInMapStyle(c, rectPath(c, x - r - 0.35, y - 1.15, w + 0.7, 1.15), lightenOrDarken(W_STONE, -0.14), false);
}

export function wtower(c, x, y, w, h, roof) {
  const r = w / 2;
  towerBody(c, x, y, w, h);
  fillShapeInMapStyle(c, rectPath(c, x - r - 0.55, y - h - 0.15, w + 1.1, 1.35), lightenOrDarken(W_STONE, 0.08), false);
  if (roof) {
    const apex = y - h - Math.max(w * 1.45, 5.2);
    fillShapeInMapStyle(c, polyPath(c, [x - r - 1.4, y - h, x, apex, x + r + 1.4, y - h]), roof);
    c.globalAlpha = 0.24;
    c.fillStyle = '#2a1f18';
    c.beginPath();
    c.moveTo(x, apex);
    c.lineTo(x + r + 1.4, y - h);
    c.lineTo(x + r * 0.18, y - h);
    c.closePath();
    c.fill();
    c.globalAlpha = 1;
    wline(c, lightenOrDarken(roof, 0.3), 0.45, 0.55, [[x, apex + 0.8, x - r * 0.55, y - h - 0.35]]);
    wline(c, W_GOLD, 0.7, 0.95, [[x, apex, x, apex - 2]]);
    fillShapeInMapStyle(c, circPath(c, x, apex - 2.2, 0.62), W_GOLD, false);
  } else {
    const n = Math.max(2, Math.round(w / 2.2)),
      tot = w + 1.3,
      step = tot / n,
      mw = step * 0.58;
    fillShapeInMapStyle(c, () => {
      for (let k = 0; k < n; k++) c.rect(x - r - 0.65 + k * step + (step - mw) / 2, y - h - 2.45, mw, 2.3);
    }, W_STONE);
  }
}

export function wspire(c, x, y, w, h, roof, sh?) {
  const r = w / 2,
    apex = y - h - (sh ?? w * 2.5);
  towerBody(c, x, y, w, h);
  // clocher : baie en plein cintre sous la flèche
  fillShapeInMapStyle(
    c,
    () => {
      const bw = Math.min(w * 0.3, 1.7),
        bh = Math.min(h * 0.24, 2.6),
        by = y - h + bh + 0.6;
      c.moveTo(x - bw / 2, by);
      c.lineTo(x - bw / 2, by - bh + bw / 2);
      c.arc(x, by - bh + bw / 2, bw / 2, Math.PI, 0);
      c.lineTo(x + bw / 2, by);
      c.closePath();
    },
    '#4b4038',
    false,
  );
  fillShapeInMapStyle(c, rectPath(c, x - r - 0.55, y - h - 0.15, w + 1.1, 1.3), lightenOrDarken(W_STONE, 0.06), false);
  fillShapeInMapStyle(c, polyPath(c, [x - r - 0.85, y - h, x, apex, x + r + 0.85, y - h]), roof);
  c.globalAlpha = 0.26;
  c.fillStyle = '#2a1f18';
  c.beginPath();
  c.moveTo(x, apex);
  c.lineTo(x + r + 0.85, y - h);
  c.lineTo(x + r * 0.15, y - h);
  c.closePath();
  c.fill();
  c.globalAlpha = 1;
  wline(c, lightenOrDarken(roof, 0.3), 0.45, 0.5, [[x, apex + 0.8, x - r * 0.5, y - h - 0.3]]);
  wline(c, W_GOLD, 0.9, 1, [
    [x, apex, x, apex - 3.4],
    [x - 1.35, apex - 2.1, x + 1.35, apex - 2.1],
  ]);
}

export function wwall(c, hw, y, h, sag) {
  const topAt = (t) => y - h + 4 * sag * t * (1 - t),
    botAt = (t) => y + 4 * sag * t * (1 - t),
    N = 16,
    xAt = (t) => -hw + 2 * hw * t;
  const wallPath = () => {
    c.moveTo(xAt(0), topAt(0));
    for (let i = 1; i <= N; i++) c.lineTo(xAt(i / N), topAt(i / N));
    c.lineTo(xAt(1), botAt(1));
    for (let i = N - 1; i >= 0; i--) c.lineTo(xAt(i / N), botAt(i / N));
    c.closePath();
  };
  fillShapeInMapStyle(c, wallPath, W_STONE);
  // bande d'ombre sur le pied du rempart
  c.save();
  c.beginPath();
  wallPath();
  c.clip();
  c.globalAlpha = 0.16;
  c.fillStyle = '#4b3a2e';
  c.beginPath();
  c.moveTo(xAt(0), botAt(0) - h * 0.42);
  for (let i = 1; i <= N; i++) c.lineTo(xAt(i / N), botAt(i / N) - h * 0.42);
  for (let i = N; i >= 0; i--) c.lineTo(xAt(i / N), botAt(i / N));
  c.closePath();
  c.fill();
  c.restore();
  c.globalAlpha = 1;
  // assises courbes
  const segs = [];
  for (const f of [0.38, 0.72]) {
    for (let i = 0; i < N; i++) {
      const t0 = i / N,
        t1 = (i + 1) / N;
      segs.push([xAt(t0), topAt(t0) + h * f, xAt(t1), topAt(t1) + h * f]);
    }
  }
  wline(c, '#8a7862', 0.32, 0.42, segs);
  // créneaux
  const n = Math.max(5, Math.round(hw / 2.1)),
    step = (2 * hw) / n,
    mw = step * 0.58;
  fillShapeInMapStyle(c, () => {
    for (let k = 0; k < n; k++) {
      const t = (k + 0.5) / n,
        px = xAt(t),
        py = topAt(t);
      c.rect(px - mw / 2, py - 2.35, mw, 2.6);
    }
  }, lightenOrDarken(W_STONE, 0.04));
  // meurtrières
  c.fillStyle = W_DARK;
  for (const t of [0.22, 0.5, 0.78]) {
    const px = xAt(t),
      py = topAt(t) + h * 0.55;
    c.fillRect(px - 0.45, py, 0.9, 2.1);
  }
}

export function wgate(c, x, y) {
  const w = 7.2,
    h = 5.3;
  // ombre
  c.globalAlpha = 0.16;
  c.fillStyle = '#3d2f26';
  c.beginPath();
  c.ellipse(x, y + 0.4, w * 0.55, 1.5, 0, 0, TAU);
  c.fill();
  c.globalAlpha = 1;
  // corps du châtelet
  fillShapeInMapStyle(c, rectPath(c, x - w / 2, y - h, w, h), W_STONE);
  c.globalAlpha = 0.16;
  c.fillStyle = '#5a4632';
  c.fillRect(x + w * 0.12, y - h, w * 0.38, h);
  c.globalAlpha = 1;
  // bandeau et créneaux
  fillShapeInMapStyle(c, rectPath(c, x - w / 2 - 0.45, y - h - 0.25, w + 0.9, 1.15), lightenOrDarken(W_STONE, 0.07), false);
  fillShapeInMapStyle(c, () => {
    for (let k = 0; k < 3; k++) c.rect(x - w / 2 + 0.35 + k * (w / 3), y - h - 2.25, w / 5.4, 2.05);
  }, W_STONE);
  // arche
  const aw = 3.5,
    ah = 3.9;
  fillShapeInMapStyle(
    c,
    () => {
      c.moveTo(x - aw / 2, y);
      c.lineTo(x - aw / 2, y - ah + aw / 2);
      c.arc(x, y - ah + aw / 2, aw / 2, Math.PI, 0);
      c.lineTo(x + aw / 2, y);
      c.closePath();
    },
    '#3a2b22',
    false,
  );
  // herse / battants
  wline(c, '#8a6a4a', 0.45, 0.7, [
    [x - 1.05, y, x - 1.05, y - 3.25],
    [x + 1.05, y, x + 1.05, y - 3.25],
    [x - 1.65, y - 1.25, x + 1.65, y - 1.25],
    [x - 1.65, y - 2.35, x + 1.65, y - 2.35],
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
  wline(c, '#4a3a30', 0.85, 1, [[x, y + 4, x, y - 5.2]]);
  fillShapeInMapStyle(c, polyPath(c, [x, y - 5.2, x + 3.3, y - 4.9, x + 7.3, y - 4.1, x + 5.9, y - 2.9, x + 7.5, y - 1.6, x + 3.2, y - 1.75, x, y - 1.3]), col);
  wline(c, lightenOrDarken(col, -0.38), 0.35, 0.55, [[x + 0.5, y - 3.1, x + 6.1, y - 3.0]]);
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

export const W_ROOFS = [W_TUILE, W_TERRA, W_SLATE, W_THATCH, '#a5553f', '#7d8c9c', '#b98a52', '#94604a'],
  W_TREES = ['#7fa66a', '#6f9a5a', '#8db06a', '#5f8c52', '#9ab46e'],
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
