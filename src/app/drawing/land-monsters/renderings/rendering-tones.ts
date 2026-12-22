/**
 * rendering-tones
 * Couleurs des monstres terrestres dans chaque style de dessin. Le naïf éclaircit les couleurs de la bête ;
 * l'horrifique et la brume ont une palette sombre ; l'enluminé a ses propres couleurs vives, en gris sur la brigandine.
 */
import type { MapStyle } from '../../../models/style.model.js';
import { hexToRgb, lightnessOf, mixHexColors } from '../../../core/utils/color.util.js';
import { BeastName, BeastTones, beastTonesFor } from '../land-monster-tones.js';

/** Part de papier mêlée aux couleurs du dessin naïf. */
const NAIVE_LIGHTENING = 0.24;

/** Même clarté, sans couleur : pour la brigandine. Accepte « #rrggbb » et « rgba(…) ». */
function toGrey(color: string): string {
  const isHexadecimal = color.startsWith('#'),
    channels = isHexadecimal
      ? hexToRgb(color)
      : color.match(/[\d.]+/g).map(Number),
    lightness = lightnessOf(channels),
    opacity = isHexadecimal ? 1 : (channels[3] ?? 1);
  return `rgba(${lightness},${lightness},${lightness},${opacity})`;
}

/** Les mêmes couleurs, passées en gris si le style de la carte est sans couleur. */
function inMapStyle(tones: BeastTones, style: MapStyle): BeastTones {
  if (!style.mono) return tones;
  const greyTones = Object.entries(tones).map(([part, color]: [string, string | number[]]) => [
    part,
    typeof color === 'string' ? toGrey(color) : Array(3).fill(lightnessOf(color)),
  ]);
  return Object.fromEntries(greyTones) as BeastTones;
}

/** Papier mêlé aux couleurs naïves. */
const NAIVE_PAPER = '#fbf1d6';

/** Couleurs naïves : celles de la bête, plus claires. */
export function naiveTones(beast: BeastName, style: MapStyle, bodyColor?: string): BeastTones {
  const tones = beastTonesFor(beast, style, bodyColor),
    lighten = (color: string) => mixHexColors(color, NAIVE_PAPER, NAIVE_LIGHTENING);
  return {
    ...tones,
    base: lighten(tones.base),
    baseBehind: lighten(tones.baseBehind),
    belly: lighten(tones.belly),
    wing: lighten(tones.wing),
    wingBehind: lighten(tones.wingBehind),
    hatch: tones.ink,
  };
}

/** Part de nuit mêlée au corps horrifique : moins quand sa couleur est choisie, pour qu'on la reconnaisse. */
const HORROR_DARKENING = { own: 0.8, chosen: 0.58 };
/** Couleur des ailes horrifiques, en chair. */
const FLESH = '#6d2b25';

/** Horrifique : la couleur de la bête presque éteinte, chair rouge et os. */
export function horrorTones(beast: BeastName, style: MapStyle, bodyColor?: string): BeastTones {
  const own = beastTonesFor(beast, style, bodyColor),
    night = '#1c1716',
    darken = (color: string, share: number) => mixHexColors(color, night, share),
    bone = '#d9cfb4',
    darkening = bodyColor ? HORROR_DARKENING.chosen : HORROR_DARKENING.own,
    wing = bodyColor ? own.wing : FLESH;
  return inMapStyle(
    {
      ...own,
      base: darken(own.base, darkening),
      baseBehind: darken(own.baseBehind, darkening + 0.1),
      belly: '#5a211d',
      horn: '#b9ab8c',
      claw: bone,
      tooth: '#ece3cc',
      tongue: '#a02a24',
      eye: '#f2efe2',
      wing: darken(wing, 0.45),
      wingBehind: darken(wing, 0.65),
      mane: darken(own.mane, 0.72),
      plumage: '#6f675c',
      sand: darken(own.sand, 0.5),
      cloth: '#5f1f1b',
      wood: darken(own.wood, 0.55),
      hair: '#141010',
      metal: '#8a867e',
      ink: '#120e0d',
      line: '#a3977e',
      hatch: '#8a7f6a',
      shade: [8, 5, 6],
      glow: [214, 205, 184],
      mouth: '#6e1713',
      groundShadow: 'rgba(24,16,14,.5)',
      halo: 'rgba(232,226,205,.42)',
    },
    style,
  );
}

/** Pigments du bestiaire enluminé. */
const RED = '#b8432f',
  BLUE = '#3f62a8',
  GREEN = '#4f8a5b',
  GOLD = '#dcae48',
  IVORY = '#f4ecd8',
  ROSE = '#cf7f6c';

/** Couleurs principales de chaque bête enluminée. */
const ILLUMINATED_BODIES: Record<BeastName, Partial<BeastTones>> = {
  dragon: { base: RED, baseBehind: '#97382a', wing: BLUE, wingBehind: '#365490' },
  heraldicDragon: { base: GREEN, baseBehind: '#41744c', wing: RED, wingBehind: '#97382a' },
  chineseDragon: { base: BLUE, baseBehind: '#365490', mane: RED },
  griffin: { base: GOLD, baseBehind: '#c0953a', belly: RED, wing: BLUE, wingBehind: '#365490', claw: RED },
  hydra: { base: GREEN, baseBehind: BLUE },
  giantWolf: { base: '#6d8cc4', baseBehind: '#5c78ac', belly: IVORY },
  sandWorm: { base: RED, baseBehind: '#97382a', sand: GOLD },
  giantSpider: { base: '#46507e', baseBehind: '#3a4369', belly: GOLD },
  troll: { base: GREEN, baseBehind: '#41744c', cloth: RED, wood: '#a87a45', hair: RED },
  minotaur: {
    base: ROSE,
    baseBehind: '#b56c5a',
    belly: IVORY,
    cloth: BLUE,
    wood: '#a87a45',
    hair: RED,
    metal: '#b9c6d8',
  },
};

/** Écart entre deux couleurs « #rrggbb ». */
function colorDistance(first: string, second: string): number {
  const other = hexToRgb(second);
  return Math.hypot(...hexToRgb(first).map((channel, i) => channel - other[i]));
}

/** Corps enluminé de la couleur choisie ; les ailes prennent le pigment, bleu ou rouge, qui tranche le plus. */
function chosenIlluminatedBody(tones: BeastTones, bodyColor?: string): Partial<BeastTones> {
  if (!bodyColor) return {};
  const wing = colorDistance(bodyColor, BLUE) > colorDistance(bodyColor, RED) ? BLUE : RED;
  return {
    base: tones.base,
    baseBehind: tones.baseBehind,
    wing,
    wingBehind: mixHexColors(wing, '#000000', 0.16),
  };
}

/** Bestiaire enluminé : rouge, bleu, vert, or et ivoire. */
export function illuminatedTones(beast: BeastName, style: MapStyle, bodyColor?: string): BeastTones {
  const tones = beastTonesFor(beast, style, bodyColor);
  return inMapStyle(
    {
      ...tones,
      belly: GOLD,
      horn: GOLD,
      claw: GOLD,
      tooth: IVORY,
      tongue: RED,
      eye: IVORY,
      plumage: IVORY,
      cloth: RED,
      wing: BLUE,
      ink: '#2a2019',
      line: '#2a2019',
      hatch: '#2a2019',
      shade: [74, 30, 24],
      glow: [255, 246, 220],
      mouth: '#7c211a',
      grass: '#6d9a58',
      ...ILLUMINATED_BODIES[beast],
      ...chosenIlluminatedBody(tones, bodyColor),
    },
    style,
  );
}

/** Part de la couleur choisie dans l'ombre : au-delà, ce n'est plus une ombre. */
const MIST_TINT = 0.3;

/** Ombre dans la brume : une seule couleur sombre, brume claire et yeux de braise. */
export function mistTones(beast: BeastName, style: MapStyle, bodyColor?: string): BeastTones {
  const own = beastTonesFor(beast, style, bodyColor),
    shadow = style.mono ? '#2b2b2b' : style.icon === 'ink' ? '#35281b' : '#28333a';
  return inMapStyle(
    {
      ...own,
      base: bodyColor ? mixHexColors(shadow, own.base, MIST_TINT) : shadow,
      line: 'rgba(255,255,250,.38)',
      halo: 'rgba(252,251,243,.6)',
      eye: '#fff3c4',
      tongue: 'rgba(240,150,60,.75)',
      tooth: '#fffbe6',
    },
    style,
  );
}
