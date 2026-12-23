/**
 * marsh-tones
 * Couleurs des marais selon le style de la carte : terre, vase et eau de chacun, puis les tons de leurs plantes.
 * Elles sont pensées pour l'aquarelle et traduites dans les autres styles, comme celles des biomes.
 */
import { activeMapStyle, toRGB, worldTerrainColor } from '../../core/render-style.js';
import {
  CYPRESS_SWAMP,
  MANGROVE,
  type MarshLetter,
  PEAT_BOG,
  REED_MARSH,
  WORLD_TERRAINS,
} from '../../models/terrain.model.js';
import { type BiomePalette, biomePaletteFor, mixColors } from '../biomes/biome-tones.js';

/** Couleurs d'aquarelle d'un marais ; celle de sa terre est la couleur du terrain. */
interface MarshWash {
  /** Seconde teinte de la terre, par grandes nappes. */
  patch: string;
  mud: string;
  water: string;
  deepWater: string;
}

const MARSH_WASHES: Record<MarshLetter, MarshWash> = {
  [REED_MARSH]: { patch: '#8f9058', mud: '#5c5a38', water: '#6b8f8c', deepWater: '#4c7476' },
  [PEAT_BOG]: { patch: '#8a7a45', mud: '#4a3a2b', water: '#4b5a58', deepWater: '#34423f' },
  [CYPRESS_SWAMP]: { patch: '#7a8556', mud: '#454b34', water: '#5d7a66', deepWater: '#41604f' },
  [MANGROVE]: { patch: '#6d7a4c', mud: '#51452f', water: '#5f9c9a', deepWater: '#3f7f84' },
};
/** À l'encre et en gris, l'eau reste claire comme le papier pour se lire sur la terre sombre… */
const PAPER_WATER = { water: '#e2e8de', deepWater: '#c6cec0' };
/** … sauf les mares noires de la tourbière. */
const BLACK_WATER = { water: '#55605c', deepWater: '#3a4543' };
/** À l'encre, part de la terre du marais dans ses nappes et sa vase : plus grand, le lavis est plus uni. */
const INK_WASH_SOFTENING = 0.28;
/** Part de blanc cassé dans les reflets de l'eau. */
const SHINE = '#eef5ec';
const SHINE_SHARE = 0.62;
const SHORE_INK = '#2a2c1e';

/** Couleurs d'un marais dans le style courant. */
export interface MarshTones {
  soil: string;
  patch: string;
  mud: string;
  water: string;
  deepWater: string;
  shine: string;
  shore: string;
  /** Encre des rides sur l'eau claire ; sur l'eau foncée, ce sont surtout des reflets. */
  ripple: string;
  hasPaleWater: boolean;
}

/** Le style courant dessine-t-il en une seule encre (pirate, DnD encre, Brigandine) ? */
const isMonochrome = () => activeMapStyle.current.mono || activeMapStyle.current.icon === 'ink';

/** Les couleurs du marais `letter` dans le style courant. */
export function marshTonesFor(letter: MarshLetter): MarshTones {
  const wash = MARSH_WASHES[letter],
    { ink, inkTone, tone } = biomePaletteFor(letter, SHORE_INK),
    monochrome = isMonochrome(),
    hasPaleWater = monochrome && letter !== PEAT_BOG,
    waters = !monochrome ? wash : hasPaleWater ? PAPER_WATER : BLACK_WATER,
    soil = worldTerrainColor(letter, WORLD_TERRAINS[letter].c),
    soften = (color: string) => (monochrome ? mixColors(tone(color), soil, INK_WASH_SOFTENING) : tone(color)),
    water = tone(waters.water);
  return {
    soil,
    patch: soften(wash.patch),
    mud: soften(wash.mud),
    water,
    deepWater: tone(waters.deepWater),
    shine: mixColors(water, tone(SHINE), SHINE_SHARE),
    shore: inkTone(SHORE_INK),
    ripple: ink,
    hasPaleWater,
  };
}

/** Terre et nappes d'un marais, en rouge, vert, bleu : ce qu'il faut pour peindre son sol. */
export function marshGroundColors(letter: MarshLetter) {
  const { soil, patch } = marshTonesFor(letter);
  return { soil: toRGB(soil), patch: toRGB(patch) };
}

/** Les quatre tons d'une plante, et l'ombre à son pied. */
export interface PlantTones {
  light: string;
  mid: string;
  dark: string;
  ink: string;
  ground: string;
}

/** Tons des petites plantes des marais. */
export interface MarshPlantTones {
  reed: PlantTones;
  sedge: PlantTones;
  heath: PlantTones;
  greenMoss: PlantTones;
  redMoss: PlantTones;
  leaf: PlantTones;
  sprout: PlantTones;
  bark: PlantTones;
  cattail: string;
  cattailLight: string;
  cotton: string;
  cottonShade: string;
  petal: string;
  petalShade: string;
  flowerHeart: string;
  shine: string;
  ink: string;
}

/** Tons des petites plantes dans le style courant. */
export function marshPlantTones(): MarshPlantTones {
  const { ink, inkTone, tone }: BiomePalette = biomePaletteFor(REED_MARSH, SHORE_INK);
  const plant = (light: string, mid: string, dark: string, plantInk: string): PlantTones => ({
    light: tone(light),
    mid: tone(mid),
    dark: tone(dark),
    ink: inkTone(plantInk),
    ground: 'rgba(20,22,14,.2)',
  });
  return {
    reed: plant('#cdc97e', '#8f9c4e', '#5d6e35', '#36451f'),
    sedge: plant('#b9b765', '#7d8a42', '#4f6030', '#2f3d1c'),
    heath: plant('#c08a6a', '#8d5a48', '#5e3d38', '#37241f'),
    greenMoss: plant('#b5b25a', '#8a8a3e', '#64662f', '#3a3c1c'),
    redMoss: plant('#b88a5c', '#946044', '#6b4433', '#3a251b'),
    leaf: plant('#a9c56a', '#6f9a4a', '#47733a', '#28461f'),
    sprout: plant('#a8cf66', '#62994a', '#3a6c3a', '#214423'),
    bark: plant('#a98a68', '#7d6048', '#54402f', '#30241a'),
    cattail: tone('#6d4526'),
    cattailLight: tone('#a5764a'),
    cotton: tone('#fbf7ea'),
    cottonShade: tone('#cfc8b2'),
    petal: tone('#f6dfe4'),
    petalShade: tone('#d59aae'),
    flowerHeart: tone('#e9c052'),
    shine: tone('#e6f0e4'),
    ink,
  };
}
