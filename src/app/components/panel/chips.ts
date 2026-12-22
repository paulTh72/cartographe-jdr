/**
 * chips
 * Aperçus des boutons du panneau (terrains, lieux, tracés, décors), dessinés dans le style de la carte.
 */
import { activeMapStyle, worldTerrainColor } from '../../core/render-style.js';
import { BLASON_T, drawBlason } from '../../drawing/blason.drawing.js';
import { LIGHTHOUSE_ASSETS } from '../../drawing/lighthouses/lighthouse-assets.js';
import { stylePixels } from '../../drawing/layout.drawing.js';
import { SEA_ASSETS } from '../../drawing/sea-assets.js';
import { CORAL_DECORATION, drawCoralLagoon } from '../../drawing/coral-cluster.js';
import { fitSettlementInBox } from '../../drawing/settlements/settlement-assets.js';
import { WAVE_ASSETS } from '../../drawing/sea-waves/wave-assets.js';
import { LAND_MONSTER_ASSETS } from '../../drawing/land-monsters/land-monster-assets.js';
import { currentMapLayout } from '../../models/layout.model.js';
import { MONSTER_ASSETS } from '../../drawing/sea-monsters/monster-assets.js';
import { SHIP_ASSETS } from '../../drawing/ship-assets.js';
import { SEA_PATHS } from '../../models/path.model.js';
import { appState } from '../../core/state.js';
import { assetDefinition } from '../../drawing/assets.js';
import { drawDeco } from '../../drawing/deco.drawing.js';
import { drawItemIcon } from '../../drawing/mirror.drawing.js';
import type { MapItem } from '../../models/map.model.js';
import type { QuayKind } from '../../models/quay.model.js';
import { drawPath } from '../../drawing/paths.drawing.js';
import { drawCityCell, drawFieldParcels, drawWorldCellDecor } from '../../drawing/terrain-decor.js';
import { drawWithSwatchLandmarks } from '../../drawing/biomes/biome-landmarks.js';
import { seedIconRandom } from '../../drawing/watercolor.js';
import { drawPaving } from '../../drawing/pavings/pavings.js';
import { CITY_TERRAINS, PAVING_LETTERS, WORLD_TERRAINS } from '../../models/terrain.model.js';

export const swatchPreviewCache: Record<string, any> = {};

/** Les aperçus dépendent du style et du mode d'icônes de la carte. */
const sk = () => activeMapStyle.current.id + (appState.currentMap && appState.currentMap.icons ? appState.currentMap.icons : '');

/** Noir et blanc : convertit l'aperçu en niveaux de gris. */
const mono = (c) => {
  if (activeMapStyle.current.mono) stylePixels(c, 'mono');
};

export function chipTerrain(kind, code) {
  const key = sk() + 't' + kind + code;
  if (swatchPreviewCache[key]) return swatchPreviewCache[key];
  const c = document.createElement('canvas');
  c.width = 128;
  c.height = 88;
  const x = c.getContext('2d');
  x.scale(2, 2);
  if (kind === 'world') {
    x.fillStyle = worldTerrainColor(code, WORLD_TERRAINS[code].c);
    x.fillRect(0, 0, 64, 44);
    drawWithSwatchLandmarks(() => {
      for (let y = 0; y < 3; y++) for (let X = 0; X < 4; X++) drawWorldCellDecor(x, code, X, y);
    });
  } else {
    x.translate(-640, -640);
    // Les champs se dessinent d'après les cases voisines de la carte : la vignette dessine ses propres parcelles.
    if (code === 'f') drawFieldParcels(x, 40, 40, 4, 3);
    else if (PAVING_LETTERS.includes(code))
      drawPaving(x, code, { left: 640, top: 640, right: 704, bottom: 684 }, [672, 662]);
    else for (let y = 0; y < 3; y++) for (let X = 0; X < 4; X++) drawCityCell(x, code, X + 40, y + 40);
  }
  mono(c);
  return (swatchPreviewCache[key] = c.toDataURL());
}

/** Aperçu d'un type de tracé ; `look` : la matière d'un quai, le modèle d'une rue, ou le style d'une muraille. */
export function chipPath(kind, t, look: { quayKind?: QuayKind; streetKind?: string; wallStyle?: string } = {}) {
  const key = sk() + 'p' + kind + t + (look.quayKind || look.streetKind || look.wallStyle || '');
  if (swatchPreviewCache[key]) return swatchPreviewCache[key];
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
        ...look,
      },
      'city',
    );
  }
  mono(c);
  return (swatchPreviewCache[key] = c.toDataURL());
}

/** Milieu de la vignette, en hauteur, et place qu'y prend le dessin d'un lieu habité. */
const CHIP_MIDDLE_Y = 44;
const SETTLEMENT_CHIP_HEIGHT = 80;

/** Vignette d'un élément à placer, dessinée dans le style de la carte ouverte. */
export function assetChipHtml(t) {
  const kd = appState.currentMap ? appState.currentMap.kind : 'world',
    landMonsterStyle = t in LAND_MONSTER_ASSETS ? currentMapLayout().landMonsterStyle : '',
    key = sk() + 'a' + kd + t + landMonsterStyle;
  if (swatchPreviewCache[key]) return swatchPreviewCache[key];
  return (swatchPreviewCache[key] = itemPreviewUrl(t, { v: 0.3, s: 1 }));
}

/** Image d'un élément de type `t` tel qu'il est réglé (`item`), dans le style de la carte ouverte ; sans mise en mémoire. */
export function itemPreviewUrl(t: string, item: Partial<MapItem>): string {
  const kd = appState.currentMap ? appState.currentMap.kind : 'world',
    d = assetDefinition(t, kd),
    c = document.createElement('canvas');
  c.width = 112;
  c.height = 88;
  const x = c.getContext('2d');
  const sea = t in SEA_ASSETS || t in WAVE_ASSETS || t in MONSTER_ASSETS || t in SHIP_ASSETS || t in LIGHTHOUSE_ASSETS || t === 'bouee';
  x.fillStyle = activeMapStyle.current.mono ? (sea ? '#f4f4f2' : '#a8a8a4') : kd === 'world' ? (sea ? '#a9c9d4' : '#e2d9bc') : '#b2c992';
  x.fillRect(0, 0, 112, 88);
  const isCoatOfArms = kd === 'world' && appState.currentMap?.icons === 'blason' && BLASON_T.has(t),
    radiusScale = Math.min(2.6, 70 / (d.r * 2.1)),
    // un lieu monte plus haut que son rayon : il est réduit et descendu pour tenir entier dans la vignette
    fit = kd === 'world' && !isCoatOfArms ? fitSettlementInBox(t, SETTLEMENT_CHIP_HEIGHT, radiusScale) : null,
    chipScale = fit?.scale ?? radiusScale;
  x.translate(56, fit ? CHIP_MIDDLE_Y + fit.centerOffset : 46);
  x.scale(chipScale, chipScale);
  seedIconRandom(item);
  // même rendu que sur la carte : blason ou icône illustrée
  if (isCoatOfArms) drawBlason(x, { t, v: item.v }, null);
  else drawItemIcon(x, item as MapItem, () => d.d(x, item));
  mono(c);
  return c.toDataURL();
}

export function chipDeco(t) {
  const key = sk() + 'd' + t;
  if (swatchPreviewCache[key]) return swatchPreviewCache[key];
  const c = document.createElement('canvas');
  c.width = 112;
  c.height = 88;
  const x = c.getContext('2d');
  x.fillStyle = t === 'dune' ? '#e7cc8e' : t === 'roseaux' ? '#98ac82' : t === CORAL_DECORATION ? '#a9c9d4' : '#b3cc84';
  x.fillRect(0, 0, 112, 88);
  x.scale(4, 4);
  const pts = [
    [7, 9],
    [16, 8],
    [11, 15],
    [20, 15],
    [5, 17],
  ];
  if (t === CORAL_DECORATION) drawCoralLagoon(x, pts.map(([px, py]): [number, number, number] => [px, py, 1]));
  pts.forEach((p, i) => drawDeco(x, [t, p[0], p[1], t === 'dune' ? 0.7 : 1, (i * 0.27) % 1]));
  mono(c);
  return (swatchPreviewCache[key] = c.toDataURL());
}
