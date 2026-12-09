/**
 * layout.drawing
 * Papier, cadre, cartouche, échelle, légende et styles.
 */
import { activeMapStyle } from '../core/render-style.js';
import { ribbonTitle } from './brigandine-extras.drawing.js';
import { INK, TAU } from '../core/constants.js';
import { appState } from '../core/state.js';
import { randomAt } from '../core/utils/math.util.js';
import { assetDefinition } from './assets.js';
import { seedIconRandom } from './watercolor.js';
import { CITY_ASSET_CATEGORIES, WORLD_ASSET_CATEGORIES } from '../models/asset.model.js';
import { currentMapLayout } from '../models/layout.model.js';

export function paperNight(c, Wu, Hu) {
  if (currentMapLayout().paper !== 'nuit') return;
  c.save();
  c.globalCompositeOperation = 'multiply';
  c.fillStyle = 'rgba(60,78,128,.78)';
  c.fillRect(0, 0, Wu, Hu);
  c.restore();
}

export function paperOld(c, Wu, Hu) {
  const L = currentMapLayout();
  if (L.paper === 'clair') return;
  c.save();
  c.globalCompositeOperation = 'multiply';
  if (L.paper === 'vieux') {
    c.fillStyle = 'rgba(232,205,150,.55)';
    c.fillRect(0, 0, Wu, Hu);
    for (let k = 0; k < 9; k++) {
      const x = randomAt(k, 1, 17) * Wu,
        y = randomAt(k, 2, 17) * Hu,
        r = 40 + randomAt(k, 3, 17) * Math.min(Wu, Hu) * 0.12,
        g2 = c.createRadialGradient(x, y, r * 0.2, x, y, r);
      g2.addColorStop(0, 'rgba(165,120,60,.22)');
      g2.addColorStop(0.7, 'rgba(185,140,80,.1)');
      g2.addColorStop(1, 'rgba(200,160,100,0)');
      c.fillStyle = g2;
      c.fillRect(x - r, y - r, r * 2, r * 2);
    }
  }
  const v = c.createRadialGradient(
    Wu / 2,
    Hu / 2,
    Math.min(Wu, Hu) * 0.35,
    Wu / 2,
    Hu / 2,
    Math.hypot(Wu, Hu) * 0.6,
  );
  v.addColorStop(0, 'rgba(255,255,255,0)');
  v.addColorStop(1, L.paper === 'nuit' ? 'rgba(10,15,35,.6)' : 'rgba(120,85,40,.45)');
  c.fillStyle = v;
  c.fillRect(0, 0, Wu, Hu);
  c.restore();
}

export function drawLayout(c, Wu, Hu) {
  const L = currentMapLayout(),
    k = Math.max(1, Math.min(Wu, Hu) / 900),
    B = L.border === 'deco' ? Math.round(16 * k) : L.border === 'damier' ? Math.round(14 * k) : L.border === 'rouge' ? Math.round(18 * k) : 0,
    P = '#f3e7c8';
  if (L.border === 'deco') {
    c.save();
    c.fillStyle = '#e9d9b4';
    c.fillRect(0, 0, Wu, B);
    c.fillRect(0, Hu - B, Wu, B);
    c.fillRect(0, 0, B, Hu);
    c.fillRect(Wu - B, 0, B, Hu);
    const t = B * 0.32,
      seg = B * 1.6;
    c.fillStyle = INK;
    for (let x = B, i = 0; x < Wu - B; x += seg, i++)
      if (i % 2) {
        c.fillRect(x, B - t, Math.min(seg, Wu - B - x), t);
        c.fillRect(x, Hu - B, Math.min(seg, Wu - B - x), t);
      }
    for (let y = B, i = 0; y < Hu - B; y += seg, i++)
      if (i % 2) {
        c.fillRect(B - t, y, t, Math.min(seg, Hu - B - y));
        c.fillRect(Wu - B, y, t, Math.min(seg, Hu - B - y));
      }
    c.strokeStyle = INK;
    c.lineWidth = 2.4 * k;
    c.strokeRect(1.2, 1.2, Wu - 2.4, Hu - 2.4);
    c.lineWidth = 1 * k;
    c.strokeRect(B * 0.25, B * 0.25, Wu - B * 0.5, Hu - B * 0.5);
    c.strokeRect(B - t, B - t, Wu - 2 * (B - t), Hu - 2 * (B - t));
    c.strokeRect(B, B, Wu - 2 * B, Hu - 2 * B);
    for (const [x, y] of [
      [0, 0],
      [Wu - B, 0],
      [0, Hu - B],
      [Wu - B, Hu - B],
    ]) {
      c.fillStyle = '#e9d9b4';
      c.fillRect(x, y, B, B);
      c.strokeRect(x + B * 0.15, y + B * 0.15, B * 0.7, B * 0.7);
      c.fillStyle = '#9a2f28';
      c.beginPath();
      c.moveTo(x + B / 2, y + B * 0.22);
      c.lineTo(x + B * 0.6, y + B / 2);
      c.lineTo(x + B / 2, y + B * 0.78);
      c.lineTo(x + B * 0.4, y + B / 2);
      c.closePath();
      c.fill();
    }
    c.restore();
  } else if (L.border === 'rouge') {
    // bordure rouge sombre filetée d'or (cartes de campagne peintes)
    c.save();
    c.fillStyle = '#6e1f1c';
    c.fillRect(0, 0, Wu, B);
    c.fillRect(0, Hu - B, Wu, B);
    c.fillRect(0, 0, B, Hu);
    c.fillRect(Wu - B, 0, B, Hu);
    c.fillStyle = 'rgba(0,0,0,.25)';
    c.fillRect(0, B * 0.78, Wu, B * 0.22);
    c.strokeStyle = '#d6a84a';
    c.lineWidth = 1.6 * k;
    c.strokeRect(B * 0.3, B * 0.3, Wu - B * 0.6, Hu - B * 0.6);
    c.lineWidth = 2.2 * k;
    c.strokeRect(B, B, Wu - 2 * B, Hu - 2 * B);
    c.strokeStyle = '#3a0e0c';
    c.lineWidth = 1 * k;
    c.strokeRect(0.5, 0.5, Wu - 1, Hu - 1);
    c.restore();
  } else if (L.border === 'damier') {
    // cadre en damier noir et blanc
    c.save();
    c.fillStyle = '#ffffff';
    c.fillRect(0, 0, Wu, B);
    c.fillRect(0, Hu - B, Wu, B);
    c.fillRect(0, 0, B, Hu);
    c.fillRect(Wu - B, 0, B, Hu);
    c.fillStyle = '#111111';
    const nx = Math.max(4, Math.round(Wu / B)),
      sx = Wu / nx,
      ny = Math.max(4, Math.round(Hu / B)),
      sy = Hu / ny;
    for (let i = 0; i < nx; i++)
      if (i % 2) {
        c.fillRect(i * sx, 0, sx, B);
        c.fillRect(i * sx, Hu - B, sx, B);
      }
    for (let j = 0; j < ny; j++)
      if (j % 2) {
        c.fillRect(0, j * sy, B, sy);
        c.fillRect(Wu - B, j * sy, B, sy);
      }
    c.strokeStyle = '#111111';
    c.lineWidth = 1.6 * k;
    c.strokeRect(B, B, Wu - 2 * B, Hu - 2 * B);
    c.strokeRect(0.8, 0.8, Wu - 1.6, Hu - 1.6);
    c.restore();
  } else if (L.border === 'simple') {
    c.strokeStyle = INK;
    c.lineWidth = 2.4;
    c.strokeRect(0, 0, Wu, Hu);
    if (appState.currentMap.kind === 'world') {
      c.lineWidth = 0.8;
      c.strokeRect(5, 5, Wu - 10, Hu - 10);
    }
  }
  const m = B + 18 * k;
  if (L.cart && activeMapStyle.current.ribbon) ribbonTitle(c, L.title || appState.currentMap.name, L.sub, k, Wu, Hu, B);
  else if (L.cart) {
    const T = Math.round(24 * k),
      title = L.title || appState.currentMap.name,
      sub = L.sub;
    c.save();
    c.font = `600 ${T}px Cinzel, serif`;
    const tw = c.measureText(title).width * 1.1;
    c.font = `italic ${T * 0.55}px "IM Fell English", serif`;
    const sw2 = sub ? c.measureText(sub).width : 0;
    const w = Math.max(tw, sw2) + T * 2.6,
      h = T * (sub ? 2.4 : 1.8),
      x = m,
      y = m;
    c.fillStyle = 'rgba(30,20,10,.18)';
    c.fillRect(x + 4 * k, y + 4 * k, w, h);
    c.fillStyle = P;
    c.fillRect(x, y, w, h);
    c.strokeStyle = INK;
    c.lineWidth = 1.2 * k;
    c.strokeRect(x, y, w, h);
    c.lineWidth = 0.6 * k;
    c.strokeRect(x + 4 * k, y + 4 * k, w - 8 * k, h - 8 * k);
    for (const ex of [x, x + w]) {
      c.fillStyle = '#e2cfa2';
      c.beginPath();
      c.ellipse(ex, y + h / 2, T * 0.35, h / 2 + T * 0.12, 0, 0, TAU);
      c.fill();
      c.stroke();
      c.beginPath();
      c.ellipse(ex, y + h / 2, T * 0.14, h / 2 - T * 0.1, 0, 0, TAU);
      c.stroke();
    }
    c.fillStyle = INK;
    c.textAlign = 'center';
    c.textBaseline = 'middle';
    c.font = `600 ${T}px Cinzel, serif`;
    if ('letterSpacing' in c) c.letterSpacing = T * 0.1 + 'px';
    c.fillText(title, x + w / 2, y + (sub ? h * 0.38 : h / 2));
    if ('letterSpacing' in c) c.letterSpacing = '0px';
    if (sub) {
      c.font = `italic ${T * 0.55}px "IM Fell English", serif`;
      c.fillStyle = '#4a3a30';
      c.fillText(sub, x + w / 2, y + h * 0.74);
    }
    c.restore();
  }
  if (L.scale) {
    const per = Math.max(0.01, +L.per || 10),
      nice = [1, 2, 5, 10, 20, 25, 50, 100, 200, 250, 500, 1000, 2000, 5000, 10000];
    let N = nice[0];
    for (const n of nice) {
      N = n;
      if ((n / per) * 16 >= Wu * 0.12) break;
    }
    const len = (N / per) * 16,
      x = m + 6 * k,
      y = Hu - m - 10 * k,
      h = 5 * k;
    c.save();
    c.fillStyle = 'rgba(243,231,200,.85)';
    c.fillRect(x - 8 * k, y - 18 * k, len + 16 * k + 40 * k, 32 * k);
    for (let i = 0; i < 4; i++) {
      c.fillStyle = i % 2 ? P : INK;
      c.fillRect(x + (i * len) / 4, y, len / 4, h);
    }
    c.strokeStyle = INK;
    c.lineWidth = 0.8 * k;
    c.strokeRect(x, y, len, h);
    c.fillStyle = INK;
    c.font = `italic ${11 * k}px "IM Fell English", serif`;
    c.textAlign = 'center';
    c.textBaseline = 'bottom';
    c.fillText('0', x, y - 2 * k);
    c.fillText(String(N / 2), x + len / 2, y - 2 * k);
    c.textAlign = 'left';
    c.fillText(N + ' ' + L.unit, x + len - 4 * k, y - 2 * k);
    c.restore();
  }
  if (L.legend) {
    const cats = appState.currentMap.kind === 'world' ? WORLD_ASSET_CATEGORIES : CITY_ASSET_CATEGORIES,
      types = [];
    for (const [, ks] of cats)
      for (const t of ks) if (t !== 'rose' && appState.currentMap.objs.some((o) => o.t === t)) types.push(t);
    if (types.length) {
      const L2 = types.slice(0, 14),
        rh = 24 * k,
        w = 170 * k,
        h = rh * L2.length + 34 * k,
        x = Wu - m - w,
        y = m;
      c.save();
      c.fillStyle = 'rgba(30,20,10,.15)';
      c.fillRect(x + 4 * k, y + 4 * k, w, h);
      c.fillStyle = P;
      c.fillRect(x, y, w, h);
      c.strokeStyle = INK;
      c.lineWidth = 1 * k;
      c.strokeRect(x, y, w, h);
      c.fillStyle = INK;
      c.font = `600 ${13 * k}px Cinzel, serif`;
      c.textAlign = 'center';
      c.textBaseline = 'middle';
      c.fillText('Légende', x + w / 2, y + 15 * k);
      L2.forEach((t, i) => {
        const d = assetDefinition(t),
          cy = y + 34 * k + rh * i + rh / 2 - 4 * k,
          sc = Math.min(0.55, 10 / d.r) * k;
        c.save();
        c.translate(x + 20 * k, cy);
        c.scale(sc, sc);
        seedIconRandom({ v: 0.37 });
        d.d(c, { v: 0.37, s: 1 });
        c.restore();
        c.fillStyle = INK;
        c.textAlign = 'left';
        c.font = `italic ${12 * k}px "IM Fell English", serif`;
        c.fillText(d.n, x + 40 * k, cy);
      });
      c.restore();
    }
  }
}

export function stylePixels(cv2, styleName) {
  if (!styleName || styleName === 'aquarelle') return;
  if (styleName === 'mono') {
    // niveaux de gris (styles de carte en noir et blanc)
    const x = cv2.getContext('2d');
    for (let y0 = 0; y0 < cv2.height; y0 += 256) {
      const h = Math.min(256, cv2.height - y0),
        id = x.getImageData(0, y0, cv2.width, h),
        d = id.data;
      for (let i = 0; i < d.length; i += 4) d[i] = d[i + 1] = d[i + 2] = 0.3 * d[i] + 0.59 * d[i + 1] + 0.11 * d[i + 2];
      x.putImageData(id, 0, y0);
    }
    return;
  }
  const x = cv2.getContext('2d'),
    H = cv2.height,
    band = 256;
  for (let y0 = 0; y0 < H; y0 += band) {
    const h = Math.min(band, H - y0),
      id = x.getImageData(0, y0, cv2.width, h),
      d = id.data;
    for (let i = 0; i < d.length; i += 4) {
      let r = d[i],
        g2 = d[i + 1],
        b = d[i + 2];
      if (styleName === 'gravure') {
        let l = 0.3 * r + 0.59 * g2 + 0.11 * b;
        l = (l - 128) * 1.3 + 128 + 5;
        r = l * 1.06;
        g2 = l * 0.95;
        b = l * 0.78;
      } else {
        const l = 0.3 * r + 0.59 * g2 + 0.11 * b;
        r = l + (r - l) * 1.65;
        g2 = l + (g2 - l) * 1.65;
        b = l + (b - l) * 1.65;
        r = (r - 128) * 1.15 + 128;
        g2 = (g2 - 128) * 1.15 + 128;
        b = (b - 128) * 1.15 + 128;
      }
      d[i] = r < 0 ? 0 : r > 255 ? 255 : r;
      d[i + 1] = g2 < 0 ? 0 : g2 > 255 ? 255 : g2;
      d[i + 2] = b < 0 ? 0 : b > 255 ? 255 : b;
    }
    x.putImageData(id, 0, y0);
  }
}

export function fillHatching(c, Wu, Hu) {
  if (currentMapLayout().style !== 'gravure') return;
  if (!appState.hatchPattern) {
    const p = document.createElement('canvas');
    p.width = p.height = 10;
    const x = p.getContext('2d');
    x.strokeStyle = 'rgba(40,30,20,.55)';
    x.lineWidth = 0.8;
    x.beginPath();
    x.moveTo(0, 10);
    x.lineTo(10, 0);
    x.stroke();
    appState.hatchPattern = c.createPattern(p, 'repeat');
  }
  c.save();
  c.globalAlpha = 0.16;
  c.globalCompositeOperation = 'multiply';
  c.fillStyle = appState.hatchPattern;
  c.fillRect(0, 0, Wu, Hu);
  c.restore();
}
