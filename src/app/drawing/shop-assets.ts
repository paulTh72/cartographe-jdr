/**
 * shop-assets
 * Commerces et artisans des plans de ville : enseignes rondes à poser
 * sur la carte, avec un pictogramme du métier. L'enseigne reste toujours
 * droite, même tournée, et se peint dans le style de la carte
 * (aquarelle, encre, peint…).
 */
import { TAU } from '../core/constants.js';
import { lightenOrDarken } from '../core/utils/color.util.js';
import { circPath, fillShapeInMapStyle } from './watercolor.js';

/** Couleur claire des pictogrammes, et leur contour. */
const GLYPH = '#f6ecd2',
  GLYPH_LINE = 'rgba(40,28,20,.85)';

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

/** Remplit le chemin courant en clair cerné de sombre. */
function gf(c, f = GLYPH) {
  c.fillStyle = f;
  c.fill();
  c.strokeStyle = GLYPH_LINE;
  c.lineWidth = 0.6;
  c.stroke();
}

/** Trait clair épais cerné de sombre (pour les formes en ligne). */
function gl(c, w, f = GLYPH) {
  c.strokeStyle = GLYPH_LINE;
  c.lineWidth = w + 1.1;
  c.stroke();
  c.strokeStyle = f;
  c.lineWidth = w;
  c.stroke();
}

/* ---- pictogrammes ------------------------------------------------------ */

const G = {
  enclume(c) {
    c.beginPath();
    c.moveTo(-5, -2.6);
    c.lineTo(3.8, -2.6);
    c.quadraticCurveTo(5.2, -2.4, 5.2, -1.4);
    c.lineTo(1.6, -0.4);
    c.lineTo(1.2, 1.4);
    c.lineTo(2.8, 3.4);
    c.lineTo(-2.8, 3.4);
    c.lineTo(-1.2, 1.4);
    c.lineTo(-1.6, -0.4);
    c.quadraticCurveTo(-4.4, -0.6, -5, -2.6);
    c.closePath();
    gf(c);
  },
  sac(c) {
    c.beginPath();
    c.moveTo(-1.4, -3.0);
    c.quadraticCurveTo(-4.6, 0, -3.8, 2.8);
    c.quadraticCurveTo(-3.4, 4.2, 0, 4.2);
    c.quadraticCurveTo(3.4, 4.2, 3.8, 2.8);
    c.quadraticCurveTo(4.6, 0, 1.4, -3.0);
    c.closePath();
    gf(c);
    // col noué et oreilles
    c.beginPath();
    c.moveTo(-1.5, -3.0);
    c.lineTo(-2.6, -4.6);
    c.lineTo(0, -3.8);
    c.lineTo(2.6, -4.6);
    c.lineTo(1.5, -3.0);
    c.closePath();
    gf(c);
    c.strokeStyle = GLYPH_LINE;
    c.lineWidth = 0.7;
    c.beginPath();
    c.moveTo(-1.7, -2.9);
    c.lineTo(1.7, -2.9);
    c.stroke();
  },
  feuille(c) {
    // tige et trois feuilles
    c.beginPath();
    c.moveTo(0, 4.6);
    c.quadraticCurveTo(-0.4, 0, 0.6, -4.2);
    gl(c, 0.8);
    const leaf = (ang, len, w) => {
      c.save();
      c.rotate(ang);
      c.beginPath();
      c.moveTo(0, 0);
      c.quadraticCurveTo(w, -len * 0.5, 0, -len);
      c.quadraticCurveTo(-w, -len * 0.5, 0, 0);
      c.closePath();
      gf(c);
      c.strokeStyle = GLYPH_LINE;
      c.lineWidth = 0.4;
      c.beginPath();
      c.moveTo(0, -0.3);
      c.lineTo(0, -len * 0.8);
      c.stroke();
      c.restore();
    };
    c.save();
    c.translate(0.1, 1.4);
    leaf(-0.95, 4.6, 1.9);
    leaf(0.95, 4.6, 1.9);
    c.restore();
    c.save();
    c.translate(0.3, -0.8);
    leaf(0.05, 4.4, 1.9);
    c.restore();
  },
  peau(c) {
    // peau tendue (cuir)
    c.beginPath();
    c.moveTo(0, -4.8);
    c.quadraticCurveTo(1.6, -3.6, 3.4, -4.4);
    c.quadraticCurveTo(3.2, -2.4, 4.6, -1.2);
    c.quadraticCurveTo(3.0, 0.6, 3.6, 2.8);
    c.quadraticCurveTo(2.0, 2.8, 1.4, 4.8);
    c.quadraticCurveTo(0, 3.8, -1.4, 4.8);
    c.quadraticCurveTo(-2.0, 2.8, -3.6, 2.8);
    c.quadraticCurveTo(-3.0, 0.6, -4.6, -1.2);
    c.quadraticCurveTo(-3.2, -2.4, -3.4, -4.4);
    c.quadraticCurveTo(-1.6, -3.6, 0, -4.8);
    c.closePath();
    gf(c, '#e9c89a');
    // coutures
    c.setLineDash([0.7, 0.7]);
    c.strokeStyle = GLYPH_LINE;
    c.lineWidth = 0.4;
    c.beginPath();
    c.ellipse(0, 0, 2.2, 2.9, 0, 0, TAU);
    c.stroke();
    c.setLineDash([]);
  },
  botte(c) {
    c.beginPath();
    c.moveTo(-2.6, -4.8);
    c.lineTo(1.4, -4.8);
    c.lineTo(1.4, 0.8);
    c.quadraticCurveTo(4.8, 1.2, 5.0, 3.2);
    c.lineTo(5.0, 3.9);
    c.lineTo(-3.0, 3.9);
    c.lineTo(-3.0, 2.6);
    c.lineTo(-2.6, -4.8);
    c.closePath();
    gf(c);
    c.strokeStyle = GLYPH_LINE;
    c.lineWidth = 0.6;
    c.beginPath();
    c.moveTo(-2.7, -3.2);
    c.lineTo(1.4, -3.2);
    c.moveTo(-3.0, 3.0);
    c.lineTo(5.0, 3.0);
    c.stroke();
  },
  chope(c) {
    // anse
    c.beginPath();
    c.moveTo(2.0, -1.8);
    c.bezierCurveTo(5.4, -1.8, 5.4, 2.6, 2.0, 2.6);
    gl(c, 1.0);
    c.beginPath();
    c.rect(-3.4, -2.6, 5.4, 7);
    gf(c, '#e8c26a');
    // mousse
    c.beginPath();
    c.arc(-2.4, -3.0, 1.3, Math.PI, 0);
    c.arc(-0.6, -3.5, 1.4, Math.PI, 0);
    c.arc(1.1, -3.0, 1.2, Math.PI, 0);
    c.lineTo(2.3, -2.4);
    c.lineTo(-3.7, -2.4);
    c.closePath();
    gf(c);
    c.strokeStyle = GLYPH_LINE;
    c.lineWidth = 0.4;
    c.beginPath();
    c.moveTo(-1.6, -1.2);
    c.lineTo(-1.6, 3.4);
    c.moveTo(0.3, -1.2);
    c.lineTo(0.3, 3.4);
    c.stroke();
  },
  lit(c) {
    // lit vu de côté : tête de lit, matelas, oreiller
    c.beginPath();
    c.rect(-5, -3.6, 1.4, 7.2);
    gf(c);
    c.beginPath();
    c.rect(-3.6, 0.2, 8.4, 2.0);
    gf(c);
    c.beginPath();
    c.rect(4.0, 0.2, 0.9, 3.4);
    gf(c);
    c.beginPath();
    c.ellipse(-1.8, -0.7, 1.6, 0.9, 0, 0, TAU);
    gf(c);
    c.beginPath();
    c.moveTo(-0.2, 0.2);
    c.quadraticCurveTo(2.2, -1.8, 4.8, 0.2);
    c.closePath();
    gf(c, '#d8b0a0');
  },
  fiole(c) {
    c.beginPath();
    c.moveTo(-1.1, -4.4);
    c.lineTo(1.1, -4.4);
    c.lineTo(1.1, -1.4);
    c.arc(0, 1.6, 3.4, -Math.PI / 2 + 0.33, Math.PI * 1.5 - 0.33);
    c.closePath();
    gf(c);
    // liquide
    c.save();
    c.beginPath();
    c.arc(0, 1.6, 3.4, 0, TAU);
    c.clip();
    c.beginPath();
    c.rect(-4, 1.0, 8, 5);
    c.fillStyle = '#7fc7a0';
    c.fill();
    c.restore();
    c.strokeStyle = GLYPH_LINE;
    c.lineWidth = 0.6;
    c.beginPath();
    c.arc(0, 1.6, 3.4, -Math.PI / 2 + 0.33, Math.PI * 1.5 - 0.33);
    c.stroke();
    c.beginPath();
    c.rect(-1.5, -5.0, 3.0, 1.0);
    gf(c, '#b88a5a');
  },
  pain(c) {
    c.beginPath();
    c.ellipse(0, 0.6, 5.0, 3.0, -0.12, 0, TAU);
    gf(c, '#e9bd72');
    c.strokeStyle = GLYPH_LINE;
    c.lineWidth = 0.6;
    c.beginPath();
    for (const x of [-2.4, 0, 2.4]) {
      c.moveTo(x - 0.9, 1.9 - x * 0.12);
      c.lineTo(x + 0.9, -0.7 - x * 0.12);
    }
    c.stroke();
  },
  couperet(c) {
    c.beginPath();
    c.moveTo(-4.6, -3.6);
    c.lineTo(2.2, -3.6);
    c.lineTo(2.2, 1.6);
    c.quadraticCurveTo(-1.4, 2.6, -4.6, 1.4);
    c.closePath();
    gf(c);
    c.beginPath();
    c.arc(-3.0, -2.0, 0.6, 0, TAU);
    c.fillStyle = GLYPH_LINE;
    c.fill();
    c.beginPath();
    c.rect(2.2, -2.6, 2.8, 1.6);
    gf(c, '#b88a5a');
  },
  ecu(c) {
    // épée derrière un écu
    c.beginPath();
    c.moveTo(-4.2, -4.6);
    c.lineTo(4.2, 4.6);
    gl(c, 0.9);
    c.beginPath();
    c.moveTo(-4.6, -2.6);
    c.lineTo(-2.4, -4.8);
    gl(c, 0.8);
    c.beginPath();
    c.moveTo(-3.6, -3.2);
    c.lineTo(3.6, -3.2);
    c.lineTo(3.6, 0.2);
    c.quadraticCurveTo(3.4, 3.4, 0, 4.8);
    c.quadraticCurveTo(-3.4, 3.4, -3.6, 0.2);
    c.closePath();
    gf(c);
    c.strokeStyle = GLYPH_LINE;
    c.lineWidth = 0.5;
    c.beginPath();
    c.moveTo(0, -3.2);
    c.lineTo(0, 4.6);
    c.moveTo(-3.6, 0);
    c.lineTo(3.6, 0);
    c.stroke();
  },
  ciseaux(c) {
    c.beginPath();
    c.moveTo(-3.4, -4.6);
    c.lineTo(2.0, 1.6);
    gl(c, 0.9);
    c.beginPath();
    c.moveTo(3.4, -4.6);
    c.lineTo(-2.0, 1.6);
    gl(c, 0.9);
    for (const x of [-2.4, 2.4]) {
      c.beginPath();
      c.arc(x, 3.0, 1.4, 0, TAU);
      gl(c, 0.9);
    }
  },
  fer(c) {
    // fer à cheval, ouverture vers le haut (porte-bonheur)
    c.beginPath();
    c.moveTo(-3.4, -4.0);
    c.lineTo(-3.4, 0);
    c.arc(0, 0, 3.4, Math.PI, 0, true);
    c.lineTo(3.4, -4.0);
    gl(c, 1.6);
    c.fillStyle = GLYPH_LINE;
    for (const [x, y] of [
      [-3.4, -2.2],
      [-2.4, 2.4],
      [3.4, -2.2],
      [2.4, 2.4],
    ]) {
      c.beginPath();
      c.arc(x, y, 0.35, 0, TAU);
      c.fill();
    }
  },
  bague(c) {
    c.beginPath();
    c.arc(0, 1.4, 3.2, 0, TAU);
    gl(c, 1.2, '#f0cf6a');
    c.beginPath();
    c.moveTo(0, -4.8);
    c.lineTo(2.0, -3.0);
    c.lineTo(0, -1.2);
    c.lineTo(-2.0, -3.0);
    c.closePath();
    gf(c, '#bfe3f0');
  },
  pieces(c) {
    // pile de pièces et une pièce debout
    for (let i = 0; i < 4; i++) {
      c.beginPath();
      c.ellipse(-1.4, 3.4 - i * 1.4, 3.0, 1.1, 0, 0, TAU);
      gf(c, '#f0cf6a');
    }
    c.beginPath();
    c.arc(2.6, 0.4, 2.4, 0, TAU);
    gf(c, '#f0cf6a');
    c.beginPath();
    c.arc(2.6, 0.4, 1.4, 0, TAU);
    c.strokeStyle = GLYPH_LINE;
    c.lineWidth = 0.4;
    c.stroke();
  },
  livre(c) {
    // livre ouvert et plume
    for (const s of [-1, 1]) {
      c.beginPath();
      c.moveTo(0, -1.6);
      c.quadraticCurveTo(s * 2.4, -2.8, s * 4.8, -2.0);
      c.lineTo(s * 4.8, 3.2);
      c.quadraticCurveTo(s * 2.4, 2.4, 0, 3.6);
      c.closePath();
      gf(c);
    }
    c.strokeStyle = GLYPH_LINE;
    c.lineWidth = 0.35;
    c.beginPath();
    for (const s of [-1, 1])
      for (const y of [-0.4, 0.8, 2.0]) {
        c.moveTo(s * 1.0, y);
        c.lineTo(s * 3.8, y - 0.3);
      }
    c.stroke();
    c.beginPath();
    c.moveTo(1.8, -1.8);
    c.quadraticCurveTo(3.4, -5.4, 5.0, -5.2);
    c.quadraticCurveTo(4.4, -3.4, 1.8, -1.8);
    c.closePath();
    gf(c, '#d8d0c0');
  },
  poisson(c) {
    c.beginPath();
    c.moveTo(-3.4, 0);
    c.quadraticCurveTo(0, -3.6, 3.8, 0);
    c.quadraticCurveTo(0, 3.6, -3.4, 0);
    c.closePath();
    gf(c, '#cfe0e6');
    c.beginPath();
    c.moveTo(-3.0, 0);
    c.lineTo(-5.2, -2.2);
    c.lineTo(-5.2, 2.2);
    c.closePath();
    gf(c, '#cfe0e6');
    c.beginPath();
    c.arc(2.2, -0.5, 0.45, 0, TAU);
    c.fillStyle = GLYPH_LINE;
    c.fill();
  },
  etoile(c) {
    c.beginPath();
    for (let i = 0; i < 10; i++) {
      const a = -Math.PI / 2 + (i * Math.PI) / 5,
        r = i % 2 ? 2.0 : 4.8;
      c.lineTo(Math.cos(a) * r, Math.sin(a) * r);
    }
    c.closePath();
    gf(c);
    c.beginPath();
    c.arc(-3.6, -3.6, 0.6, 0, TAU);
    c.arc(3.8, 3.2, 0.5, 0, TAU);
    c.fillStyle = GLYPH;
    c.fill();
  },
  marteau(c) {
    c.beginPath();
    c.moveTo(-3.2, 4.4);
    c.lineTo(2.0, -0.8);
    gl(c, 1.1, '#d9b27a');
    c.save();
    c.translate(2.0, -1.0);
    c.rotate(Math.PI / 4);
    c.beginPath();
    c.rect(-3.6, -1.4, 7.0, 2.6);
    gf(c);
    c.restore();
  },
  tonneau(c) {
    c.beginPath();
    c.moveTo(-2.8, -4.4);
    c.quadraticCurveTo(-4.6, 0, -2.8, 4.4);
    c.lineTo(2.8, 4.4);
    c.quadraticCurveTo(4.6, 0, 2.8, -4.4);
    c.closePath();
    gf(c, '#e2b47a');
    c.strokeStyle = GLYPH_LINE;
    c.lineWidth = 0.7;
    c.beginPath();
    c.moveTo(-3.6, -2.2);
    c.lineTo(3.6, -2.2);
    c.moveTo(-3.6, 2.2);
    c.lineTo(3.6, 2.2);
    c.stroke();
  },
};

type ShopGlyph = keyof typeof G;

/* ---- catalogue -------------------------------------------------------- */

type Shop = { n: string; r: number; d: (c, o) => void };

/** Enseigne seule, à poser sur le plan (toujours droite). */
function shop(n: string, glyph: ShopGlyph, col: string): Shop {
  return { n, r: SIGN_R + 1.5, d: (c, o) => sign(c, o, col, G[glyph]) };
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

export const SHOP_KEYS = Object.keys(SHOPS);
