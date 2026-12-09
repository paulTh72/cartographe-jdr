/**
 * chips
 * Aperçus des boutons du panneau (terrains, lieux, tracés, décors), dessinés dans le style de la carte.
 */
import { renderStyle, worldCol } from '../../core/render-style.js';
import { BLASON_T, drawBlason } from '../../drawing/blason.drawing.js';
import { stylePixels } from '../../drawing/layout.drawing.js';
import { SETTLE } from '../../models/asset.model.js';
import { townDot, townStar } from '../../services/scene.service.js';
import { SEA_ASSETS } from '../../drawing/sea-assets.js';
import { SEA_PATHS } from '../../models/path.model.js';
import { state } from '../../core/state.js';
import { assetDef } from '../../drawing/assets.js';
import { drawDeco } from '../../drawing/deco.drawing.js';
import { drawPath } from '../../drawing/paths.drawing.js';
import { drawCityCell, wDecor } from '../../drawing/terrain-decor.js';
import { seedFrom } from '../../drawing/watercolor.js';
import { CITY_TERRAINS, WORLD_TERRAINS } from '../../models/terrain.model.js';

export const previewCache: Record<string, any> = {};

/** Les aperçus dépendent du style et du mode d'icônes de la carte. */
const sk = () => renderStyle.current.id + (state.map && state.map.icons ? state.map.icons : '');

/** Noir et blanc : convertit l'aperçu en niveaux de gris. */
const mono = (c) => {
  if (renderStyle.current.mono) stylePixels(c, 'mono');
};

export function chipTerrain(kind, code) {
  const key = sk() + 't' + kind + code;
  if (previewCache[key]) return previewCache[key];
  const c = document.createElement('canvas');
  c.width = 128;
  c.height = 88;
  const x = c.getContext('2d');
  x.scale(2, 2);
  if (kind === 'world') {
    x.fillStyle = worldCol(code, WORLD_TERRAINS[code].c);
    x.fillRect(0, 0, 64, 44);
    for (let y = 0; y < 3; y++) for (let X = 0; X < 4; X++) wDecor(x, code, X, y);
  } else {
    x.translate(-640, -640);
    for (let y = 0; y < 3; y++) for (let X = 0; X < 4; X++) drawCityCell(x, code, X + 40, y + 40);
  }
  mono(c);
  return (previewCache[key] = c.toDataURL());
}

export function chipPath(kind, t) {
  const key = sk() + 'p' + kind + t;
  if (previewCache[key]) return previewCache[key];
  const c = document.createElement('canvas');
  c.width = 128;
  c.height = 88;
  const x = c.getContext('2d');
  if (kind === 'world') {
    x.fillStyle = SEA_PATHS.includes(t) ? '#7fa9bd' : '#d9d3b4';
    x.fillRect(0, 0, 128, 88);
    x.scale(2, 2);
    drawPath(
      x,
      {
        t,
        pts: [
          [6, 36],
          [20, 14],
          [38, 30],
          [58, 8],
        ],
        w: 1.4,
      },
      'world',
    );
  } else {
    x.fillStyle = CITY_TERRAINS.g.c;
    x.fillRect(0, 0, 128, 88);
    x.scale(1.1, 1.1);
    drawPath(
      x,
      {
        t,
        pts: [
          [10, 72],
          [42, 22],
          [76, 58],
          [108, 14],
        ],
        w: t === 'riviere' ? 0.6 : 1,
      },
      'city',
    );
  }
  mono(c);
  return (previewCache[key] = c.toDataURL());
}

export function chipAsset(t) {
  const kd = state.map ? state.map.kind : 'world',
    key = sk() + 'a' + kd + t;
  if (previewCache[key]) return previewCache[key];
  const d = assetDef(t, kd),
    c = document.createElement('canvas');
  c.width = 112;
  c.height = 88;
  const x = c.getContext('2d');
  const sea = t in SEA_ASSETS || t === 'navire' || t === 'bouee';
  x.fillStyle = renderStyle.current.mono ? (sea ? '#f4f4f2' : '#a8a8a4') : kd === 'world' ? (sea ? '#a9c9d4' : '#e2d9bc') : '#b2c992';
  x.fillRect(0, 0, 112, 88);
  const s = Math.min(2.6, 70 / (d.r * 2.1));
  x.translate(56, 46);
  x.scale(s, s);
  seedFrom({ v: 0.3 });
  // même rendu que sur la carte : étoile (Brigandine), blason ou icône illustrée
  if (kd === 'world' && state.map && state.map.icons === 'blason' && BLASON_T.has(t)) drawBlason(x, { t, v: 0.3 }, null);
  else if (kd === 'world' && (renderStyle.current.stars || renderStyle.current.dots) && SETTLE.includes(t)) {
    x.scale(renderStyle.current.dots ? 2.4 : 1.6, renderStyle.current.dots ? 2.4 : 1.6);
    if (renderStyle.current.stars) townStar(x, t);
    else townDot(x, t);
  } else d.d(x, { v: 0.3, s: 1 });
  mono(c);
  return (previewCache[key] = c.toDataURL());
}

export function chipDeco(t) {
  const key = sk() + 'd' + t;
  if (previewCache[key]) return previewCache[key];
  const c = document.createElement('canvas');
  c.width = 112;
  c.height = 88;
  const x = c.getContext('2d');
  x.fillStyle = t === 'dune' ? '#e7cc8e' : t === 'roseaux' ? '#98ac82' : '#b3cc84';
  x.fillRect(0, 0, 112, 88);
  x.scale(4, 4);
  const pts = [
    [7, 9],
    [16, 8],
    [11, 15],
    [20, 15],
    [5, 17],
  ];
  pts.forEach((p, i) => drawDeco(x, [t, p[0], p[1], t === 'dune' ? 0.7 : 1, (i * 0.27) % 1]));
  mono(c);
  return (previewCache[key] = c.toDataURL());
}
