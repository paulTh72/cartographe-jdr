/**
 * beast-recoloring
 * Accorde les couleurs d'un monstre terrestre à celle choisie pour son corps : ventre plus clair, ailes et crinière
 * proches, membres du fond et ombres plus sombres. Cornes, griffes, dents, yeux et vêtements ne changent pas.
 *
 * Sur une carte à l'encre, la couleur est un lavis léger sur le parchemin ; sur la brigandine, elle devient un gris.
 */
import { hexToRgb, lightnessOf, mixHexColors } from '../../core/utils/color.util.js';
import type { MapStyle } from '../../models/style.model.js';
import type { BeastTones } from './land-monster-tones.js';

/** Parties du corps qui suivent la couleur choisie. */
type RecoloredPart = 'base' | 'baseBehind' | 'belly' | 'wing' | 'wingBehind' | 'mane' | 'plumage';

/** Clarté minimale du corps (0 à 255) : plus sombre, les écailles et les traits à l'encre ne se voient plus. */
const DARKEST_BODY = 74;
/** Clarté (0 à 255) à partir de laquelle les ailes sont plus sombres que le corps, et non plus claires. */
const PALE_BODY = 165;
const CREAM = '#f6e8c2';
const DARK = '#1d1820';
/** Part de la couleur dans le lavis posé sur le parchemin des cartes à l'encre. */
const INK_MAP_TINT = 0.5;
/** Part du gris de la couleur sur la brigandine, le reste est le gris clair d'origine. */
const GREY_MAP_TINT = 0.7;
/** Part de la couleur du corps, assombrie, dans les ombres. */
const SHADE_TINT = 0.5;

/** La couleur choisie, éclaircie si elle est trop sombre pour qu'on lise le dessin. */
function readableBodyColor(color: string): string {
  const lightness = lightnessOf(hexToRgb(color));
  return lightness >= DARKEST_BODY
    ? color
    : mixHexColors(color, '#ffffff', (DARKEST_BODY - lightness) / (255 - lightness));
}

/** Les couleurs du corps tirées de la couleur choisie, avant de les adapter à la carte. */
function bodyShades(body: string): Record<RecoloredPart, string> {
  const isPale = lightnessOf(hexToRgb(body)) >= PALE_BODY,
    wing = isPale ? mixHexColors(body, DARK, 0.2) : mixHexColors(body, CREAM, 0.3);
  return {
    base: body,
    baseBehind: mixHexColors(body, DARK, 0.14),
    belly: mixHexColors(body, CREAM, 0.7),
    wing,
    wingBehind: mixHexColors(wing, DARK, 0.12),
    mane: isPale ? mixHexColors(body, DARK, 0.35) : mixHexColors(body, CREAM, 0.42),
    plumage: mixHexColors(body, CREAM, 0.82),
  };
}

/** La couleur telle qu'on la voit sur ce style de carte : vive, en lavis sur le parchemin, ou grise. */
function onMap(color: string, paper: string, style: MapStyle): string {
  if (style.mono) {
    const grey = '#' + lightnessOf(hexToRgb(color)).toString(16).padStart(2, '0').repeat(3);
    return mixHexColors(paper, grey, GREY_MAP_TINT);
  }
  return style.icon === 'ink' ? mixHexColors(paper, color, INK_MAP_TINT) : color;
}

/** Les couleurs d'une bête, accordées à la couleur choisie pour son corps (« #rrggbb »). */
export function recolorBeast(tones: BeastTones, bodyColor: string, style: MapStyle): BeastTones {
  const shades = Object.entries(bodyShades(readableBodyColor(bodyColor))).map(([part, color]) => [
      part,
      onMap(color, tones[part as RecoloredPart], style),
    ]),
    recolored: BeastTones = { ...tones, ...Object.fromEntries(shades) },
    darkBody = hexToRgb(mixHexColors(recolored.base, '#000000', 0.7));
  return {
    ...recolored,
    shade: tones.shade.map((channel, i) => Math.round(channel + (darkBody[i] - channel) * SHADE_TINT)),
  };
}
