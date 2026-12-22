/**
 * land-monster-styles
 * Les styles de dessin des monstres terrestres : détaillé (le dessin d'origine), naïf, encre de Chine, horrifique, bestiaire
 * enluminé et ombre dans la brume. Chacun associe des couleurs (rendering-tones) et une façon de dessiner (renderings/).
 */
import type { MapStyle } from '../../models/style.model.js';
import { BeastPen } from './engraving/beast-pen.js';
import { BeastName, BeastTones, beastTonesFor } from './land-monster-tones.js';
import type { BeastRendering } from './renderings/beast-rendering.js';
import { HORROR_RENDERING } from './renderings/horror-rendering.js';
import { ILLUMINATED_RENDERING } from './renderings/illuminated-rendering.js';
import { INK_RENDERING } from './renderings/ink-rendering.js';
import { createMistRendering } from './renderings/mist-rendering.js';
import { NAIVE_RENDERING } from './renderings/naive-rendering.js';
import { horrorTones, illuminatedTones, inkTones, mistTones, naiveTones } from './renderings/rendering-tones.js';

/** Les styles ; les mêmes valeurs que pour les monstres marins, sauf la brume. */
export type LandMonsterStyle = 'detaille' | 'naif' | 'encre' | 'horrifique' | 'enlumine' | 'brume';

/** Couleurs et façon de dessiner d'un style. */
interface StyleRecipe {
  tonesFor: (beast: BeastName, mapStyle: MapStyle) => BeastTones;
  createRendering?: () => BeastRendering;
}

const STYLE_RECIPES: Record<LandMonsterStyle, StyleRecipe> = {
  detaille: { tonesFor: beastTonesFor },
  naif: { tonesFor: naiveTones, createRendering: () => NAIVE_RENDERING },
  encre: { tonesFor: inkTones, createRendering: () => INK_RENDERING },
  horrifique: { tonesFor: horrorTones, createRendering: () => HORROR_RENDERING },
  enlumine: { tonesFor: illuminatedTones, createRendering: () => ILLUMINATED_RENDERING },
  brume: { tonesFor: mistTones, createRendering: createMistRendering },
};

/** Dessine une bête dans un style, sur une image transparente à elle seule. */
export function drawBeastInStyle(
  context: CanvasRenderingContext2D,
  beast: BeastName,
  drawBeast: (pen: BeastPen) => void,
  monsterStyle: LandMonsterStyle,
  mapStyle: MapStyle,
) {
  const { tonesFor, createRendering } = STYLE_RECIPES[monsterStyle],
    rendering = createRendering?.(),
    pen = new BeastPen(context, tonesFor(beast, mapStyle), rendering);
  drawBeast(pen);
  rendering?.finish?.(pen, beast);
}
