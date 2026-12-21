/**
 * paper-aging
 * Papier jauni par les années : toute la feuille prend une teinte chaude et ses couleurs passent.
 * Étapes : retirer une part de la couleur (les encres fanent), voiler de jaune pâle (les foncés s'éclaircissent,
 * comme une encre passée), puis donner à tout une teinte jaune (mode « couleur » : la clarté ne change pas),
 * plus forte vers les bords, qui ont pris l'air et la lumière.
 */
import { paperRgba, type PaperColor } from './worn-paper-tones.js';

/** Ce que fait un niveau de jaunissement. */
export interface PaperAgingRecipe {
  /** Part de la couleur que les encres ont perdue : 1 ne laisserait que des gris. */
  colorLoss: number;
  /** Opacité du voile jaune pâle qui éclaircit les encres. */
  washAlpha: number;
  /** Opacité de la teinte jaune au milieu de la feuille, puis sur ses bords. */
  tintAlpha: number;
  edgeTintAlpha: number;
}

/** La teinte du papier jauni, la même dans tous les styles : un jaune paille un peu roux. */
const AGED_PAPER_TINT: PaperColor = [232, 200, 130];
/** Le voile, plus pâle : la couleur d'un vieux papier. */
const AGED_PAPER_WASH: PaperColor = [238, 222, 180];

/** Jaunit la feuille de `width` × `height` et fane ses couleurs, selon `recipe`. */
export function agePaper(context: CanvasRenderingContext2D, width: number, height: number, recipe: PaperAgingRecipe) {
  context.save();
  // un gris posé en « saturation » retire de la couleur sans changer la clarté
  context.globalCompositeOperation = 'saturation';
  context.fillStyle = `rgba(128,128,128,${recipe.colorLoss})`;
  context.fillRect(0, 0, width, height);
  context.globalCompositeOperation = 'source-atop';
  context.fillStyle = paperRgba(AGED_PAPER_WASH, recipe.washAlpha);
  context.fillRect(0, 0, width, height);
  context.globalCompositeOperation = 'color';
  const gradient = context.createRadialGradient(
    width / 2,
    height / 2,
    Math.min(width, height) * 0.3,
    width / 2,
    height / 2,
    Math.hypot(width, height) / 2,
  );
  gradient.addColorStop(0, paperRgba(AGED_PAPER_TINT, recipe.tintAlpha));
  gradient.addColorStop(1, paperRgba(AGED_PAPER_TINT, recipe.edgeTintAlpha));
  context.fillStyle = gradient;
  context.fillRect(0, 0, width, height);
  context.restore();
}
