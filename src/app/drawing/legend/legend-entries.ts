/**
 * legend-entries
 * Ce que la légende explique : les terrains, les tracés et les lieux présents sur la carte ouverte,
 * chacun avec la façon de dessiner son symbole dans le style de la carte.
 * Ordre : terrains, puis tracés (rivières, routes…), puis lieux (villes, châteaux…).
 */
import { appState } from '../../core/state.js';
import { CITY_ASSET_CATEGORIES, WORLD_ASSET_CATEGORIES } from '../../models/asset.model.js';
import { currentMapLayout } from '../../models/layout.model.js';
import type { MapPath } from '../../models/map.model.js';
import { CITY_PATH_TYPES, WORLD_PATH_TYPES } from '../../models/path.model.js';
import { CITY_TERRAINS, UNKNOWN_LAND, WORLD_TERRAINS } from '../../models/terrain.model.js';
import { assetDefinition } from '../assets.js';
import { drawCoatOfArms } from '../heraldry/coat-of-arms.js';
import { hasCoatOfArms } from '../heraldry/signs/place-signs.js';
import { drawPath } from '../paths.drawing.js';
import { seedIconRandom } from '../watercolor.js';
import { SHIP_KEYS } from '../ship-assets.js';
import { WAVE_KEYS } from '../sea-waves/wave-assets.js';
import { PAPER_MARK_KEYS } from '../worn-paper/paper-marks/paper-mark-assets.js';
import { LAND_MONSTER_KEYS } from '../land-monsters/land-monster-assets.js';
import { MONSTER_KEYS } from '../sea-monsters/monster-assets.js';
import { fitTallIconInBox } from '../settlements/settlement-assets.js';
import { drawTerrainSwatch, swatchSpotFor } from './terrain-swatch.js';

/** Les trois parties de la légende. */
export type LegendSection = 'terrain' | 'path' | 'place';

/** Une ligne de la légende : son texte et le dessin de son symbole dans une case donnée. */
export interface LegendEntry {
  /** Clé enregistrée dans la carte quand on masque la ligne, par exemple `terrain:f` ou `place:ville`. */
  key: string;
  section: LegendSection;
  label: string;
  drawSymbol: (c: CanvasRenderingContext2D, x: number, y: number, width: number, height: number) => void;
}

/** Cases d'un terrain en dessous desquelles il n'entre pas dans la légende (simple tache). */
const MIN_TERRAIN_CELLS = 24;
/** Terrains du monde laissés hors de la légende : la mer se reconnaît seule, la plage est trop étroite. */
const WORLD_TERRAINS_LEFT_OUT = ['o', 'e', 'x', 'z', 'b', UNKNOWN_LAND];
/** Éléments de pur décor, qu'une légende n'explique pas. */
const DECORATIVE_PLACES = new Set<string>([
  'rose',
  'text',
  ...SHIP_KEYS,
  ...WAVE_KEYS,
  ...MONSTER_KEYS,
  ...LAND_MONSTER_KEYS,
  ...PAPER_MARK_KEYS,
]);
/** Rayon (en unités de légende) que prend l'icône d'un lieu dans sa case. */
const PLACE_ICON_RADIUS = 9;
/** Hauteur d'un lieu habité dans la légende : celle d'une ligne. */
const SETTLEMENT_ICON_HEIGHT = 22;
/** Agrandissement maximal d'une icône de lieu : les petites icônes ne sont pas gonflées au-delà. */
const MAX_PLACE_ICON_SCALE = 0.6;
/** Variante d'icône toujours la même dans la légende, pour qu'elle ne change pas d'une image à l'autre. */
const LEGEND_ICON_VARIANT = 0.37;
/** Réduction des tracés de ville (rues larges de plusieurs mètres) pour tenir dans une ligne. */
const CITY_PATH_SAMPLE_SCALE = 0.28;
/** Nombre de points de l'ondulation qui montre un tracé. */
const PATH_SAMPLE_POINTS = 9;

/** Terrains présents sur la carte en assez grand nombre, dans l'ordre du catalogue. */
function terrainEntries(): LegendEntry[] {
  const map = appState.currentMap,
    catalog = map.kind === 'world' ? WORLD_TERRAINS : CITY_TERRAINS,
    counts = new Map<string, number>();
  for (const letter of map.cells) counts.set(letter, (counts.get(letter) || 0) + 1);
  const entries: LegendEntry[] = [];
  for (const [letter, terrain] of Object.entries(catalog)) {
    const letterCount = counts.get(letter) || 0;
    if (letterCount < MIN_TERRAIN_CELLS) continue;
    if (map.kind === 'world' && WORLD_TERRAINS_LEFT_OUT.includes(letter)) continue;
    const spot = swatchSpotFor(letter, letterCount);
    if (spot)
      entries.push({
        key: 'terrain:' + letter,
        section: 'terrain',
        label: terrain.n,
        drawSymbol: (c, x, y, width, height) => drawTerrainSwatch(c, spot, x, y, width, height),
      });
  }
  return entries;
}

/** Dessine un bout de tracé qui ondule doucement d'un bord à l'autre de la case. */
function drawPathSample(
  c: CanvasRenderingContext2D,
  { t, quayKind, streetKind, crossingKind, wallStyle }: MapPath,
  x: number,
  y: number,
  width: number,
  height: number,
) {
  const kind = appState.currentMap.kind,
    scale = kind === 'city' ? CITY_PATH_SAMPLE_SCALE : 1,
    points: number[][] = [];
  for (let i = 0; i < PATH_SAMPLE_POINTS; i++) {
    const share = i / (PATH_SAMPLE_POINTS - 1);
    points.push([(share - 0.5) * width, Math.sin(share * Math.PI * 2) * height * 0.22].map((v) => v / scale));
  }
  c.save();
  c.translate(x + width / 2, y + height / 2);
  c.scale(scale, scale);
  const samplePath = { t, quayKind, streetKind, crossingKind, wallStyle, pts: points, w: 1, taper: false };
  drawPath(c, samplePath, kind, 0);
  drawPath(c, samplePath, kind, 1);
  c.restore();
}

/** Types de tracés présents sur la carte, dans l'ordre du catalogue. */
function pathEntries(): LegendEntry[] {
  const map = appState.currentMap,
    catalog = map.kind === 'world' ? WORLD_PATH_TYPES : CITY_PATH_TYPES,
    // un quai est montré dans la matière du premier de la carte, une rue ou une route maritime dans son modèle, une muraille dans son style
    samples = new Map(map.paths.map((path): [string, MapPath] => [path.t, path]).reverse());
  return Object.entries(catalog)
    .filter(([pathType]) => samples.has(pathType))
    .map(
      ([pathType, definition]): LegendEntry => ({
        key: 'path:' + pathType,
        section: 'path',
        label: definition.n,
        drawSymbol: (c, x, y, width, height) => drawPathSample(c, samples.get(pathType), x, y, width, height),
      }),
    );
}

/** Dessine l'icône d'un lieu comme sur la carte : blason ou icône illustrée. */
function drawPlaceIcon(c: CanvasRenderingContext2D, placeType: string) {
  const map = appState.currentMap,
    legendPlace = { t: placeType, x: 0, y: 0, v: LEGEND_ICON_VARIANT, s: 1 };
  seedIconRandom(legendPlace);
  if (map.icons === 'blason' && map.kind === 'world' && hasCoatOfArms(placeType))
    drawCoatOfArms(c, legendPlace, null);
  else assetDefinition(placeType).d(c, legendPlace);
}

/** Types de lieux posés sur la carte (sans le pur décor), un seul par nom affiché. */
function placeEntries(): LegendEntry[] {
  const map = appState.currentMap,
    categories = map.kind === 'world' ? WORLD_ASSET_CATEGORIES : CITY_ASSET_CATEGORIES,
    present = new Set(map.objs.map((place) => place.t)),
    showsDrawnPlaces = map.kind === 'world' && map.icons !== 'blason',
    labelsSeen = new Set<string>(),
    entries: LegendEntry[] = [];
  for (const [, placeTypes] of categories)
    for (const placeType of placeTypes) {
      const definition = assetDefinition(placeType);
      if (!definition || DECORATIVE_PLACES.has(placeType) || !present.has(placeType)) continue;
      if (labelsSeen.has(definition.n)) continue;
      labelsSeen.add(definition.n);
      const radiusScale = Math.min(MAX_PLACE_ICON_SCALE, PLACE_ICON_RADIUS / definition.r),
        // les tours montent plus haut que le rayon : sans cela, elles couvriraient la ligne du dessus
        fit = showsDrawnPlaces ? fitTallIconInBox(definition, SETTLEMENT_ICON_HEIGHT, radiusScale) : null,
        iconScale = fit?.scale ?? radiusScale;
      entries.push({
        key: 'place:' + placeType,
        section: 'place',
        label: definition.n,
        drawSymbol: (c, x, y, width, height) => {
          c.save();
          c.translate(x + width / 2, y + height / 2 + (fit?.centerOffset ?? 0));
          c.scale(iconScale, iconScale);
          drawPlaceIcon(c, placeType);
          c.restore();
        },
      });
    }
  return entries;
}

/** Toutes les lignes possibles de la légende de la carte ouverte, masquées comprises. */
export function collectLegendEntries(): LegendEntry[] {
  return [...terrainEntries(), ...pathEntries(), ...placeEntries()];
}

/** Les lignes que la légende montre : toutes, sauf celles masquées dans la fenêtre de la légende. */
export function shownLegendEntries(): LegendEntry[] {
  const hiddenKeys = new Set(currentMapLayout().legendHidden);
  return collectLegendEntries().filter((entry) => !hiddenKeys.has(entry.key));
}
