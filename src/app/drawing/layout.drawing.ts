/**
 * layout.drawing
 * Papier, cadre, cartouche, échelle, légende et styles.
 */
import { INK } from '../core/constants.js';
import { appState } from '../core/state.js';
import { randomAt } from '../core/utils/math.util.js';
import { currentMapLayout, legendIsShown } from '../models/layout.model.js';
import { drawMapLegend } from './legend/legend.drawing.js';
import { drawScaleBar } from './cartouche/scale-bar.js';
import { drawTitleCartouche } from './cartouche/title-cartouche.js';
import { drawMapFrame, mapFrameWidth } from './map-frames/map-frame.js';
import { createMemoryCanvas } from '../core/utils/canvas.util.js';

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
  const v = c.createRadialGradient(Wu / 2, Hu / 2, Math.min(Wu, Hu) * 0.35, Wu / 2, Hu / 2, Math.hypot(Wu, Hu) * 0.6);
  v.addColorStop(0, 'rgba(255,255,255,0)');
  v.addColorStop(1, L.paper === 'nuit' ? 'rgba(10,15,35,.6)' : 'rgba(120,85,40,.45)');
  c.fillStyle = v;
  c.fillRect(0, 0, Wu, Hu);
  c.restore();
}

/**
 * Mesures communes de la mise en page d'une carte de `Wu` × `Hu` unités : agrandissement des éléments
 * (cartouche, échelle, légende), épaisseur du cadre, et marge entre le bord et ces éléments.
 */
export function layoutMetrics(Wu: number, Hu: number) {
  const L = currentMapLayout(),
    k = Math.max(1, Math.min(Wu, Hu) / 900),
    B =
      mapFrameWidth(L.border, k) ??
      (L.border === 'deco'
        ? Math.round(16 * k)
        : L.border === 'damier'
          ? Math.round(14 * k)
          : L.border === 'rouge'
            ? Math.round(18 * k)
            : 0);
  return { scale: k, border: B, margin: B + 18 * k };
}

export function drawLayout(c, Wu, Hu) {
  const L = currentMapLayout(),
    { scale: k, border: B, margin: m } = layoutMetrics(Wu, Hu);
  // les cadres dessinés ont leurs propres noms : aucun des cadres ci-dessous ne s'y ajoute
  drawMapFrame(c, L.border, Wu, Hu, k);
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
  const placement = {
    width: Wu,
    height: Hu,
    scale: k,
    margin: m,
    border: B,
    legendShown: legendIsShown(),
    scaleShown: !!L.scale,
  };
  if (L.cart) drawTitleCartouche(c, L.title || appState.currentMap.name, L.sub, placement);
  if (L.scale) drawScaleBar(c, Math.max(0.01, +L.per || 10), L.unit, placement);
  if (legendIsShown()) drawMapLegend(c, Wu, Hu, k, m);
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
    const p = createMemoryCanvas();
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
