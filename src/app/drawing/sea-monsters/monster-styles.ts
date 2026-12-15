/**
 * monster-styles
 * Les styles de dessin des monstres marins : naïf (le dessin d'origine), détaillé, encre de Chine, horrifique,
 * bestiaire enluminé et ombre sous l'eau. La carte a un style par défaut (réglé dans la mise en page) et chaque
 * monstre peut en prendre un autre quand on le sélectionne. Seuls le serpent, la pieuvre et la baleine sont
 * dessinés dans tous les styles ; les autres bêtes gardent leur dessin naïf.
 */
import type { WaveTones } from '../sea-waves/wave-tones.js';
import { drawDetailedOctopus } from './styles/detailed/detailed-octopus.js';
import { drawDetailedSerpent } from './styles/detailed/detailed-serpent.js';
import { drawDetailedWhale } from './styles/detailed/detailed-whale.js';
import { drawDetailedCrab, drawDetailedTurtle } from './styles/detailed/detailed-shells.js';
import {
  drawDetailedDolphin,
  drawDetailedDorado,
  drawDetailedGapingMonster,
} from './styles/detailed/detailed-swimmers.js';
import { drawHorrorCrab, drawHorrorTurtle } from './styles/horror/horror-shells.js';
import { drawHorrorDolphin, drawHorrorDorado, drawHorrorGapingMonster } from './styles/horror/horror-swimmers.js';
import { drawHorrorOctopus } from './styles/horror/horror-octopus.js';
import { drawHorrorSerpent } from './styles/horror/horror-serpent.js';
import { drawHorrorWhale } from './styles/horror/horror-whale.js';
import { drawIlluminatedCrab, drawIlluminatedTurtle } from './styles/illuminated/illuminated-shells.js';
import {
  drawIlluminatedDolphin,
  drawIlluminatedDorado,
  drawIlluminatedGapingMonster,
} from './styles/illuminated/illuminated-swimmers.js';
import { drawIlluminatedOctopus } from './styles/illuminated/illuminated-octopus.js';
import { drawIlluminatedSerpent } from './styles/illuminated/illuminated-serpent.js';
import { drawIlluminatedWhale } from './styles/illuminated/illuminated-whale.js';
import { drawInkDolphin, drawInkDorado, drawInkGapingMonster } from './styles/ink/ink-beasts.js';
import { drawInkCrab, drawInkTurtle } from './styles/ink/ink-shells.js';
import { drawInkDragon } from './styles/ink/ink-dragon.js';
import { drawInkOctopus } from './styles/ink/ink-octopus.js';
import { drawInkWhale } from './styles/ink/ink-whale.js';
import {
  drawShadowCrab,
  drawShadowDolphin,
  drawShadowDorado,
  drawShadowGapingMonster,
  drawShadowTurtle,
} from './styles/shadow/shadow-beasts.js';
import { drawShadowOctopus, drawShadowSerpent, drawShadowWhale } from './styles/shadow/shadow-monsters.js';

/** Les styles, sous la valeur enregistrée dans les cartes (champ `monsterStyle`) : elle ne change plus. */
export type MonsterStyle = 'naif' | 'detaille' | 'encre' | 'horrifique' | 'enlumine' | 'ombre';

/** Style des cartes enregistrées avant ce réglage. */
export const DEFAULT_MONSTER_STYLE: MonsterStyle = 'naif';

/** Choix proposés : valeur enregistrée et libellé. */
export const MONSTER_STYLE_CHOICES: [MonsterStyle, string][] = [
  ['naif', 'Naïf'],
  ['detaille', 'Détaillé'],
  ['encre', 'Encre de Chine'],
  ['horrifique', 'Horrifique'],
  ['enlumine', 'Bestiaire enluminé'],
  ['ombre', "Ombre sous l'eau"],
];

/** Un dessin de monstre dans un autre style que naïf : il ne connaît pas l'humeur. */
export type StyledMonsterDrawing = (c: CanvasRenderingContext2D, tones: WaveTones) => void;

/** Les dessins de chaque style, par clé de monstre ; une clé absente garde le dessin naïf. */
const STYLED_DRAWINGS: Record<Exclude<MonsterStyle, 'naif'>, Record<string, StyledMonsterDrawing>> = {
  detaille: {
    serpentanneaux: drawDetailedSerpent,
    pieuvre: drawDetailedOctopus,
    baleinesouffle: drawDetailedWhale,
    monstregueule: drawDetailedGapingMonster,
    dauphin: drawDetailedDolphin,
    dorade: drawDetailedDorado,
    tortue: drawDetailedTurtle,
    crabe: drawDetailedCrab,
  },
  encre: {
    serpentanneaux: drawInkDragon,
    pieuvre: drawInkOctopus,
    baleinesouffle: drawInkWhale,
    monstregueule: drawInkGapingMonster,
    dauphin: drawInkDolphin,
    dorade: drawInkDorado,
    tortue: drawInkTurtle,
    crabe: drawInkCrab,
  },
  horrifique: {
    serpentanneaux: drawHorrorSerpent,
    pieuvre: drawHorrorOctopus,
    baleinesouffle: drawHorrorWhale,
    monstregueule: drawHorrorGapingMonster,
    dauphin: drawHorrorDolphin,
    dorade: drawHorrorDorado,
    tortue: drawHorrorTurtle,
    crabe: drawHorrorCrab,
  },
  enlumine: {
    serpentanneaux: drawIlluminatedSerpent,
    pieuvre: drawIlluminatedOctopus,
    baleinesouffle: drawIlluminatedWhale,
    monstregueule: drawIlluminatedGapingMonster,
    dauphin: drawIlluminatedDolphin,
    dorade: drawIlluminatedDorado,
    tortue: drawIlluminatedTurtle,
    crabe: drawIlluminatedCrab,
  },
  ombre: {
    serpentanneaux: drawShadowSerpent,
    pieuvre: drawShadowOctopus,
    baleinesouffle: drawShadowWhale,
    monstregueule: drawShadowGapingMonster,
    dauphin: drawShadowDolphin,
    dorade: drawShadowDorado,
    tortue: drawShadowTurtle,
    crabe: drawShadowCrab,
  },
};

/** Le style enregistré, ou le style par défaut s'il est absent ou inconnu (carte d'une version plus récente). */
export function monsterStyleOf(savedStyle: string | undefined): MonsterStyle {
  return MONSTER_STYLE_CHOICES.some(([style]) => style === savedStyle)
    ? (savedStyle as MonsterStyle)
    : DEFAULT_MONSTER_STYLE;
}

/** Le dessin du monstre `monsterKey` dans ce style, ou rien s'il garde son dessin naïf. */
export function styledMonsterDrawing(monsterKey: string, style: MonsterStyle): StyledMonsterDrawing | undefined {
  return style === 'naif' ? undefined : STYLED_DRAWINGS[style][monsterKey];
}

/** Ce monstre a-t-il des dessins dans les autres styles ? Sinon il reste naïf quoi qu'on choisisse. */
export function hasStyledDrawings(monsterKey: string): boolean {
  return monsterKey in STYLED_DRAWINGS.detaille;
}
