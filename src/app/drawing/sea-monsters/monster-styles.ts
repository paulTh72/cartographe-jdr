/**
 * monster-styles
 * Les styles de dessin des monstres marins : naïf (le dessin d'origine), détaillé, encre de Chine, horrifique,
 * bestiaire enluminé, ombre sous l'eau, aquarelle et bêtes de carte marine. Chaque style de carte a le sien par
 * défaut ; on peut en choisir un autre pour toute la carte (dans la mise en page) ou pour un seul monstre (quand
 * on le sélectionne).
 */
import { activeMapStyle } from '../../core/render-style.js';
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
import { drawInkOctopus } from './styles/ink/ink-octopus.js';
import { drawInkGapingMonster, drawInkSerpent } from './styles/ink/ink-serpents.js';
import { drawInkCrab, drawInkTurtle } from './styles/ink/ink-shells.js';
import { drawInkDolphin, drawInkDorado } from './styles/ink/ink-swimmers.js';
import { drawInkWhale } from './styles/ink/ink-whale.js';
import { drawSeaChartDolphin } from './styles/sea-chart/sea-chart-dolphin.js';
import { drawSeaChartOctopus } from './styles/sea-chart/sea-chart-octopus.js';
import { drawSeaChartSerpent } from './styles/sea-chart/sea-chart-serpent.js';
import { drawSeaChartCrab, drawSeaChartTurtle } from './styles/sea-chart/sea-chart-shells.js';
import { drawSeaChartDorado, drawSeaChartGapingMonster } from './styles/sea-chart/sea-chart-swimmers.js';
import { drawSeaChartWhale } from './styles/sea-chart/sea-chart-whale.js';
import {
  drawShadowCrab,
  drawShadowDolphin,
  drawShadowDorado,
  drawShadowGapingMonster,
  drawShadowTurtle,
} from './styles/shadow/shadow-beasts.js';
import { drawShadowOctopus, drawShadowSerpent, drawShadowWhale } from './styles/shadow/shadow-monsters.js';
import { drawWatercolorOctopus } from './styles/watercolor/watercolor-octopus.js';
import { drawWatercolorSerpent } from './styles/watercolor/watercolor-serpent.js';
import { drawWatercolorCrab, drawWatercolorTurtle } from './styles/watercolor/watercolor-shells.js';
import {
  drawWatercolorDolphin,
  drawWatercolorDorado,
  drawWatercolorGapingMonster,
} from './styles/watercolor/watercolor-swimmers.js';
import { drawWatercolorWhale } from './styles/watercolor/watercolor-whale.js';

/** Les styles, sous la valeur enregistrée dans les cartes (champ `monsterStyle`) : elle ne change plus. */
export type MonsterStyle = 'naif' | 'detaille' | 'encre' | 'horrifique' | 'enlumine' | 'ombre' | 'aquarelle' | 'marine';

/** Réglage de la carte quand on n'a rien choisi : ses monstres suivent son style (voir `MAP_STYLE_MONSTERS`). */
export const MONSTER_STYLE_OF_MAP = 'carte';

/** Le dessin des monstres de chaque style de carte, par identifiant de style. Naïf, horrifique et ombre restent des options. */
const MAP_STYLE_MONSTERS: Record<string, MonsterStyle> = {
  aquarelle: 'aquarelle',
  brigandine: 'encre',
  dnd_encre: 'detaille',
  dnd_atlas: 'enlumine',
  pirate: 'marine',
};

/** Choix proposés : valeur enregistrée et libellé. */
export const MONSTER_STYLE_CHOICES: [MonsterStyle, string][] = [
  ['aquarelle', 'Aquarelle'],
  ['detaille', 'Détaillé'],
  ['encre', 'Encre de Chine'],
  ['enlumine', 'Bestiaire enluminé'],
  ['marine', 'Bêtes de carte marine'],
  ['ombre', "Ombre sous l'eau"],
  ['naif', 'Naïf'],
  ['horrifique', 'Horrifique'],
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
    serpentanneaux: drawInkSerpent,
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
  aquarelle: {
    serpentanneaux: drawWatercolorSerpent,
    pieuvre: drawWatercolorOctopus,
    baleinesouffle: drawWatercolorWhale,
    monstregueule: drawWatercolorGapingMonster,
    dauphin: drawWatercolorDolphin,
    dorade: drawWatercolorDorado,
    tortue: drawWatercolorTurtle,
    crabe: drawWatercolorCrab,
  },
  marine: {
    serpentanneaux: drawSeaChartSerpent,
    pieuvre: drawSeaChartOctopus,
    baleinesouffle: drawSeaChartWhale,
    monstregueule: drawSeaChartGapingMonster,
    dauphin: drawSeaChartDolphin,
    dorade: drawSeaChartDorado,
    tortue: drawSeaChartTurtle,
    crabe: drawSeaChartCrab,
  },
};

/**
 * Le style choisi, ou celui du style de carte si on n'a rien choisi ou si la valeur est inconnue
 * (carte d'une version plus récente).
 */
export function monsterStyleOf(savedStyle: string | undefined): MonsterStyle {
  const chosen = MONSTER_STYLE_CHOICES.find(([style]) => style === savedStyle);
  return chosen ? chosen[0] : MAP_STYLE_MONSTERS[activeMapStyle.current.id];
}

/** Le dessin du monstre `monsterKey` dans ce style, ou rien s'il garde son dessin naïf. */
export function styledMonsterDrawing(monsterKey: string, style: MonsterStyle): StyledMonsterDrawing | undefined {
  return style === 'naif' ? undefined : STYLED_DRAWINGS[style][monsterKey];
}

/** Ce monstre a-t-il des dessins dans les autres styles ? Sinon il reste naïf quoi qu'on choisisse. */
export function hasStyledDrawings(monsterKey: string): boolean {
  return monsterKey in STYLED_DRAWINGS.detaille;
}
