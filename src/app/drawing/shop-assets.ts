/**
 * shop-assets
 * Commerces et artisans des plans de ville : un bâtiment vu du dessus
 * et une enseigne ronde, accrochée à la façade, qui montre le métier.
 * L'enseigne reste toujours droite, même quand le bâtiment est tourné,
 * et se peint dans le style de la carte (aquarelle, encre, peint…).
 */
import { TAU } from '../core/constants.js';
import { lit } from '../core/utils/color.util.js';
import { gable, hip, chimney, cone, shadowRect } from './city-assets.js';
import { roofOf } from './primitives.js';
import { WINK, pc, pe, pr, wc, wline, wsr } from './watercolor.js';

/** Couleur claire des pictogrammes, et leur contour. */
const GLYPH = '#f6ecd2',
  GLYPH_LINE = 'rgba(40,28,20,.85)',
  IRON = '#3a312b';

/** Rayon de l'enseigne, en unités de bâtiment. */
const SIGN_R = 6.4;

/**
 * Enseigne : potence en fer depuis la façade (x, y0) jusqu'au disque en (x, y),
 * disque couleur du métier, pictogramme clair dessiné droit.
 */
function sign(c, o, x, y, col, glyph: (c) => void) {
  // potence, dans le repère du bâtiment
  c.strokeStyle = IRON;
  c.lineWidth = 0.9;
  c.lineCap = 'round';
  c.beginPath();
  c.moveTo(x, y - SIGN_R - 3.2);
  c.lineTo(x, y - SIGN_R + 0.5);
  c.stroke();
  c.save();
  c.translate(x, y);
  c.rotate(-(o && o.r ? o.r : 0));
  // ombre portée
  c.globalAlpha = 0.28;
  c.fillStyle = '#2a1f16';
  c.beginPath();
  c.arc(1.4, 1.6, SIGN_R, 0, TAU);
  c.fill();
  c.globalAlpha = 1;
  wc(c, pc(c, 0, 0, SIGN_R), col);
  // cerclage
  c.strokeStyle = lit(col, -0.45);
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

export type ShopGlyph = keyof typeof G;

/* ---- petits décors autour des bâtiments ------------------------------ */

function smoke(c, x, y) {
  c.fillStyle = 'rgba(215,215,215,.55)';
  c.beginPath();
  c.arc(x, y, 2.6, 0, TAU);
  c.arc(x + 3, y - 3.4, 3.6, 0, TAU);
  c.fill();
}

function crate(c, x, y, s = 5) {
  wc(c, pr(c, x, y, s, s), '#a37b4b');
  c.strokeStyle = WINK;
  c.lineWidth = 0.5;
  c.beginPath();
  c.moveTo(x, y);
  c.lineTo(x + s, y + s);
  c.moveTo(x + s, y);
  c.lineTo(x, y + s);
  c.stroke();
}

function barrel(c, x, y, r = 2.6) {
  wc(c, pc(c, x, y, r), '#8a5e3a');
  c.strokeStyle = 'rgba(0,0,0,.4)';
  c.lineWidth = 0.5;
  c.beginPath();
  c.arc(x, y, r * 0.6, 0, TAU);
  c.stroke();
}

/** Carré de jardin avec rangs de plantes. */
function garden(c, x, y, w, h, col) {
  wc(c, pr(c, x, y, w, h), '#9c7a52', false);
  for (let i = 0; i < 3; i++) {
    const yy = y + h * (0.22 + i * 0.28);
    for (let xx = x + 1.6; xx < x + w - 1; xx += 2.6) {
      c.fillStyle = lit(col, (wsr() - 0.5) * 0.3);
      c.beginPath();
      c.arc(xx, yy, 1.1, 0, TAU);
      c.fill();
    }
  }
  c.strokeStyle = WINK;
  c.lineWidth = 0.5;
  c.strokeRect(x, y, w, h);
}

/** Cadre de séchage avec une peau tendue. */
function rack(c, x, y, col) {
  c.strokeStyle = '#5a3a24';
  c.lineWidth = 0.8;
  c.strokeRect(x - 3.5, y - 3, 7, 6);
  wc(c, pe(c, x, y, 2.6, 2.2), col, false);
}

/** Enclos (paddock) en pointillé de piquets. */
function paddock(c, x, y, w, h) {
  wc(c, pr(c, x, y, w, h), '#c8b27a', false);
  c.strokeStyle = '#5a3a24';
  c.lineWidth = 0.6;
  c.setLineDash([1.6, 1.2]);
  c.strokeRect(x, y, w, h);
  c.setLineDash([]);
}

/* ---- catalogue -------------------------------------------------------- */

type Shop = { n: string; r: number; glyph: ShopGlyph; sign: string; d: (c, o) => void };

/** Bâtiment à pignon + enseigne devant la façade sud (y positif). */
function shop(n: string, glyph: ShopGlyph, signCol: string, w: number, h: number, body: (c, o) => void, sx = 0): Shop {
  return {
    n,
    r: Math.max(w, h) / 2 + 3,
    glyph,
    sign: signCol,
    d(c, o) {
      body(c, o);
      sign(c, o, sx, h / 2 + SIGN_R + 2.4, signCol, G[glyph]);
    },
  };
}

export const SHOPS: Record<string, Shop> = {
  forgeron: shop('Forgeron', 'enclume', '#4f5960', 24, 18, (c) => {
    hip(c, 24, 18, '#636d74');
    wc(c, pr(c, 4, -7, 5, 5), '#3b3633');
    smoke(c, 9, -11);
  }),
  magasin: shop('Magasin général', 'sac', '#8a6a3c', 30, 20, (c, o) => {
    gable(c, 30, 20, roofOf(o));
    crate(c, 10, 11, 4.6);
    barrel(c, -11, 13);
    chimney(c, -8, -5);
  }),
  herboriste: shop('Herboristerie', 'feuille', '#4f7d4a', 20, 14, (c) => {
    garden(c, -14, -11, 9, 22, '#5d9a4e');
    c.save();
    c.translate(4, 0);
    gable(c, 20, 14, '#cfa75e');
    c.restore();
  }, 4),
  tanneur: shop('Travailleur du cuir', 'peau', '#7a4a2c', 22, 16, (c, o) => {
    gable(c, 22, 16, roofOf(o));
    rack(c, -16, -3, '#d2a86e');
    rack(c, 16, -3, '#c08c58');
    // cuves de tannage
    for (const x of [-17, 17]) wc(c, pc(c, x, 7, 2.6), '#6b4a2a');
  }),
  bottier: shop('Bottier', 'botte', '#6b4a7a', 18, 14, (c, o) => {
    gable(c, 18, 14, roofOf(o));
    chimney(c, 4, -3);
  }),
  taverne: shop('Taverne', 'chope', '#a5582e', 30, 20, (c, o) => {
    gable(c, 30, 20, roofOf(o));
    chimney(c, -9, -5);
    barrel(c, 12, 12.5);
  }),
  auberge: shop('Auberge', 'lit', '#3f5f86', 34, 22, (c, o) => {
    c.save();
    c.translate(-12, 4);
    c.rotate(Math.PI / 2);
    gable(c, 18, 12, roofOf(o));
    c.restore();
    gable(c, 34, 16, roofOf(o));
    chimney(c, 8, -4);
    chimney(c, -6, -4);
  }),
  alchimiste: shop('Alchimiste', 'fiole', '#3c7a72', 16, 16, (c) => {
    cone(c, 0, 0, 8, '#5d6a8a');
    wc(c, pc(c, -9, 6, 2.2), '#7fc7a0');
  }),
  boulanger: shop('Boulangerie', 'pain', '#b5813a', 22, 16, (c, o) => {
    gable(c, 22, 16, roofOf(o));
    // four à pain en dôme
    wc(c, pc(c, 14, -2, 4.4), '#c9a98a');
    smoke(c, 15, -8);
  }),
  boucher: shop('Boucherie', 'couperet', '#9a3a34', 22, 16, (c, o) => {
    gable(c, 22, 16, roofOf(o));
    chimney(c, -5, -4);
  }),
  armurier: shop('Armurerie', 'ecu', '#5a5f70', 26, 18, (c) => {
    hip(c, 26, 18, '#58646e');
    wc(c, pr(c, -10, -7, 5, 5), '#3b3633');
    smoke(c, -9, -11);
  }),
  tailleur: shop('Tailleur', 'ciseaux', '#8a4a6a', 20, 14, (c, o) => {
    gable(c, 20, 14, roofOf(o));
  }),
  ecurie: shop('Écurie', 'fer', '#7a5a34', 34, 14, (c) => {
    paddock(c, -17, -22, 34, 13);
    gable(c, 34, 14, '#c9a45c');
  }),
  orfevre: shop('Orfèvre', 'bague', '#5a4a7a', 20, 16, (c) => {
    hip(c, 20, 16, '#5d6a73');
  }),
  changeur: shop('Changeur', 'pieces', '#6a6a3a', 24, 20, (c) => {
    shadowRect(c, 24, 20);
    hip(c, 24, 20, '#7b6a5a');
  }),
  libraire: shop('Libraire, scribe', 'livre', '#4a5a7a', 20, 14, (c, o) => {
    gable(c, 20, 14, roofOf(o));
  }),
  poissonnier: shop('Poissonnerie', 'poisson', '#3a6a8a', 22, 14, (c, o) => {
    gable(c, 22, 14, roofOf(o));
    // étal sous auvent rayé
    for (let s = 0; s < 4; s++) wc(c, pr(c, -15 + s * 2.4, -5, 2.4, 10), s % 2 ? '#f3ead7' : '#3d6c9c', false);
  }),
  tonnelier: shop('Tonnelier', 'tonneau', '#7a5a3a', 22, 16, (c, o) => {
    gable(c, 22, 16, roofOf(o));
    barrel(c, 14, 4);
    barrel(c, 15, -2);
    barrel(c, -14, 3);
  }),
  menuisier: shop('Charpentier', 'marteau', '#8a6a4a', 24, 16, (c, o) => {
    gable(c, 24, 16, roofOf(o));
    // tas de planches
    wline(c, '#b88a5a', 1.4, 0.9, [
      [-14, -4, -14, 6],
      [-16, -4, -16, 6],
      [-12, -4, -12, 6],
    ]);
  }),
  mage: shop('Tour de mage', 'etoile', '#3a3a6a', 18, 18, (c) => {
    cone(c, 0, 0, 9, '#3f4a7a');
    c.fillStyle = '#efe0ad';
    c.beginPath();
    c.arc(0, 0, 1.4, 0, TAU);
    c.fill();
  }),
};

/** Ordre d'affichage dans la palette. */
export const SHOP_KEYS = Object.keys(SHOPS);

/** Pour l'aperçu : dessine seulement l'enseigne d'un métier. */
export function drawSignOnly(c, key: string) {
  const s = SHOPS[key];
  sign(c, { r: 0 }, 0, 0, s.sign, G[s.glyph]);
}
