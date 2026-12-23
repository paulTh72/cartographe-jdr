/**
 * ice-tones
 * Couleurs de la banquise selon le style de la carte. Elles sont pensées pour l'aquarelle ; à l'encre et en gris, la
 * glace est du papier plus clair que la mer, et c'est l'eau sombre autour d'elle qui la détache.
 */
import { activeMapStyle, worldTerrainColor } from '../../core/render-style.js';
import { ICE_FLOES, WORLD_TERRAINS } from '../../models/terrain.model.js';
import { biomePaletteFor, mixColors } from '../biomes/biome-tones.js';

/** Couleurs de la banquise dans le style courant. */
export interface IceTones {
  ink: string;
  sea: string;
  /** Neige du dessus, glace à peine teintée, puis ombre douce. */
  snow: string;
  top: string;
  mid: string;
  shade: string;
  /** Tranche des plaques, en haut puis en bas. */
  side: string;
  deepSide: string;
  /** Traits fins : congères, entailles. */
  line: string;
  crack: string;
  /** Glace devinée sous l'eau, et eau sombre autour des plaques. */
  underwater: string;
  deepSea: string;
}

const WASH_INK = '#27475a';
const WHITE = '#ffffff';
const OCEAN = 'o';
/** Papier de la glace en Brigandine, dont la mer est déjà presque blanche. */
const GRAY_STYLE_PAPER = '#fbfbfa';
/** Part d'encre dans l'eau sombre : en Brigandine il en faut plus, la mer y est très claire. */
const DEEP_SEA_INK_SHARE = 0.35;
const GRAY_DEEP_SEA_INK_SHARE = 0.55;

/** Les couleurs de la banquise dans le style courant. */
export function iceTones(): IceTones {
  const style = activeMapStyle.current,
    sea = worldTerrainColor(OCEAN, WORLD_TERRAINS[OCEAN].c);
  return style.mono || style.icon === 'ink' ? inkTones(sea, !!style.mono) : paintedTones(sea);
}

/** Aquarelle et DnD peint : des bleus froids. */
function paintedTones(sea: string): IceTones {
  const { ink, tone } = biomePaletteFor(ICE_FLOES, WASH_INK),
    side = tone('#86b6ca');
  return {
    ink,
    sea,
    snow: WHITE,
    top: tone('#fbfdfd'),
    mid: tone('#e7f1f5'),
    shade: tone('#c3dae5'),
    side,
    deepSide: tone('#5c94ad'),
    line: tone('#7ba6ba'),
    crack: mixColors(ink, side, 0.35),
    underwater: tone('#8fc6cf'),
    deepSea: mixColors(sea, ink, DEEP_SEA_INK_SHARE),
  };
}

/** Styles à l'encre et en gris : du papier, un lavis léger, et l'encre du style. */
function inkTones(sea: string, isGray: boolean): IceTones {
  const { ink, tone } = biomePaletteFor(ICE_FLOES, WASH_INK),
    paper = isGray ? GRAY_STYLE_PAPER : tone(WHITE);
  return {
    ink,
    sea,
    snow: mixColors(paper, WHITE, 0.75),
    top: mixColors(paper, WHITE, 0.45),
    mid: paper,
    shade: tone(isGray ? '#e6e6e6' : '#d2d2d2'),
    side: tone('#a9a9a9'),
    deepSide: tone('#7c7c7c'),
    line: tone('#6c6c6c'),
    crack: ink,
    underwater: mixColors(sea, paper, 0.4),
    deepSea: mixColors(sea, ink, isGray ? GRAY_DEEP_SEA_INK_SHARE : DEEP_SEA_INK_SHARE),
  };
}
