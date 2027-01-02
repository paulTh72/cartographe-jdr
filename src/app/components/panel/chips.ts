/**
 * chips
 * Aperçus des boutons du panneau (terrains, lieux, tracés, décors), dessinés dans le style de la carte.
 */
import { activeMapStyle, worldTerrainColor } from '../../core/render-style.js';
import { drawCoatOfArms } from '../../drawing/heraldry/coat-of-arms.js';
import { hasCoatOfArms } from '../../drawing/heraldry/signs/place-signs.js';
import { LIGHTHOUSE_ASSETS } from '../../drawing/lighthouses/lighthouse-assets.js';
import { filterStylePixels, isOnWhitePaper } from '../../drawing/style-filter.js';
import { isSeaPeril } from '../../models/sea-peril.model.js';
import { isOpenSea } from '../../models/open-sea.model.js';
import { isReef } from '../../models/reef.model.js';
import { isSeamark } from '../../models/seamark.model.js';
import { SEA_ASSETS } from '../../drawing/sea-assets.js';
import { CORAL_DECORATION, drawCoralLagoon } from '../../drawing/coral-cluster.js';
import { fitTallIconInBox } from '../../drawing/settlements/settlement-assets.js';
import { WAVE_ASSETS } from '../../drawing/sea-waves/wave-assets.js';
import { LAND_MONSTER_ASSETS } from '../../drawing/land-monsters/land-monster-assets.js';
import { currentMapLayout } from '../../models/layout.model.js';
import { MONSTER_ASSETS } from '../../drawing/sea-monsters/monster-assets.js';
import { SHIP_ASSETS } from '../../drawing/ship-assets.js';
import { SEA_PATHS } from '../../models/path.model.js';
import { appState } from '../../core/state.js';
import { assetDefinition } from '../../drawing/assets.js';
import { decorationReach, drawDeco } from '../../drawing/deco.drawing.js';
import type { DecorationType } from '../../models/deco.model.js';
import { drawItemIcon } from '../../drawing/mirror.drawing.js';
import type { MapItem } from '../../models/map.model.js';
import type { QuayKind } from '../../models/quay.model.js';
import { drawPath } from '../../drawing/paths.drawing.js';
import { drawGardenSwatch } from '../../drawing/city-gardens/city-gardens.js';
import { drawCityCell, drawFieldParcels, drawWorldCellDecor } from '../../drawing/terrain-decor.js';
import { drawWithSwatchLandmarks } from '../../drawing/biomes/biome-landmarks.js';
import { drawWorldFields } from '../../drawing/world-fields/field-drawing.js';
import { seedIconRandom } from '../../drawing/watercolor.js';
import { drawPaving } from '../../drawing/pavings/pavings.js';
import { drawMarshSwatch } from '../../drawing/marshes/marsh-swatch.js';
import { drawPackIceSwatch } from '../../drawing/pack-ice/pack-ice-swatch.js';
import { drawUnknownLandsSwatch } from '../../drawing/unknown-lands/unknown-lands-swatch.js';
import { fogTexture } from '../../drawing/fog/fog-texture.js';
import type { FogLook } from '../../models/fog.model.js';
import { DEFAULT_UNKNOWN_LANDS_EDGE, type UnknownLandsEdge } from '../../models/unknown-lands.model.js';
import { CITY_TERRAINS, PAVING_LETTERS, UNKNOWN_LAND, WORLD_TERRAINS, isMarsh, isPackIce } from '../../models/terrain.model.js';

export const swatchPreviewCache: Record<string, any> = {};

/** Les aperçus dépendent du style, de son papier, du mode d'icônes et des routes de la carte. */
const sk = () =>
  activeMapStyle.current.id +
  (isOnWhitePaper() ? 'blanc' : '') +
  (appState.currentMap && appState.currentMap.icons ? appState.currentMap.icons : '') +
  (appState.currentMap?.roadLook ?? '');

/** Donne à l'aperçu les couleurs du style : gris, ou encre noire. */
const mono = (c) => filterStylePixels(c);

export function chipTerrain(kind, code) {
  const key = sk() + 't' + kind + code;
  if (swatchPreviewCache[key]) return swatchPreviewCache[key];
  const c = document.createElement('canvas');
  c.width = 128;
  c.height = 88;
  const x = c.getContext('2d');
  x.scale(2, 2);
  if (kind === 'world') {
    // la banquise flotte sur la mer
    const groundCode = isPackIce(code) ? 'o' : code;
    x.fillStyle = worldTerrainColor(groundCode, WORLD_TERRAINS[groundCode].c);
    x.fillRect(0, 0, 64, 44);
    if (isMarsh(code)) drawMarshSwatch(x, code, 4, 3);
    else if (isPackIce(code)) drawPackIceSwatch(x, code, 4, 3);
    else if (code === UNKNOWN_LAND) drawUnknownLandsSwatch(x, DEFAULT_UNKNOWN_LANDS_EDGE, UNSEEN_EDGE);
    else
      drawWithSwatchLandmarks(() => {
        if (code === 'c') drawWorldFields(x, { firstX: -1, firstY: -1, lastX: 4, lastY: 3 }, () => true);
        else for (let y = 0; y < 3; y++) for (let X = 0; X < 4; X++) drawWorldCellDecor(x, code, X, y);
      });
  } else {
    x.translate(-640, -640);
    // Les champs se dessinent d'après les cases voisines de la carte : la vignette dessine ses propres parcelles.
    if (code === 'f') drawFieldParcels(x, 40, 40, 4, 3);
    else if (code === 'k') {
      for (let y = 40; y < 43; y++) for (let X = 40; X < 44; X++) drawCityCell(x, 'g', X, y);
      drawGardenSwatch(x, { x0: 40, y0: 40, x1: 43, y1: 42 });
    } else if (PAVING_LETTERS.includes(code))
      drawPaving(x, code, { left: 640, top: 640, right: 704, bottom: 684 }, [672, 662]);
    else for (let y = 0; y < 3; y++) for (let X = 0; X < 4; X++) drawCityCell(x, code, X + 40, y + 40);
  }
  mono(c);
  return (swatchPreviewCache[key] = c.toDataURL());
}

/** Abscisse du bord du parchemin dans une vignette de 64 sur 44 : hors de l'image, puis au premier tiers. */
const UNSEEN_EDGE = -40;
const CHIP_EDGE = 25;

/** Aperçu d'un aspect du brouillard, dans le style de la carte ouverte. */
export function chipFog(look: FogLook): string {
  const key = sk() + 'f' + look;
  if (swatchPreviewCache[key]) return swatchPreviewCache[key];
  const image = document.createElement('canvas'),
    texture = fogTexture(look, activeMapStyle.current.id);
  image.width = 128;
  image.height = 88;
  const context = image.getContext('2d')!;
  context.drawImage(texture, FOG_CHIP_CORNER, FOG_CHIP_CORNER, 256, 176, 0, 0, image.width, image.height);
  mono(image);
  return (swatchPreviewCache[key] = image.toDataURL());
}
/** Coin du motif de brouillard que montre son aperçu, en pixels : une constellation y passe. */
const FOG_CHIP_CORNER = 50;

/** Aperçu d'un bord des terres inconnues : la prairie à gauche, le parchemin à droite. */
export function chipUnknownLands(edge: UnknownLandsEdge): string {
  const key = sk() + 'u' + edge;
  if (swatchPreviewCache[key]) return swatchPreviewCache[key];
  const image = document.createElement('canvas');
  image.width = 128;
  image.height = 88;
  const c = image.getContext('2d');
  c.scale(2, 2);
  c.fillStyle = worldTerrainColor('p', WORLD_TERRAINS.p.c);
  c.fillRect(0, 0, 64, 44);
  drawUnknownLandsSwatch(c, edge, CHIP_EDGE);
  mono(image);
  return (swatchPreviewCache[key] = image.toDataURL());
}

/** Aperçu d'un type de tracé ; `look` : la matière d'un quai, le modèle d'une rue ou d'une route maritime, ou le style d'une muraille. */
export function chipPath(kind, t, look: { quayKind?: QuayKind; streetKind?: string; crossingKind?: string; wallStyle?: string } = {}) {
  const key = sk() + 'p' + kind + t + (look.quayKind || look.streetKind || look.crossingKind || look.wallStyle || '');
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
        ...look,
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
/** Agrandissement d'un blason dans une vignette : la coiffe d'une capitale y tient. */
const COAT_OF_ARMS_CHIP_SCALE = 1.6;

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
  const sea = t in SEA_ASSETS || t in WAVE_ASSETS || t in MONSTER_ASSETS || t in SHIP_ASSETS || t in LIGHTHOUSE_ASSETS || isSeamark(t) || isSeaPeril(t) || isOpenSea(t) || isReef(t);
  x.fillStyle = activeMapStyle.current.mono ? (sea ? '#f4f4f2' : '#a8a8a4') : kd === 'world' ? (sea ? '#a9c9d4' : '#e2d9bc') : '#b2c992';
  x.fillRect(0, 0, 112, 88);
  const isCoatOfArms = kd === 'world' && appState.currentMap?.icons === 'blason' && hasCoatOfArms(t),
    radiusScale = isCoatOfArms ? COAT_OF_ARMS_CHIP_SCALE : Math.min(2.6, 70 / (d.r * 2.1)),
    // un lieu monte plus haut que son rayon : il est réduit et descendu pour tenir entier dans la vignette
    fit = kd === 'world' && !isCoatOfArms ? fitTallIconInBox(d, SETTLEMENT_CHIP_HEIGHT, radiusScale) : null,
    chipScale = fit?.scale ?? radiusScale;
  x.translate(56, fit ? CHIP_MIDDLE_Y + fit.centerOffset : 46);
  x.scale(chipScale, chipScale);
  seedIconRandom(item);
  // même rendu que sur la carte : blason ou icône illustrée
  if (isCoatOfArms) drawCoatOfArms(x, { ...item, t }, null);
  else drawItemIcon(x, item as MapItem, () => d.d(x, item));
  mono(c);
  return c.toDataURL();
}

/** Fonds des vignettes de décors : herbe, sauf pour ceux du sable ou de l'eau. */
const DECORATION_CHIP_GROUND = '#d5dcae';
const DECORATION_CHIP_GROUNDS: Partial<Record<DecorationType, string>> = {
  dune: '#e7cc8e',
  cactus: '#e7cc8e',
  acacia: '#dccb8a',
  baobab: '#dccb8a',
  corail: '#a9c9d4',
};
/** Place du décor dans la vignette de 112 sur 88 : largeur et hauteur au plus, puis ligne du sol. */
const DECORATION_CHIP_BOX = { width: 104, height: 74, groundY: 80 };

/** Vignette d'un décor : un exemplaire en grand, dans le style de la carte. */
export function chipDeco(type: DecorationType): string {
  const key = sk() + 'd' + type;
  if (swatchPreviewCache[key]) return swatchPreviewCache[key];
  const canvas = document.createElement('canvas');
  canvas.width = 112;
  canvas.height = 88;
  const context = canvas.getContext('2d'),
    { side, above, below } = decorationReach(type, 1),
    { width, height, groundY } = DECORATION_CHIP_BOX,
    size = Math.min(width / (side * 2), height / above),
    footY = type === CORAL_DECORATION ? 48 : groundY - (below * size) / 3;
  context.fillStyle = DECORATION_CHIP_GROUNDS[type] || DECORATION_CHIP_GROUND;
  context.fillRect(0, 0, 112, 88);
  if (type === CORAL_DECORATION) drawCoralLagoon(context, [[56, footY, size]]);
  drawDeco(context, [type, 56, footY, size, 0]);
  mono(canvas);
  return (swatchPreviewCache[key] = canvas.toDataURL());
}
