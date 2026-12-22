/**
 * rendering-tones
 * Couleurs des monstres terrestres dans chaque style de dessin. Le naïf éclaircit les couleurs de la bête ; l'encre,
 * l'horrifique et la brume ont une palette sombre ; l'enluminé a ses propres couleurs vives, en gris sur la brigandine.
 */
import type { MapStyle } from '../../../models/style.model.js';
import { BeastName, BeastTones, beastTonesFor } from '../land-monster-tones.js';

/** Part de papier mêlée aux couleurs du dessin naïf. */
const NAIVE_LIGHTENING = 0.24;

/** Mélange deux couleurs « #rrggbb » ; `share` est la part de la seconde. */
function mixColors(first: string, second: string, share: number): string {
  const channels = (color: string) => [1, 3, 5].map((start) => parseInt(color.slice(start, start + 2), 16)),
    other = channels(second);
  return (
    '#' +
    channels(first)
      .map((channel, i) =>
        Math.round(channel + (other[i] - channel) * share)
          .toString(16)
          .padStart(2, '0'),
      )
      .join('')
  );
}

/** Même clarté, sans couleur : pour la brigandine. */
function toGrey(color: string): string {
  if (!color.startsWith('#')) return color;
  const [red, green, blue] = [1, 3, 5].map((start) => parseInt(color.slice(start, start + 2), 16)),
    channel = Math.round(red * 0.3 + green * 0.59 + blue * 0.11)
      .toString(16)
      .padStart(2, '0');
  return '#' + channel + channel + channel;
}

function inMapStyle(tones: BeastTones, style: MapStyle): BeastTones {
  if (!style.mono) return tones;
  return Object.fromEntries(
    Object.entries(tones).map(([part, color]) => [part, typeof color === 'string' ? toGrey(color) : [90, 90, 90]]),
  ) as unknown as BeastTones;
}

/** Couleurs naïves : celles de la bête, plus claires. */
export function naiveTones(beast: BeastName, style: MapStyle): BeastTones {
  const tones = beastTonesFor(beast, style),
    lighten = (color: string) => mixColors(color, '#fbf1d6', NAIVE_LIGHTENING);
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

/** Encre de Chine : noir et papier, quelle que soit la bête. */
export function inkTones(_beast: BeastName, style: MapStyle): BeastTones {
  const paper = style.mono ? '#f1f1ef' : '#f3e9cf',
    ink = style.mono ? '#161616' : '#1d1915',
    grey = mixColors(ink, paper, 0.2);
  return {
    base: ink,
    baseBehind: mixColors(ink, paper, 0.1),
    belly: paper,
    horn: paper,
    claw: paper,
    tooth: paper,
    tongue: mixColors(ink, paper, 0.55),
    eye: paper,
    wing: grey,
    wingBehind: mixColors(ink, paper, 0.3),
    mane: ink,
    plumage: paper,
    sand: mixColors(ink, paper, 0.72),
    cloth: mixColors(ink, paper, 0.5),
    wood: mixColors(ink, paper, 0.35),
    hair: ink,
    metal: paper,
    ink,
    line: paper,
    hatch: ink,
    shade: [22, 18, 14],
    glow: [243, 233, 207],
    mouth: ink,
    groundShadow: 'rgba(29,25,21,.35)',
    halo: 'rgba(243,233,207,.3)',
    grass: ink,
    stone: paper,
  };
}

/** Horrifique : la couleur de la bête presque éteinte, chair rouge et os. */
export function horrorTones(beast: BeastName, style: MapStyle): BeastTones {
  const own = beastTonesFor(beast, style),
    night = '#1c1716',
    darken = (color: string, share: number) => mixColors(color, night, share),
    bone = '#d9cfb4';
  return inMapStyle(
    {
      ...own,
      base: darken(own.base, 0.8),
      baseBehind: darken(own.baseBehind, 0.9),
      belly: '#5a211d',
      horn: '#b9ab8c',
      claw: bone,
      tooth: '#ece3cc',
      tongue: '#a02a24',
      eye: '#f2efe2',
      wing: darken('#6d2b25', 0.45),
      wingBehind: darken('#6d2b25', 0.65),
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

/** Bestiaire enluminé : rouge, bleu, vert, or et ivoire. */
export function illuminatedTones(beast: BeastName, style: MapStyle): BeastTones {
  return inMapStyle(
    {
      ...beastTonesFor(beast, style),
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
    },
    style,
  );
}

/** Ombre dans la brume : une seule couleur sombre, brume claire et yeux de braise. */
export function mistTones(beast: BeastName, style: MapStyle): BeastTones {
  const own = beastTonesFor(beast, style),
    shadow = style.mono ? '#2b2b2b' : style.icon === 'ink' ? '#35281b' : '#28333a';
  return inMapStyle(
    {
      ...own,
      base: shadow,
      line: 'rgba(255,255,250,.38)',
      halo: 'rgba(252,251,243,.6)',
      eye: '#fff3c4',
      tongue: 'rgba(240,150,60,.75)',
      tooth: '#fffbe6',
    },
    style,
  );
}
