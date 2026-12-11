/**
 * monster-assets
 * Les monstres marins gravés de la carte du monde, comme éléments à poser sur la mer, à la manière des
 * cartes du XVIe siècle. Ils prennent la couleur de la mer sous eux, comme les grandes vagues, et
 * regardent à gauche ou à droite selon le nombre tiré à la pose.
 */
import { waveTonesAt } from '../sea-waves/wave-tones.js';
import type { WaveTones } from '../sea-waves/wave-tones.js';
import type { MapItem } from '../../models/map.model.js';
import { drawGapingMonster, drawSpoutingWhale } from './whales.js';
import { drawDorado, drawFlyingFish, drawSchoolOfFish } from './fishes.js';
import { drawHeraldicDolphin, drawGiantOctopus, drawSeaSerpentCoils } from './serpents.js';

/** Les dessins sont faits petits ; ils sont agrandis d'autant pour être à la taille d'une île. */
const MONSTER_DRAWING_SCALE = 2.8;
/** Rayon de l'élément (sélection, place de l'étiquette), en unités de carte. */
const MONSTER_RADIUS = 90;
/** En dessous de ce nombre tiré à la pose, la bête regarde à gauche. */
const FACING_LEFT_BELOW = 0.5;

type MonsterDrawing = (c: CanvasRenderingContext2D, tones: WaveTones) => void;

/** Un élément « monstre » qui dessine `drawing` aux couleurs de la mer sous lui. */
function monsterAsset(name: string, drawing: MonsterDrawing) {
  return {
    n: name,
    r: MONSTER_RADIUS,
    d(c: CanvasRenderingContext2D, item: Partial<MapItem>) {
      const tones = waveTonesAt(item.x, item.y),
        facing = (item.v ?? 1) < FACING_LEFT_BELOW ? -1 : 1;
      c.save();
      c.scale(MONSTER_DRAWING_SCALE * facing, MONSTER_DRAWING_SCALE);
      drawing(c, tones);
      c.restore();
    },
  };
}

/** Les monstres marins ; leurs clés sont enregistrées dans les cartes et ne changent plus. */
export const MONSTER_ASSETS = {
  baleinesouffle: monsterAsset('Baleine qui souffle', drawSpoutingWhale),
  monstregueule: monsterAsset('Monstre à gueule ouverte', drawGapingMonster),
  serpentanneaux: monsterAsset('Serpent de mer', drawSeaSerpentCoils),
  pieuvre: monsterAsset('Pieuvre géante', drawGiantOctopus),
  dauphin: monsterAsset('Dauphin des cartes', drawHeraldicDolphin),
  dorade: monsterAsset('Dorade', drawDorado),
  poissonsvolants: monsterAsset('Poissons volants', drawFlyingFish),
  bancpoissons: monsterAsset('Banc de poissons', drawSchoolOfFish),
};

/** Clés des monstres marins, dans l'ordre du panneau. */
export const MONSTER_KEYS = Object.keys(MONSTER_ASSETS);
