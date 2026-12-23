/**
 * fog-tones
 * Couleurs du brouillard : quatre tons par aspect et par style de carte, son liseré et son ombre sur la carte.
 * À l'encre et en pirate, la brume est grise ou couleur de fumée : elle ne doit pas ressembler au parchemin des
 * terres inconnues.
 */
import type { FogLook } from '../../models/fog.model.js';
import type { PaperColor } from '../worn-paper/worn-paper-tones.js';

/** Les couleurs d'un brouillard. */
export interface FogTones {
  light: PaperColor;
  middle: PaperColor;
  shade: PaperColor;
  /** Encre des traits de la brume, et creux le plus sombre des deux autres aspects. */
  dark: PaperColor;
  /** Liseré du bord, là où le brouillard s'ouvre. */
  rim: PaperColor;
  /** Ombre portée du brouillard sur la carte, et sa force (0 à 1). */
  cast: PaperColor;
  castStrength: number;
}

/** Écrit les tons dans l'ordre : clair, moyen, ombre, foncé, liseré, ombre portée et sa force. */
const tones = (
  light: PaperColor,
  middle: PaperColor,
  shade: PaperColor,
  dark: PaperColor,
  rim: PaperColor,
  cast: PaperColor,
  castStrength: number,
): FogTones => ({ light, middle, shade, dark, rim, cast, castStrength });

const TONES: Record<FogLook, Record<string, FogTones>> = {
  brume: {
    aquarelle: tones(
      [242, 245, 245],
      [204, 216, 224],
      [150, 170, 190],
      [84, 104, 130],
      [250, 252, 252],
      [70, 88, 112],
      0.3,
    ),
    brigandine: tones(
      [246, 246, 246],
      [206, 206, 207],
      [146, 146, 149],
      [62, 62, 66],
      [252, 252, 252],
      [20, 20, 20],
      0.38,
    ),
    dnd_encre: tones(
      [238, 234, 224],
      [182, 176, 164],
      [122, 115, 104],
      [42, 35, 28],
      [250, 244, 228],
      [60, 44, 24],
      0.28,
    ),
    dnd_atlas: tones(
      [232, 240, 246],
      [178, 196, 220],
      [122, 136, 180],
      [66, 66, 116],
      [240, 246, 250],
      [40, 44, 80],
      0.34,
    ),
    pirate: tones([240, 226, 198], [172, 140, 104], [112, 80, 52], [56, 32, 14], [250, 238, 206], [70, 42, 14], 0.3),
  },
  volutes: {
    aquarelle: tones([206, 218, 228], [92, 108, 134], [58, 70, 96], [36, 44, 66], [24, 30, 46], [24, 30, 52], 0.42),
    brigandine: tones([226, 226, 226], [92, 92, 95], [52, 52, 55], [24, 24, 26], [8, 8, 9], [0, 0, 0], 0.45),
    dnd_encre: tones([232, 220, 192], [92, 80, 64], [56, 47, 37], [28, 23, 18], [14, 11, 8], [30, 20, 10], 0.4),
    dnd_atlas: tones([214, 196, 236], [104, 78, 140], [66, 46, 98], [36, 24, 58], [22, 14, 36], [28, 16, 44], 0.45),
    pirate: tones([240, 214, 160], [122, 82, 46], [84, 52, 26], [48, 28, 13], [34, 18, 8], [50, 26, 8], 0.42),
  },
  nuit: {
    aquarelle: tones([250, 244, 220], [88, 104, 164], [50, 62, 116], [28, 34, 74], [112, 128, 186], [30, 36, 80], 0.4),
    brigandine: tones([250, 250, 250], [110, 110, 116], [58, 58, 63], [26, 26, 30], [150, 150, 154], [0, 0, 0], 0.42),
    dnd_encre: tones([248, 236, 204], [104, 88, 64], [60, 49, 36], [30, 24, 18], [150, 128, 92], [34, 24, 12], 0.4),
    dnd_atlas: tones([255, 240, 196], [104, 76, 176], [56, 40, 120], [26, 18, 66], [126, 96, 196], [34, 18, 70], 0.44),
    pirate: tones([250, 226, 166], [136, 88, 42], [86, 52, 24], [46, 26, 12], [176, 122, 62], [52, 28, 8], 0.42),
  },
};

/** Tons du brouillard d'aspect `look` dans le style de carte `styleId` (ceux de l'aquarelle pour un style inconnu). */
export const fogTonesFor = (look: FogLook, styleId: string): FogTones => TONES[look][styleId] || TONES[look].aquarelle;

/** Mélange de deux couleurs : `share` vaut 0 pour la première, 1 pour la seconde. */
export const blendTones = (first: PaperColor, second: PaperColor, share: number): PaperColor => [
  Math.round(first[0] + (second[0] - first[0]) * share),
  Math.round(first[1] + (second[1] - first[1]) * share),
  Math.round(first[2] + (second[2] - first[2]) * share),
];
