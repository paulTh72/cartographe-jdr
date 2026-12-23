/**
 * shop-assets
 * Commerces et artisans des plans de ville : enseignes rondes à poser
 * sur la carte, avec un pictogramme du métier. L'enseigne reste toujours
 * droite, même tournée, et se peint dans le style de la carte
 * (aquarelle, encre, peint…).
 */
import { TAU } from '../core/constants.js';
import { lightenOrDarken } from '../core/utils/color.util.js';
import { CRAFT_GLYPHS } from './shop-glyphs/craft-glyphs.js';
import { GOODS_GLYPHS } from './shop-glyphs/goods-glyphs.js';
import { circPath, fillShapeInMapStyle } from './watercolor.js';

/** Rayon de l'enseigne, en unités du plan (une maison fait 22 × 16). */
const SIGN_R = 8;

/** Enseigne : disque couleur du métier et pictogramme clair, dessiné droit. */
function sign(c, o, col, glyph: (c) => void) {
  c.save();
  c.rotate(-(o && o.r ? o.r : 0));
  // ombre portée
  c.globalAlpha = 0.28;
  c.fillStyle = '#2a1f16';
  c.beginPath();
  c.arc(1.4, 1.6, SIGN_R, 0, TAU);
  c.fill();
  c.globalAlpha = 1;
  fillShapeInMapStyle(c, circPath(c, 0, 0, SIGN_R), col);
  // cerclage
  c.strokeStyle = lightenOrDarken(col, -0.45);
  c.lineWidth = 0.9;
  c.beginPath();
  c.arc(0, 0, SIGN_R - 0.2, 0, TAU);
  c.stroke();
  c.strokeStyle = 'rgba(255,248,225,.45)';
  c.lineWidth = 0.5;
  c.beginPath();
  c.arc(0, 0, SIGN_R - 1.1, 0, TAU);
  c.stroke();
  // pictogramme dans une boîte de -5 à 5
  c.scale(SIGN_R / 7, SIGN_R / 7);
  c.lineJoin = 'round';
  c.lineCap = 'round';
  glyph(c);
  c.restore();
}

/** Pictogrammes des enseignes, par nom. */
const SHOP_GLYPHS = { ...CRAFT_GLYPHS, ...GOODS_GLYPHS };
type ShopGlyph = keyof typeof SHOP_GLYPHS;

type Shop = { n: string; r: number; d: (c, o) => void };

/** Enseigne seule, à poser sur le plan (toujours droite). */
function shop(n: string, glyph: ShopGlyph, col: string): Shop {
  return { n, r: SIGN_R + 1.5, d: (c, o) => sign(c, o, col, SHOP_GLYPHS[glyph]) };
}

/** Clés préfixées « e_ » pour ne pas se confondre avec les bâtiments (forge, taverne…). */
export const SHOPS: Record<string, Shop> = {
  e_forgeron: shop('Forgeron', 'enclume', '#4f5960'),
  e_magasin: shop('Magasin général', 'sac', '#8a6a3c'),
  e_herboriste: shop('Herboristerie', 'feuille', '#4f7d4a'),
  e_cuir: shop('Travailleur du cuir', 'peau', '#7a4a2c'),
  e_bottier: shop('Bottier', 'botte', '#6b4a7a'),
  e_taverne: shop('Taverne', 'chope', '#a5582e'),
  e_auberge: shop('Auberge', 'lit', '#3f5f86'),
  e_alchimiste: shop('Alchimiste', 'fiole', '#3c7a72'),
  e_boulanger: shop('Boulangerie', 'pain', '#b5813a'),
  e_boucher: shop('Boucherie', 'couperet', '#9a3a34'),
  e_armurier: shop('Armurerie', 'ecu', '#5a5f70'),
  e_tailleur: shop('Tailleur', 'ciseaux', '#8a4a6a'),
  e_ecurie: shop('Écurie', 'fer', '#7a5a34'),
  e_orfevre: shop('Orfèvre', 'bague', '#5a4a7a'),
  e_changeur: shop('Changeur', 'pieces', '#6a6a3a'),
  e_libraire: shop('Libraire, scribe', 'livre', '#4a5a7a'),
  e_poissonnier: shop('Poissonnerie', 'poisson', '#3a6a8a'),
  e_tonnelier: shop('Tonnelier', 'tonneau', '#7a5a3a'),
  e_charpentier: shop('Charpentier', 'marteau', '#8a6a4a'),
  e_mage: shop('Mage', 'etoile', '#3a3a6a'),
};

/** Clés des enseignes, dans l'ordre du catalogue. */
export const SHOP_KEYS = Object.keys(SHOPS);
