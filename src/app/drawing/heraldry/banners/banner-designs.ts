/**
 * banner-designs
 * Les quatre bannières de chaque style de carte.
 */
import { type HeraldryBrush } from '../tools/heraldry-brush.js';
import { type DrawMotif } from './banner-parts.js';
import { drawCrossPennon, drawEagleBanner, drawTowerBanner, drawWarBanner } from './brigandine-banners.js';
import { drawRavenBanner, drawRuneTreeBanner, drawSerpentHanging, drawWolfHide } from './ink-banners.js';
import { drawCrescentBanner, drawPhoenixBanner, drawRadiantBanner, drawRoseTapestry } from './painted-banners.js';
import { drawHourglassPennon, drawOctopusSail, drawSkullFlag, drawWheelFlag } from './pirate-banners.js';
import { drawLilyBanner, drawOakBanner, drawStagBanner, drawSunPennon } from './watercolor-banners.js';

/** Dessine une bannière à la teinture du royaume ; `drawMotif` remplace la figure du modèle. */
export type DrawBanner = (brush: HeraldryBrush, dye: string, drawMotif?: DrawMotif) => void;

const BANNER_DESIGNS: Record<string, DrawBanner[]> = {
  aquarelle: [drawLilyBanner, drawOakBanner, drawSunPennon, drawStagBanner],
  brigandine: [drawEagleBanner, drawWarBanner, drawTowerBanner, drawCrossPennon],
  dnd_encre: [drawRavenBanner, drawWolfHide, drawSerpentHanging, drawRuneTreeBanner],
  dnd_atlas: [drawPhoenixBanner, drawCrescentBanner, drawRadiantBanner, drawRoseTapestry],
  pirate: [drawSkullFlag, drawOctopusSail, drawWheelFlag, drawHourglassPennon],
};

/** Les quatre bannières d'un style. */
export function bannerDesignsOf(styleId: string): DrawBanner[] {
  return BANNER_DESIGNS[styleId] ?? BANNER_DESIGNS.aquarelle;
}
