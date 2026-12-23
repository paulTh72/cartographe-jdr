/**
 * party-chips
 * Aperçus des pions et des chemins du groupe, dans le style de la carte ouverte.
 */
import { activeMapStyle, worldTerrainColor } from '../../core/render-style.js';
import { drawPartyToken } from '../../drawing/party/party-token-image.js';
import { drawPartyTrail } from '../../drawing/party/party-trail.js';
import { WORLD_TERRAINS } from '../../models/terrain.model.js';
import type { PartyToken, PartyTrail } from '../../models/party.model.js';

/** Taille d'un aperçu, et finesse de son image. */
const WIDTH = 64;
const HEIGHT = 44;
const SHARPNESS = 2;
/** Pion : milieu du socle et agrandissement. */
const TOKEN_PLACE = { x: 31, y: 37, growth: 1.2 };
/** Petit chemin montré : une étape au départ, puis une au milieu. */
const TRAIL_COURSE = [
  [9, 33],
  [22, 22],
  [36, 25],
  [57, 13],
];
const TRAIL_HALTS = [TRAIL_COURSE[0], TRAIL_COURSE[2]];

/** Aperçus déjà faits, par style et par dessin. */
const previews = new Map<string, string>();

/** L'image d'un aperçu sur la couleur de la prairie, faite une seule fois par style. */
function previewOf(name: string, draw: (c: CanvasRenderingContext2D) => void): string {
  const key = `${activeMapStyle.current.id}/${name}`,
    known = previews.get(key);
  if (known) return known;
  const image = document.createElement('canvas');
  image.width = WIDTH * SHARPNESS;
  image.height = HEIGHT * SHARPNESS;
  const c = image.getContext('2d')!;
  c.scale(SHARPNESS, SHARPNESS);
  c.fillStyle = worldTerrainColor('p', WORLD_TERRAINS.p.c);
  c.fillRect(0, 0, WIDTH, HEIGHT);
  draw(c);
  const url = image.toDataURL();
  previews.set(key, url);
  return url;
}

/** Aperçu d'un pion. */
export const chipPartyToken = (token: PartyToken): string =>
  previewOf(token, (c) => drawPartyToken(c, token, TOKEN_PLACE.x, TOKEN_PLACE.y, TOKEN_PLACE.growth));

/** Aperçu d'un chemin. */
export const chipPartyTrail = (trail: PartyTrail): string =>
  previewOf('chemin-' + trail, (c) =>
    drawPartyTrail(c, { course: TRAIL_COURSE, halts: TRAIL_HALTS, trail, styleId: activeMapStyle.current.id }),
  );
