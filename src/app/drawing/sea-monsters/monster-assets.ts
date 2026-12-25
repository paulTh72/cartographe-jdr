/**
 * monster-assets
 * Les monstres marins gravés de la carte du monde, comme éléments à poser sur la mer, à la manière des
 * cartes du XVIe siècle. Ils prennent la couleur choisie, sinon celle de la mer sous eux, comme les grandes vagues, et
 * regardent à gauche ou à droite selon le nombre tiré à la pose. Leur style de dessin (voir monster-styles)
 * est celui choisi sur le monstre, sinon celui de la carte.
 */
import { monsterTonesFromColor, waveTonesAt } from '../sea-waves/wave-tones.js';
import type { WaveTones } from '../sea-waves/wave-tones.js';
import type { MapItem } from '../../models/map.model.js';
import { monsterColorOf } from '../../models/monster-color.model.js';
import { drawSpoutingWhale } from './whale.js';
import { drawGapingMonster } from './gaping-monster.js';
import { drawGiantTurtle } from './turtle.js';
import { drawGiantCrab } from './crab.js';
import { moodOf } from './moods.js';
import type { Mood } from './moods.js';
import { drawDorado } from './fishes.js';
import { drawHeraldicDolphin } from './dolphin.js';
import { drawGiantOctopus } from './octopus.js';
import { drawSeaSerpentCoils } from './serpents.js';
import { currentMapLayout } from '../../models/layout.model.js';
import { MonsterStyle, monsterStyleOf, styledMonsterDrawing } from './monster-styles.js';

/** Les dessins sont faits petits ; ils sont agrandis d'autant pour être à la taille d'une île. */
const MONSTER_DRAWING_SCALE = 2.8;
/** Rayon de l'élément (sélection, place de l'étiquette), en unités de carte. */
const MONSTER_RADIUS = 90;
/** En dessous de ce nombre tiré à la pose, la bête regarde à gauche. */
const FACING_LEFT_BELOW = 0.5;

type MonsterDrawing = (c: CanvasRenderingContext2D, tones: WaveTones, mood: Mood) => void;

/** Le style de dessin d'un monstre : le sien s'il en a un, sinon celui de la carte. */
export function monsterStyleOfItem(item: Partial<MapItem>): MonsterStyle {
  return monsterStyleOf(item.monsterStyle || currentMapLayout().monsterStyle);
}

/** Un élément « monstre » : `naiveDrawing` ou son dessin dans le style choisi, à sa couleur ou à celle de la mer. */
function monsterAsset(key: string, name: string, naiveDrawing: MonsterDrawing) {
  return {
    n: name,
    r: MONSTER_RADIUS,
    /** Toujours dessiné à la taille choisie, sans taille minimale à l'écran (voir `iconScale`). */
    keepsChosenSize: true,
    d(c: CanvasRenderingContext2D, item: Partial<MapItem>) {
      const seaTones = waveTonesAt(item.x, item.y),
        color = monsterColorOf(item),
        tones = color ? monsterTonesFromColor(color, seaTones) : seaTones,
        facing = (item.v ?? 1) < FACING_LEFT_BELOW ? -1 : 1,
        styledDrawing = styledMonsterDrawing(key, monsterStyleOfItem(item));
      c.save();
      c.scale(MONSTER_DRAWING_SCALE * facing, MONSTER_DRAWING_SCALE);
      if (styledDrawing) styledDrawing(c, tones);
      else naiveDrawing(c, tones, moodOf(item.mood));
      c.restore();
    },
  };
}

/** Les monstres marins ; leurs clés sont enregistrées dans les cartes et ne changent plus. */
export const MONSTER_ASSETS = {
  baleinesouffle: monsterAsset('baleinesouffle', 'Baleine qui souffle', drawSpoutingWhale),
  monstregueule: monsterAsset('monstregueule', 'Monstre à gueule ouverte', drawGapingMonster),
  serpentanneaux: monsterAsset('serpentanneaux', 'Serpent de mer', drawSeaSerpentCoils),
  pieuvre: monsterAsset('pieuvre', 'Pieuvre géante', drawGiantOctopus),
  dauphin: monsterAsset('dauphin', 'Dauphin des cartes', drawHeraldicDolphin),
  dorade: monsterAsset('dorade', 'Dorade', drawDorado),
  tortue: monsterAsset('tortue', 'Tortue géante', drawGiantTurtle),
  crabe: monsterAsset('crabe', 'Crabe géant', drawGiantCrab),
};

/** Clés des monstres marins, dans l'ordre du panneau. */
export const MONSTER_KEYS = Object.keys(MONSTER_ASSETS);
