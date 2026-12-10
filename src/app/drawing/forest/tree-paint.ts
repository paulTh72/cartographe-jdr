/**
 * tree-paint
 * Couleurs et manière de peindre les arbres des forêts et des jungles, selon le style de la carte.
 */
import type { MapStyle } from '../../models/style.model.js';
import { lightenOrDarken } from '../../core/utils/color.util.js';

/** Manière de peindre un arbre : aquarelle, atlas coloré, encre sur parchemin, noir et blanc. */
export type TreeMode = 'wash' | 'atlas' | 'ink' | 'mono';

export type TreeSpecies = 'oak' | 'pine' | 'birch' | 'poplar' | 'broadleaf' | 'kapok' | 'palm' | 'treeFern';

/** Trois tons d'un feuillage : clair (lumière), moyen (aplat), sombre (ombre). */
export type FoliageColors = [string, string, string];

/** Ce qu'il faut pour peindre un arbre dans le style courant. */
export interface TreePaint {
  mode: TreeMode;
  inkColor: string;
  trunkColor: string;
  /** Feuillage de base pour l'encre et le noir et blanc, que chaque essence éclaircit ou fonce. */
  baseFoliage?: FoliageColors;
}

/** Couleurs propres à chaque essence, pour les styles en couleur. */
const SPECIES_COLORS: Record<'wash' | 'atlas', Record<TreeSpecies, FoliageColors>> = {
  wash: {
    oak: ['#a4c071', '#729d52', '#4b7639'],
    birch: ['#cfdb92', '#a9c068', '#7f994b'],
    poplar: ['#b0c97c', '#82a85c', '#587f41'],
    pine: ['#7aa383', '#4e7d5f', '#2f5c45'],
    broadleaf: ['#5f9a58', '#3c7543', '#24553a'],
    kapok: ['#86b25e', '#5a8c42', '#37652d'],
    treeFern: ['#9cc874', '#67a24f', '#3f7836'],
    palm: ['#86b85e', '#4f8a3a', '#2f6428'],
  },
  atlas: {
    oak: ['#9cc052', '#78a63f', '#517f2c'],
    birch: ['#cfe070', '#aec64e', '#829c34'],
    poplar: ['#a9cc5c', '#84ad44', '#5b8230'],
    pine: ['#5fa064', '#3f7f48', '#275c32'],
    broadleaf: ['#5f9e40', '#428230', '#2a5e20'],
    kapok: ['#88bc50', '#64a03c', '#3f7a28'],
    treeFern: ['#9ad05a', '#6fb044', '#47862e'],
    palm: ['#8ac454', '#5a9a3a', '#3a7428'],
  },
};

/** Pour l'encre et le noir et blanc : de combien chaque essence éclaircit (+) ou fonce (−) le feuillage de base. */
const SPECIES_TINT: Record<TreeSpecies, number> = {
  oak: 0,
  birch: 0.07,
  poplar: 0.03,
  pine: -0.1,
  broadleaf: -0.06,
  kapok: 0,
  treeFern: 0.05,
  palm: 0.03,
};

/** Manière de peindre les arbres dans un style de carte. */
export function treePaintFor(style: MapStyle): TreePaint {
  if (style.mono)
    return { mode: 'mono', inkColor: '#262626', trunkColor: '#3a3a3a', baseFoliage: ['#b4b4b1', '#8f8f8c', '#666664'] };
  if (style.icon === 'ink') {
    if (style.id === 'pirate')
      return {
        mode: 'ink',
        inkColor: '#3a2414',
        trunkColor: '#3a2414',
        baseFoliage: ['#eadbb0', '#d9c592', '#b9a271'],
      };
    return { mode: 'ink', inkColor: '#241a12', trunkColor: '#241a12', baseFoliage: ['#f3ead2', '#e4d7b6', '#c9b994'] };
  }
  if (style.decor === 'dnd') return { mode: 'atlas', inkColor: '#24401a', trunkColor: '#5a3e22' };
  return { mode: 'wash', inkColor: '#3a4a2c', trunkColor: '#6b4c2e' };
}

/** Les trois tons du feuillage d'une essence, dans le style courant. */
export function foliageColors(paint: TreePaint, species: TreeSpecies): FoliageColors {
  if (paint.mode === 'wash' || paint.mode === 'atlas') return SPECIES_COLORS[paint.mode][species];
  const tint = SPECIES_TINT[species];
  return paint.baseFoliage.map((color) => lightenOrDarken(color, tint)) as FoliageColors;
}
