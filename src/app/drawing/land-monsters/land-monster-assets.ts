/**
 * land-monster-assets
 * Les monstres terrestres, comme éléments à poser à la main sur la carte du monde. Ils regardent à gauche ou à
 * droite selon le nombre tiré à la pose, comme les monstres marins.
 *
 * Un dessin demande beaucoup de calculs (relief, ombres, écailles) : il est fait une seule fois par bête, par
 * style de monstre, par style de carte et par couleur choisie, dans une image gardée en mémoire, puis recopié
 * sur la carte.
 */
import { activeMapStyle } from '../../core/render-style.js';
import { currentMapLayout } from '../../models/layout.model.js';
import type { MapItem } from '../../models/map.model.js';
import { monsterColorOf } from '../../models/monster-color.model.js';
import { drawChineseDragon } from './chinese-dragon.js';
import { drawDragon } from './dragon.js';
import type { BeastPen } from './engraving/beast-pen.js';
import { drawGiantWolf } from './giant-wolf.js';
import { drawGiantSpider } from './giant-spider.js';
import { drawGriffin } from './griffin.js';
import { drawHeraldicDragon } from './heraldic-dragon.js';
import { drawHydra } from './hydra.js';
import { drawBeastInStyle, LandMonsterStyle, landMonsterStyleOf } from './land-monster-styles.js';
import type { BeastName } from './land-monster-tones.js';
import { drawMinotaur } from './minotaur.js';
import { drawSandWorm } from './sand-worm.js';
import { drawTroll } from './troll.js';
import { createMemoryCanvas } from '../../core/utils/canvas.util.js';

/** Taille sur la carte : unités de carte pour une unité de dessin. */
const DRAWING_SCALE = 1.1;
/** Rayon de l'élément (sélection, place de l'étiquette), en unités de carte. */
const LAND_MONSTER_RADIUS = 60;
/** En dessous de ce nombre tiré à la pose, la bête regarde à gauche. */
const FACING_LEFT_BELOW = 0.5;
/** Cadre d'un dessin, en unités de dessin : le milieu de la bête est à `centerY`. */
const FRAME = { left: -62, top: -57, width: 124, height: 98, centerY: -10 };
/** Finesses possibles des images gardées, en pixels par unité de dessin : au-delà, le zoom est un peu flou. */
const IMAGE_RESOLUTIONS = [4, 8, 14];

/** Au-delà, on oublie la plus ancienne image : essayer beaucoup de couleurs remplirait la mémoire. */
const MAX_BEAST_IMAGES = 60;

/** Image d'une bête déjà dessinée. */
interface BeastImage {
  canvas: HTMLCanvasElement;
  resolution: number;
}

/** Une image par bête, style de monstre, style de carte et couleur, remplacée quand il en faut une plus fine. */
const beastImages = new Map<string, BeastImage>();

/** Le style de dessin d'un monstre terrestre : le sien s'il en a un, sinon celui de la carte. */
export function landMonsterStyleOfItem(item: Partial<MapItem>): LandMonsterStyle {
  return landMonsterStyleOf(item.monsterStyle || currentMapLayout().landMonsterStyle);
}

/** L'image d'une bête (style, carte, couleur choisie), au moins aussi fine que demandé dans la limite du possible. */
function beastImage(
  beast: BeastName,
  drawBeast: (pen: BeastPen) => void,
  monsterStyle: LandMonsterStyle,
  neededResolution: number,
  bodyColor?: string,
) {
  const style = activeMapStyle.current,
    key = [beast, monsterStyle, style.id, bodyColor].join('/'),
    finest = IMAGE_RESOLUTIONS[IMAGE_RESOLUTIONS.length - 1],
    resolution = IMAGE_RESOLUTIONS.find((candidate) => candidate >= neededResolution) || finest,
    known = beastImages.get(key);
  if (known && known.resolution >= resolution) return known.canvas;
  const canvas = createMemoryCanvas();
  canvas.width = FRAME.width * resolution;
  canvas.height = FRAME.height * resolution;
  const context = canvas.getContext('2d');
  context.scale(resolution, resolution);
  context.translate(-FRAME.left, -FRAME.top);
  drawBeastInStyle(context, beast, drawBeast, monsterStyle, style, bodyColor);
  if (beastImages.size >= MAX_BEAST_IMAGES && !known) beastImages.delete(beastImages.keys().next().value);
  beastImages.set(key, { canvas, resolution });
  return canvas;
}

/** Un élément « monstre terrestre » qui recopie l'image de sa bête. */
function landMonsterAsset(beast: BeastName, name: string, drawBeast: (pen: BeastPen) => void) {
  return {
    n: name,
    r: LAND_MONSTER_RADIUS,
    /** Toujours dessiné à la taille choisie, sans taille minimale à l'écran (voir `iconScale`). */
    keepsChosenSize: true,
    d(c: CanvasRenderingContext2D, item: Partial<MapItem>) {
      const facing = (item.v ?? 1) < FACING_LEFT_BELOW ? -1 : 1;
      c.save();
      c.scale(DRAWING_SCALE * facing, DRAWING_SCALE);
      const { a, b } = c.getTransform(),
        image = beastImage(beast, drawBeast, landMonsterStyleOfItem(item), Math.hypot(a, b), monsterColorOf(item));
      c.imageSmoothingEnabled = true;
      c.imageSmoothingQuality = 'high';
      c.drawImage(image, FRAME.left, FRAME.top - FRAME.centerY, FRAME.width, FRAME.height);
      c.restore();
    },
  };
}

/** Les monstres terrestres ; leurs clés sont enregistrées dans les cartes et ne changent plus. */
export const LAND_MONSTER_ASSETS = {
  dragon: landMonsterAsset('dragon', 'Dragon', drawDragon),
  dragonheraldique: landMonsterAsset('heraldicDragon', 'Dragon héraldique', drawHeraldicDragon),
  dragonchinois: landMonsterAsset('chineseDragon', 'Dragon chinois', drawChineseDragon),
  griffon: landMonsterAsset('griffin', 'Griffon', drawGriffin),
  hydre: landMonsterAsset('hydra', 'Hydre', drawHydra),
  loupgeant: landMonsterAsset('giantWolf', 'Loup géant', drawGiantWolf),
  versables: landMonsterAsset('sandWorm', 'Ver des sables', drawSandWorm),
  araigneegeante: landMonsterAsset('giantSpider', 'Araignée géante', drawGiantSpider),
  troll: landMonsterAsset('troll', 'Troll', drawTroll),
  minotaure: landMonsterAsset('minotaur', 'Minotaure', drawMinotaur),
};

/** Clés des monstres terrestres, dans l'ordre du panneau. */
export const LAND_MONSTER_KEYS = Object.keys(LAND_MONSTER_ASSETS);
