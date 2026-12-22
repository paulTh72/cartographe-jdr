/**
 * city-finishing
 * Génération d'une ville : quartiers, noms et plan retourné.
 */
import { INK } from '../../../core/constants.js';
import { appState } from '../../../core/state.js';
import { round1, newUniqueId, shuffle } from '../../../core/utils/math.util.js';
import { isSquarePaving } from '../../../models/terrain.model.js';
import { MARKET_KEYS, SQUARE_KEYS } from '../../../drawing/plazas/plaza-assets.js';
import { randomName } from '../../names.service.js';
import type { CityGen } from './city-context.js';

/** Quartiers (noble, marchand, artisans…) de chaque case à l'intérieur du rempart. */
export function paintDistricts(c: CityGen) {
  const { H, W, cityMap, districtAt, insideWalls, profile, squareCells } = c,
    isSquare = (cell: number) => squareCells.has(cell) || isSquarePaving(cityMap.cells[cell]);
  if (!profile.districts) return;
  for (let y = 0; y < H; y++)
    for (let x = 0; x < W; x++) {
      const X = (x + 0.5) * appState.cellSize,
        Y = (y + 0.5) * appState.cellSize;
      // Les places restent sans quartier : leurs dalles se voient mieux.
      if (insideWalls(X, Y, 6) && !isSquare(y * W + x)) cityMap.dist[y * W + x] = districtAt(X, Y);
    }
}

/** Noms des quartiers selon leur code (DISTRICTS) : le second sert quand deux quartiers ont le même code. */
const DISTRICT_NAMES: Record<string, string[]> = {
  '1': ['Haute-Ville', 'Quartier des Palais'],
  '2': ['Quartier des Marchands', 'Quartier Neuf'],
  '3': ['Quartier des Artisans', 'Quartier des Tanneurs'],
  '4': ['Bas-Quartier', 'Quartier du Puits'],
  '5': ['Quartier des Temples', 'Quartier des Moines'],
  '6': ['Quartier du Port', 'Quartier des Quais'],
};

/** Noms : la ville, ses quartiers, ses faubourgs et le marché. */
export function addLabels(c: CityGen) {
  const { centerX, centerY, cityMap, faubourgs, items, plaza, profile, radius, wallRadius } = c;
  const addLabel = (text: string, x: number, y: number, size: number, font: string) =>
    items.push({ id: newUniqueId(), t: 'text', x: round1(x), y: round1(y), r: 0, text, size, font, col: INK });
  addLabel(
    cityMap.name.toUpperCase(),
    centerX,
    Math.max(34, centerY - Math.max(wallRadius(-Math.PI / 2), radius) - 44),
    profile.titleSize,
    'titre',
  );
  if (profile.districts && profile.hasDistrictNames) addDistrictLabels(c, addLabel);
  // Noms des faubourgs, à l'écart de la route.
  const faubourgNames = shuffle([
    'Les Masures',
    'Faubourg Saint-' + randomName(2),
    'La Bourbe',
    'Faubourg des Tanneurs',
    'Les Gueux',
    'Bas-Faubourg',
  ]);
  faubourgs.forEach((f, i) => {
    const lx = f.x - Math.sin(f.a) * f.r * 0.55,
      ly = f.y + Math.cos(f.a) * f.r * 0.55;
    addLabel(faubourgNames[i % faubourgNames.length], lx, ly, 15, 'plume');
  });
  if (profile.hasMarket)
    addLabel(c.plazaHasMarket ? 'Le Marché' : 'Grand-Place', (plaza.x0 + plaza.x1) / 2, plaza.y1 + 14, 14, 'plume');
  for (const square of c.squares)
    if (square.name) addLabel(square.name, square.x, square.y + square.radius + 12, 13, 'plume');
}

/** Le nom de chaque quart de la ville (nord, est, sud, ouest), d'après le quartier qui l'occupe. */
function addDistrictLabels(
  c: CityGen,
  addLabel: (text: string, x: number, y: number, size: number, font: string) => void,
) {
  const { centerX, centerY, organic, profile, sides, wallRadius, water } = c;
  const layout = profile.districts;
  const east = water === 'aucune' ? layout.eastWithoutWater : layout.east;
  // Angle et distance au centre (en part du rayon de l'enceinte) de chaque nom, du côté de son quartier.
  const spots: [string, number, number][] = [
    [layout.north, sides.castle, 0.73],
    [east, sides.water, organic ? 0.68 : 0.81],
    [layout.south, sides.south, 0.74],
    [layout.west, sides.west, 0.74],
  ];
  const timesUsed: Record<string, number> = {};
  for (const [code, a, k] of spots) {
    const names = DISTRICT_NAMES[code],
      used = timesUsed[code] || 0;
    timesUsed[code] = used + 1;
    // Sans eau, l'est de la ville ordinaire garde son ancien nom.
    const text = code === '6' && water === 'aucune' ? 'Quartier Neuf' : names[Math.min(used, names.length - 1)];
    addLabel(text, centerX + Math.cos(a) * wallRadius(a) * k, centerY + Math.sin(a) * wallRadius(a) * k, 17, 'plume');
  }
}

/** Éléments de place : retournés, ils restent à l'endroit, avec leur ombre du bon côté. */
const PLAZA_KEYS = new Set([...SQUARE_KEYS, ...MARKET_KEYS]);

/** Une fois sur deux, plan retourné de gauche à droite : l'eau n'est pas toujours à l'est de la ville. */
export function maybeMirror(c: CityGen) {
  const { H, W, cityMap, items, paths, rand, widthPx } = c;
  // Une fois sur deux, plan retourné de gauche à droite : l'eau (rivière, mer ou lac)
  // n'est pas toujours à l'est de la ville.
  if (rand() < 0.5) {
    for (const o of items) {
      o.x = round1(widthPx - o.x);
      if (PLAZA_KEYS.has(o.t)) o.r = -o.r || 0;
      else if (o.t !== 'text') o.r = round1((Math.PI - (o.r || 0)) * 1000) / 1000;
    }
    for (const p of paths) p.pts = p.pts.map(([x, y]) => [round1(widthPx - x), y]);
    if (cityMap.deco) for (const d of cityMap.deco) d[1] = round1(widthPx - d[1]);
    const relief = cityMap.cityRelief;
    if (relief) {
      relief.line = relief.line.map(([x, y]) => [round1(widthPx - x), y]);
      if (relief.low) relief.low = [round1(widthPx - relief.low[0]), relief.low[1]];
    }
    const flip = (a) => {
      for (let y = 0; y < H; y++) {
        const row = a.slice(y * W, y * W + W).reverse();
        for (let x = 0; x < W; x++) a[y * W + x] = row[x];
      }
    };
    flip(cityMap.cells);
    if (cityMap.dist) flip(cityMap.dist);
  }
}
