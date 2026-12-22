/**
 * land-monster-styles
 * Les styles de dessin des monstres terrestres : détaillé (le dessin d'origine), naïf, encre de Chine, horrifique,
 * bestiaire enluminé et ombre dans la brume. L'encre de Chine a ses propres dessins au lavis (ink-wash/) ; les autres
 * styles associent des couleurs (rendering-tones) et une façon de dessiner (renderings/) aux volumes de la bête.
 */
import type { MapStyle } from '../../models/style.model.js';
import { BeastPen } from './engraving/beast-pen.js';
import { BeastName, BeastTones, beastTonesFor } from './land-monster-tones.js';
import type { BeastRendering } from './renderings/beast-rendering.js';
import { drawInkWashBeast } from './ink-wash/ink-paintings.js';
import { HORROR_RENDERING } from './renderings/horror-rendering.js';
import { ILLUMINATED_RENDERING } from './renderings/illuminated-rendering.js';
import { createMistRendering } from './renderings/mist-rendering.js';
import { NAIVE_RENDERING } from './renderings/naive-rendering.js';
import { horrorTones, illuminatedTones, mistTones, naiveTones } from './renderings/rendering-tones.js';

/** Les styles, sous la valeur enregistrée dans les cartes. Les mêmes que sur mer, sauf la brume. */
export type LandMonsterStyle = 'detaille' | 'naif' | 'encre' | 'horrifique' | 'enlumine' | 'brume';

/** Style des cartes enregistrées avant ce réglage. */
export const DEFAULT_LAND_MONSTER_STYLE: LandMonsterStyle = 'detaille';

/** Choix proposés : valeur enregistrée et libellé. */
export const LAND_MONSTER_STYLE_CHOICES: [LandMonsterStyle, string][] = [
  ['detaille', 'Détaillé'],
  ['naif', 'Naïf'],
  ['encre', 'Encre de Chine'],
  ['horrifique', 'Horrifique'],
  ['enlumine', 'Bestiaire enluminé'],
  ['brume', 'Ombre dans la brume'],
];

/** Le style enregistré, ou le style par défaut s'il est absent ou inconnu (carte d'une version plus récente). */
export function landMonsterStyleOf(savedStyle: string | undefined): LandMonsterStyle {
  return LAND_MONSTER_STYLE_CHOICES.find(([style]) => style === savedStyle)?.[0] ?? DEFAULT_LAND_MONSTER_STYLE;
}

/** Couleurs et façon de dessiner d'un style. */
interface StyleRecipe {
  tonesFor: (beast: BeastName, mapStyle: MapStyle, bodyColor?: string) => BeastTones;
  createRendering?: () => BeastRendering;
}

/** Recette de chaque style ; l'encre de Chine n'en a pas, ses dessins sont à part. */
const STYLE_RECIPES: Record<Exclude<LandMonsterStyle, 'encre'>, StyleRecipe> = {
  detaille: { tonesFor: beastTonesFor },
  naif: { tonesFor: naiveTones, createRendering: () => NAIVE_RENDERING },
  horrifique: { tonesFor: horrorTones, createRendering: () => HORROR_RENDERING },
  enlumine: { tonesFor: illuminatedTones, createRendering: () => ILLUMINATED_RENDERING },
  brume: { tonesFor: mistTones, createRendering: createMistRendering },
};

/** Dessine une bête dans un style, sur une image transparente à elle seule, avec la couleur de corps choisie s'il y en a une. */
export function drawBeastInStyle(
  context: CanvasRenderingContext2D,
  beast: BeastName,
  drawBeast: (pen: BeastPen) => void,
  monsterStyle: LandMonsterStyle,
  mapStyle: MapStyle,
  bodyColor?: string,
) {
  if (monsterStyle === 'encre') {
    drawInkWashBeast(context, beast, mapStyle, bodyColor);
    return;
  }
  const { tonesFor, createRendering } = STYLE_RECIPES[monsterStyle],
    rendering = createRendering?.(),
    pen = new BeastPen(context, tonesFor(beast, mapStyle, bodyColor), rendering);
  drawBeast(pen);
  rendering?.finish?.(pen, beast);
}
