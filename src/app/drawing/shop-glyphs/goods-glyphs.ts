/**
 * goods-glyphs
 * Pictogrammes des commerces : ce qu'ils vendent, ou ce qu'on y trouve.
 */
import { TAU } from '../../core/constants.js';
import { fillGlyph, GLYPH, GLYPH_LINE, strokeGlyph } from './glyph-pen.js';

/** Pictogrammes des commerces, dans une boîte de -5 à 5. */
export const GOODS_GLYPHS = {
  sac(c: CanvasRenderingContext2D) {
    c.beginPath();
    c.moveTo(-1.4, -3.0);
    c.quadraticCurveTo(-4.6, 0, -3.8, 2.8);
    c.quadraticCurveTo(-3.4, 4.2, 0, 4.2);
    c.quadraticCurveTo(3.4, 4.2, 3.8, 2.8);
    c.quadraticCurveTo(4.6, 0, 1.4, -3.0);
    c.closePath();
    fillGlyph(c);
    // col noué et oreilles
    c.beginPath();
    c.moveTo(-1.5, -3.0);
    c.lineTo(-2.6, -4.6);
    c.lineTo(0, -3.8);
    c.lineTo(2.6, -4.6);
    c.lineTo(1.5, -3.0);
    c.closePath();
    fillGlyph(c);
    c.strokeStyle = GLYPH_LINE;
    c.lineWidth = 0.7;
    c.beginPath();
    c.moveTo(-1.7, -2.9);
    c.lineTo(1.7, -2.9);
    c.stroke();
  },
  feuille(c: CanvasRenderingContext2D) {
    // tige et trois feuilles
    c.beginPath();
    c.moveTo(0, 4.6);
    c.quadraticCurveTo(-0.4, 0, 0.6, -4.2);
    strokeGlyph(c, 0.8);
    const leaf = (ang, len, w) => {
      c.save();
      c.rotate(ang);
      c.beginPath();
      c.moveTo(0, 0);
      c.quadraticCurveTo(w, -len * 0.5, 0, -len);
      c.quadraticCurveTo(-w, -len * 0.5, 0, 0);
      c.closePath();
      fillGlyph(c);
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
  chope(c: CanvasRenderingContext2D) {
    // anse
    c.beginPath();
    c.moveTo(2.0, -1.8);
    c.bezierCurveTo(5.4, -1.8, 5.4, 2.6, 2.0, 2.6);
    strokeGlyph(c, 1.0);
    c.beginPath();
    c.rect(-3.4, -2.6, 5.4, 7);
    fillGlyph(c, '#e8c26a');
    // mousse
    c.beginPath();
    c.arc(-2.4, -3.0, 1.3, Math.PI, 0);
    c.arc(-0.6, -3.5, 1.4, Math.PI, 0);
    c.arc(1.1, -3.0, 1.2, Math.PI, 0);
    c.lineTo(2.3, -2.4);
    c.lineTo(-3.7, -2.4);
    c.closePath();
    fillGlyph(c);
    c.strokeStyle = GLYPH_LINE;
    c.lineWidth = 0.4;
    c.beginPath();
    c.moveTo(-1.6, -1.2);
    c.lineTo(-1.6, 3.4);
    c.moveTo(0.3, -1.2);
    c.lineTo(0.3, 3.4);
    c.stroke();
  },
  lit(c: CanvasRenderingContext2D) {
    // lit vu de côté : tête de lit, matelas, oreiller
    c.beginPath();
    c.rect(-5, -3.6, 1.4, 7.2);
    fillGlyph(c);
    c.beginPath();
    c.rect(-3.6, 0.2, 8.4, 2.0);
    fillGlyph(c);
    c.beginPath();
    c.rect(4.0, 0.2, 0.9, 3.4);
    fillGlyph(c);
    c.beginPath();
    c.ellipse(-1.8, -0.7, 1.6, 0.9, 0, 0, TAU);
    fillGlyph(c);
    c.beginPath();
    c.moveTo(-0.2, 0.2);
    c.quadraticCurveTo(2.2, -1.8, 4.8, 0.2);
    c.closePath();
    fillGlyph(c, '#d8b0a0');
  },
  fiole(c: CanvasRenderingContext2D) {
    c.beginPath();
    c.moveTo(-1.1, -4.4);
    c.lineTo(1.1, -4.4);
    c.lineTo(1.1, -1.4);
    c.arc(0, 1.6, 3.4, -Math.PI / 2 + 0.33, Math.PI * 1.5 - 0.33);
    c.closePath();
    fillGlyph(c);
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
    fillGlyph(c, '#b88a5a');
  },
  pain(c: CanvasRenderingContext2D) {
    c.beginPath();
    c.ellipse(0, 0.6, 5.0, 3.0, -0.12, 0, TAU);
    fillGlyph(c, '#e9bd72');
    c.strokeStyle = GLYPH_LINE;
    c.lineWidth = 0.6;
    c.beginPath();
    for (const x of [-2.4, 0, 2.4]) {
      c.moveTo(x - 0.9, 1.9 - x * 0.12);
      c.lineTo(x + 0.9, -0.7 - x * 0.12);
    }
    c.stroke();
  },
  bague(c: CanvasRenderingContext2D) {
    c.beginPath();
    c.arc(0, 1.4, 3.2, 0, TAU);
    strokeGlyph(c, 1.2, '#f0cf6a');
    c.beginPath();
    c.moveTo(0, -4.8);
    c.lineTo(2.0, -3.0);
    c.lineTo(0, -1.2);
    c.lineTo(-2.0, -3.0);
    c.closePath();
    fillGlyph(c, '#bfe3f0');
  },
  pieces(c: CanvasRenderingContext2D) {
    // pile de pièces et une pièce debout
    for (let i = 0; i < 4; i++) {
      c.beginPath();
      c.ellipse(-1.4, 3.4 - i * 1.4, 3.0, 1.1, 0, 0, TAU);
      fillGlyph(c, '#f0cf6a');
    }
    c.beginPath();
    c.arc(2.6, 0.4, 2.4, 0, TAU);
    fillGlyph(c, '#f0cf6a');
    c.beginPath();
    c.arc(2.6, 0.4, 1.4, 0, TAU);
    c.strokeStyle = GLYPH_LINE;
    c.lineWidth = 0.4;
    c.stroke();
  },
  livre(c: CanvasRenderingContext2D) {
    // livre ouvert et plume
    for (const s of [-1, 1]) {
      c.beginPath();
      c.moveTo(0, -1.6);
      c.quadraticCurveTo(s * 2.4, -2.8, s * 4.8, -2.0);
      c.lineTo(s * 4.8, 3.2);
      c.quadraticCurveTo(s * 2.4, 2.4, 0, 3.6);
      c.closePath();
      fillGlyph(c);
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
    fillGlyph(c, '#d8d0c0');
  },
  poisson(c: CanvasRenderingContext2D) {
    c.beginPath();
    c.moveTo(-3.4, 0);
    c.quadraticCurveTo(0, -3.6, 3.8, 0);
    c.quadraticCurveTo(0, 3.6, -3.4, 0);
    c.closePath();
    fillGlyph(c, '#cfe0e6');
    c.beginPath();
    c.moveTo(-3.0, 0);
    c.lineTo(-5.2, -2.2);
    c.lineTo(-5.2, 2.2);
    c.closePath();
    fillGlyph(c, '#cfe0e6');
    c.beginPath();
    c.arc(2.2, -0.5, 0.45, 0, TAU);
    c.fillStyle = GLYPH_LINE;
    c.fill();
  },
  etoile(c: CanvasRenderingContext2D) {
    c.beginPath();
    for (let i = 0; i < 10; i++) {
      const a = -Math.PI / 2 + (i * Math.PI) / 5,
        r = i % 2 ? 2.0 : 4.8;
      c.lineTo(Math.cos(a) * r, Math.sin(a) * r);
    }
    c.closePath();
    fillGlyph(c);
    c.beginPath();
    c.arc(-3.6, -3.6, 0.6, 0, TAU);
    c.arc(3.8, 3.2, 0.5, 0, TAU);
    c.fillStyle = GLYPH;
    c.fill();
  },
};
