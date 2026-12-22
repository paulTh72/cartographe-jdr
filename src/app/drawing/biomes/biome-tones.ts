/**
 * biome-tones
 * Couleurs du relief et des plantes des biomes (collines, volcans, canyons, savane, déserts) selon le style de la carte.
 * Chaque dessin est pensé avec les couleurs de l'aquarelle ; les autres styles les traduisent :
 * tons de terre plus francs pour DnD peint, lavis d'encre pour DnD encre et pirate, gris pour Brigandine.
 */
import { activeMapStyle, toRGB, worldTerrainColor } from '../../core/render-style.js';
import { WORLD_TERRAINS } from '../../models/terrain.model.js';

/** Les couleurs d'un biome, déjà traduites dans le style courant. */
export interface BiomePalette {
  /** Couleur du terrain sous le dessin : le pied d'un relief s'y fond. */
  ground: string;
  /** Encre des contours. */
  ink: string;
  /** Traduit une couleur de l'aquarelle dans le style courant. */
  tone: (washColor: string) => string;
  /** Traduit une encre colorée (celle d'un feuillage) : l'encre du style quand il est monochrome. */
  inkTone: (washInk: string) => string;
}

/** Rampe d'un style monochrome : du papier à l'encre, en passant par le ton du lavis à mi-chemin. */
interface MonochromeRamp {
  paper: string;
  wash: string;
  ink: string;
}

const PIRATE_RAMP: MonochromeRamp = { paper: '#f8eac0', wash: '#ab7f48', ink: '#3a2414' };
const BLACK_INK_RAMP: MonochromeRamp = { paper: '#f8efd6', wash: '#9a866a', ink: '#241a12' };
const GRAY_RAMP: MonochromeRamp = { paper: '#dededb', wash: '#7d7d7b', ink: '#1c1c1c' };
/** Plus l'exposant est grand, plus les tons moyens restent clairs, comme un lavis d'encre léger. */
const RAMP_EXPONENT = 1.35;
/** Contraste des couleurs de DnD peint par rapport à l'aquarelle, puis assombrissement. */
const PAINTED_SATURATION = 1.3;
const PAINTED_DARKENING = 12;

function toHex(channels: number[]) {
  return (
    '#' +
    channels
      .map((channel) =>
        Math.max(0, Math.min(255, Math.round(channel)))
          .toString(16)
          .padStart(2, '0'),
      )
      .join('')
  );
}

/** Place une couleur sur la rampe d'un style monochrome, d'après sa clarté. */
function toneOnRamp(washColor: string, ramp: MonochromeRamp) {
  const [red, green, blue] = toRGB(washColor),
    lightness = (0.3 * red + 0.59 * green + 0.11 * blue) / 255,
    depth = Math.pow(1 - lightness, RAMP_EXPONENT);
  if (depth < 0.5) return mixColors(ramp.paper, ramp.wash, depth * 2);
  return mixColors(ramp.wash, ramp.ink, depth * 2 - 1);
}

/** Couleur plus franche, pour les cartes peintes. */
function paintedTone(washColor: string) {
  const channels = toRGB(washColor),
    average = (channels[0] + channels[1] + channels[2]) / 3;
  return toHex(channels.map((channel) => average + (channel - average) * PAINTED_SATURATION - PAINTED_DARKENING));
}

/** Mélange de deux couleurs : `share` est la part de la seconde. */
export function mixColors(first: string, second: string, share: number) {
  const target = toRGB(second);
  return toHex(toRGB(first).map((channel, i) => channel + (target[i] - channel) * share));
}

/** La même couleur, transparente (`opacity` de 0 à 1). */
export function translucent(color: string, opacity: number) {
  return `rgba(${toRGB(color).join(',')},${opacity})`;
}

/** Les couleurs du biome de lettre `terrain` dans le style courant ; `washInk` est l'encre de l'aquarelle. */
export function biomePaletteFor(terrain: keyof typeof WORLD_TERRAINS, washInk: string): BiomePalette {
  const style = activeMapStyle.current,
    ground = worldTerrainColor(terrain, WORLD_TERRAINS[terrain].c);
  const monochrome = (ramp: MonochromeRamp): BiomePalette => ({
    ground,
    ink: ramp.ink,
    tone: (washColor) => toneOnRamp(washColor, ramp),
    inkTone: () => ramp.ink,
  });
  if (style.mono) return monochrome(GRAY_RAMP);
  if (style.icon === 'ink') return monochrome(style.id === 'pirate' ? PIRATE_RAMP : BLACK_INK_RAMP);
  if (style.icon === 'paint') return { ground, ink: paintedTone(washInk), tone: paintedTone, inkTone: paintedTone };
  return { ground, ink: washInk, tone: (washColor) => washColor, inkTone: (leafInk) => leafInk };
}
