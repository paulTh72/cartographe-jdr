/**
 * craft-glyphs
 * Pictogrammes des artisans : forgeron, cuir, bottier, boucher, armurier, tailleur, écurie, charpentier, tonnelier.
 */
import { TAU } from '../../core/constants.js';
import { fillGlyph, GLYPH_LINE, strokeGlyph } from './glyph-pen.js';

/** Pictogrammes des artisans, dans une boîte de -5 à 5. */
export const CRAFT_GLYPHS = {
  enclume(c: CanvasRenderingContext2D) {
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
    fillGlyph(c);
  },
  peau(c: CanvasRenderingContext2D) {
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
    fillGlyph(c, '#e9c89a');
    // coutures
    c.setLineDash([0.7, 0.7]);
    c.strokeStyle = GLYPH_LINE;
    c.lineWidth = 0.4;
    c.beginPath();
    c.ellipse(0, 0, 2.2, 2.9, 0, 0, TAU);
    c.stroke();
    c.setLineDash([]);
  },
  botte(c: CanvasRenderingContext2D) {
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
    fillGlyph(c);
    c.strokeStyle = GLYPH_LINE;
    c.lineWidth = 0.6;
    c.beginPath();
    c.moveTo(-2.7, -3.2);
    c.lineTo(1.4, -3.2);
    c.moveTo(-3.0, 3.0);
    c.lineTo(5.0, 3.0);
    c.stroke();
  },
  couperet(c: CanvasRenderingContext2D) {
    c.beginPath();
    c.moveTo(-4.6, -3.6);
    c.lineTo(2.2, -3.6);
    c.lineTo(2.2, 1.6);
    c.quadraticCurveTo(-1.4, 2.6, -4.6, 1.4);
    c.closePath();
    fillGlyph(c);
    c.beginPath();
    c.arc(-3.0, -2.0, 0.6, 0, TAU);
    c.fillStyle = GLYPH_LINE;
    c.fill();
    c.beginPath();
    c.rect(2.2, -2.6, 2.8, 1.6);
    fillGlyph(c, '#b88a5a');
  },
  ecu(c: CanvasRenderingContext2D) {
    // épée derrière un écu
    c.beginPath();
    c.moveTo(-4.2, -4.6);
    c.lineTo(4.2, 4.6);
    strokeGlyph(c, 0.9);
    c.beginPath();
    c.moveTo(-4.6, -2.6);
    c.lineTo(-2.4, -4.8);
    strokeGlyph(c, 0.8);
    c.beginPath();
    c.moveTo(-3.6, -3.2);
    c.lineTo(3.6, -3.2);
    c.lineTo(3.6, 0.2);
    c.quadraticCurveTo(3.4, 3.4, 0, 4.8);
    c.quadraticCurveTo(-3.4, 3.4, -3.6, 0.2);
    c.closePath();
    fillGlyph(c);
    c.strokeStyle = GLYPH_LINE;
    c.lineWidth = 0.5;
    c.beginPath();
    c.moveTo(0, -3.2);
    c.lineTo(0, 4.6);
    c.moveTo(-3.6, 0);
    c.lineTo(3.6, 0);
    c.stroke();
  },
  ciseaux(c: CanvasRenderingContext2D) {
    c.beginPath();
    c.moveTo(-3.4, -4.6);
    c.lineTo(2.0, 1.6);
    strokeGlyph(c, 0.9);
    c.beginPath();
    c.moveTo(3.4, -4.6);
    c.lineTo(-2.0, 1.6);
    strokeGlyph(c, 0.9);
    for (const x of [-2.4, 2.4]) {
      c.beginPath();
      c.arc(x, 3.0, 1.4, 0, TAU);
      strokeGlyph(c, 0.9);
    }
  },
  fer(c: CanvasRenderingContext2D) {
    // fer à cheval, ouverture vers le haut (porte-bonheur)
    c.beginPath();
    c.moveTo(-3.4, -4.0);
    c.lineTo(-3.4, 0);
    c.arc(0, 0, 3.4, Math.PI, 0, true);
    c.lineTo(3.4, -4.0);
    strokeGlyph(c, 1.6);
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
  marteau(c: CanvasRenderingContext2D) {
    c.beginPath();
    c.moveTo(-3.2, 4.4);
    c.lineTo(2.0, -0.8);
    strokeGlyph(c, 1.1, '#d9b27a');
    c.save();
    c.translate(2.0, -1.0);
    c.rotate(Math.PI / 4);
    c.beginPath();
    c.rect(-3.6, -1.4, 7.0, 2.6);
    fillGlyph(c);
    c.restore();
  },
  tonneau(c: CanvasRenderingContext2D) {
    c.beginPath();
    c.moveTo(-2.8, -4.4);
    c.quadraticCurveTo(-4.6, 0, -2.8, 4.4);
    c.lineTo(2.8, 4.4);
    c.quadraticCurveTo(4.6, 0, 2.8, -4.4);
    c.closePath();
    fillGlyph(c, '#e2b47a');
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
